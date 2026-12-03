package app.bitos.mobile

import android.app.TimePickerDialog
import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.*
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.lifecycleScope
import app.bitos.mobile.blocking.*
import app.bitos.mobile.data.*
import com.google.firebase.auth.FirebaseUser
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

private val Ink = Color(0xFF171126)
private val Panel = Color(0xFF262039)
private val Purple = Color(0xFFB99AFF)
private val Mint = Color(0xFF9DE6C5)
private val Muted = Color(0xFFB9B2C9)

class BitOSActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { BitOSApp(this) }
    }
}

@Composable
@OptIn(ExperimentalLayoutApi::class, ExperimentalMaterial3Api::class)
private fun BitOSApp(activity: BitOSActivity) {
    val context = LocalContext.current
    var tab by remember { mutableStateOf("Home") }
    var timer by remember { mutableStateOf(FocusStore.currentTimer(context)) }
    var sessions by remember { mutableStateOf(FocusStore.recentSessions(context)) }
    var schedules by remember { mutableStateOf(FocusStore.schedules(context)) }
    var prefs by remember { mutableStateOf(BlockPreferences.load(context)) }
    var user by remember { mutableStateOf(FirebaseServices.auth(context)?.currentUser) }
    var message by remember { mutableStateOf("") }
    var showCompletion by remember { mutableStateOf(false) }
    var admin by remember { mutableStateOf(false) }
    var adminPage by remember { mutableStateOf(false) }
    var groupItems by remember { mutableStateOf<List<FocusGroup>>(emptyList()) }
    var publicItems by remember { mutableStateOf<List<FocusGroup>>(emptyList()) }
    var selectedGroup by remember { mutableStateOf<FocusGroup?>(null) }
    var groupMembers by remember { mutableStateOf<List<GroupMember>>(emptyList()) }
    var weekly by remember { mutableStateOf<List<WeeklyMember>>(emptyList()) }
    var reactions by remember { mutableStateOf<List<GroupReaction>>(emptyList()) }
    var groupError by remember { mutableStateOf("") }

    fun refresh() {
        timer = FocusStore.currentTimer(context)
        sessions = FocusStore.recentSessions(context)
        schedules = FocusStore.schedules(context)
        prefs = BlockPreferences.load(context)
        BitOSAccessibilityService.refresh(context)
    }
    LaunchedEffect(Unit) {
        while (true) { refresh(); kotlinx.coroutines.delay(1000) }
    }
    LaunchedEffect(timer?.startedElapsed, timer?.mode, timer?.remainingSeconds()) {
        if (timer?.mode == FocusMode.COUNTDOWN && timer.remainingSeconds() == 0) showCompletion = true
    }
    LaunchedEffect(user?.uid) {
        admin = if (user != null) runCatching { FirebaseServices.refreshAdminClaim(context) }.getOrDefault(false) else false
    }
    LaunchedEffect(user?.uid, selectedGroup?.id) {
        val account = user
        val db = FirebaseServices.db(context)
        if (account == null || db == null) return@LaunchedEffect
        val groupListener = GroupRepository.listenMyGroups(db, account, { groupItems = it }, { groupError = it.localizedMessage ?: "Couldn't load groups." })
        val publicListener = GroupRepository.listenPublicGroups(db, { publicItems = it }, { groupError = it.localizedMessage ?: "Couldn't load public groups." })
        val group = selectedGroup
        val membersListener = group?.let { GroupRepository.listenMembers(db, it.id, { groupMembers = it }, { groupError = it.localizedMessage ?: "Couldn't load members." }) }
        val weeklyListener = group?.let { GroupRepository.listenWeekly(db, it.id, { weekly = it }, { groupError = it.localizedMessage ?: "Couldn't load weekly totals." }) }
        val reactionListener = group?.let { GroupRepository.listenReactions(db, it.id, { reactions = it }, { groupError = it.localizedMessage ?: "Couldn't load reactions." }) }
        try { kotlinx.coroutines.awaitCancellation() } finally {
            groupListener.remove(); publicListener.remove(); membersListener?.remove(); weeklyListener?.remove(); reactionListener?.remove()
        }
    }

    MaterialTheme(colorScheme = darkColorScheme(
        primary = Purple, secondary = Mint, background = Ink, surface = Panel,
        onPrimary = Ink, onBackground = Color.White, onSurface = Color.White,
    ), shapes = Shapes(
        extraSmall = RoundedCornerShape(3.dp), small = RoundedCornerShape(4.dp),
        medium = RoundedCornerShape(6.dp), large = RoundedCornerShape(8.dp),
        extraLarge = RoundedCornerShape(10.dp),
    )) {
        Surface(Modifier.fillMaxSize(), color = Ink) {
            Column(Modifier.fillMaxSize().statusBarsPadding()) {
                if (!adminPage) Row(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text("BITOS", color = Purple, fontSize = 15.sp, fontWeight = FontWeight.Black, letterSpacing = 2.sp, fontFamily = FontFamily.Monospace)
                        Text(tab, fontSize = 23.sp, fontWeight = FontWeight.Bold)
                    }
                    Text("●", color = if (timer?.isRunning == true) Mint else Muted, fontSize = 14.sp)
                }
                if (adminPage) {
                    Column(Modifier.fillMaxSize().clickable { adminPage = false }, verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
                        Text("Coming Soon", fontSize = 28.sp, fontWeight = FontWeight.Bold)
                    }
                } else {
                    Box(Modifier.weight(1f).fillMaxWidth()) {
                        when (tab) {
                            "Home" -> HomeScreen(timer, sessions, schedules, onFocus = { tab = "Focus" }, onSchedule = { tab = "Focus" })
                            "Focus" -> FocusScreen(activity, timer, schedules, sessions,
                                onRefresh = ::refresh, onComplete = { showCompletion = true }, onMessage = { message = it })
                            "Groups" -> GroupsScreen(activity, user, groupItems, publicItems, selectedGroup,
                                groupMembers, weekly, reactions, groupError,
                                onSelect = { selectedGroup = it }, onSignIn = { FirebaseServices.signInWithGoogle(activity) { result ->
                                    result.onSuccess { user = it; message = "Signed in as ${it.displayName ?: "BitOS member"}" }
                                        .onFailure { message = it.localizedMessage ?: "Google sign-in failed." }
                                } }, onMessage = { message = it })
                            "Block" -> BlockScreen(activity, prefs, schedules, onSave = { prefs = it; BlockPreferences.save(context, it); refresh() }, onMessage = { message = it })
                            else -> ProfileScreen(user, admin, onSignIn = {
                                FirebaseServices.signInWithGoogle(activity) { result -> result.onSuccess { user = it; activity.lifecycleScope.launch { admin = runCatching { FirebaseServices.refreshAdminClaim(context) }.getOrDefault(false) } }
                                    .onFailure { message = it.localizedMessage ?: "Google sign-in failed." } }
                            }, onSignOut = { FirebaseServices.signOut(activity) { user = null; admin = false } }, onAdmin = { adminPage = true })
                        }
                    }
                    NavigationBar(containerColor = Panel) {
                        listOf("Home", "Focus", "Groups", "Block", "Profile").forEach { name ->
                            NavigationBarItem(selected = tab == name, onClick = { tab = name },
                                icon = { Text(when (name) { "Home" -> "⌂"; "Focus" -> "◷"; "Groups" -> "◎"; "Block" -> "▣"; else -> "◉" }, fontSize = 20.sp) },
                                label = { Text(name, fontSize = 10.sp) }, colors = NavigationBarItemDefaults.colors(selectedIconColor = Purple, selectedTextColor = Purple, indicatorColor = Color(0xFF3A3053)))
                        }
                    }
                }
            }
        }
        if (showCompletion) CompletionDialog(
            tags = FocusStore.tags(context), onDismiss = { showCompletion = false }, onSave = { name, tag, note ->
            val session = FocusStore.saveEndedSession(context, tag, note, name)
            val account = FirebaseServices.auth(context)?.currentUser
            val db = FirebaseServices.db(context)
            if (session != null && account != null && db != null) activity.lifecycleScope.launch {
                runCatching {
                    db.collection("users").document(account.uid).collection("focusSessions").document(session.id).set(mapOf(
                        "name" to session.name, "startAt" to session.startAt, "endAt" to session.endAt,
                        "focusedSeconds" to session.focusedSeconds, "mode" to session.mode.name.lowercase(Locale.ROOT),
                        "tag" to session.tag, "note" to session.note, "scheduleId" to session.scheduleId,
                        "completed" to session.completed, "breaksTaken" to session.breaksTaken,
                        "createdAt" to com.google.firebase.firestore.FieldValue.serverTimestamp(),
                    )).await()
                }.onFailure { message = "Saved on this device. Cloud sync failed: ${it.localizedMessage ?: "try again later"}" }
            }
            showCompletion = false; refresh(); tab = "Home"
            })
        if (message.isNotBlank()) AlertDialog(onDismissRequest = { message = "" }, title = { Text("BitOS") }, text = { Text(message) }, confirmButton = { TextButton(onClick = { message = "" }) { Text("OK") } })
    }
}

