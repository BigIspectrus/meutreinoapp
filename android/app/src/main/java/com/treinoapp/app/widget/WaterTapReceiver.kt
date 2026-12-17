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
                TreinoAppWidgetProvider.queueWater(context)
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
