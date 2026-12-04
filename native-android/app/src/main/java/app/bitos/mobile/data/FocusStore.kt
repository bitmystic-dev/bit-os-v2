package app.bitos.mobile.data

import android.content.Context
import android.os.SystemClock
import android.provider.Settings
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID
import kotlin.math.max

enum class FocusMode { COUNTDOWN, STOPWATCH }

data class FocusSchedule(
    val id: String = UUID.randomUUID().toString(),
    val name: String = "Morning",
    val startMinute: Int = 7 * 60,
    val endMinute: Int = 11 * 60,
    val days: Set<Int> = setOf(1, 2, 3, 4, 5), // Calendar.MONDAY..SUNDAY, 1..7
    val enabled: Boolean = true,
    val blockedPackages: Set<String> = emptySet(),
    val breaks: Int = 1,
    val breakMinutes: Int = 5,
    val resumeAfterBreak: Boolean = true,
)

data class FocusTimer(
    val mode: FocusMode,
    val startedElapsed: Long,
    val startedWall: Long,
    val pausedAt: Long? = null,
    val pausedMillis: Long = 0,
    val durationSeconds: Int = 0,
    val label: String = "Focus session",
    val scheduleId: String? = null,
    val breaksTaken: Int = 0,
    val breakUntilElapsed: Long? = null,
    val breakAutoResume: Boolean = false,
    val bootCount: Int = 0,
) {
    fun elapsedSeconds(nowElapsed: Long = SystemClock.elapsedRealtime()): Int {
        val stop = pausedAt ?: nowElapsed
        return max(0, ((stop - startedElapsed - pausedMillis) / 1000).toInt())
    }

    fun remainingSeconds(nowElapsed: Long = SystemClock.elapsedRealtime()): Int =
        if (mode == FocusMode.COUNTDOWN) max(0, durationSeconds - elapsedSeconds(nowElapsed)) else elapsedSeconds(nowElapsed)

    val isRunning: Boolean get() = pausedAt == null
}

data class FocusSession(
    val id: String = UUID.randomUUID().toString(),
    val name: String,
    val startAt: Long,
    val endAt: Long,
    val focusedSeconds: Int,
    val mode: FocusMode,
    val tag: String,
    val note: String,
    val scheduleId: String?,
    val completed: Boolean,
    val breaksTaken: Int,
)

object FocusStore {
    private const val PREFS = "bitos_native_v1"
    private const val TIMER = "focus_timer"
    private const val SCHEDULES = "focus_schedules"
    private const val SESSIONS = "focus_sessions"
    private const val BOOT = "boot_count"
    private val defaultTags = listOf("Study", "Work", "Reading", "Revision", "Coding", "Research", "Personal")

    private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    private fun bootCount(context: Context) = runCatching {
        Settings.Global.getInt(context.contentResolver, Settings.Global.BOOT_COUNT)
    }.getOrDefault(0)

    fun currentTimer(context: Context): FocusTimer? {
        val raw = prefs(context).getString(TIMER, null) ?: return null
        return runCatching {
            val json = JSONObject(raw)
            val storedBoot = json.optInt("boot", 0)
            if (storedBoot != bootCount(context)) {
                prefs(context).edit().remove(TIMER).apply()
                return null
            }
            FocusTimer(
                mode = FocusMode.valueOf(json.getString("mode")),
                startedElapsed = json.getLong("startedElapsed"),
                startedWall = json.getLong("startedWall"),
                pausedAt = if (json.isNull("pausedAt")) null else json.getLong("pausedAt"),
                pausedMillis = json.optLong("pausedMillis", 0),
                durationSeconds = json.optInt("durationSeconds", 0),
                label = json.optString("label", "Focus session"),
                scheduleId = if (json.isNull("scheduleId")) null else json.optString("scheduleId"),
                breaksTaken = json.optInt("breaksTaken", 0),
                breakUntilElapsed = if (json.isNull("breakUntilElapsed")) null else json.optLong("breakUntilElapsed"),
                breakAutoResume = json.optBoolean("breakAutoResume", false),
                bootCount = storedBoot,
            )
        }.getOrNull()
    }

    fun startTimer(context: Context, mode: FocusMode, minutes: Int, label: String, scheduleId: String?) {
        val timer = FocusTimer(
            mode = mode,
            startedElapsed = SystemClock.elapsedRealtime(),
            startedWall = System.currentTimeMillis(),
            durationSeconds = if (mode == FocusMode.COUNTDOWN) minutes.coerceIn(1, 600) * 60 else 0,
            label = label.trim().ifEmpty { "Focus session" }.take(48),
            scheduleId = scheduleId,
            bootCount = bootCount(context),
        )
        writeTimer(context, timer)
    }

    fun pauseTimer(context: Context) {
        val timer = currentTimer(context) ?: return
        if (timer.pausedAt == null) writeTimer(context, timer.copy(pausedAt = SystemClock.elapsedRealtime()))
    }