@Composable private fun HomeScreen(timer: FocusTimer?, sessions: List<FocusSession>, schedules: List<FocusSchedule>, onFocus: () -> Unit, onSchedule: () -> Unit) {
    LazyColumn(contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item { CardPanel {
            Text(greeting(), color = Muted); Spacer(Modifier.height(8.dp))
            Text(if (timer?.isRunning == true) "Stay with it." else "Make room to focus.", fontSize = 26.sp, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(16.dp)); Button(onClick = onFocus, modifier = Modifier.fillMaxWidth()) { Text(if (timer == null) "Start a focus session" else "Return to focus") }
        } }
        item { Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            StatCard("TODAY", duration(FocusStore.totalFocusedToday(LocalContext.current)), Modifier.weight(1f))
            StatCard("PLANS", schedules.count { it.enabled }.toString(), Modifier.weight(1f))
        } }
        item { SectionTitle("Your rhythm", "Schedules") { onSchedule() } }
        if (schedules.isEmpty()) item { CardPanel { Text("No schedules yet", fontWeight = FontWeight.SemiBold); Text("Set a study window and choose which apps to block.", color = Muted); TextButton(onClick = onSchedule) { Text("Create a schedule") } } }
        else items(schedules.take(3)) { s -> CardPanel { Row(verticalAlignment = Alignment.CenterVertically) { Column(Modifier.weight(1f)) { Text(s.name, fontWeight = FontWeight.Bold); Text("${clock(s.startMinute)} – ${clock(s.endMinute)} · ${if (s.enabled) "Enabled" else "Paused"}", color = Muted) }; Text(if (s.enabled) "ON" else "OFF", color = if (s.enabled) Mint else Muted) } } }
        item { SectionTitle("Recent sessions", "") {} }
        if (sessions.isEmpty()) item { CardPanel { Text("Your first session starts here.", color = Muted) } }
        else items(sessions.take(5)) { session -> CardPanel { Row { Column(Modifier.weight(1f)) { Text(session.name, fontWeight = FontWeight.Bold); Text("${session.tag} · ${dateTime(session.endAt)}", color = Muted, fontSize = 12.sp) }; Text(duration(session.focusedSeconds), color = Mint, fontWeight = FontWeight.Bold) } } }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable private fun FocusScreen(activity: BitOSActivity, timer: FocusTimer?, schedules: List<FocusSchedule>, sessions: List<FocusSession>, onRefresh: () -> Unit, onComplete: () -> Unit, onMessage: (String) -> Unit) {
    val context = LocalContext.current
    val notificationPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted -> onMessage(if (granted) "Focus completion alerts are enabled." else "Notifications are off. You can still use focus and blocking; Android won't show completion alerts.") }
    var mode by remember { mutableStateOf(FocusMode.COUNTDOWN) }
    var minutes by remember { mutableStateOf("25") }
    var label by remember { mutableStateOf("") }
    var selectedSchedule by remember { mutableStateOf("") }
    LazyColumn(contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item { CardPanel {
            Text("FOCUS TIMER", color = Purple, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.5.sp)
            Spacer(Modifier.height(14.dp))
            if (timer == null) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(selected = mode == FocusMode.COUNTDOWN, onClick = { mode = FocusMode.COUNTDOWN }, label = { Text("Countdown") })
                    FilterChip(selected = mode == FocusMode.STOPWATCH, onClick = { mode = FocusMode.STOPWATCH }, label = { Text("Stopwatch") })
                }
                if (mode == FocusMode.COUNTDOWN) OutlinedTextField(minutes, { minutes = it.filter(Char::isDigit).take(3) }, label = { Text("Minutes (1–600)") }, singleLine = true)
                OutlinedTextField(label, { label = it.take(48) }, label = { Text("What are you working on?") }, singleLine = true)
                if (schedules.isNotEmpty()) {
                    var expanded by remember { mutableStateOf(false) }
                    Box {
                        val selectedName = schedules.firstOrNull { it.id == selectedSchedule }?.name ?: "No schedule"
                        OutlinedButton(onClick = { expanded = true }, modifier = Modifier.fillMaxWidth()) { Text("Schedule · $selectedName") }
                        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
                            DropdownMenuItem(text = { Text("No schedule") }, onClick = { selectedSchedule = ""; expanded = false })
                            schedules.forEach { s -> DropdownMenuItem(text = { Text(s.name) }, onClick = { selectedSchedule = s.id; expanded = false }) }
                        }
                    }
                }
                Button(onClick = {
                    val mins = minutes.toIntOrNull() ?: 25
                    if (mode == FocusMode.COUNTDOWN && mins !in 1..600) { onMessage("Choose between 1 and 600 minutes."); return@Button }
                    FocusStore.startTimer(context, mode, mins, label, selectedSchedule.ifBlank { FocusStore.activeSchedule(context)?.id })
                    FocusAlarmScheduler.reschedule(context, FocusStore.currentTimer(context)); BitOSAccessibilityService.refresh(context); onRefresh()
                }, modifier = Modifier.fillMaxWidth()) { Text("Start focusing") }
            } else {
                val shown = if (timer.mode == FocusMode.COUNTDOWN) timer.remainingSeconds() else timer.elapsedSeconds()
                val onBreak = timer.breakUntilElapsed?.let { it > android.os.SystemClock.elapsedRealtime() } == true
                val breakRemaining = timer.breakUntilElapsed?.let { ((it - android.os.SystemClock.elapsedRealtime()).coerceAtLeast(0) / 1000).toInt() } ?: 0
                Text(if (onBreak) formatDuration(breakRemaining) else formatDuration(shown), fontSize = 42.sp, fontWeight = FontWeight.Black, color = if (timer.isRunning) Mint else Purple)
                Text(timer.label, color = Muted); Spacer(Modifier.height(12.dp))
                if (onBreak) Text("On break · focused time is paused", color = Muted, fontSize = 12.sp)
                if (timer.mode == FocusMode.COUNTDOWN) LinearProgressIndicator(progress = { (1f - timer.remainingSeconds().toFloat() / timer.durationSeconds.coerceAtLeast(1)).coerceIn(0f, 1f) }, modifier = Modifier.fillMaxWidth())
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    Button(enabled = !onBreak, onClick = { if (timer.isRunning) FocusStore.pauseTimer(context) else FocusStore.resumeTimer(context); FocusAlarmScheduler.reschedule(context, FocusStore.currentTimer(context)); BitOSAccessibilityService.refresh(context); onRefresh() }, modifier = Modifier.weight(1f)) { Text(if (onBreak) "Break" else if (timer.isRunning) "Pause" else "Resume") }
                    OutlinedButton(onClick = onComplete, modifier = Modifier.weight(1f)) { Text("End session") }
                }
                val breakLimit = schedules.firstOrNull { it.id == timer.scheduleId }?.breaks ?: 0
                if (timer.isRunning && timer.breaksTaken < breakLimit) OutlinedButton(onClick = {
                    FocusStore.takeBreak(context); FocusAlarmScheduler.reschedule(context, FocusStore.currentTimer(context)); BitOSAccessibilityService.refresh(context); onRefresh()
                }, modifier = Modifier.fillMaxWidth()) { Text("Take a break · ${timer.breaksTaken}/${breakLimit}") }
                Text("The side timer appears while focus is running.", color = Muted, fontSize = 12.sp)
            }
        } }
        item { SectionTitle("Schedules", "Add") {} }
        item {
            CardPanel {
                Text("Android permissions", fontWeight = FontWeight.Bold)
                Text("Exact alarms help countdowns finish on time. If that access is unavailable, Android uses an inexact alarm. Notifications show when a countdown finishes.", color = Muted, fontSize = 12.sp)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = { FocusAlarmScheduler.requestExactAlarmPermission(activity) }, modifier = Modifier.weight(1f)) { Text("Exact alarm access") }
                    OutlinedButton(onClick = {
                        if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
                            notificationPermission.launch(Manifest.permission.POST_NOTIFICATIONS)
                        else onMessage("Notifications are already enabled.")
                    }, modifier = Modifier.weight(1f)) { Text("Notifications") }
                }
            }
        }
        item { ScheduleManager(schedules, onChanged = { FocusScheduleScheduler.reschedule(context); onRefresh() }, onMessage = onMessage) }
        item { SectionTitle("History", "") {} }
        if (sessions.isEmpty()) item { CardPanel { Text("Saved sessions will appear here.", color = Muted) } }
        else items(sessions.take(20)) { s -> CardPanel { Row(verticalAlignment = Alignment.CenterVertically) { Column(Modifier.weight(1f)) { Text(s.name, fontWeight = FontWeight.Bold); Text("${s.tag} · ${s.mode.name.lowercase().replaceFirstChar(Char::uppercase)}", color = Muted) }; Text(duration(s.focusedSeconds), color = Mint) } } }
    }
}

