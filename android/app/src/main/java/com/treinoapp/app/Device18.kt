package com.treinoapp.app

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import android.net.Uri
import android.provider.Settings
import androidx.activity.result.ActivityResult
import androidx.core.content.FileProvider
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONObject
import java.io.File
import java.security.MessageDigest
import java.util.concurrent.Executors
import java.util.zip.ZipFile

// An immutable manifest per revision references the values changed since the previous one.
internal class HistoryStore(ctx: Context) : SQLiteOpenHelper(ctx,"treino-history.db",null,1) {
    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL("CREATE TABLE versions(id INTEGER PRIMARY KEY AUTOINCREMENT, stamp INTEGER NOT NULL, manifest TEXT NOT NULL)")
        db.execSQL("CREATE TABLE parts(hash TEXT NOT NULL, seq INTEGER NOT NULL, data BLOB NOT NULL, PRIMARY KEY(hash,seq))")
    }
    override fun onUpgrade(db: SQLiteDatabase, old: Int, new: Int) = error("Versão desconhecida")

    private fun hash(bytes: ByteArray) = android.util.Base64.encodeToString(
        MessageDigest.getInstance("SHA-256").digest(bytes), android.util.Base64.NO_WRAP)

    private fun load(db: SQLiteDatabase,id: Long): JSONObject {
        val raw = db.rawQuery("SELECT manifest FROM versions WHERE id=?",arrayOf(id.toString())).use {
            require(it.moveToFirst()) { "Cópia indisponível" }
            it.getString(0)
        }
        val manifest = JSONObject(raw)
        val result = JSONObject()
        for (k in manifest.keys()) {
            val ref = manifest.getString(k)
            val bytes = java.io.ByteArrayOutputStream()
            db.rawQuery("SELECT data FROM parts WHERE hash=? ORDER BY seq",arrayOf(ref)).use {
                while(it.moveToNext()) bytes.write(it.getBlob(0))
            }
            val value = bytes.toByteArray()
            check(hash(value)==ref) { "Cópia incompleta" }
            result.put(k,String(value,Charsets.UTF_8))
        }
        return result
    }

    fun restore(id: Long) = load(readableDatabase,id)

    fun list(): org.json.JSONArray {
        val a = org.json.JSONArray()
        readableDatabase.rawQuery("SELECT id,stamp FROM versions ORDER BY id DESC",null).use {
            while(it.moveToNext()) a.put(JSONObject().put("id",it.getLong(0)).put("stamp",it.getLong(1)))
        }
        return a
    }

    fun commit(payload: JSONObject?, clear: Boolean) {
        val db = writableDatabase
        db.beginTransaction()
        try {
            if(clear) {
                db.delete("versions",null,null)
                db.delete("parts",null,null)
            } else {
                require(payload!=null)
                val old = db.rawQuery("SELECT manifest FROM versions ORDER BY id DESC LIMIT 1",null).use {
                    if(it.moveToFirst()) it.getString(0) else "{}"
                }
                val manifest = JSONObject(old)
                for(k in payload.keys()) {
                    if(payload.isNull(k)){manifest.remove(k);continue}
                    val value = payload.getString(k).toByteArray()
                    val ref = hash(value)
                    if(manifest.optString(k)==ref) continue
                    val size = 256*1024
                    for(i in 0 until maxOf(1,value.size) step size) {
                        db.execSQL("INSERT OR IGNORE INTO parts VALUES(?,?,?)",
                            arrayOf(ref,i/size,value.copyOfRange(i,minOf(i+size,value.size))))
                    }
                    manifest.put(k,ref)
                }
                if(old!=manifest.toString()) {
                    db.execSQL("INSERT INTO versions(stamp,manifest) VALUES(?,?)",arrayOf(System.currentTimeMillis(),manifest.toString()))
                    db.execSQL("DELETE FROM versions WHERE id NOT IN (SELECT id FROM versions ORDER BY id DESC LIMIT 12)")
                    val used = mutableSetOf<String>()
                    db.rawQuery("SELECT manifest FROM versions",null).use {
                        while(it.moveToNext()) {
                            val row=JSONObject(it.getString(0))
                            for(k in row.keys()) used.add(row.getString(k))
                        }
                    }
                    db.execSQL("CREATE TEMP TABLE IF NOT EXISTS live(hash TEXT PRIMARY KEY)")
                    db.execSQL("DELETE FROM live")
                    for(ref in used) db.execSQL("INSERT INTO live VALUES(?)",arrayOf(ref))
                    db.execSQL("DELETE FROM parts WHERE hash NOT IN (SELECT hash FROM live)")
                }
            }
            db.setTransactionSuccessful()
        } finally { db.endTransaction() }
    }
}

