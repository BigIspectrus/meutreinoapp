package com.treinoapp.wear

import android.content.Context
import android.graphics.Color
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import com.treinoapp.watchlink.WorkoutSnapshot

internal object RestCue {
    private val handler = Handler(Looper.getMainLooper())
    private var last = ""
    private var scheduled = ""
    private var task: Runnable? = null

    fun tint(fraction: Float?, remaining: Long): Int {
        val progress = 1f - (fraction ?: (remaining / 60000f)).coerceIn(0f,1f)
        val t = maxOf(progress, 1f - remaining / 20000f)
        return android.animation.ArgbEvaluator().evaluate(t,Color.rgb(90,233,188),Color.rgb(255,171,108)) as Int
    }

    @Synchronized fun update(context: Context, state: WorkoutSnapshot?, now: Long) {
        val remaining = state?.restAt(now) ?: 0L
        if (state == null || !state.isFresh(now) || remaining == 0L || state.restDurationMs in 1L..10000L) {
            task?.let { handler.removeCallbacks(it) }
            task = null
            scheduled = ""
            return
        }
        val key = state.sessionId + "/" + state.restEndsAt
        val app = context.applicationContext
        if (remaining > 10000L) {
            if (scheduled == key) return
            task?.let { handler.removeCallbacks(it) }
            scheduled = key
            task = Runnable { update(app, PhoneWorkout.snapshot.value, System.currentTimeMillis()) }
            handler.postDelayed(task!!,remaining - 10000L)
        } else if (remaining >= 8000L && key != last) {
            last = key
            val prefs = app.getSharedPreferences("rest_cue",Context.MODE_PRIVATE)
            if (prefs.getString("last",null) == key) return
            prefs.edit().putString("last",key).apply()
            runCatching {
                @Suppress("DEPRECATION")
                val vibrator = app.getSystemService(Vibrator::class.java)
                vibrator?.vibrate(VibrationEffect.createOneShot(85L,VibrationEffect.DEFAULT_AMPLITUDE))
            }
        }
    }
}