@Composable private fun ScheduleManager(schedules: List<FocusSchedule>, onChanged: () -> Unit, onMessage: (String) -> Unit) {
    val context = LocalContext.current
    var editing by remember { mutableStateOf<FocusSchedule?>(null) }
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Button(onClick = { editing = FocusSchedule(name = listOf("Morning", "Afternoon", "Evening", "Night").firstOrNull { n -> schedules.none { it.name == n } } ?: "Study") }, modifier = Modifier.fillMaxWidth()) { Text("＋  New schedule") }
        schedules.forEach { schedule -> CardPanel {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f).clickable { editing = schedule }) { Text(schedule.name, fontWeight = FontWeight.Bold); Text("${clock(schedule.startMinute)} – ${clock(schedule.endMinute)} · ${schedule.days.size} days", color = Muted, fontSize = 12.sp) }
                Switch(schedule.enabled, onCheckedChange = { FocusStore.saveSchedule(context, schedule.copy(enabled = it)); onChanged() })
            }
            Row { TextButton(onClick = { editing = schedule }) { Text("Edit") }; TextButton(onClick = { FocusStore.saveSchedule(context, schedule.copy(id = java.util.UUID.randomUUID().toString(), name = "${schedule.name} copy")); onChanged() }) { Text("Duplicate") }; TextButton(onClick = { FocusStore.deleteSchedule(context, schedule.id); onChanged() }) { Text("Delete", color = Color(0xFFFFA79C)) } }
        } }
    }
    editing?.let { current -> ScheduleDialog(current, onDismiss = { editing = null }, onSave = { FocusStore.saveSchedule(context, it); editing = null; onChanged() }, onMessage = onMessage) }
}