    fun takeBreak(context: Context): Boolean {
        val timer = currentTimer(context) ?: return false
        val schedule = timer.scheduleId?.let { id -> schedules(context).firstOrNull { it.id == id } }
        val maximum = schedule?.breaks ?: 0
        if (!timer.isRunning || timer.breaksTaken >= maximum) return false
        val now = SystemClock.elapsedRealtime()
        writeTimer(context, timer.copy(
            pausedAt = now,
            breaksTaken = timer.breaksTaken + 1,
            breakUntilElapsed = now + (schedule?.breakMinutes ?: 5) * 60_000L,
            breakAutoResume = schedule?.resumeAfterBreak == true,
        ))
        return true
    }

    fun resumeTimer(context: Context) {
        val timer = currentTimer(context) ?: return
        val pausedAt = timer.pausedAt ?: return
        writeTimer(context, timer.copy(pausedAt = null, pausedMillis = timer.pausedMillis + SystemClock.elapsedRealtime() - pausedAt, breakUntilElapsed = null, breakAutoResume = false))
    }

    fun finishBreak(context: Context) {
        val timer = currentTimer(context) ?: return
        val pausedAt = timer.pausedAt ?: return
        if (timer.breakAutoResume) {
            writeTimer(context, timer.copy(pausedAt = null, pausedMillis = timer.pausedMillis + SystemClock.elapsedRealtime() - pausedAt, breakUntilElapsed = null, breakAutoResume = false))
        } else writeTimer(context, timer.copy(breakUntilElapsed = null, breakAutoResume = false))
    }

    fun clearTimer(context: Context) { prefs(context).edit().remove(TIMER).apply() }

    private fun writeTimer(context: Context, timer: FocusTimer) {
        val json = JSONObject()
            .put("mode", timer.mode.name)
            .put("startedElapsed", timer.startedElapsed)
            .put("startedWall", timer.startedWall)
            .put("pausedAt", timer.pausedAt ?: JSONObject.NULL)
            .put("pausedMillis", timer.pausedMillis)
            .put("durationSeconds", timer.durationSeconds)
            .put("label", timer.label)
            .put("scheduleId", timer.scheduleId ?: JSONObject.NULL)
            .put("breaksTaken", timer.breaksTaken)
            .put("breakUntilElapsed", timer.breakUntilElapsed ?: JSONObject.NULL)
            .put("breakAutoResume", timer.breakAutoResume)
            .put("boot", timer.bootCount)
        prefs(context).edit().putString(TIMER, json.toString()).apply()
    }

    fun saveEndedSession(context: Context, tag: String, note: String, name: String? = null): FocusSession? {
        val timer = currentTimer(context) ?: return null
        val elapsed = timer.elapsedSeconds()
        val focused = if (timer.mode == FocusMode.COUNTDOWN) elapsed.coerceAtMost(timer.durationSeconds) else elapsed
        if (focused <= 0) { clearTimer(context); return null }
        val endAt = System.currentTimeMillis()
        val startAt = (endAt - (SystemClock.elapsedRealtime() - timer.startedElapsed)).coerceAtLeast(timer.startedWall)
        val session = FocusSession(
            name = name?.trim()?.take(48)?.ifBlank { suggestedName(timer.startedWall) } ?: suggestedName(timer.startedWall), startAt = startAt, endAt = endAt,
            focusedSeconds = focused, mode = timer.mode, tag = tag.take(24), note = note.take(500),
            scheduleId = timer.scheduleId,
            completed = timer.mode == FocusMode.STOPWATCH || focused >= timer.durationSeconds,
            breaksTaken = timer.breaksTaken,
        )
        val items = sessions(context).toMutableList()
        items.add(0, session)
        prefs(context).edit().putString(SESSIONS, JSONArray().also { array -> items.take(250).forEach { array.put(it.toJson()) } }.toString()).apply()
        clearTimer(context)
        return session
    }

    fun recentSessions(context: Context): List<FocusSession> = sessions(context)
    fun updateSession(context: Context, id: String, name: String, tag: String, note: String) {
        val items = sessions(context).toMutableList()
        val index = items.indexOfFirst { it.id == id }
        if (index < 0) return
        items[index] = items[index].copy(name = name.trim().take(48), tag = tag.trim().take(24), note = note.trim().take(500))
        prefs(context).edit().putString(SESSIONS, JSONArray().also { array -> items.take(250).forEach { array.put(it.toJson()) } }.toString()).apply()
    }
    fun totalFocusedToday(context: Context): Int {
        val day = SimpleDateFormat("yyyyMMdd", Locale.US).format(Date())
        return sessions(context).filter { SimpleDateFormat("yyyyMMdd", Locale.US).format(Date(it.endAt)) == day }
            .sumOf { it.focusedSeconds }
    }
    fun tags(context: Context): List<String> {
        val saved = prefs(context).getStringSet("custom_tags", emptySet()).orEmpty().toList()
        return (defaultTags + saved).distinct()
    }
    fun addTag(context: Context, value: String) {
        val tag = value.trim().take(24)
        if (tag.isNotEmpty()) prefs(context).edit().putStringSet("custom_tags", prefs(context).getStringSet("custom_tags", emptySet()).orEmpty() + tag).apply()
    }