@CapacitorPlugin(name="Device18")
class Device18 : Plugin() {
    private val worker = Executors.newSingleThreadExecutor()
    private val store by lazy { HistoryStore(context.applicationContext) }

    @PluginMethod
    fun history(call: PluginCall) {
        worker.execute {
            try {
                val result=JSObject()
                when(call.getString("action")) {
                    "list" -> result.put("items",store.list())
                    "read" -> result.put("data",store.restore(call.getInt("revision")?.toLong() ?: -1L))
                    "clear" -> store.commit(null,true)
                    "save" -> store.commit(JSONObject(call.getString("json") ?: error("Sem dados")),false)
                    else -> error("Ação desconhecida")
                }
                call.resolve(result)
            } catch(e: Exception) { call.reject("Não foi possível acessar a cópia local.",e) }
        }
    }

    @PluginMethod
    fun chooseUpdate(call: PluginCall) {
        if (!context.packageManager.canRequestPackageInstalls()) {
            activity.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+context.packageName)))
            call.reject("Após autorizar o instalador, toque novamente em Instalar.")
            return
        }
        val picker=Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
        startActivityForResult(call,picker,"verifyUpdate")
    }

    @Suppress("DEPRECATION")
    @ActivityCallback
    private fun verifyUpdate(call: PluginCall?, result: ActivityResult) {
        if(call==null)return
        val uri=result.data?.data
        if(result.resultCode!=Activity.RESULT_OK || uri==null){call.reject("Seleção cancelada.");return}
        worker.execute {
            val folder=File(context.cacheDir,"updates").apply { mkdirs() }
            val archive=File(folder,"package.zip")
            val apk=File(folder,"update.apk")
            try {
                fun copy(input: java.io.InputStream,file: File) {
                    input.use { src -> file.outputStream().use { dst ->
                        val buf=ByteArray(65536)
                        var total=0L
                        while(true){
                            val n=src.read(buf)
                            if(n<0)break
                            total+=n
                            require(total<=300L*1024*1024) { "Arquivo muito grande" }
                            dst.write(buf,0,n)
                        }
                    }}
                }
                copy(context.contentResolver.openInputStream(uri) ?: error("Arquivo indisponível"),archive)
                ZipFile(archive).use { zip ->
                    val nested=zip.entries().asSequence().filter { it.name.endsWith(".apk",true) }.toList()
                    if(nested.isEmpty()) copy(archive.inputStream(),apk)
                    else copy(zip.getInputStream(nested.single()),apk)
                }
                val pm=context.packageManager
                val info=pm.getPackageArchiveInfo(apk.absolutePath,PackageManager.GET_SIGNATURES)
                    ?: error("APK inválido")
                val current=pm.getPackageInfo(context.packageName,PackageManager.GET_SIGNATURES)
                require(info.packageName==context.packageName && info.versionCode in (current.versionCode+1)..799999)
                val signatures=info.signatures
                require(!signatures.isNullOrEmpty() && signatures.toSet()==current.signatures?.toSet())
                val source=FileProvider.getUriForFile(context,context.packageName+".fileprovider",apk)
                activity.runOnUiThread {
                    try {
                        activity.startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(source,"application/vnd.android.package-archive")
                            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION))
                        call.resolve()
                    } catch(e:Exception){call.reject("Instalador indisponível.",e)}
                }
            } catch(e:Exception) {call.reject("Selecione o ZIP ou APK do celular de uma versão mais nova, com a mesma assinatura.",e)}
            finally {archive.delete()}
        }
    }
}