@Composable private fun ScheduleDialog(initial: FocusSchedule, onDismiss: () -> Unit, onSave: (FocusSchedule) -> Unit, onMessage: (String) -> Unit) {
    val context = LocalContext.current
    var name by remember { mutableStateOf(initial.name) }
    var start by remember { mutableIntStateOf(initial.startMinute) }
    var end by remember { mutableIntStateOf(initial.endMinute) }
    var days by remember { mutableStateOf(initial.days) }
    var breaks by remember { mutableStateOf(initial.breaks.toString()) }
    var breakMinutes by remember { mutableStateOf(initial.breakMinutes.toString()) }
    var autoResume by remember { mutableStateOf(initial.resumeAfterBreak) }
    var enabled by remember { mutableStateOf(initial.enabled) }
    var selectedApps by remember { mutableStateOf(initial.blockedPackages) }
    val installed = remember { BlockPreferences.launchableApps(context) }
    AlertDialog(onDismissRequest = onDismiss, title = { Text("Study schedule") }, text = {
        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.heightIn(max = 540.dp)) {
            item { OutlinedTextField(name, { name = it.take(32) }, label = { Text("Name") }, singleLine = true) }
            item { Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(onClick = { pickTime(context, start) { start = it } }, modifier = Modifier.weight(1f)) { Text("Start ${clock(start)}") }
                OutlinedButton(onClick = { pickTime(context, end) { end = it } }, modifier = Modifier.weight(1f)) { Text("End ${clock(end)}") }
            } }
            item { Text("Days", color = Muted) }
            item { Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) { listOf("M", "T", "W", "T", "F", "S", "S").forEachIndexed { i, day -> FilterChip(days.contains(i + 1), { days = if (i + 1 in days) days - (i + 1) else days + (i + 1) }, label = { Text(day) }) } } }
            item { OutlinedTextField(breaks, { breaks = it.filter(Char::isDigit).take(2) }, label = { Text("Breaks per schedule") }, singleLine = true) }
            item { OutlinedTextField(breakMinutes, { breakMinutes = it.filter(Char::isDigit).take(2) }, label = { Text("Minutes per break") }, singleLine = true) }
            item { Row(verticalAlignment = Alignment.CenterVertically) { Text("Auto resume after break", Modifier.weight(1f)); Switch(autoResume, { autoResume = it }) } }
            item { Row(verticalAlignment = Alignment.CenterVertically) { Text("Schedule enabled", Modifier.weight(1f)); Switch(enabled, { enabled = it }) } }
            item { Text("Apps blocked during this schedule", color = Muted) }
            items(installed) { app -> Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) { Text(app.label, Modifier.weight(1f)); Checkbox(app.packageName in selectedApps, { selectedApps = if (it) selectedApps + app.packageName else selectedApps - app.packageName }) } }
        }
    }, confirmButton = { TextButton(onClick = {
        if (name.isBlank() || days.isEmpty()) { onMessage("Add a name and choose at least one day."); return@TextButton }
        if (start == end) { onMessage("Choose different start and end times."); return@TextButton }
        onSave(initial.copy(name = name.trim(), startMinute = start, endMinute = end, days = days, breaks = breaks.toIntOrNull()?.coerceIn(0, 20) ?: 0, breakMinutes = breakMinutes.toIntOrNull()?.coerceIn(1, 60) ?: 5, resumeAfterBreak = autoResume, enabled = enabled, blockedPackages = selectedApps))
    }) { Text("Save") } }, dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } })
}

