package com.treinoapp.app.widget

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Shader

/** Somente o anel é bitmap (192²); números continuam TextViews acessíveis/escaláveis. */
internal object WidgetNutritionGraphics {
    private var lastKey = Int.MIN_VALUE
    private var lastBitmap: Bitmap? = null

    @Synchronized
    fun ring(fraction: Double?): Bitmap {
        val key = if (fraction != null && fraction.isFinite()) (fraction.coerceIn(0.0, 1.0) * 1000).toInt() else -1
        lastBitmap?.takeIf { key == lastKey }?.let { return it }
        val bitmap = Bitmap.createBitmap(192, 192, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        val bounds = RectF(13f, 13f, 179f, 179f)
        val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE; strokeWidth = 16f; strokeCap = Paint.Cap.ROUND
            color = Color.parseColor("#354862")
        }
        canvas.drawOval(bounds, paint)
        if (key > 0) {
            paint.shader = LinearGradient(25f, 25f, 167f, 167f,
                Color.parseColor("#65EDBB"), Color.parseColor("#75BBFF"), Shader.TileMode.CLAMP)
            canvas.drawArc(bounds, -90f, key * .36f, false, paint)
        }
        // Quatro referências discretas, fora da faixa preenchida.
        paint.shader = null
        paint.style = Paint.Style.FILL
        paint.color = Color.parseColor("#91C8E3FB")
        repeat(4) {
            canvas.drawCircle(96f, 28f, 2.3f, paint)
            canvas.rotate(90f, 96f, 96f)
        }
        // Não reciclar a imagem anterior: outro RemoteViews ainda pode referenciá-la.
        lastKey = key; lastBitmap = bitmap
        return bitmap
    }
}