    fun schedules(context: Context): List<FocusSchedule> {
        val raw = prefs(context).getString(SCHEDULES, null) ?: return emptyList()
        return runCatching {
            val array = JSONArray(raw)
            (0 until array.length()).map { array.getJSONObject(it).toSchedule() }
        }.getOrDefault(emptyList())
    }
    fun saveSchedule(context: Context, schedule: FocusSchedule) {
        val existing = schedules(context).filterNot { it.id == schedule.id }
        val all = existing + schedule
        prefs(context).edit().putString(SCHEDULES, JSONArray().also { array -> all.forEach { array.put(it.toJson()) } }.toString()).apply()
    }
    fun deleteSchedule(context: Context, id: String) {
        val all = schedules(context).filterNot { it.id == id }
        prefs(context).edit().putString(SCHEDULES, JSONArray().also { array -> all.forEach { array.put(it.toJson()) } }.toString()).apply()
    }
    fun activeSchedule(context: Context, atMillis: Long = System.currentTimeMillis()): FocusSchedule? {
        val cal = java.util.Calendar.getInstance().apply { timeInMillis = atMillis }
        val androidDay = cal.get(java.util.Calendar.DAY_OF_WEEK)
        val day = if (androidDay == java.util.Calendar.SUNDAY) 7 else androidDay - 1
        val minute = cal.get(java.util.Calendar.HOUR_OF_DAY) * 60 + cal.get(java.util.Calendar.MINUTE)
        return schedules(context).firstOrNull { schedule ->
            if (!schedule.enabled) return@firstOrNull false
            val overnight = schedule.startMinute > schedule.endMinute
            val active = if (overnight) minute >= schedule.startMinute || minute < schedule.endMinute
                else minute >= schedule.startMinute && minute < schedule.endMinute
            val effectiveDay = if (overnight && minute < schedule.endMinute) if (day == 1) 7 else day - 1 else day
            active && effectiveDay in schedule.days
        }
    }

    private fun sessions(context: Context): List<FocusSession> {
        val raw = prefs(context).getString(SESSIONS, null) ?: return emptyList()
        return runCatching {
            val array = JSONArray(raw)
            (0 until array.length()).map { array.getJSONObject(it).toSession() }
        }.getOrDefault(emptyList())
    }
    private fun suggestedName(at: Long): String = when (java.util.Calendar.getInstance().apply { timeInMillis = at }.get(java.util.Calendar.HOUR_OF_DAY)) {
        in 5..11 -> "Morning Session"
        in 12..16 -> "Afternoon Session"
        in 17..20 -> "Evening Session"
        else -> "Night Session"
    }
    private fun FocusSchedule.toJson() = JSONObject()
        .put("id", id).put("name", name).put("start", startMinute).put("end", endMinute)
        .put("days", JSONArray(days.sorted())).put("enabled", enabled)
        .put("apps", JSONArray(blockedPackages.sorted())).put("breaks", breaks)
        .put("breakMinutes", breakMinutes).put("resume", resumeAfterBreak)
    private fun JSONObject.toSchedule() = FocusSchedule(
        id = optString("id", UUID.randomUUID().toString()), name = optString("name", "Focus"),
        startMinute = optInt("start", 420), endMinute = optInt("end", 660),
        days = getJSONArray("days").let { arr -> (0 until arr.length()).map { arr.getInt(it) }.toSet() },
        enabled = optBoolean("enabled", true),
        blockedPackages = getJSONArray("apps").let { arr -> (0 until arr.length()).map { arr.getString(it) }.toSet() },
        breaks = optInt("breaks", 0), breakMinutes = optInt("breakMinutes", 5),
        resumeAfterBreak = optBoolean("resume", true),
    )
    private fun FocusSession.toJson() = JSONObject()
        .put("id", id).put("name", name).put("startAt", startAt).put("endAt", endAt)
        .put("focusedSeconds", focusedSeconds).put("mode", mode.name).put("tag", tag).put("note", note)
        .put("scheduleId", scheduleId ?: JSONObject.NULL).put("completed", completed).put("breaksTaken", breaksTaken)
    private fun JSONObject.toSession() = FocusSession(
        id = optString("id"), name = optString("name"), startAt = optLong("startAt"), endAt = optLong("endAt"),
        focusedSeconds = optInt("focusedSeconds"), mode = FocusMode.valueOf(optString("mode", "STOPWATCH")),
        tag = optString("tag", "Study"), note = optString("note"),
        scheduleId = if (isNull("scheduleId")) null else optString("scheduleId"),
        completed = optBoolean("completed"), breaksTaken = optInt("breaksTaken"),
    )
}