private fun pickTime(context: android.content.Context, minute: Int, done: (Int) -> Unit) {
    TimePickerDialog(context, { _, hour, min -> done(hour * 60 + min) }, minute / 60, minute % 60, false).show()
}

@Composable private fun CompletionDialog(tags: List<String>, onDismiss: () -> Unit, onSave: (String, String, String) -> Unit) {
    var selected by remember { mutableStateOf(tags.firstOrNull() ?: "Study") }
    var custom by remember { mutableStateOf("") }
    var note by remember { mutableStateOf("") }
    var name by remember { mutableStateOf(suggestedSessionName()) }
    AlertDialog(onDismissRequest = onDismiss, title = { Text("Session complete") }, text = {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(name, { name = it.take(48) }, label = { Text("Session name") })
            Text("Choose a focus tag", color = Muted)
            tags.chunked(3).forEach { row -> Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) { row.forEach { FilterChip(selected == it, { selected = it }, label = { Text(it) }) } } }
            OutlinedTextField(custom, { custom = it.take(24) }, label = { Text("New tag (optional)") }, singleLine = true)
            OutlinedTextField(note, { note = it.take(500) }, label = { Text("Notes (optional)") }, minLines = 2)
        }
    }, confirmButton = { TextButton(onClick = { val tag = custom.trim().ifBlank { selected }; if (custom.isNotBlank()) FocusStore.addTag(LocalContext.current, custom); onSave(name, tag, note.trim()) }) { Text("Save session") } }, dismissButton = { TextButton(onClick = onDismiss) { Text("Keep editing") } })
}

