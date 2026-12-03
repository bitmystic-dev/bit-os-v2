package app.bitos.mobile.data

import com.google.firebase.auth.FirebaseUser
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.ListenerRegistration
import com.google.firebase.firestore.Query
import com.google.firebase.firestore.SetOptions
import kotlinx.coroutines.tasks.await
import java.security.SecureRandom
import java.util.Calendar
import java.util.Locale

data class FocusGroup(
    val id: String,
    val name: String,
    val description: String,
    val visibility: String,
    val ownerId: String,
    val inviteCode: String? = null,
)

data class GroupMember(val uid: String, val name: String, val avatar: String, val role: String)
data class WeeklyMember(val uid: String, val focusedSeconds: Long, val sessions: Long, val averageSeconds: Long)
data class GroupReaction(val uid: String, val name: String, val emoji: String)

object GroupRepository {
    private const val INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    private val random = SecureRandom()

    fun listenMyGroups(db: FirebaseFirestore, user: FirebaseUser, callback: (List<FocusGroup>) -> Unit, failure: (Exception) -> Unit): ListenerRegistration =
        db.collection("users").document(user.uid).collection("groupMemberships")
            .addSnapshotListener { snapshot, error ->
                if (error != null) { failure(error); return@addSnapshotListener }
                val docs = snapshot?.documents.orEmpty()
                if (docs.isEmpty()) { callback(emptyList()); return@addSnapshotListener }
                val pending = java.util.concurrent.atomic.AtomicInteger(docs.size)
                val groups = java.util.Collections.synchronizedList(mutableListOf<FocusGroup>())
                docs.forEach { membership ->
                    db.collection("groups").document(membership.id).get()
                        .addOnSuccessListener { doc ->
                            doc.toFocusGroup()?.let(groups::add)
                            if (pending.decrementAndGet() == 0) callback(groups.toList())
                        }
                        .addOnFailureListener { exception ->
                            failure(exception)
                            if (pending.decrementAndGet() == 0) callback(groups.toList())
                        }
                }
            }

    fun listenPublicGroups(db: FirebaseFirestore, callback: (List<FocusGroup>) -> Unit, failure: (Exception) -> Unit): ListenerRegistration =
        db.collection("publicGroups").orderBy("createdAt", Query.Direction.DESCENDING).limit(50)
            .addSnapshotListener { snapshot, error ->
                if (error != null) failure(error)
                else callback(snapshot?.documents.orEmpty().mapNotNull { doc ->
                    FocusGroup(doc.id, doc.getString("name").orEmpty(), doc.getString("description").orEmpty(), "public", "")
                })
            }

    fun listenMembers(db: FirebaseFirestore, groupId: String, callback: (List<GroupMember>) -> Unit, failure: (Exception) -> Unit): ListenerRegistration =
        db.collection("groups").document(groupId).collection("members").orderBy("joinedAt", Query.Direction.ASCENDING)
            .addSnapshotListener { snapshot, error ->
                if (error != null) failure(error)
                else callback(snapshot?.documents.orEmpty().map { doc ->
                    GroupMember(doc.id, doc.getString("name") ?: "BitOS member", doc.getString("avatar").orEmpty(), doc.getString("role") ?: "member")
                })
            }

