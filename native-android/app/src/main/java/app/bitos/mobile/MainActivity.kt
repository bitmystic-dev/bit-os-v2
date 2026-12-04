package app.bitos.mobile

import com.getcapacitor.BridgeActivity
import app.bitos.mobile.bridge.BitOSNativePlugin

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: android.os.Bundle?) {
        registerPlugin(BitOSNativePlugin::class.java)
        super.onCreate(savedInstanceState)
    }
}
