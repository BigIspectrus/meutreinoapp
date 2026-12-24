package com.treinoapp.app.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.*
import android.graphics.*
import android.net.Uri
import android.view.View
import android.widget.RemoteViews
import com.treinoapp.app.MainActivity
import com.treinoapp.app.R
import java.time.LocalDate
import java.util.Locale
import org.json.JSONArray

class WaterMiniWidget : MiniWidget()
class WeightMiniWidget : MiniWidget()
open class MiniWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { render(context, manager, it, this is WaterMiniWidget) }
    }
    companion object {
        fun refresh(ctx: Context) {
            val manager = AppWidgetManager.getInstance(ctx)
            for (type in listOf(WaterMiniWidget::class.java, WeightMiniWidget::class.java)) {
                val ids = manager.getAppWidgetIds(ComponentName(ctx, type))
                ids.forEach { render(ctx, manager, it, type == WaterMiniWidget::class.java) }
            }
        }
        private fun render(ctx: Context, manager: AppWidgetManager, id: Int, water: Boolean) {
            if (privateWidget19(ctx, id)) return
            val p = ctx.getSharedPreferences("treino_widget_state", Context.MODE_PRIVATE)
            val views = RemoteViews(ctx.packageName,R.layout.mini_widget)
            val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            val intent = Intent(ctx,MainActivity::class.java).apply {
                data = Uri.parse("treinoapp-widget://$id/mini")
                setFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                putExtra("openTab", if (water) "nutricao" else "progresso")
                putExtra(if (water) "openWaterToday" else "recordWeight",true)
            }
            val open = PendingIntent.getActivity(ctx,id,intent,flags)
            views.setOnClickPendingIntent(R.id.miniRoot,open)
            val bitmap = Bitmap.createBitmap(400,150,Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bitmap)
            val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xff86dfef.toInt(); strokeWidth = 6f }
            fun text(view: Int, value: String) = views.setTextViewText(view,value)
            if (water) {
                val list = TreinoAppWidgetProvider.waterList(ctx)
                val total = list.sum()
                val goal = p.getInt("waterGoalMl",0)
                val fraction = if (goal>0) (total.toFloat()/goal).coerceIn(0f,1f) else 0f
                text(R.id.miniTitle,"Água de hoje")
                text(R.id.miniValue,if (goal>0) "$total / $goal mL" else "$total mL")
                text(R.id.miniAdd,"+"+p.getInt("bottleMl",500)+" mL")
                fun tap(action: String) = PendingIntent.getBroadcast(ctx,id,Intent(ctx,WaterTapReceiver::class.java).setAction(action),flags)
                views.setOnClickPendingIntent(R.id.miniAdd,tap("com.treinoapp.ADD"))
                views.setOnClickPendingIntent(R.id.miniUndo,tap("com.treinoapp.UNDO"))
                views.setViewVisibility(R.id.miniUndo,if (list.isEmpty()) View.GONE else View.VISIBLE)
                canvas.drawRoundRect(83f,4f,121f,19f,5f,5f,paint)
                val path = Path().apply { addRoundRect(RectF(66f,23f,138f,143f),18f,18f,Path.Direction.CW) }
                paint.style=Paint.Style.STROKE
                canvas.drawPath(path,paint)
                paint.style=Paint.Style.FILL
                canvas.save()
                canvas.clipPath(path)
                canvas.drawRect(66f,143f-120f*fraction,138f,143f,paint)
                canvas.restore()
                paint.textSize=40f
                canvas.drawText(if(goal>0) "${(total*100.0/goal).toInt()}%" else "Meta —",166f,94f,paint)
            } else {
                val data = JSONArray(p.getString("weightHistory","[]") ?: "[]")
                val today = LocalDate.now()
                val rows = (0 until data.length()).mapNotNull { i -> runCatching {
                    val pair=data.getJSONArray(i)
                    LocalDate.parse(pair.getString(0)) to pair.getDouble(1)
                }.getOrNull() }.filter { it.first<=today && it.second.isFinite() && it.second>0 }
                val points=rows.filter { it.first>today.minusDays(14) }
                fun fmt(v: Double) = String.format(Locale.forLanguageTag("pt-BR"),"%.1f",v)
                val change=if(points.size>1) points.last().second-points.first().second else null
                text(R.id.miniTitle,"Peso · 14 dias"+if(change==null) "" else " · "+(if(change>0) "+" else "")+fmt(change)+" kg")
                text(R.id.miniValue,rows.lastOrNull()?.let { fmt(it.second)+" kg · "+it.first.toString().takeLast(5).split("-").reversed().joinToString("/") } ?: "Sem pesagem")
                text(R.id.miniAdd,"Registrar peso")
                views.setOnClickPendingIntent(R.id.miniAdd,open)
                views.setViewVisibility(R.id.miniUndo,View.GONE)
                val lo=points.minOfOrNull { it.second } ?: 0.0
                val hi=points.maxOfOrNull { it.second } ?: 0.0
                val dots=points.map { (d,v) -> 14f+(d.toEpochDay()-today.toEpochDay()+13)*28f to if(hi==lo) 75f else 130f-110f*((v-lo)/(hi-lo)).toFloat() }
                dots.zipWithNext().forEach { (a,b) -> canvas.drawLine(a.first,a.second,b.first,b.second,paint) }
                dots.forEach { canvas.drawCircle(it.first,it.second,8f,paint) }
            }
            views.setImageViewBitmap(R.id.miniGraph,bitmap)
            manager.updateAppWidget(id,views)
        }
    }
}
