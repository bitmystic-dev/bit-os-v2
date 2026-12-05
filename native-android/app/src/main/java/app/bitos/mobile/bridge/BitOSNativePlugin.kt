package app.bitos.mobile.bridge

import android.Manifest
import android.app.AlarmManager
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialException
import app.bitos.mobile.blocking.BitOSAccessibilityService
import app.bitos.mobile.blocking.BlockPreferences
import app.bitos.mobile.blocking.FocusAlarmScheduler
import app.bitos.mobile.blocking.FocusScheduleScheduler
import app.bitos.mobile.data.FocusMode
import app.bitos.mobile.data.FocusSchedule
import app.bitos.mobile.data.FocusStore
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.PermissionState
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import org.json.JSONArray
import java.util.UUID

@CapacitorPlugin(name = "BitOSNative", permissions = [Permission(alias = "notifications", strings = [Manifest.permission.POST_NOTIFICATIONS])])
class BitOSNativePlugin : Plugin() {
    @PluginMethod fun getState(call: PluginCall) {
        val appContext = context
        val timer = FocusStore.currentTimer(appContext)
        val result = JSObject()
        result.put("timer", timer?.let {
            JSObject().apply {
                put("mode", it.mode.name); put("isRunning", it.isRunning); put("elapsedSeconds", it.elapsedSeconds())
                put("remainingSeconds", it.remainingSeconds()); put("durationSeconds", it.durationSeconds); put("label", it.label)
                put("scheduleId", it.scheduleId); put("breaksTaken", it.breaksTaken); put("breakUntilElapsed", it.breakUntilElapsed)
            }
        } ?: org.json.JSONObject.NULL)
        result.put("schedules", JSArray().also { a -> FocusStore.schedules(appContext).forEach { s -> a.put(scheduleJson(s)) } })
        result.put("sessions", JSArray().also { a -> FocusStore.recentSessions(appContext).forEach { s ->
            a.put(JSObject().apply { put("id",s.id);put("name",s.name);put("startAt",s.startAt);put("endAt",s.endAt);put("focusedSeconds",s.focusedSeconds);put("mode",s.mode.name);put("tag",s.tag);put("note",s.note);put("scheduleId",s.scheduleId);put("completed",s.completed);put("breaksTaken",s.breaksTaken) })
        } })
        result.put("tags", JSArray().also { a -> FocusStore.tags(appContext).forEach { a.put(it) } })
        result.put("preferences", preferencesJson())
        result.put("accessibilityEnabled", BlockPreferences.accessibilityEnabled(appContext))
        result.put("canUseExactAlarms", FocusAlarmScheduler.canUseExactAlarms(appContext))
        call.resolve(result)
    }

    @PluginMethod fun startTimer(call: PluginCall) {
        val mode = runCatching { FocusMode.valueOf(call.getString("mode") ?: "COUNTDOWN") }.getOrNull() ?: return call.reject("Unsupported focus mode")
        FocusStore.startTimer(context, mode, call.getInt("minutes", 25) ?: 25, call.getString("label") ?: "Focus session", call.getString("scheduleId"))
        FocusAlarmScheduler.reschedule(context, FocusStore.currentTimer(context)); BitOSAccessibilityService.refresh(context); call.resolve()
    }
    @PluginMethod fun pauseTimer(call: PluginCall) { FocusStore.pauseTimer(context); updateTimer(call) }
    @PluginMethod fun resumeTimer(call: PluginCall) { FocusStore.resumeTimer(context); updateTimer(call) }
    @PluginMethod fun takeBreak(call: PluginCall) {
        val started = FocusStore.takeBreak(context); FocusAlarmScheduler.reschedule(context, FocusStore.currentTimer(context)); BitOSAccessibilityService.refresh(context)
        call.resolve(JSObject().put("started", started))
    }
    @PluginMethod fun endTimer(call: PluginCall) {
        val s = FocusStore.saveEndedSession(context, call.getString("tag") ?: "Study", call.getString("note") ?: "", call.getString("name"))
        FocusAlarmScheduler.reschedule(context, null); BitOSAccessibilityService.refresh(context)
        val out = JSObject(); out.put("session", s?.let { JSObject().apply { put("id",it.id);put("name",it.name);put("startAt",it.startAt);put("endAt",it.endAt);put("focusedSeconds",it.focusedSeconds);put("mode",it.mode.name);put("tag",it.tag);put("note",it.note);put("scheduleId",it.scheduleId);put("completed",it.completed);put("breaksTaken",it.breaksTaken) } }); call.resolve(out)
    }
    @PluginMethod fun updateSession(call: PluginCall) {
        FocusStore.updateSession(context,call.getString("id") ?: "",call.getString("name") ?: "Focus session",call.getString("tag") ?: "Study",call.getString("note") ?: "")
        call.resolve()
    }
    private fun updateTimer(call: PluginCall) { FocusAlarmScheduler.reschedule(context, FocusStore.currentTimer(context)); BitOSAccessibilityService.refresh(context); call.resolve() }

