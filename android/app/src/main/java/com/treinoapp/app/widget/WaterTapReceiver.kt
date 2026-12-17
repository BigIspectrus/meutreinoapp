package com.treinoapp.app.widget

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import java.util.concurrent.Executors

class WaterTapReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val task = goAsync()
        worker.execute {
            try {
                if (intent.action == "com.treinoapp.MACROS") {
                    val prefs = context.getSharedPreferences("treino_widget_state", Context.MODE_PRIVATE)
                    val key = "remaining." + intent.getIntExtra("widget", -1)
                    prefs.edit().putBoolean(key, !prefs.getBoolean(key, false)).apply()
                } else TreinoAppWidgetProvider.queueWater(context, intent.action == "com.treinoapp.UNDO")
                TreinoAppWidgetProvider.updateAll(context)
            } finally {
                task.finish()
            }
        }
    }

    companion object {
        private val worker = Executors.newSingleThreadExecutor()
    }
}
