package app.bitos.mobile.blocking

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.app.NotificationCompat
import app.bitos.mobile.BitOSActivity
import app.bitos.mobile.R
import app.bitos.mobile.data.FocusMode
import app.bitos.mobile.data.FocusStore

object FocusAlarmScheduler {
    private const val REQUEST = 24701
    private const val CHANNEL = "focus_sessions"

    fun canUseExactAlarms(context: Context): Boolean =
        Build.VERSION.SDK_INT < Build.VERSION_CODES.S || (context.getSystemService(AlarmManager::class.java)?.canScheduleExactAlarms() == true)

    fun requestExactAlarmPermission(activity: android.app.Activity) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !canUseExactAlarms(activity)) {
            val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).setData(Uri.parse("package:${activity.packageName}"))
            runCatching { activity.startActivity(intent) }
        }
    }

    fun reschedule(context: Context, timer: app.bitos.mobile.data.FocusTimer?) {
        val alarm = context.getSystemService(AlarmManager::class.java) ?: return
        val pending = pendingIntent(context)
        alarm.cancel(pending)
        if (timer == null) return
        val breakRemainingMillis = timer.breakUntilElapsed?.let { it - android.os.SystemClock.elapsedRealtime() }
        val isBreakAlarm = breakRemainingMillis != null && breakRemainingMillis > 0
        if (!isBreakAlarm && (timer.mode != FocusMode.COUNTDOWN || !timer.isRunning)) return
        val remaining = if (isBreakAlarm) ((breakRemainingMillis!! + 999) / 1000).toInt() else timer.remainingSeconds().coerceAtLeast(1)
        val at = System.currentTimeMillis() + remaining * 1000L
        if (canUseExactAlarms(context)) alarm.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
        else alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
    }

    private fun pendingIntent(context: Context) = PendingIntent.getBroadcast(
        context, REQUEST, Intent(context, FocusAlarmReceiver::class.java),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    fun notifySessionEnded(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java) ?: return
        if (Build.VERSION.SDK_INT >= 26) {
            manager.createNotificationChannel(NotificationChannel(CHANNEL, "Focus sessions", NotificationManager.IMPORTANCE_HIGH))
        }
        val open = PendingIntent.getActivity(
            context, 0, Intent(context, BitOSActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val notification = NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle("Focus session complete")
            .setContentText("Your focus time is ready to save.")
            .setContentIntent(open)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .build()
        manager.notify(REQUEST, notification)
    }
}

class FocusAlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        val timer = FocusStore.currentTimer(context) ?: return
        if (timer.breakUntilElapsed != null && timer.breakUntilElapsed <= android.os.SystemClock.elapsedRealtime()) {
            FocusStore.finishBreak(context)
            if (!timer.breakAutoResume) notifyBreakEnded(context)
            FocusAlarmScheduler.reschedule(context, FocusStore.currentTimer(context))
            BitOSAccessibilityService.refresh(context)
        } else if (timer.mode == FocusMode.COUNTDOWN && timer.remainingSeconds() == 0) {
            FocusAlarmScheduler.notifySessionEnded(context)
            BitOSAccessibilityService.refresh(context)
        } else FocusAlarmScheduler.reschedule(context, timer)
    }

    private fun notifyBreakEnded(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java) ?: return
        if (Build.VERSION.SDK_INT >= 26) manager.createNotificationChannel(NotificationChannel("focus_sessions", "Focus sessions", NotificationManager.IMPORTANCE_HIGH))
        val notification = NotificationCompat.Builder(context, "focus_sessions")
            .setSmallIcon(R.mipmap.ic_launcher).setContentTitle("Break finished")
            .setContentText("Your focus timer is paused and ready to resume.")
            .setAutoCancel(true).setPriority(NotificationCompat.PRIORITY_DEFAULT).build()
        manager.notify(24703, notification)
    }
}

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        FocusAlarmScheduler.reschedule(context, FocusStore.currentTimer(context))
        FocusScheduleScheduler.reschedule(context)
    }
}

object FocusScheduleScheduler {
    private const val REQUEST = 24702
    fun reschedule(context: Context) {
        val alarm = context.getSystemService(AlarmManager::class.java) ?: return
        val pending = PendingIntent.getBroadcast(context, REQUEST, Intent(context, FocusScheduleReceiver::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        alarm.cancel(pending)
        val schedules = FocusStore.schedules(context).filter { it.enabled && it.days.isNotEmpty() }
        if (schedules.isEmpty()) return
        val now = System.currentTimeMillis()
        val candidates = mutableListOf<Long>()
        for (offset in 0..8) {
            val dayCalendar = java.util.Calendar.getInstance().apply {
                timeInMillis = now
                set(java.util.Calendar.HOUR_OF_DAY, 0); set(java.util.Calendar.MINUTE, 0); set(java.util.Calendar.SECOND, 0); set(java.util.Calendar.MILLISECOND, 0)
                add(java.util.Calendar.DAY_OF_YEAR, offset)
            }
            val day = dayCalendar.get(java.util.Calendar.DAY_OF_WEEK)
            val dayIndex = if (day == java.util.Calendar.SUNDAY) 7 else day - 1
            schedules.forEach { schedule ->
                if (dayIndex in schedule.days) {
                    val start = dayCalendar.timeInMillis + schedule.startMinute * 60_000L
                    if (start > now) candidates.add(start)
                    if (schedule.endMinute >= schedule.startMinute) {
                        val end = dayCalendar.timeInMillis + schedule.endMinute * 60_000L
                        if (end > now) candidates.add(end)
                    }
                }
                val overnightPreviousDay = if (dayIndex == 1) 7 else dayIndex - 1
                if (schedule.startMinute > schedule.endMinute && overnightPreviousDay in schedule.days) {
                    val end = dayCalendar.timeInMillis + schedule.endMinute * 60_000L
                    if (end > now) candidates.add(end)
                }
            }
        }
        val next = candidates.minOrNull() ?: return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && alarm.canScheduleExactAlarms()) {
            alarm.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pending)
        } else alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pending)
    }
}

class FocusScheduleReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        BitOSAccessibilityService.refresh(context)
        FocusScheduleScheduler.reschedule(context)
    }
}