    fun listenWeekly(db: FirebaseFirestore, groupId: String, callback: (List<WeeklyMember>) -> Unit, failure: (Exception) -> Unit): ListenerRegistration {
        val monday = Calendar.getInstance(Locale.US).apply {
            timeZone = java.util.TimeZone.getTimeZone("UTC")
            set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
            val day = get(Calendar.DAY_OF_WEEK)
            val back = if (day == Calendar.SUNDAY) 6 else day - Calendar.MONDAY
            add(Calendar.DAY_OF_MONTH, -back)
        }.time
        val weekId = java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US).apply { timeZone = java.util.TimeZone.getTimeZone("UTC") }.format(monday)
        return db.collection("groups").document(groupId).collection("weeklyStats").document(weekId)
            .collection("members").orderBy("focusedSeconds", Query.Direction.DESCENDING)
            .addSnapshotListener { snapshot, error ->
                if (error != null) failure(error)
                else callback(snapshot?.documents.orEmpty().map { doc ->
                    val total = doc.getLong("focusedSeconds") ?: 0
                    val sessions = doc.getLong("completedSessions") ?: 0
                    val sessionSeconds = doc.getLong("completedSessionSeconds") ?: 0
                    WeeklyMember(doc.id, total, sessions, if (sessions == 0L) 0 else sessionSeconds / sessions)
                })
            }
    }

    suspend fun create(db: FirebaseFirestore, user: FirebaseUser, name: String, description: String, visibility: String): String {
        val cleanName = name.trim().take(48)
        require(cleanName.isNotEmpty()) { "Add a group name." }
        val code = inviteCode()
        val ref = db.collection("groups").document()
        val createdAt = System.currentTimeMillis()
        val safeDescription = description.trim().take(240)
        val ownerName = user.displayName ?: "BitOS member"
        val group = hashMapOf<String, Any>(
            "name" to cleanName, "description" to safeDescription, "visibility" to visibility,
            "ownerId" to user.uid, "ownerName" to ownerName, "inviteCode" to code,
            "createdAt" to createdAt, "weekTimezone" to "UTC", "weekStartsOn" to 1,
        )
        val batch = db.batch()
        batch.set(ref, group)
        if (visibility == "public") {
            batch.set(db.collection("publicGroups").document(ref.id), mapOf(
                "name" to cleanName, "description" to safeDescription, "visibility" to "public", "createdAt" to createdAt,
            ))
        }
        batch.set(ref.collection("members").document(user.uid), memberData(user, "admin"))
        batch.set(db.collection("users").document(user.uid).collection("groupMemberships").document(ref.id), mapOf(
            "groupId" to ref.id, "name" to cleanName, "visibility" to visibility,
        ))
        batch.set(db.collection("groupInvites").document(code), mapOf(
            "groupId" to ref.id, "groupName" to cleanName, "visibility" to visibility,
            "createdBy" to user.uid, "createdAt" to createdAt,
            "expiresAt" to com.google.firebase.Timestamp(java.util.Date(System.currentTimeMillis() + 30L * 24 * 60 * 60 * 1000)),
        ))
        batch.commit().await()
        return code
    }

    suspend fun joinPublic(db: FirebaseFirestore, user: FirebaseUser, group: FocusGroup) {
        require(group.visibility == "public") { "This group requires an invite code." }
        val root = db.collection("groups").document(group.id)
        val batch = db.batch()
        batch.set(root.collection("members").document(user.uid), memberData(user, "member"))
        batch.set(db.collection("users").document(user.uid).collection("groupMemberships").document(group.id), mapOf(
            "groupId" to group.id, "name" to group.name, "visibility" to "public",
        ))
        batch.commit().await()
    }

    suspend fun joinInvite(db: FirebaseFirestore, user: FirebaseUser, rawCode: String): FocusGroup {
        val code = rawCode.trim().uppercase(Locale.ROOT).filter { it.isLetterOrDigit() }.take(12)
        val invite = db.collection("groupInvites").document(code).get().await()
        val expiry = invite.getTimestamp("expiresAt")?.toDate()?.time ?: 0L
        require(invite.exists() && expiry > System.currentTimeMillis()) { "That invite code is expired or invalid." }
        val groupId = invite.getString("groupId") ?: error("Invite is missing its group.")
        val name = invite.getString("groupName") ?: "Focus group"
        val visibility = invite.getString("visibility") ?: "invite-only"
        val root = db.collection("groups").document(groupId)
        val batch = db.batch()
        batch.set(root.collection("members").document(user.uid), memberData(user, "member") + mapOf("inviteCode" to code))
        batch.set(db.collection("users").document(user.uid).collection("groupMemberships").document(groupId), mapOf(
            "groupId" to groupId, "name" to name, "visibility" to visibility,
        ))
        batch.commit().await()
        return FocusGroup(groupId, name, "", visibility, "")
    }

    suspend fun removeMember(db: FirebaseFirestore, groupId: String, uid: String) {
        val batch = db.batch()
        batch.delete(db.collection("groups").document(groupId).collection("members").document(uid))
        batch.delete(db.collection("users").document(uid).collection("groupMemberships").document(groupId))
        batch.commit().await()
    }

    suspend fun leave(db: FirebaseFirestore, user: FirebaseUser, group: FocusGroup) {
        require(user.uid != group.ownerId) { "The group owner needs to transfer ownership before leaving." }
        removeMember(db, group.id, user.uid)
    }

    suspend fun react(db: FirebaseFirestore, user: FirebaseUser, groupId: String, emoji: String) {
        require(emoji in setOf("👏", "💯", "😲", "🔥"))
        val ref = db.collection("groups").document(groupId).collection("reactions").document(user.uid)
        db.runTransaction { transaction ->
            val prior = transaction.get(ref)
            val previous = prior.getTimestamp("lastAt")?.toDate()?.time ?: 0L
            require(!prior.exists() || System.currentTimeMillis() - previous >= 10_000) { "Wait a few seconds before sending another cheer." }
            transaction.set(ref, mapOf(
                "uid" to user.uid, "name" to (user.displayName ?: "BitOS member").take(60), "type" to emoji,
                "lastAt" to FieldValue.serverTimestamp(),
                "createdAt" to (if (prior.exists()) prior.getTimestamp("createdAt") ?: FieldValue.serverTimestamp() else FieldValue.serverTimestamp()),
            ))
            null
        }.await()
    }

    fun listenReactions(db: FirebaseFirestore, groupId: String, callback: (List<GroupReaction>) -> Unit, failure: (Exception) -> Unit): ListenerRegistration =
        db.collection("groups").document(groupId).collection("reactions").orderBy("createdAt", Query.Direction.DESCENDING).limit(20)
            .addSnapshotListener { snapshot, error ->
                if (error != null) failure(error)
                else callback(snapshot?.documents.orEmpty().map { doc ->
                    GroupReaction(doc.id, doc.getString("name") ?: "BitOS member", doc.getString("type") ?: "👏")
                })
            }

    private fun memberData(user: FirebaseUser, role: String) = mapOf(
        "uid" to user.uid, "name" to (user.displayName ?: "BitOS member").take(60), "avatar" to (user.photoUrl?.toString() ?: "").take(2048),
        "joinedAt" to System.currentTimeMillis(), "role" to role,
    )

    private fun inviteCode(): String = buildString {
        repeat(9) { append(INVITE_ALPHABET[random.nextInt(INVITE_ALPHABET.length)]) }
    }

    private fun DocumentSnapshot.toFocusGroup(): FocusGroup? = if (!exists()) null else FocusGroup(
        id = id, name = getString("name").orEmpty(), description = getString("description").orEmpty(),
        visibility = getString("visibility") ?: "invite-only", ownerId = getString("ownerId").orEmpty(),
        inviteCode = getString("inviteCode"),
    )
}
