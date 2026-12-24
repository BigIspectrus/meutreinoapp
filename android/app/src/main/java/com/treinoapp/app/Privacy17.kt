package com.treinoapp.app

import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "Privacy17")
class Privacy17 : Plugin() {
    @PluginMethod
    fun status(call: PluginCall) {
        val result = JSObject()
        result.put("enabled", (activity as MainActivity).privacyEnabled())
        call.resolve(result)
    }

    @PluginMethod
    fun watchStatus(call: PluginCall) {
        val result = JSObject()
        result.put("seen", context.getSharedPreferences("monitor17", 0).getLong("seen", 0L))
        com.google.android.gms.wearable.Wearable.getNodeClient(context).connectedNodes
            .addOnSuccessListener { nodes ->
                result.put("nodes", nodes.size)
                call.resolve(result)
            }
            .addOnFailureListener { call.resolve(result) }
    }

    @PluginMethod
    fun setLock(call: PluginCall) {
        val host = activity as MainActivity
        val enabled = call.getBoolean("enabled") ?: return call.reject("Opção obrigatória")
        host.runOnUiThread { host.changePrivacy(enabled, call) }
    }
}

class MonitorReceipt : com.google.android.gms.wearable.WearableListenerService() {
    override fun onMessageReceived(message: com.google.android.gms.wearable.MessageEvent) {
        if (message.path == "/treinoapp/pulse205") {
            runCatching { PulseStore(applicationContext).use { it.accept(message.data) } }
            return
        }
        if (message.path == "/treinoapp/seen17") {
            getSharedPreferences("monitor17", 0).edit().putLong("seen", System.currentTimeMillis()).apply()
        }
    }
}
