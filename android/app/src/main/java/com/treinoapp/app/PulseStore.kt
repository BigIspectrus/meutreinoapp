package com.treinoapp.app

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import org.json.JSONArray
import org.json.JSONObject

internal class PulseStore(context:Context): SQLiteOpenHelper(context,"monitor205.db",null,1){
    override fun onCreate(db:SQLiteDatabase){
        db.execSQL("CREATE TABLE pulse(session TEXT,stamp INTEGER,bpm INTEGER,PRIMARY KEY(session,stamp))")
        db.execSQL("CREATE INDEX pulse_time ON pulse(stamp)")
    }
    override fun onUpgrade(db: SQLiteDatabase, old: Int, new: Int) = Unit
    fun accept(bytes:ByteArray){
        if(bytes.size>8192)return
        val msg=JSONObject(String(bytes,Charsets.UTF_8))
        val id=msg.getString("id")
        if(id.length !in 1..180)return
        val items=msg.getJSONArray("points")
        val now=System.currentTimeMillis()/1000L
        val db=writableDatabase
        db.beginTransaction()
        try{
            db.delete("pulse","stamp<?",arrayOf((now-90L*86400L).toString()))
            for(i in 0 until minOf(120,items.length())){
                val item=items.getJSONArray(i)
                val stamp=item.getLong(0)
                val bpm=item.getInt(1)
                if(stamp in (now-600L)..(now+60L) && bpm in 25..250)
                    db.execSQL("INSERT OR IGNORE INTO pulse VALUES(?,?,?)",arrayOf(id,stamp,bpm))
            }
            db.setTransactionSuccessful()
        }finally{db.endTransaction()}
    }
    fun samples(id:String):JSONArray{
        val arr=JSONArray()
        readableDatabase.rawQuery("SELECT stamp,bpm FROM pulse WHERE session=? ORDER BY stamp LIMIT 18000",arrayOf(id)).use{ c->
            while(c.moveToNext())arr.put(JSONObject().put("timeMs",1000L*c.getLong(0)).put("bpm",c.getInt(1)))
        }
        return arr
    }
}