@Composable private fun BlockScreen(activity: BitOSActivity, prefs: StudyPreferences, schedules: List<FocusSchedule>, onSave: (StudyPreferences) -> Unit, onMessage: (String) -> Unit) {
    val context = LocalContext.current
    val installed = remember { BlockPreferences.launchableApps(context) }
    var channel by remember { mutableStateOf("") }
    var domain by remember { mutableStateOf("") }
    LazyColumn(contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item { CardPanel {
            Text("Focus Guard", fontWeight = FontWeight.Bold, fontSize = 20.sp)
            Text("BitOS checks the foreground app only while focus or an enabled schedule is active. Blocking happens on-device.", color = Muted)
            Button(onClick = { BlockPreferences.openAccessibilitySettings(context) }, modifier = Modifier.fillMaxWidth()) { Text(if (BlockPreferences.accessibilityEnabled(context)) "Accessibility service enabled" else "Set up Accessibility access") }
            Text("Accessibility access is required to detect the open app and show the blocking screen. BitOS does not upload the screen text it reads.", color = Muted, fontSize = 12.sp)
        } }
        item { CardPanel { Text("Apps to block during manual focus", fontWeight = FontWeight.Bold); Text("Essential Android system and phone apps are excluded.", color = Muted, fontSize = 12.sp) } }
        items(installed) { app -> Row(Modifier.fillMaxWidth().background(Panel, RoundedCornerShape(12.dp)).padding(horizontal = 14.dp, vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) { Text(app.label, Modifier.weight(1f)); Checkbox(app.packageName in prefs.blockedPackages, { checked -> onSave(prefs.copy(blockedPackages = if (checked) prefs.blockedPackages + app.packageName else prefs.blockedPackages - app.packageName)) }) } }
        item { CardPanel {
            Text("YouTube Study Mode", fontWeight = FontWeight.Bold)
            Text("Channel detection uses supported accessibility labels. YouTube can change its interface; playlist context is left accessible, and unknown channel identity is treated as not allowed for Shorts.", color = Muted, fontSize = 12.sp)
            Row(verticalAlignment = Alignment.CenterVertically) { Text("Enable while focused", Modifier.weight(1f)); Switch(prefs.youtubeEnabled, { onSave(prefs.copy(youtubeEnabled = it)) }) }
            Row { OutlinedTextField(channel, { channel = it }, Modifier.weight(1f), label = { Text("Educational channel @handle") }); TextButton(onClick = { if (channel.isBlank()) onMessage("Enter a channel handle first.") else { onSave(prefs.copy(youtubeChannels = (prefs.youtubeChannels + channel.removePrefix("@").trim()).distinct())); channel = "" } }) { Text("Add") } }
            prefs.youtubeChannels.forEach { item -> Row(verticalAlignment = Alignment.CenterVertically) { Text("@$item", Modifier.weight(1f), color = Muted); TextButton(onClick = { onSave(prefs.copy(youtubeChannels = prefs.youtubeChannels - item)) }) { Text("Remove") } } }
        } }
        item { CardPanel {
            Text("Chrome Study Mode", fontWeight = FontWeight.Bold)
            Text("This reads Chrome's visible address field. It does not inspect page contents or other browsers.", color = Muted, fontSize = 12.sp)
            Row(verticalAlignment = Alignment.CenterVertically) { Text("Enable while focused", Modifier.weight(1f)); Switch(prefs.chromeEnabled, { onSave(prefs.copy(chromeEnabled = it)) }) }
            Row(verticalAlignment = Alignment.CenterVertically) { Text("Strict: allow listed websites only", Modifier.weight(1f)); Switch(prefs.strictChrome, { onSave(prefs.copy(strictChrome = it)) }) }
            OutlinedTextField(domain, { domain = it }, label = { Text("Website domain") }, singleLine = true)
            Row { TextButton(onClick = { if (domain.isNotBlank()) { onSave(prefs.copy(allowedDomains = (prefs.allowedDomains + domain.trim()).distinct())); domain = "" } }) { Text("＋ Allow") }; TextButton(onClick = { if (domain.isNotBlank()) { onSave(prefs.copy(blockedDomains = (prefs.blockedDomains + domain.trim()).distinct())); domain = "" } }) { Text("＋ Block") } }
            prefs.allowedDomains.forEach { Text("Allowed · $it", color = Mint, modifier = Modifier.clickable { onSave(prefs.copy(allowedDomains = prefs.allowedDomains - it)) }) }
            prefs.blockedDomains.forEach { Text("Blocked · $it", color = Color(0xFFFFA79C), modifier = Modifier.clickable { onSave(prefs.copy(blockedDomains = prefs.blockedDomains - it)) }) }
        } }
        if (schedules.isNotEmpty()) item { Text("App lists can also be assigned to individual schedules from Focus → Schedules.", color = Muted, fontSize = 12.sp) }
    }
}

@Composable private fun GroupsScreen(activity: BitOSActivity, user: FirebaseUser?, groups: List<FocusGroup>, public: List<FocusGroup>, selected: FocusGroup?, members: List<GroupMember>, weekly: List<WeeklyMember>, reactions: List<GroupReaction>, error: String, onSelect: (FocusGroup?) -> Unit, onSignIn: () -> Unit, onMessage: (String) -> Unit) {
    val context = LocalContext.current
    var createDialog by remember { mutableStateOf(false) }
    var invite by remember { mutableStateOf("") }
    var search by remember { mutableStateOf("") }
    LazyColumn(contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        if (user == null) {
            item { CardPanel { Text("Focus together", fontSize = 24.sp, fontWeight = FontWeight.Bold); Text("Sign in with Google to create or join real BitOS focus groups.", color = Muted); Button(onClick = onSignIn, modifier = Modifier.fillMaxWidth()) { Text("Continue with Google") } } }
            return@LazyColumn
        }
        if (selected != null) {
            item { TextButton(onClick = { onSelect(null) }) { Text("‹ All groups") } }
            item { CardPanel {
                Text(selected.name, fontSize = 24.sp, fontWeight = FontWeight.Bold)
                Text(selected.description.ifBlank { "Focus group" }, color = Muted)
                Text("${members.size} members · Invite code ${selected.inviteCode ?: "shared privately"}", color = Purple)
                if (selected.inviteCode != null) OutlinedButton(onClick = {
                    val share = android.content.Intent(android.content.Intent.ACTION_SEND).setType("text/plain")
                        .putExtra(android.content.Intent.EXTRA_TEXT, "Join my BitOS focus group ${selected.name} with invite code ${selected.inviteCode}.")
                    context.startActivity(android.content.Intent.createChooser(share, "Share BitOS invite"))
                }, modifier = Modifier.fillMaxWidth()) { Text("Share invite") }
            } }
            item { CardPanel { Text("This week", fontWeight = FontWeight.Bold); Text("${duration(weekly.sumOf { it.focusedSeconds })} group focus time", color = Muted) } }
            item { Text("Weekly leaderboard", fontSize = 18.sp, fontWeight = FontWeight.Bold) }
            if (weekly.isEmpty()) item { CardPanel { Text("No completed focus time this week yet.", color = Muted) } }
            items(weekly) { rank ->
                val member = members.firstOrNull { it.uid == rank.uid }
                CardPanel { Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("#${weekly.indexOf(rank) + 1}", color = Purple, fontWeight = FontWeight.Bold, modifier = Modifier.width(34.dp))
                    InitialAvatar(member?.name ?: "BitOS member")
                    Spacer(Modifier.width(10.dp))
                    Column(Modifier.weight(1f)) { Text(member?.name ?: "BitOS member", fontWeight = FontWeight.Bold); Text("${rank.sessions} sessions · avg ${duration(rank.averageSeconds)}", color = Muted, fontSize = 12.sp) }
                    Text(duration(rank.focusedSeconds), color = Mint)
                } }
            }
            item { Text("Members", fontSize = 18.sp, fontWeight = FontWeight.Bold) }
            items(members) { member -> CardPanel { Row(verticalAlignment = Alignment.CenterVertically) { InitialAvatar(member.name); Spacer(Modifier.width(10.dp)); Column(Modifier.weight(1f)) { Text(member.name, fontWeight = FontWeight.SemiBold); Text(member.role, color = Muted, fontSize = 12.sp) }; if (member.uid == user.uid) Text("You", color = Purple) else if (selected.ownerId == user.uid) TextButton(onClick = { activity.lifecycleScope.launch { runCatching { GroupRepository.removeMember(FirebaseServices.db(context)!!, selected.id, member.uid) }.onFailure { onMessage(it.localizedMessage ?: "Couldn't remove member.") } } }) { Text("Remove") } } } }
            item { Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) { listOf("👏", "💯", "😲", "🔥").forEach { emoji -> OutlinedButton(onClick = { activity.lifecycleScope.launch { runCatching { GroupRepository.react(FirebaseServices.db(context)!!, user, selected.id, emoji) }.onFailure { onMessage(it.localizedMessage ?: "Couldn't send reaction.") } } }) { Text(emoji) } } } }
            items(reactions.take(8)) { Text("${it.emoji}  ${it.name} cheered", color = Muted, fontSize = 13.sp) }
            item { TextButton(onClick = { activity.lifecycleScope.launch { runCatching { GroupRepository.leave(FirebaseServices.db(context)!!, user, selected); onSelect(null) }.onFailure { onMessage(it.localizedMessage ?: "Couldn't leave this group.") } } }) { Text("Leave group") } }
            return@LazyColumn
        }
        item { Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) { Button(onClick = { createDialog = true }, modifier = Modifier.weight(1f)) { Text("＋ Create group") }; OutlinedButton(onClick = { if (invite.isBlank()) onMessage("Enter an invite code first.") else activity.lifecycleScope.launch { runCatching { GroupRepository.joinInvite(FirebaseServices.db(context)!!, user, invite); invite = "" }.onFailure { onMessage(it.localizedMessage ?: "Invite could not be accepted.") } } }) { Text("Join invite") } } }
        item { OutlinedTextField(invite, { invite = it.uppercase().take(12) }, Modifier.fillMaxWidth(), label = { Text("Invite code") }, singleLine = true) }
        item { Text("Your groups", fontSize = 19.sp, fontWeight = FontWeight.Bold) }
        if (groups.isEmpty()) item { CardPanel { Text("No groups yet", fontWeight = FontWeight.Bold); Text("Create a group or join one by invite.", color = Muted) } }
        items(groups) { group -> CardPanel(Modifier.clickable { onSelect(group) }) { Row(verticalAlignment = Alignment.CenterVertically) { Column(Modifier.weight(1f)) { Text(group.name, fontWeight = FontWeight.Bold); Text(if (group.visibility == "public") "Public group" else "Invite-only group", color = Muted) }; Text("→", color = Purple) } } }
        item { Text("Explore public groups", fontSize = 19.sp, fontWeight = FontWeight.Bold) }
        item { OutlinedTextField(search, { search = it }, Modifier.fillMaxWidth(), label = { Text("Search groups") }, singleLine = true) }
        if (error.isNotBlank()) item { Text(error, color = Color(0xFFFFA79C)) }
        items(public.filter { it.name.contains(search, true) }) { group -> CardPanel { Row(verticalAlignment = Alignment.CenterVertically) { Column(Modifier.weight(1f)) { Text(group.name, fontWeight = FontWeight.Bold); Text(group.description, color = Muted, fontSize = 12.sp) }; if (groups.any { it.id == group.id }) Text("Joined", color = Mint) else TextButton(onClick = { activity.lifecycleScope.launch { runCatching { GroupRepository.joinPublic(FirebaseServices.db(context)!!, user, group) }.onFailure { onMessage(it.localizedMessage ?: "Couldn't join group.") } } }) { Text("Join") } } } }
    }
    if (createDialog) CreateGroupDialog(onDismiss = { createDialog = false }, onCreate = { name, description, visibility -> activity.lifecycleScope.launch { runCatching { GroupRepository.create(FirebaseServices.db(context)!!, user, name, description, visibility); createDialog = false }.onSuccess { onMessage("Group created. Share invite code: $it") }.onFailure { onMessage(it.localizedMessage ?: "Couldn't create group.") } } })
}

