package app.bitos.mobile

import android.app.Application
import app.bitos.mobile.blocking.FocusAlarmScheduler
import app.bitos.mobile.blocking.FocusScheduleScheduler
import app.bitos.mobile.data.FocusStore
import com.google.firebase.FirebaseApp

class BitOSApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        val hasFirebaseConfig = resources.getIdentifier("google_app_id", "string", packageName) != 0
        if (hasFirebaseConfig && FirebaseApp.getApps(this).isEmpty()) FirebaseApp.initializeApp(this)
        FocusAlarmScheduler.reschedule(this, FocusStore.currentTimer(this))
        FocusScheduleScheduler.reschedule(this)
    }
}
