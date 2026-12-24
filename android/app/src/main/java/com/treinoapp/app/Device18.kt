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

    fun commit(payload: JSONObject?, clear: Boolean, repair: Boolean = false) {
        val db = writableDatabase
        db.beginTransaction()
        try {
            db.execSQL("CREATE TABLE IF NOT EXISTS weight_index20(day TEXT PRIMARY KEY, payload TEXT NOT NULL)")
            db.execSQL("CREATE TABLE IF NOT EXISTS fields201(area TEXT NOT NULL, slot TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(area,slot))")
            db.execSQL("CREATE TABLE IF NOT EXISTS indexed201(area TEXT PRIMARY KEY, hash TEXT NOT NULL)")
            if(clear) {
                db.delete("weight_index20",null,null)
                db.delete("fields201",null,null)
                db.delete("indexed201",null,null)
                db.delete("versions",null,null)
                db.delete("parts",null,null)
            } else {
                require(payload!=null)
                val old = db.rawQuery("SELECT manifest FROM versions ORDER BY id DESC LIMIT 1",null).use {
                    if(it.moveToFirst()) it.getString(0) else "{}"
                }
                val manifest = JSONObject(old)
                if(repair) {
                    // A repair may only rebuild bytes belonging to the existing snapshot.
                    for(k in manifest.keys()) {
                        require(!payload.isNull(k) && hash(payload.getString(k).toByteArray())==manifest.getString(k)) {
                            "O espelho não corresponde à revisão do banco."
                        }
                    }
                }
                for(k in payload.keys()) {
                    if(repair && !manifest.has(k)) continue
                    if(payload.isNull(k)){
                        manifest.remove(k)
                        db.delete("fields201","area=?",arrayOf(k))
                        db.delete("indexed201","area=?",arrayOf(k))
                        if(k=="pesoCorporal") db.delete("weight_index20",null,null)
                        continue
                    }
                    val text = payload.getString(k)
                    val value = text.toByteArray()
                    val ref = hash(value)
                    val current = db.rawQuery("SELECT hash FROM indexed201 WHERE area=?",arrayOf(k)).use {it.moveToFirst() && it.getString(0)==ref}
                    if(repair || !current){
                        val rows = runCatching { org.json.JSONTokener(text).nextValue() }.getOrNull()
                        val incremental = !repair && rows is org.json.JSONArray &&
                            k in setOf("historicoTreinoV3","nutritionEntriesV125","nutritionFoodsV125")
                        if(incremental){
                            db.delete("fields201","area=? AND CAST(slot AS INTEGER)>=?",arrayOf(k,(rows as org.json.JSONArray).length().toString()))
                        } else {
                            db.delete("fields201","area=?",arrayOf(k))
                        }
                        if(k=="pesoCorporal") db.delete("weight_index20",null,null)
                        var count=0
                        val sql=if(incremental)
                            "INSERT OR REPLACE INTO fields201(area,slot,payload) SELECT ?1,?2,?3 WHERE NOT EXISTS (SELECT 1 FROM fields201 WHERE area=?1 AND slot=?2 AND payload=?3)"
                        else "INSERT INTO fields201(area,slot,payload) VALUES(?,?,?)"
                        db.compileStatement(sql).use { insert ->
                            fun add(slot:String, item:String){
                                insert.bindString(1,k)
                                insert.bindString(2,slot)
                                insert.bindString(3,item)
                                insert.executeInsert()
                                if(k=="pesoCorporal") db.execSQL("INSERT INTO weight_index20(day,payload) VALUES(?,?)",arrayOf(slot,item))
                                count++
                            }
                            when(rows){
                                is org.json.JSONArray -> { for(i in 0 until rows.length()) add(i.toString(),rows.get(i).toString()) }
                                is JSONObject -> { for(slot in rows.keys()) add(slot,rows.get(slot).toString()) }
                                else -> add("",text)
                            }
                        }
                        db.rawQuery("SELECT COUNT(*) FROM fields201 WHERE area=?",arrayOf(k)).use {check(it.moveToFirst() && it.getInt(0)==count)}
                        db.execSQL("INSERT OR REPLACE INTO indexed201(area,hash) VALUES(?,?)",arrayOf(k,ref))
                    }
                    if(!repair && manifest.optString(k)==ref) continue
                    if(repair) db.delete("parts","hash=?",arrayOf(ref))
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
    @PluginMethod
    fun privacy19(call: PluginCall) {
        val hidden = call.getBoolean("hidden", true) ?: true
        context.getSharedPreferences("privacy19", Context.MODE_PRIVATE).edit().putBoolean("hidden", hidden).apply()
        com.treinoapp.app.widget.TreinoAppWidgetProvider.updateAll(context)
        call.resolve()
    }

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
                    "pulse205" -> PulseStore(context.applicationContext).use { db ->
                        result.put("heartRateSamples",db.samples(call.getString("sessionId").orEmpty()))
                    }
                    "clear" -> {
                        store.commit(null,true)
                        PulseStore(context.applicationContext).use { it.writableDatabase.delete("pulse",null,null) }
                    }
                    "save", "repair" -> {
                        store.commit(JSONObject(call.getString("json") ?: error("Sem dados")),false,call.getString("action")=="repair")
                        result.put("revision",store.list().optJSONObject(0)?.optLong("id") ?: 0L)
                    }
                    else -> error("Ação desconhecida")
                }
                call.resolve(result)
            } catch(e: Exception) { call.reject("Não foi possível acessar a cópia local.",e) }
        }
    }

    private fun permission(call: PluginCall): Boolean {
        if (context.packageManager.canRequestPackageInstalls()) return true
        try {
            activity.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+context.packageName)))
            call.reject("Autorize o TreinoApp no Android e toque novamente em instalar.")
        } catch (_: Exception) {
            call.reject("Ative a instalação de aplicativos nas configurações do Android.")
        }
        return false
    }

    @PluginMethod
    fun chooseUpdate(call: PluginCall) {
        if (!permission(call)) return
        val picker=Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
        startActivityForResult(call,picker,"verifyUpdate")
    }

    private fun copyFile(input: java.io.InputStream,file: File) {
        input.use { src -> file.outputStream().use { dst ->
            val buf=ByteArray(65536)
            var total=0L
            while(true){
                val n=src.read(buf)
                if(n<0)break
                total+=n
                require(total<=300L*1024*1024)
                dst.write(buf,0,n)
            }
        }}
    }

    private fun folder(): File {
        val dir=File(context.cacheDir,"updates").apply { mkdirs() }
        dir.listFiles()?.filter { it.isFile && it.lastModified()<System.currentTimeMillis()-86400000L }?.forEach { it.delete() }
        return dir
    }

    private fun download(tag: String, version: String, apk: File) {
        var address=java.net.URL("https://github.com/BigIspectrus/meutreinoapp/releases/download/$tag/TreinoApp-v$version-beta.apk")
        repeat(5) {
            require(address.protocol=="https" && address.userInfo==null && address.port in listOf(-1,443))
            require(address.host in setOf("github.com","release-assets.githubusercontent.com","objects.githubusercontent.com","github-releases.githubusercontent.com"))
            val connection=address.openConnection() as javax.net.ssl.HttpsURLConnection
            connection.instanceFollowRedirects=false
            connection.connectTimeout=15000
            connection.readTimeout=45000
            connection.setRequestProperty("Accept","application/octet-stream")
            try {
                when (connection.responseCode) {
                    301,302,303,307,308 -> address=java.net.URL(address,connection.getHeaderField("Location") ?: error("Sem redirecionamento"))
                    200 -> {copyFile(connection.inputStream,apk);return}
                    else -> error("Download indisponível")
                }
            } finally { connection.disconnect() }
        }
        error("Redirecionamentos demais")
    }

    @PluginMethod
    fun downloadUpdate(call: PluginCall) {
        val tag=call.getString("tag").orEmpty()
        val digest=call.getString("digest").orEmpty()
        val match=Regex("""v?([0-9]+\.[0-9]+\.[0-9]+)(?:-beta)?""").matchEntire(tag)
        if(match==null || !digest.matches(Regex("sha256:[a-f0-9]{64}")) || context.packageName!="com.treinoapp.beta"){
            call.reject("Publicação incompatível.")
            return
        }
        if(!permission(call))return
        worker.execute {
            var temp: File?=null
            try {
                val apk=File.createTempFile("release_",".apk",folder())
                temp=apk
                val version=match.groupValues[1]
                download(tag,version,apk)
                val hash=MessageDigest.getInstance("SHA-256")
                apk.inputStream().use { input ->
                    val buf=ByteArray(65536)
                    while(true){
                        val n=input.read(buf)
                        if(n<0)break
                        hash.update(buf,0,n)
                    }
                }
                val expected=digest.substringAfter(':').chunked(2).map { it.toInt(16).toByte() }.toByteArray()
                require(MessageDigest.isEqual(hash.digest(),expected))
                launchInstaller(call,apk,version)
            } catch (_: Exception) {
                temp?.delete()
                call.reject("O download ou a verificação falhou. Tente novamente ou baixe o APK pelo GitHub.")
            }
        }
    }

    @Suppress("DEPRECATION")
    private fun launchInstaller(call: PluginCall,apk: File,version: String?=null) {
        val pm=context.packageManager
        val info=pm.getPackageArchiveInfo(apk.absolutePath,PackageManager.GET_SIGNATURES) ?: error("APK inválido")
        val current=pm.getPackageInfo(context.packageName,PackageManager.GET_SIGNATURES)
        require(info.packageName==context.packageName && info.versionCode in (current.versionCode+1)..799999)
        if(version!=null)require(info.versionName=="$version-beta")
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
    }

    @ActivityCallback
    private fun verifyUpdate(call: PluginCall?, result: ActivityResult) {
        if(call==null)return
        val uri=result.data?.data
        if(result.resultCode!=Activity.RESULT_OK || uri==null){call.reject("Seleção cancelada.");return}
        worker.execute {
            var archive: File?=null
            var temp: File?=null
            try {
                val dir=folder()
                val file=File.createTempFile("source_",".zip",dir)
                archive=file
                val apk=File.createTempFile("update_",".apk",dir)
                temp=apk
                copyFile(context.contentResolver.openInputStream(uri) ?: error("Arquivo indisponível"),file)
                ZipFile(file).use { zip ->
                    val nested=zip.entries().asSequence().filter { it.name.endsWith(".apk",true) }.toList()
                    if(nested.isEmpty()) copyFile(file.inputStream(),apk)
                    else copyFile(zip.getInputStream(nested.single()),apk)
                }
                launchInstaller(call,apk)
            } catch(_:Exception) {
                temp?.delete()
                call.reject("Selecione o ZIP ou APK do celular de uma versão mais nova, com a mesma assinatura.")
            } finally {archive?.delete()}
        }
    }
}
