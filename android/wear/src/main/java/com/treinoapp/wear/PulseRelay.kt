package com.treinoapp.wear

import android.content.Context
import android.os.SystemClock
import com.google.android.gms.wearable.Wearable
import org.json.JSONArray
import org.json.JSONObject

// Repeat the most recent minute so a short disconnection can recover on the next send.
internal object PulseRelay {
    private var session = ""
    private var last = 0L
    private val points = linkedMapOf<Long,Int>()

    @Synchronized fun sample(context: Context, id: String, uptime: Long, bpm: Double) {
        if (id.isBlank() || bpm !in 25.0..250.0) return
        if (session != id) { points.clear(); session=id; last=0L }
        val now = SystemClock.elapsedRealtime()
        if (now-uptime !in -1000L..120000L) return
        points[uptime]=bpm.toInt()
        while(points.size>120) points.remove(points.keys.first())
        if (last==0L || now-last>=15000L) flush(context)
    }

    @Synchronized fun flush(context: Context) {
        if (points.isEmpty()) return
        last=SystemClock.elapsedRealtime()
        val epoch=System.currentTimeMillis()-last
        val data=JSONArray()
        for ((time,bpm) in points) data.put(JSONArray().put((epoch+time)/1000L).put(bpm))
        val msg=JSONObject().put("id",session).put("points",data).toString().toByteArray()
        val app=context.applicationContext
        runCatching {
            Wearable.getNodeClient(app).connectedNodes.addOnSuccessListener { nodes ->
                for (node in nodes) Wearable.getMessageClient(app).sendMessage(node.id,"/treinoapp/pulse205",msg)
            }
        }
    }
}