    @PluginMethod fun saveSchedule(call: PluginCall) {
        val j = call.getObject("schedule") ?: return call.reject("Missing schedule")
        val schedule = FocusSchedule(id=j.getString("id") ?: UUID.randomUUID().toString(), name=j.getString("name") ?: "Focus", startMinute=j.getInteger("startMinute") ?: 420, endMinute=j.getInteger("endMinute") ?: 660, days=j.getJSONArray("days")?.let { a -> (0 until a.length()).mapNotNull { a.optInt(it).takeIf { d -> d in 1..7 } }.toSet() } ?: emptySet(), enabled=j.getBoolean("enabled",true) ?: true, blockedPackages=j.getJSONArray("blockedPackages")?.strings() ?: emptySet(), breaks=j.getInteger("breaks") ?: 0, breakMinutes=j.getInteger("breakMinutes") ?: 5, resumeAfterBreak=j.getBoolean("resumeAfterBreak",true) ?: true)
        FocusStore.saveSchedule(context,schedule); FocusScheduleScheduler.reschedule(context); BitOSAccessibilityService.refresh(context); call.resolve()
    }
    @PluginMethod fun deleteSchedule(call: PluginCall) { FocusStore.deleteSchedule(context,call.getString("id") ?: ""); FocusScheduleScheduler.reschedule(context);BitOSAccessibilityService.refresh(context);call.resolve() }
    @PluginMethod fun addTag(call: PluginCall) { FocusStore.addTag(context,call.getString("tag") ?: "");call.resolve(JSObject().put("tags",JSArray().also { a -> FocusStore.tags(context).forEach { a.put(it) } })) }
    @PluginMethod fun listApps(call: PluginCall) { call.resolve(JSObject().put("apps",JSArray().also { a -> BlockPreferences.launchableApps(context).forEach { a.put(JSObject().put("packageName",it.packageName).put("label",it.label)) } })) }
    @PluginMethod fun savePreferences(call: PluginCall) {
        val j=call.getObject("preferences") ?: return call.reject("Missing preferences")
        BlockPreferences.save(context, app.bitos.mobile.blocking.StudyPreferences(
            blockedPackages=j.getJSONArray("blockedPackages")?.strings() ?: emptySet(), youtubeEnabled=j.getBoolean("youtubeEnabled",false) ?: false,youtubeChannels=j.getJSONArray("youtubeChannels")?.strings()?.toList() ?: emptyList(),chromeEnabled=j.getBoolean("chromeEnabled",false) ?: false,strictChrome=j.getBoolean("strictChrome",false) ?: false,allowedDomains=j.getJSONArray("allowedDomains")?.strings()?.toList() ?: emptyList(),blockedDomains=j.getJSONArray("blockedDomains")?.strings()?.toList() ?: emptyList()))
        BitOSAccessibilityService.refresh(context);call.resolve()
    }
    @PluginMethod fun openAccessibilitySettings(call: PluginCall) { BlockPreferences.openAccessibilitySettings(context);call.resolve() }
    @PluginMethod fun requestExactAlarmPermission(call: PluginCall) { if(Build.VERSION.SDK_INT>=Build.VERSION_CODES.S&&!FocusAlarmScheduler.canUseExactAlarms(context)) { val i=Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).setData(Uri.parse("package:${context.packageName}")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);activity.startActivity(i) };call.resolve() }
    @PluginMethod fun requestNotificationPermission(call: PluginCall) { if(Build.VERSION.SDK_INT<33){call.resolve();return}; if(getPermissionState("notifications")==PermissionState.GRANTED){call.resolve();return};requestPermissionForAlias("notifications",call,"notificationPermissionResult") }
    @PermissionCallback private fun notificationPermissionResult(call:PluginCall){ if(getPermissionState("notifications")==PermissionState.GRANTED)call.resolve() else call.reject("Notification permission was not granted.") }

    @PluginMethod fun googleSignIn(call: PluginCall) {
        val id=activity.resources.getIdentifier("default_web_client_id","string",activity.packageName)
        if(id==0)return call.reject("Google sign-in configuration is missing. Add an Android OAuth client and Web client to google-services.json.")
        val option=GetGoogleIdOption.Builder().setServerClientId(activity.getString(id)).setFilterByAuthorizedAccounts(false).setAutoSelectEnabled(false).build()
        val request=GetCredentialRequest.Builder().addCredentialOption(option).build()
        CoroutineScope(Dispatchers.Main).launch { try {
            val credential=CredentialManager.create(context).getCredential(activity,request).credential
            if(credential !is CustomCredential || credential.type!=GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) return@launch call.reject("Google did not return an ID token.")
            val token=GoogleIdTokenCredential.createFrom(credential.data)
            call.resolve(JSObject().put("idToken",token.idToken).put("email",token.id).put("displayName",token.displayName).put("photoUrl",token.profilePictureUri?.toString()))
        } catch(e:GetCredentialException) { call.reject(e.localizedMessage ?: "Google sign-in was cancelled or failed.") } catch(e:Exception) { call.reject(e.localizedMessage ?: "Google sign-in failed.") } }
    }
    @PluginMethod fun googleSignOut(call:PluginCall){ CoroutineScope(Dispatchers.Main).launch { runCatching { CredentialManager.create(context).clearCredentialState(ClearCredentialStateRequest()) };call.resolve() } }

    private fun preferencesJson():JSObject { val p=BlockPreferences.load(context);return JSObject().put("blockedPackages",JSArray().also{a->p.blockedPackages.forEach{a.put(it)}}).put("youtubeEnabled",p.youtubeEnabled).put("youtubeChannels",JSArray().also{a->p.youtubeChannels.forEach{a.put(it)}}).put("chromeEnabled",p.chromeEnabled).put("strictChrome",p.strictChrome).put("allowedDomains",JSArray().also{a->p.allowedDomains.forEach{a.put(it)}}).put("blockedDomains",JSArray().also{a->p.blockedDomains.forEach{a.put(it)}}) }
    private fun scheduleJson(s:FocusSchedule)=JSObject().put("id",s.id).put("name",s.name).put("startMinute",s.startMinute).put("endMinute",s.endMinute).put("days",JSArray().also{a->s.days.forEach{a.put(it)}}).put("enabled",s.enabled).put("blockedPackages",JSArray().also{a->s.blockedPackages.forEach{a.put(it)}}).put("breaks",s.breaks).put("breakMinutes",s.breakMinutes).put("resumeAfterBreak",s.resumeAfterBreak)
    private fun JSONArray.strings(): Set<String> = (0 until length()).mapNotNull { optString(it).takeIf(String::isNotBlank) }.toSet()
}