@Composable private fun CreateGroupDialog(onDismiss: () -> Unit, onCreate: (String, String, String) -> Unit) {
    var name by remember { mutableStateOf("") }; var description by remember { mutableStateOf("") }; var visibility by remember { mutableStateOf("invite-only") }
    AlertDialog(onDismissRequest = onDismiss, title = { Text("Create a focus group") }, text = { Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        OutlinedTextField(name, { name = it.take(48) }, label = { Text("Group name") })
        OutlinedTextField(description, { description = it.take(240) }, label = { Text("Description") })
        Row { FilterChip(visibility == "public", { visibility = "public" }, label = { Text("Public") }); Spacer(Modifier.width(8.dp)); FilterChip(visibility == "invite-only", { visibility = "invite-only" }, label = { Text("Invite-only") }) }
    } }, confirmButton = { TextButton(onClick = { onCreate(name, description, visibility) }) { Text("Create") } }, dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } })
}

@Composable private fun ProfileScreen(user: FirebaseUser?, admin: Boolean, onSignIn: () -> Unit, onSignOut: () -> Unit, onAdmin: () -> Unit) {
    LazyColumn(contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item { CardPanel { Text("Profile", fontSize = 24.sp, fontWeight = FontWeight.Bold); if (user == null) { Text("Your sessions stay on this device until you sign in.", color = Muted); Button(onClick = onSignIn) { Text("Continue with Google") } } else { Text(user.displayName ?: "BitOS member", fontWeight = FontWeight.Bold); Text(user.email ?: "", color = Muted); TextButton(onClick = onSignOut) { Text("Sign out") } } } }
        if (admin) item { CardPanel(Modifier.clickable(onClick = onAdmin)) { Text("Admin", fontWeight = FontWeight.Bold); Text("Coming Soon", color = Muted) } }
        item { CardPanel { Text("About BitOS", fontWeight = FontWeight.Bold); Spacer(Modifier.height(8.dp)); Text("Made with <3 by BitMystic (Sai Pranav)", color = Muted, fontSize = 13.sp) } }
        item { Text("Google sign-in is the only sign-in provider. Admin access is read from the trusted Firebase custom claim.", color = Muted, fontSize = 12.sp) }
    }
}

