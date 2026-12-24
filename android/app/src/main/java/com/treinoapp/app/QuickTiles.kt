package com.treinoapp.app

import android.app.PendingIntent
import android.content.Intent
import android.os.Build
import android.service.quicksettings.TileService

abstract class QuickTile : TileService() {
    @Suppress("DEPRECATION")
    override fun onClick() {
        super.onClick()
        val launch = Intent(this, MainActivity::class.java).apply {
            action = Intent.ACTION_VIEW
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra("openTab", "nutricao")
            putExtra(if (this@QuickTile is WaterTile) "openWaterToday" else "addMealText", true)
        }
        if (Build.VERSION.SDK_INT >= 34) {
            val code = if (this is WaterTile) 701 else 702
            startActivityAndCollapse(PendingIntent.getActivity(this, code, launch,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
        } else startActivityAndCollapse(launch)
    }
}
class WaterTile : QuickTile()
class MealTile : QuickTile()
