package app.bitos.mobile.blocking

import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.provider.Settings
import org.json.JSONArray
import org.json.JSONObject

data class StudyPreferences(
    val blockedPackages: Set<String> = emptySet(),
    val youtubeEnabled: Boolean = false,
    val youtubeChannels: List<String> = emptyList(),
    val chromeEnabled: Boolean = false,
    val strictChrome: Boolean = false,
    val allowedDomains: List<String> = emptyList(),
    val blockedDomains: List<String> = emptyList(),
)

object BlockPreferences {
    private const val PREFS = "bitos_native_v1"
    private const val KEY = "study_preferences"
    private val neverBlock = setOf(
        "app.bitos.mobile", "com.android.systemui", "com.android.phone",
        "com.android.server.telecom", "com.google.android.dialer", "com.android.emergency",
    )

    fun load(context: Context): StudyPreferences = runCatching {
        val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null) ?: return StudyPreferences()
        val json = JSONObject(raw)
        StudyPreferences(
            blockedPackages = readStrings(json.optJSONArray("apps")),
            youtubeEnabled = json.optBoolean("youtubeEnabled"),
            youtubeChannels = readStrings(json.optJSONArray("youtubeChannels")).toList(),
            chromeEnabled = json.optBoolean("chromeEnabled"),
            strictChrome = json.optBoolean("strictChrome"),
            allowedDomains = readStrings(json.optJSONArray("allowedDomains")).toList(),
            blockedDomains = readStrings(json.optJSONArray("blockedDomains")).toList(),
        )
    }.getOrDefault(StudyPreferences())

    fun save(context: Context, value: StudyPreferences) {
        val json = JSONObject()
            .put("apps", JSONArray(value.blockedPackages.filterNot(::isEssential)))
            .put("youtubeEnabled", value.youtubeEnabled)
            .put("youtubeChannels", JSONArray(value.youtubeChannels.map(::normalizeChannel).filter(String::isNotBlank).distinct()))
            .put("chromeEnabled", value.chromeEnabled)
            .put("strictChrome", value.strictChrome)
            .put("allowedDomains", JSONArray(value.allowedDomains.map(::normalizeDomain).filter(String::isNotBlank).distinct()))
            .put("blockedDomains", JSONArray(value.blockedDomains.map(::normalizeDomain).filter(String::isNotBlank).distinct()))
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, json.toString()).apply()
    }

    fun isEssential(packageName: String): Boolean = packageName in neverBlock ||
        packageName.startsWith("com.android.systemui") || packageName.startsWith("com.android.providers")

    fun accessibilityEnabled(context: Context): Boolean {
        val enabled = Settings.Secure.getString(context.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES).orEmpty()
        return enabled.split(':').any { it.equals("${context.packageName}/.blocking.BitOSAccessibilityService", ignoreCase = true) ||
            it.equals("${context.packageName}/app.bitos.mobile.blocking.BitOSAccessibilityService", ignoreCase = true) }
    }

    fun openAccessibilitySettings(context: Context) {
        context.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    fun launchableApps(context: Context): List<InstalledApp> {
        val pm = context.packageManager
        val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        @Suppress("DEPRECATION")
        val results = pm.queryIntentActivities(intent, PackageManager.MATCH_ALL)
        return results.mapNotNull { resolve ->
            val packageName = resolve.activityInfo?.packageName ?: return@mapNotNull null
            if (packageName == context.packageName || isEssential(packageName)) return@mapNotNull null
            val info = runCatching { pm.getApplicationInfo(packageName, 0) }.getOrNull() ?: return@mapNotNull null
            if (info.flags and (ApplicationInfo.FLAG_SYSTEM or ApplicationInfo.FLAG_UPDATED_SYSTEM_APP) != 0) return@mapNotNull null
            InstalledApp(packageName, pm.getApplicationLabel(info).toString())
        }.distinctBy { it.packageName }.sortedBy { it.label.lowercase() }
    }

    private fun normalizeChannel(value: String) = value.trim().removePrefix("@").lowercase().take(80)
    private fun normalizeDomain(value: String) = value.trim().lowercase()
        .removePrefix("https://").removePrefix("http://").substringBefore('/').removePrefix("www.").take(253)
    private fun readStrings(array: JSONArray?): Set<String> {
        if (array == null) return emptySet()
        return (0 until array.length()).mapNotNull { i -> array.optString(i).takeIf(String::isNotBlank) }.toSet()
    }
}

data class InstalledApp(val packageName: String, val label: String)
