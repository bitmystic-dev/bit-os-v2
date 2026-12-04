package app.bitos.mobile

import android.app.Application
import app.bitos.mobile.blocking.FocusAlarmScheduler
import app.bitos.mobile.blocking.FocusScheduleScheduler
import app.bitos.mobile.data.FocusStore

class BitOSApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        FocusAlarmScheduler.reschedule(this, FocusStore.currentTimer(this))
        FocusScheduleScheduler.reschedule(this)
    }
}