@Composable private fun CardPanel(modifier: Modifier = Modifier, content: @Composable ColumnScope.() -> Unit) {
    val shape = RoundedCornerShape(6.dp)
    Column(modifier.fillMaxWidth().shadow(3.dp, shape).background(Panel, shape).border(1.dp, Color(0xFF574779), shape).padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp), content = content)
}
@Composable private fun InitialAvatar(name: String) {
    Box(Modifier.size(36.dp).background(Color(0xFF40345C), CircleShape), contentAlignment = Alignment.Center) {
        Text(name.trim().firstOrNull()?.uppercaseChar()?.toString() ?: "B", color = Purple, fontWeight = FontWeight.Bold)
    }
}
@Composable private fun StatCard(label: String, value: String, modifier: Modifier = Modifier) = CardPanel(modifier) { Text(label, color = Muted, fontSize = 10.sp, fontWeight = FontWeight.Bold); Text(value, color = Mint, fontSize = 22.sp, fontWeight = FontWeight.Bold) }
@Composable private fun SectionTitle(title: String, action: String, onClick: () -> Unit) { Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) { Text(title, Modifier.weight(1f), fontSize = 18.sp, fontWeight = FontWeight.Bold); if (action.isNotBlank()) TextButton(onClick = onClick) { Text(action) } } }
private fun duration(seconds: Long): String = if (seconds < 3600) "${seconds / 60}m" else "${seconds / 3600}h ${(seconds % 3600) / 60}m"
private fun duration(seconds: Int): String = duration(seconds.toLong())
private fun formatDuration(seconds: Int) = "%02d:%02d:%02d".format(seconds.coerceAtLeast(0) / 3600, seconds.coerceAtLeast(0) % 3600 / 60, seconds.coerceAtLeast(0) % 60)
private fun clock(minute: Int) = "%02d:%02d".format(minute / 60, minute % 60)
private fun dateTime(time: Long) = SimpleDateFormat("EEE · h:mm a", Locale.getDefault()).format(time)
private fun greeting() = when (Calendar.getInstance().get(Calendar.HOUR_OF_DAY)) { in 5..11 -> "Good morning"; in 12..16 -> "Good afternoon"; in 17..20 -> "Good evening"; else -> "Good night" }
private fun suggestedSessionName() = when (Calendar.getInstance().get(Calendar.HOUR_OF_DAY)) { in 5..11 -> "Morning Session"; in 12..16 -> "Afternoon Session"; in 17..20 -> "Evening Session"; else -> "Night Session" }
