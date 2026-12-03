package app.bitos.mobile.data

import android.app.Activity
import android.content.Context
import androidx.credentials.CredentialManager
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import androidx.credentials.CustomCredential
import androidx.lifecycle.lifecycleScope
import app.bitos.mobile.blocking.FocusAlarmScheduler
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.firebase.FirebaseApp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.GoogleAuthProvider
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await

object FirebaseServices {
    fun configured(context: Context): Boolean = FirebaseApp.getApps(context).isNotEmpty()
    fun auth(context: Context): FirebaseAuth? = if (configured(context)) FirebaseAuth.getInstance() else null
    fun db(context: Context): FirebaseFirestore? = if (configured(context)) FirebaseFirestore.getInstance() else null

    fun signInWithGoogle(activity: Activity, onResult: (Result<com.google.firebase.auth.FirebaseUser>) -> Unit) {
        val auth = auth(activity)
        if (auth == null) {
            onResult(Result.failure(IllegalStateException("Add the Firebase Android config file to enable Google sign-in.")))
            return
        }
        val webClientResource = activity.resources.getIdentifier("default_web_client_id", "string", activity.packageName)
        if (webClientResource == 0) {
            onResult(Result.failure(IllegalStateException("Google sign-in needs an updated google-services.json from Firebase Console.")))
            return
        }
        val serverClientId = activity.getString(webClientResource)
        if (serverClientId.isBlank()) {
            onResult(Result.failure(IllegalStateException("Google web client ID is missing from google-services.json.")))
            return
        }
        activity.lifecycleScope.launch {
            try {
                val option = GetGoogleIdOption.Builder()
                    .setServerClientId(serverClientId)
                    .setFilterByAuthorizedAccounts(false)
                    .setAutoSelectEnabled(false)
                    .build()
                val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
                val credential = CredentialManager.create(activity).getCredential(activity, request).credential
                if (credential !is CustomCredential || credential.type != GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
                    onResult(Result.failure(IllegalStateException("Google returned an unsupported sign-in credential.")))
                    return@launch
                }
                val googleToken = GoogleIdTokenCredential.createFrom(credential.data).idToken
                val firebaseCredential = GoogleAuthProvider.getCredential(googleToken, null)
                val user = auth.signInWithCredential(firebaseCredential).await().user
                    ?: throw IllegalStateException("Firebase did not return a user profile.")
                val profile = mapOf(
                    "uid" to user.uid,
                    "displayName" to (user.displayName ?: "BitOS member").take(80),
                    "photoURL" to (user.photoUrl?.toString() ?: ""),
                    "email" to (user.email ?: ""),
                    "updatedAt" to FieldValue.serverTimestamp(),
                )
                db(activity)?.collection("users")?.document(user.uid)?.set(profile, com.google.firebase.firestore.SetOptions.merge())?.await()
                FocusAlarmScheduler.reschedule(activity, FocusStore.currentTimer(activity))
                onResult(Result.success(user))
            } catch (error: GetCredentialException) {
                val message = if (error is NoCredentialException) "No Google account is available on this device." else error.localizedMessage ?: "Google sign-in was cancelled or failed."
                onResult(Result.failure(IllegalStateException(message, error)))
            } catch (error: Exception) {
                onResult(Result.failure(error))
            }
        }
    }

    suspend fun refreshAdminClaim(context: Context): Boolean {
        val user = auth(context)?.currentUser ?: return false
        return user.getIdToken(true).await().claims["admin"] == true
    }

    fun signOut(activity: Activity, onResult: (Result<Unit>) -> Unit) {
        val auth = auth(activity)
        if (auth == null) { onResult(Result.success(Unit)); return }
        auth.signOut()
        activity.lifecycleScope.launch {
            runCatching { CredentialManager.create(activity).clearCredentialState(androidx.credentials.ClearCredentialStateRequest()) }
            onResult(Result.success(Unit))
        }
    }
}
