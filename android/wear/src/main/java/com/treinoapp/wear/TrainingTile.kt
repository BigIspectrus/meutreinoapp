package com.treinoapp.wear

import android.app.PendingIntent
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import androidx.wear.tiles.*
import androidx.wear.protolayout.ActionBuilders
import androidx.wear.protolayout.LayoutElementBuilders as L
import androidx.wear.protolayout.ModifiersBuilders as M
import androidx.wear.protolayout.TimelineBuilders
import androidx.wear.protolayout.ResourceBuilders
import androidx.wear.protolayout.DimensionBuilders.sp
import androidx.wear.protolayout.ColorBuilders.argb
import androidx.wear.watchface.complications.data.*
import androidx.wear.watchface.complications.datasource.*
import com.google.common.util.concurrent.Futures
import com.google.common.util.concurrent.ListenableFuture

private fun current() = PhoneWorkout.snapshot.value?.takeIf { it.active && it.isFresh(System.currentTimeMillis()) }
private var previous = ""
internal fun refreshSurfaces(context: Context) {
    val s = current()
    val key = "${s?.sessionId}|${s?.exercise}|${s?.completedSets}|${s?.totalSets}|${s?.paused}|${s?.setNumber}"
    if (key == previous) return
    previous = key
    runCatching { TileService.getUpdater(context).requestUpdate(TrainingTile::class.java) }
    runCatching { ComplicationDataSourceUpdateRequester.create(context, ComponentName(context, TrainingComplication::class.java)).requestUpdateAll() }
}

class TrainingTile : TileService() {
    override fun onTileResourcesRequest(requestParams: RequestBuilders.ResourcesRequest): ListenableFuture<ResourceBuilders.Resources> =
        Futures.immediateFuture(ResourceBuilders.Resources.Builder().setVersion("1").build())

    override fun onTileRequest(requestParams: RequestBuilders.TileRequest): ListenableFuture<TileBuilders.Tile> {
        val s = current()
        val launch = ActionBuilders.LaunchAction.Builder().setAndroidActivity(ActionBuilders.AndroidActivity.Builder()
            .setPackageName(packageName).setClassName(MonitorActivity::class.java.name).build()).build()
        fun line(value: String, size: Float, color: Int) = L.Text.Builder().setText(value)
            .setFontStyle(L.FontStyle.Builder().setSize(sp(size)).setColor(argb(color)).build()).build()
        val blue = 0xffa8cbff.toInt()
        val body = L.Column.Builder().setModifiers(M.Modifiers.Builder().setClickable(
            M.Clickable.Builder().setId("monitor").setOnClick(launch).build()).build())
            .addContent(line(if (s?.paused == true) "PAUSADO" else "TREINOAPP", 12f, blue))
            .addContent(line(s?.let { "${it.completedSets}/${it.totalSets}" } ?: "Monitor", 26f, -1))
            .addContent(line(s?.exercise?.take(17) ?: "Sem sessão recente", 13f, -1))
            .addContent(line("Abrir monitor ›", 14f, 0xff88e5c3.toInt())).build()
        val entry = TimelineBuilders.TimelineEntry.Builder().setLayout(L.Layout.Builder().setRoot(body).build()).build()
        return Futures.immediateFuture(TileBuilders.Tile.Builder().setResourcesVersion("1")
            .setTileTimeline(TimelineBuilders.Timeline.Builder().addTimelineEntry(entry).build()).build())
    }
}

class TrainingComplication : ComplicationDataSourceService() {
    private fun data(label: String) = ShortTextComplicationData.Builder(
        text = PlainComplicationText.Builder(label).build(),
        contentDescription = PlainComplicationText.Builder("TreinoApp · séries concluídas $label").build()
    ).setTapAction(PendingIntent.getActivity(this, 41, Intent(this, MonitorActivity::class.java),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)).build()
    override fun getPreviewData(type: ComplicationType): ComplicationData = data("3/12")
    override fun onComplicationRequest(request: ComplicationRequest, listener: ComplicationRequestListener) {
        listener.onComplicationData(data(current()?.let { "${it.completedSets}/${it.totalSets}" } ?: "Treino"))
    }
}
