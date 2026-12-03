package app.bitos.mobile.blocking

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.AccessibilityServiceInfo
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import app.bitos.mobile.data.FocusStore
import java.net.URI
import java.util.Locale

class BitOSAccessibilityService : AccessibilityService() {
    private lateinit var windowManager: WindowManager
    private val handler = Handler(Looper.getMainLooper())
    private var timerWidget: View? = null
    private var blockScreen: View? = null
    private var expanded = false
    private var blockReason = ""
    private var blockDetail: TextView? = null
    private var timerClock: TextView? = null
    private var timerStatus: TextView? = null
    private var timerAction: Button? = null
    private var widgetBuiltExpanded: Boolean? = null
    private var lastBlockPackage = ""
    private var lastBlockAt = 0L
    private var refreshReceiverRegistered = false

    private val refreshReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            handler.removeCallbacks(tick)
            if (FocusStore.currentTimer(this@BitOSAccessibilityService) != null) handler.post(tick)
            refreshTimerWidget()
            enforceCurrentMode()
        }
    }

    private val tick = object : Runnable {
        override fun run() {
            refreshTimerWidget()
            if (FocusStore.currentTimer(this@BitOSAccessibilityService) != null) handler.postDelayed(this, 1000)
        }
    }

    override fun onServiceConnected() {
        super.onServiceConnected()
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
        serviceInfo = serviceInfo.apply {
            eventTypes = AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED or AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED
            feedbackType = AccessibilityServiceInfo.FEEDBACK_GENERIC
            flags = AccessibilityServiceInfo.FLAG_REPORT_VIEW_IDS or AccessibilityServiceInfo.FLAG_RETRIEVE_INTERACTIVE_WINDOWS
            notificationTimeout = 100
        }
        val filter = IntentFilter(ACTION_REFRESH)
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(refreshReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
        else @Suppress("DEPRECATION") registerReceiver(refreshReceiver, filter)
        refreshReceiverRegistered = true
        refreshTimerWidget()
        enforceCurrentMode()
        handler.postDelayed(tick, 1000)
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        val packageName = event?.packageName?.toString() ?: return
        if (packageName == this.packageName) {
            removeBlockScreen()
            refreshTimerWidget()
            return
        }
        if (packageName == "com.android.systemui") return
        if (isLauncher(packageName)) {
            removeBlockScreen()
            refreshTimerWidget()
            return
        }
        val reason = reasonFor(packageName)
        if (reason != null) showBlockScreen(packageName, reason) else removeBlockScreen()
        if (blockScreen == null) refreshTimerWidget() else removeTimerWidget()
    }

    private fun enforceCurrentMode() {
        if (!::windowManager.isInitialized) return
        val root = rootInActiveWindow ?: run { refreshTimerWidget(); return }
        val packageName = root.packageName?.toString() ?: run { refreshTimerWidget(); return }
        val reason = reasonFor(packageName, root)
        if (reason != null) showBlockScreen(packageName, reason) else removeBlockScreen()
        if (blockScreen == null) refreshTimerWidget() else removeTimerWidget()
    }

    private fun reasonFor(packageName: String, root: AccessibilityNodeInfo? = rootInActiveWindow): String? {
        val schedule = FocusStore.activeSchedule(this)
        val timer = FocusStore.currentTimer(this)
        val prefs = BlockPreferences.load(this)
        val scheduleBlock = schedule?.blockedPackages?.contains(packageName) == true
        val manualBlock = timer?.isRunning == true && prefs.blockedPackages.contains(packageName)
        if (scheduleBlock || manualBlock) return "This app is blocked by your BitOS focus plan."
        if (timer?.isRunning != true && schedule == null) return null

        if (packageName == YOUTUBE && prefs.youtubeEnabled) {
            val text = root?.readVisibleText().orEmpty()
            val playlistContext = text.any { it.contains("playlist", true) || it.contains("your library", true) }
            if (!playlistContext) {
                val channelIdentity = extractChannelIdentity(text)
                val allow = prefs.youtubeChannels.map { it.lowercase(Locale.ROOT).removePrefix("@") }
                val channelAllowed = channelIdentity?.let { identity -> allow.any { identity.contains(it, true) || it.contains(identity, true) } } == true
                val isShort = text.any { it.contains("shorts", true) || it.contains("shorts player", true) }
                if ((isShort || channelIdentity != null) && !channelAllowed) return "This YouTube content isn't on your study list."
            }
        }

        if (packageName == CHROME && prefs.chromeEnabled) {
            val url = root?.findChromeAddress()?.trim().orEmpty()
            val domain = runCatching { URI(if (url.contains("://")) url else "https://$url").host?.lowercase(Locale.ROOT)?.removePrefix("www.") }.getOrNull()
            if (!domain.isNullOrBlank()) {
                val denied = prefs.blockedDomains.any { domainMatches(domain, it) }
                val notAllowed = prefs.strictChrome && prefs.allowedDomains.none { domainMatches(domain, it) }
                if (denied || notAllowed) return "This website is outside your BitOS study list."
            } else if (prefs.strictChrome) return "BitOS can't verify this Chrome page during strict study mode."
        }
        return null
    }

    private fun extractChannelIdentity(text: List<String>): String? = text.firstOrNull { it.startsWith("@") && it.length in 2..81 }
        ?.substringBefore(' ').orEmpty().ifBlank { null }

    private fun domainMatches(domain: String, rule: String): Boolean {
        val normalized = rule.lowercase(Locale.ROOT).removePrefix("https://").removePrefix("http://").removePrefix("www.").substringBefore('/')
        return normalized.isNotBlank() && (domain == normalized || domain.endsWith(".$normalized"))
    }

    private fun AccessibilityNodeInfo.readVisibleText(): List<String> {
        val output = mutableListOf<String>()
        val queue = ArrayDeque<AccessibilityNodeInfo>()
        queue.add(this)
        var visited = 0
        while (queue.isNotEmpty() && visited++ < 450) {
            val node = queue.removeFirst()
            node.text?.toString()?.takeIf(String::isNotBlank)?.let(output::add)
            node.contentDescription?.toString()?.takeIf(String::isNotBlank)?.let(output::add)
            for (i in 0 until node.childCount) node.getChild(i)?.let(queue::addLast)
        }
        return output
    }

    private fun AccessibilityNodeInfo.findChromeAddress(): String? {
        val queue = ArrayDeque<AccessibilityNodeInfo>()
        queue.add(this)
        var visited = 0
        while (queue.isNotEmpty() && visited++ < 350) {
            val node = queue.removeFirst()
            val id = node.viewIdResourceName.orEmpty()
            if (id.endsWith("url_bar")) {
                return node.text?.toString() ?: node.contentDescription?.toString()
            }
            for (i in 0 until node.childCount) node.getChild(i)?.let(queue::addLast)
        }
        return null
    }

    private fun showBlockScreen(packageName: String, reason: String) {
        val now = System.currentTimeMillis()
        if (blockScreen != null && lastBlockPackage == packageName && lastBlockAt > now - 500) {
            blockDetail?.text = reason
            return
        }
        lastBlockPackage = packageName
        lastBlockAt = now
        blockReason = reason
        removeTimerWidget()
        if (blockScreen != null) { blockDetail?.text = reason; return }

        val panel = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(36, 36, 36, 36)
            setBackgroundColor(Color.rgb(11, 7, 20))
            isClickable = true
            isFocusable = true
            setOnTouchListener { _, _ -> true }
        }
        val eyebrow = TextView(this).apply {
            text = "BITOS  /  FOCUS GUARD"
            setTextColor(Color.rgb(205, 167, 255))
            textSize = 13f
            gravity = Gravity.CENTER
        }
        val headline = TextView(this).apply {
            text = "This is blocked."
            setTextColor(Color.WHITE)
            textSize = 32f
            gravity = Gravity.CENTER
            setPadding(0, 20, 0, 12)
        }
        val detail = TextView(this).apply {
            text = reason
            setTextColor(Color.rgb(208, 198, 219))
            textSize = 17f
            gravity = Gravity.CENTER
        }
        blockDetail = detail
        val hint = TextView(this).apply {
            text = "Press Home to leave this app and return to BitOS."
            setTextColor(Color.rgb(159, 137, 178))
            textSize = 13f
            gravity = Gravity.CENTER
            setPadding(0, 24, 0, 0)
        }
        panel.addView(eyebrow)
        panel.addView(headline)
        panel.addView(detail)
        panel.addView(hint)
        blockScreen = panel
        windowManager.addView(panel, WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT,
        ).apply { gravity = Gravity.TOP or Gravity.START })
    }

    private fun removeBlockScreen() {
        val old = blockScreen ?: return
        runCatching { windowManager.removeView(old) }
        blockScreen = null
        blockDetail = null
        lastBlockPackage = ""
    }

    private fun refreshTimerWidget() {
        if (!::windowManager.isInitialized || blockScreen != null) return
        val timer = FocusStore.currentTimer(this)
        if (timer == null) { removeTimerWidget(); return }
        if (timerWidget != null && widgetBuiltExpanded == expanded) {
            updateTimerLabels(timer)
            return
        }
        removeTimerWidget()
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(14, 14, 14, 14)
            setBackgroundColor(if (timer.isRunning) Color.rgb(92, 43, 154) else Color.rgb(150, 92, 32))
        }
        if (expanded) {
            val clockView = TextView(this).apply {
                setTextColor(Color.WHITE); textSize = 16f; gravity = Gravity.CENTER
            }
            timerClock = clockView
            row.addView(clockView)
            val statusView = TextView(this).apply {
                setTextColor(Color.WHITE); textSize = 10f; gravity = Gravity.CENTER
            }
            timerStatus = statusView
            row.addView(statusView)
            val actionButton = Button(this).apply {
                setOnClickListener {
                    val current = FocusStore.currentTimer(this@BitOSAccessibilityService)
                    if (current?.breakUntilElapsed?.let { it > android.os.SystemClock.elapsedRealtime() } == true) return@setOnClickListener
                    if (current?.isRunning == true) FocusStore.pauseTimer(this@BitOSAccessibilityService) else FocusStore.resumeTimer(this@BitOSAccessibilityService)
                    FocusAlarmScheduler.reschedule(this@BitOSAccessibilityService, FocusStore.currentTimer(this@BitOSAccessibilityService))
                    refreshTimerWidget()
                }
            }
            timerAction = actionButton
            row.addView(actionButton)
            row.addView(Button(this).apply { text = "‹"; contentDescription = "Collapse timer"; setOnClickListener { expanded = false; refreshTimerWidget() } })
        } else {
            row.addView(Button(this).apply { text = "‹"; contentDescription = "Expand focus timer"; setOnClickListener { expanded = true; refreshTimerWidget() } })
        }
        timerWidget = row
        widgetBuiltExpanded = expanded
        updateTimerLabels(timer)
        val width = if (expanded) dp(104) else dp(54)
        runCatching {
            windowManager.addView(row, WindowManager.LayoutParams(
                width,
                WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                PixelFormat.TRANSLUCENT,
            ).apply { gravity = Gravity.END or Gravity.CENTER_VERTICAL; x = 0; y = 0 })
        }.onFailure { timerWidget = null }
    }

    private fun removeTimerWidget() {
        val old = timerWidget ?: return
        runCatching { windowManager.removeView(old) }
        timerWidget = null
        timerClock = null
        timerStatus = null
        timerAction = null
        widgetBuiltExpanded = null
    }

    private fun updateTimerLabels(timer: app.bitos.mobile.data.FocusTimer) {
        val onBreak = timer.breakUntilElapsed?.let { it > android.os.SystemClock.elapsedRealtime() } == true
        val seconds = if (onBreak) (((timer.breakUntilElapsed ?: 0L) - android.os.SystemClock.elapsedRealtime()).coerceAtLeast(0) / 1000).toInt()
            else if (timer.mode.name == "COUNTDOWN") timer.remainingSeconds() else timer.elapsedSeconds()
        timerClock?.text = formatTime(seconds)
        timerStatus?.text = if (onBreak) "ON BREAK" else if (timer.isRunning) "FOCUSING" else "PAUSED"
        timerAction?.text = if (onBreak) "Break" else if (timer.isRunning) "Pause" else "Resume"
        timerAction?.isEnabled = !onBreak
        timerWidget?.setBackgroundColor(if (timer.isRunning) Color.rgb(92, 43, 154) else Color.rgb(150, 92, 32))
    }

    private fun isLauncher(packageName: String): Boolean = packageName.startsWith("com.android.launcher") ||
        packageName in setOf("com.google.android.apps.nexuslauncher", "com.sec.android.app.launcher", "com.miui.home", "com.oneplus.launcher")

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
    private fun formatTime(seconds: Int): String {
        val safe = seconds.coerceAtLeast(0)
        return "%02d:%02d:%02d".format(safe / 3600, safe % 3600 / 60, safe % 60)
    }

    override fun onInterrupt() { removeBlockScreen(); removeTimerWidget() }
    override fun onDestroy() {
        handler.removeCallbacksAndMessages(null)
        if (refreshReceiverRegistered) runCatching { unregisterReceiver(refreshReceiver) }
        removeBlockScreen()
        removeTimerWidget()
        super.onDestroy()
    }

    companion object {
        const val ACTION_REFRESH = "app.bitos.mobile.ACTION_FOCUS_REFRESH"
        private const val YOUTUBE = "com.google.android.youtube"
        private const val CHROME = "com.android.chrome"
        fun refresh(context: Context) {
            context.sendBroadcast(Intent(ACTION_REFRESH).setPackage(context.packageName))
        }
    }
}
