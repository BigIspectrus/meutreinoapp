package com.treinoapp.app.nativebridge

import android.Manifest
import android.speech.RecognizerIntent
import androidx.activity.result.ActivityResult
import com.getcapacitor.annotation.ActivityCallback
import android.content.ClipData
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.MediaScannerConnection
import android.net.Uri
import android.provider.MediaStore
import android.util.Base64
import android.os.Build
import android.os.Environment
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.permission.HealthPermission.Companion.PERMISSION_READ_HEALTH_DATA_IN_BACKGROUND
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.DistanceRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.TotalCaloriesBurnedRecord
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.RestingHeartRateRecord
import androidx.health.connect.client.records.HeartRateVariabilityRmssdRecord
import androidx.health.connect.client.records.BodyFatRecord
import androidx.health.connect.client.records.LeanBodyMassRecord
import androidx.health.connect.client.records.NutritionRecord
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.treinoapp.app.BuildConfig
import com.treinoapp.app.MainActivity
import com.treinoapp.app.data.TreinoDatabase
import com.treinoapp.app.data.NutritionEntryEntity
import com.treinoapp.app.data.NutritionFoodEntity
import com.treinoapp.app.data.NutritionGoalEntity
import com.treinoapp.app.data.NutritionRecipeEntity
import com.treinoapp.app.data.NutritionMealTemplateEntity
import com.treinoapp.app.data.WorkoutSessionEntity
import com.treinoapp.app.data.WorkoutSetEntity
import com.treinoapp.app.widget.TreinoAppWidgetProvider
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import java.io.File
import java.io.FileOutputStream
import java.util.UUID

@CapacitorPlugin(name = "TreinoNative")
class TreinoNativePlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val health by lazy { HealthConnectRepository(context) }
    private val db by lazy { TreinoDatabase.get(context) }
    private val externalBackup by lazy { ExternalBackupRepository(context) }

    @PluginMethod
    fun setWindowBackground(call: PluginCall) {
        val light = call.getBoolean("light", false) == true
        activity.runOnUiThread {
            val color = android.graphics.Color.parseColor(if (light) "#f4f6fb" else "#10141c")
            activity.window.decorView.setBackgroundColor(color)
            if (Build.VERSION.SDK_INT < 35) {
                activity.window.statusBarColor = color
                activity.window.navigationBarColor = color
            }
            call.resolve()
        }
    }

    @PluginMethod
    fun chooseBackupFolder(call: PluginCall) {
        activity.runOnUiThread { (activity as? MainActivity)?.chooseBackupFolder(call) ?: call.reject("Activity indisponível") }
    }

    @PluginMethod
    fun getExternalBackupStatus(call: PluginCall) {
        scope.launch { try { resolve(call, JSObject(externalBackup.status().toString())) }
            catch (error: Exception) { reject(call, "Não foi possível consultar o backup.", error) } }
    }

    @PluginMethod
    fun configureExternalBackup(call: PluginCall) {
        scope.launch {
            try {
                if (call.getBoolean("clearMirror", false) == true) externalBackup.clearMirror()
                val result = externalBackup.configure(call.getBoolean("enabled", false) == true,
                    call.getInt("hours", 24) ?: 24, call.getInt("keep", 0) ?: 0)
                resolve(call, JSObject(result.toString()))
            } catch (error: Exception) { reject(call, error.message ?: "Não foi possível configurar o backup.", error) }
        }
    }

    @PluginMethod
    fun stageExternalBackup(call: PluginCall) {
        val content = call.getString("content") ?: return call.reject("Backup obrigatório")
        scope.launch { try { resolve(call, JSObject(externalBackup.stage(content).toString())) }
            catch (error: Exception) { reject(call, error.message ?: "Não foi possível preparar o backup.", error) } }
    }

    @PluginMethod
    fun writeExternalBackup(call: PluginCall) {
        scope.launch { try { resolve(call, JSObject(externalBackup.write(force = true).toString())) }
            catch (error: Exception) { reject(call, error.message ?: "Não foi possível gravar o backup.", error) } }
    }

    @PluginMethod
    fun getNativeInfo(call: PluginCall) {
        call.resolve(JSObject().apply {
            put("native", true)
            put("platform", "android")
            put("channel", BuildConfig.CHANNEL)
            put("versionName", BuildConfig.VERSION_NAME)
            put("versionCode", BuildConfig.VERSION_CODE)
            put("packageName", context.packageName)
            put("commit", BuildConfig.GIT_SHA)
            put("buildTime", BuildConfig.BUILD_TIME)
        })
    }

    @PluginMethod
    fun getNativeStorageInfo(call: PluginCall) {
        scope.launch {
            try {
                val dataBytes = runCatching {
                    context.dataDir.walkTopDown().filter { it.isFile }.sumOf { it.length() }
                }.getOrDefault(0L)
                val dbBytes = runCatching { context.getDatabasePath("treinoapp_native.db").length() }.getOrDefault(0L)
                resolve(call, JSObject().apply {
                    put("protected", true)
                    put("dataBytes", dataBytes)
                    put("databaseBytes", dbBytes)
                    put("note", "Armazenamento privado do Android; preservado em atualizações do mesmo app")
                })
            } catch (e: Exception) { reject(call, "Falha ao consultar armazenamento Android", e) }
        }
    }

    @PluginMethod
    fun openUrl(call: PluginCall) {
        val url = call.getString("url") ?: return call.reject("url obrigatório")
        try {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(intent)
            call.resolve()
        } catch (e: Exception) {
            call.reject("Não foi possível abrir o link", e)
        }
    }

    @PluginMethod
    fun requestCorePermissions(call: PluginCall) {
        (activity as? MainActivity)?.requestCorePermissions(call) ?: call.reject("Activity indisponível")
    }

    @PluginMethod
    fun startWorkout(call: PluginCall) {
        if (Build.VERSION.SDK_INT >= 29 && ContextCompat.checkSelfPermission(context, Manifest.permission.ACTIVITY_RECOGNITION) != PackageManager.PERMISSION_GRANTED) {
            call.reject("Permissão de atividade física necessária para manter o treino em segundo plano")
            return
        }
        try {
            WorkoutForegroundService.send(context, WorkoutForegroundService.ACTION_START) {
                putExtra(WorkoutForegroundService.EXTRA_SESSION, call.getString("sessionId", UUID.randomUUID().toString()))
                putExtra(WorkoutForegroundService.EXTRA_NAME, call.getString("name", "Treino"))
                putExtra(WorkoutForegroundService.EXTRA_STARTED, longArg(call, "startedAt", System.currentTimeMillis()))
                putExtra(WorkoutForegroundService.EXTRA_TOTAL, call.getInt("totalSets", 0) ?: 0)
                putExtra(WorkoutForegroundService.EXTRA_DONE, call.getInt("completedSets", 0) ?: 0)
                putExtra(WorkoutForegroundService.EXTRA_EXERCISE, call.getString("currentExercise", ""))
                putExtra(WorkoutForegroundService.EXTRA_SET, call.getInt("currentSet", 1) ?: 1)
                putMonitorDetails(call)
            }
            call.resolve(JSObject().apply { put("started", true) })
        } catch (e: Exception) {
            call.reject("Não foi possível iniciar o serviço de treino", e)
        }
    }

    @PluginMethod
    fun updateWorkout(call: PluginCall) {
        try {
            WorkoutForegroundService.send(context, WorkoutForegroundService.ACTION_UPDATE) {
                call.getString("sessionId")?.let { putExtra(WorkoutForegroundService.EXTRA_SESSION, it) }
                call.getString("name")?.let { putExtra(WorkoutForegroundService.EXTRA_NAME, it) }
                putExtra(WorkoutForegroundService.EXTRA_TOTAL, call.getInt("totalSets", 0) ?: 0)
                putExtra(WorkoutForegroundService.EXTRA_DONE, call.getInt("completedSets", 0) ?: 0)
                call.getString("currentExercise")?.let { putExtra(WorkoutForegroundService.EXTRA_EXERCISE, it) }
                putExtra(WorkoutForegroundService.EXTRA_SET, call.getInt("currentSet", 1) ?: 1)
                putMonitorDetails(call)
            }
            call.resolve()
        } catch (e: Exception) { call.reject("Falha ao atualizar treino nativo", e) }
    }

    private fun Intent.putMonitorDetails(call: PluginCall) {
        call.getInt("currentExerciseSets")?.let { putExtra(WorkoutForegroundService.EXTRA_EXERCISE_SETS, it) }
        putExtra("currentPlan197", call.getString("currentPlan197", "").orEmpty())
        call.getString("currentExerciseSetStates")?.let { putExtra(WorkoutForegroundService.EXTRA_EXERCISE_SET_STATES, it) }
        call.getBoolean("currentSetRunning")?.let { putExtra(WorkoutForegroundService.EXTRA_SET_RUNNING, it) }
        call.getBoolean("paused")?.let { putExtra(WorkoutForegroundService.EXTRA_PAUSED_BOOL, it) }
        if (call.data.has("pausedAt")) putExtra(WorkoutForegroundService.EXTRA_PAUSED_AT, longArg(call, "pausedAt", 0L))
        if (call.data.has("pausedTotalMs")) putExtra(WorkoutForegroundService.EXTRA_PAUSED_TOTAL, longArg(call, "pausedTotalMs", 0L))
    }

    @PluginMethod fun pauseWorkout(call: PluginCall) = serviceCall(call, WorkoutForegroundService.ACTION_PAUSE)
    @PluginMethod fun resumeWorkout(call: PluginCall) = serviceCall(call, WorkoutForegroundService.ACTION_RESUME)
    @PluginMethod fun finishWorkout(call: PluginCall) = serviceCall(call, WorkoutForegroundService.ACTION_FINISH)

    @PluginMethod
    fun startRest(call: PluginCall) {
        try {
            WorkoutForegroundService.send(context, WorkoutForegroundService.ACTION_START_REST) {
                putExtra(WorkoutForegroundService.EXTRA_SECONDS, (call.getInt("seconds", 0) ?: 0).toLong())
                putExtra(WorkoutForegroundService.EXTRA_EXERCISE, call.getString("exercise", ""))
                putExtra(WorkoutForegroundService.EXTRA_SET, call.getInt("setNumber", 0) ?: 0)
                putExtra(WorkoutForegroundService.EXTRA_NEXT_EXERCISE, call.getString("nextExercise", ""))
                putExtra(WorkoutForegroundService.EXTRA_NEXT_SET, call.getInt("nextSetNumber", 0) ?: 0)
                putExtra(WorkoutForegroundService.EXTRA_NEXT_EXERCISE_SETS, call.getInt("nextExerciseSets", 0) ?: 0)
                putExtra("nextPlan197", call.getString("nextPlan197", "").orEmpty())
                putExtra(WorkoutForegroundService.EXTRA_NEXT_SET_STATES, call.getString("nextExerciseSetStates", "").orEmpty())
                putExtra(WorkoutForegroundService.EXTRA_NEXT_ORDINAL, call.getInt("nextOrdinal", -1) ?: -1)
                putExtra(WorkoutForegroundService.EXTRA_SESSION, call.getString("sessionId", ""))
            }
            call.resolve()
        } catch (e: Exception) { call.reject("Falha ao iniciar descanso", e) }
    }

    @PluginMethod
    fun adjustRest(call: PluginCall) {
        try {
            WorkoutForegroundService.send(context, WorkoutForegroundService.ACTION_ADJUST_REST) {
                putExtra(WorkoutForegroundService.EXTRA_DELTA, (call.getInt("deltaSeconds", 0) ?: 0).toLong())
            }
            call.resolve()
        } catch (e: Exception) { call.reject("Falha ao ajustar descanso", e) }
    }

    @PluginMethod fun skipRest(call: PluginCall) = serviceCall(call, WorkoutForegroundService.ACTION_SKIP_REST)

    @PluginMethod
    fun configureRestAlerts(call: PluginCall) {
        val vibration = call.getString("vibration", "medium") ?: "medium"
        val sound = call.getBoolean("sound", true) ?: true
        try {
            WorkoutForegroundService.send(context, WorkoutForegroundService.ACTION_CONFIGURE_ALERTS) {
                putExtra(WorkoutForegroundService.EXTRA_VIBRATION, vibration)
                putExtra(WorkoutForegroundService.EXTRA_SOUND, sound)
            }
            call.resolve(JSObject().apply {
                put("vibration", vibration)
                put("sound", sound)
            })
        } catch (e: Exception) { call.reject("Falha ao configurar avisos de descanso", e) }
    }

    @PluginMethod
    fun testRestAlert(call: PluginCall) {
        try {
            WorkoutForegroundService.send(context, WorkoutForegroundService.ACTION_TEST_REST_ALERT)
            call.resolve(JSObject().apply { put("posted", true) })
        } catch (e: Exception) { call.reject("Falha ao testar o aviso de descanso", e) }
    }

    @PluginMethod
    fun testWatchSetAction(call: PluginCall) {
        try {
            WorkoutForegroundService.send(context, WorkoutForegroundService.ACTION_TEST_WATCH_SET_ALERT)
            call.resolve(JSObject().apply { put("posted", true) })
        } catch (e: Exception) { call.reject("Falha ao testar o botão do relógio", e) }
    }

    @PluginMethod
    fun acknowledgeSetStart(call: PluginCall) {
        try {
            WorkoutForegroundService.send(context, WorkoutForegroundService.ACTION_ACK_SET_START) {
                putExtra(WorkoutForegroundService.EXTRA_REQUEST_ID, call.getString("requestId", ""))
                putExtra(WorkoutForegroundService.EXTRA_NEXT_EXERCISE, call.getString("exercise", ""))
                putExtra(WorkoutForegroundService.EXTRA_NEXT_SET, call.getInt("setNumber", 0) ?: 0)
                putExtra(WorkoutForegroundService.EXTRA_NEXT_ORDINAL, call.getInt("ordinal", -1) ?: -1)
            }
            call.resolve(JSObject().apply { put("acknowledged", true) })
        } catch (e: Exception) { call.reject("Falha ao confirmar início da série", e) }
    }

    @PluginMethod
    fun openNotificationSettings(call: PluginCall) {
        try {
            val intent = Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS).apply {
                putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, context.packageName)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
            call.resolve()
        } catch (e: Exception) { call.reject("Não foi possível abrir as notificações do Android", e) }
    }

    @PluginMethod
    fun getWorkoutState(call: PluginCall) {
        val p = context.getSharedPreferences(WorkoutForegroundService.PREFS, Context.MODE_PRIVATE)
        call.resolve(JSObject().apply {
            put("active", p.getBoolean(WorkoutForegroundService.KEY_ACTIVE, false))
            put("sessionId", p.getString(WorkoutForegroundService.KEY_SESSION, null))
            put("name", p.getString(WorkoutForegroundService.KEY_NAME, null))
            put("startedAt", p.getLong(WorkoutForegroundService.KEY_STARTED, 0L))
            put("totalSets", p.getInt(WorkoutForegroundService.KEY_TOTAL, 0))
            put("completedSets", p.getInt(WorkoutForegroundService.KEY_DONE, 0))
            put("currentExercise", p.getString(WorkoutForegroundService.KEY_EXERCISE, null))
            put("currentSet", p.getInt(WorkoutForegroundService.KEY_SET, 0))
            put("restEndAt", p.getLong(WorkoutForegroundService.KEY_REST_END, 0L))
            put("paused", p.getBoolean(WorkoutForegroundService.KEY_PAUSED, false))
            put("pendingSetStartedAt", p.getLong(WorkoutForegroundService.KEY_PENDING_SET_STARTED_AT, 0L))
            put("pendingSetExercise", p.getString(WorkoutForegroundService.KEY_PENDING_SET_EXERCISE, null))
            put("pendingSetNumber", p.getInt(WorkoutForegroundService.KEY_PENDING_SET_NUMBER, 0))
            put("pendingSetOrdinal", p.getInt(WorkoutForegroundService.KEY_PENDING_SET_ORDINAL, -1))
            put("pendingSetSession", p.getString(WorkoutForegroundService.KEY_PENDING_SET_SESSION, null))
            put("pendingSetRequestId", p.getString(WorkoutForegroundService.KEY_PENDING_REQUEST_ID, null))
        })
    }

    @PluginMethod
    fun dictateMeal(call: PluginCall) {
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, "pt-BR")
            putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
            putExtra(RecognizerIntent.EXTRA_PROMPT, "Diga as quantidades e os alimentos")
        }
        try {
            startActivityForResult(call, intent, "mealSpeechResult")
        } catch (e: Exception) {
            call.reject("Ditado indisponível neste aparelho", e)
        }
    }

    @ActivityCallback
    private fun mealSpeechResult(call: PluginCall?, result: ActivityResult) {
        val text = if (result.resultCode == android.app.Activity.RESULT_OK)
            result.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull() else null
        call?.resolve(JSObject().apply { put("text", text.orEmpty()) })
    }

    @PluginMethod
    fun pendingWater(call: PluginCall) {
        call.resolve(JSObject().apply { put("taps", TreinoAppWidgetProvider.pendingWater(context)) })
    }

    @PluginMethod
    fun updateWidgetState(call: PluginCall) {
        TreinoAppWidgetProvider.saveState(
            context,
            call.getString("nextWorkout", "Treino") ?: "Treino",
            call.getInt("weeklyDone", 0) ?: 0,
            call.getInt("weeklyTarget", 4) ?: 4,
            call.getInt("streak", 0) ?: 0,
            call.getString("nutritionDate", "") ?: "",
            (call.getDouble("kcal", 0.0) ?: 0.0).coerceAtLeast(0.0).toFloat(),
            (call.getDouble("protein", 0.0) ?: 0.0).coerceAtLeast(0.0).toFloat(),
            (call.getDouble("carbs", 0.0) ?: 0.0).coerceAtLeast(0.0).toFloat(),
            (call.getDouble("fat", 0.0) ?: 0.0).coerceAtLeast(0.0).toFloat(),
            (call.getDouble("goalKcal", 0.0) ?: 0.0).coerceAtLeast(0.0).toFloat(),
            call.getObject("movement"),
            goalProtein = (call.getDouble("goalProtein", 0.0) ?: 0.0).coerceAtLeast(0.0).toFloat(),
            goalCarbs = (call.getDouble("goalCarbs", 0.0) ?: 0.0).coerceAtLeast(0.0).toFloat(),
            goalFat = (call.getDouble("goalFat", 0.0) ?: 0.0).coerceAtLeast(0.0).toFloat(),
            nutritionProfile = call.getString("nutritionProfile", "") ?: "",
            hasWorkoutSuggestion = call.getBoolean("hasWorkoutSuggestion", false) == true,
            workoutDraftName = call.getString("workoutDraftName", "") ?: "",
            workoutDraftUntil = call.getLong("workoutDraftUntil", 0L) ?: 0L,
            weightHistory = call.getString("weightHistory"),
            waterEntries = call.getString("waterEntries"),
            waterMl = call.getInt("waterMl"),
            bottleMl = call.getInt("bottleMl"),
            waterAck = call.getArray("waterAck")?.let { ids ->
                (0 until ids.length()).map { ids.optString(it) }.toSet()
            } ?: emptySet(),
            waterGoalMl = call.getInt("waterGoalMl", 0) ?: 0,
        )
        call.resolve()
    }

    @PluginMethod
    fun openWidgetSettings(call: PluginCall) {
        activity.runOnUiThread {
            activity.startActivity(Intent(activity, com.treinoapp.app.widget.WidgetConfigActivity::class.java))
            call.resolve()
        }
    }


    @PluginMethod
    fun saveTextFile(call: PluginCall) {
        val content = call.getString("content") ?: return call.reject("content obrigatório")
        val requestedName = call.getString("fileName", "TreinoApp_relatorio.html") ?: "TreinoApp_relatorio.html"
        val fileName = sanitizeFileName(requestedName)
        val mimeType = call.getString("mimeType", "text/html") ?: "text/html"
        scope.launch {
            try {
                val result = saveToDownloads(fileName, mimeType, content.toByteArray(Charsets.UTF_8))
                resolve(call, JSObject().apply {
                    put("saved", true)
                    put("uri", result.first.toString())
                    put("location", result.second)
                })
            } catch (e: Exception) { reject(call, "Falha ao salvar arquivo em Downloads", e) }
        }
    }

    @PluginMethod
    fun saveBase64File(call: PluginCall) {
        val dataUrl = call.getString("dataUrl") ?: return call.reject("dataUrl obrigatório")
        val requestedName = call.getString("fileName", "TreinoApp_arquivo.bin") ?: "TreinoApp_arquivo.bin"
        val fileName = sanitizeFileName(requestedName)
        val mimeType = call.getString("mimeType", "application/octet-stream") ?: "application/octet-stream"
        scope.launch {
            try {
                val result = saveToDownloads(fileName, mimeType, decodeDataUrl(dataUrl))
                resolve(call, JSObject().apply {
                    put("saved", true)
                    put("uri", result.first.toString())
                    put("location", result.second)
                })
            } catch (e: Exception) { reject(call, "Falha ao salvar arquivo em Downloads", e) }
        }
    }

    @PluginMethod
    fun shareTextFile(call: PluginCall) {
        val content = call.getString("content") ?: return call.reject("content obrigatório")
        val requestedName = call.getString("fileName", "TreinoApp_relatorio.html") ?: "TreinoApp_relatorio.html"
        val fileName = sanitizeFileName(requestedName)
        val mimeType = call.getString("mimeType", "text/html") ?: "text/html"
        val title = call.getString("title", "Compartilhar pelo TreinoApp") ?: "Compartilhar pelo TreinoApp"
        scope.launch {
            try {
                shareBytes(fileName, mimeType, content.toByteArray(Charsets.UTF_8), title)
                resolve(call, JSObject().apply { put("shared", true) })
            } catch (e: Exception) { reject(call, "Falha ao abrir compartilhamento Android", e) }
        }
    }

    @PluginMethod
    fun saveImageToGallery(call: PluginCall) {
        val dataUrl = call.getString("dataUrl") ?: return call.reject("dataUrl obrigatório")
        val requestedName = call.getString("fileName", "TreinoApp_treino.png") ?: "TreinoApp_treino.png"
        val fileName = sanitizeFileName(requestedName).let { if (it.lowercase().endsWith(".png")) it else "$it.png" }
        scope.launch {
            try {
                val bytes = decodeDataUrl(dataUrl)
                val result = saveToPictures(fileName, "image/png", bytes)
                resolve(call, JSObject().apply {
                    put("saved", true)
                    put("uri", result.first.toString())
                    put("location", result.second)
                })
            } catch (e: Exception) { reject(call, "Falha ao salvar imagem na galeria", e) }
        }
    }

    @PluginMethod
    fun shareImage(call: PluginCall) {
        val dataUrl = call.getString("dataUrl") ?: return call.reject("dataUrl obrigatório")
        val requestedName = call.getString("fileName", "TreinoApp_treino.png") ?: "TreinoApp_treino.png"
        val fileName = sanitizeFileName(requestedName).let { if (it.lowercase().endsWith(".png")) it else "$it.png" }
        val title = call.getString("title", "Compartilhar treino") ?: "Compartilhar treino"
        scope.launch {
            try {
                shareBytes(fileName, "image/png", decodeDataUrl(dataUrl), title)
                resolve(call, JSObject().apply { put("shared", true) })
            } catch (e: Exception) { reject(call, "Falha ao compartilhar imagem", e) }
        }
    }

    @PluginMethod
    fun getHealthStatus(call: PluginCall) {
        scope.launch {
            try {
                val available = health.isAvailable()
                val granted = if (available) health.grantedPermissions() else emptySet()
                resolve(call, JSObject().apply {
                    put("available", available)
                    put("granted", available && granted.containsAll(health.requiredPermissions))
                    put("backgroundAvailable", available && health.backgroundReadAvailable())
                    put("backgroundGranted", PERMISSION_READ_HEALTH_DATA_IN_BACKGROUND in granted)
                    put("grantedCount", granted.size)
                    put("requiredCount", if (available) health.requestablePermissions().size else health.requiredPermissions.size)
                    put("readExercise", granted.contains(HealthPermission.getReadPermission(ExerciseSessionRecord::class)))
                    put("writeExercise", granted.contains(HealthPermission.getWritePermission(ExerciseSessionRecord::class)))
                    put("readHeartRate", granted.contains(HealthPermission.getReadPermission(HeartRateRecord::class)))
                    put("readCalories", granted.contains(HealthPermission.getReadPermission(TotalCaloriesBurnedRecord::class)))
                    put("readSteps", granted.contains(HealthPermission.getReadPermission(StepsRecord::class)))
                    put("readDistance", granted.contains(HealthPermission.getReadPermission(DistanceRecord::class)))
                    put("readActiveCalories", granted.contains(HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class)))
                    put("historyGranted", HealthPermission.PERMISSION_READ_HEALTH_DATA_HISTORY in granted)
                    put("readSleep", granted.contains(HealthPermission.getReadPermission(SleepSessionRecord::class)))
                    put("readRestingHeartRate", granted.contains(HealthPermission.getReadPermission(RestingHeartRateRecord::class)))
                    put("readHrv", granted.contains(HealthPermission.getReadPermission(HeartRateVariabilityRmssdRecord::class)))
                    put("readBodyFat", granted.contains(HealthPermission.getReadPermission(BodyFatRecord::class)))
                    put("readLeanBodyMass", granted.contains(HealthPermission.getReadPermission(LeanBodyMassRecord::class)))
                    put("writeNutrition", granted.contains(HealthPermission.getWritePermission(NutritionRecord::class)))
                })
            } catch (e: Exception) { reject(call, "Falha ao consultar Health Connect", e) }
        }
    }

    @PluginMethod
    fun getActivitySnapshot(call: PluginCall) {
        val days = call.getInt("days", 90) ?: 90
        scope.launch {
            try {
                val r = ActivityHealthRepository(context).snapshot(days)
                resolve(call, JSObject().apply {
                    put("available", r.available); put("generatedAt", r.generatedAt); put("zoneId", r.zoneId)
                    put("rangeStart", r.rangeStart); put("rangeEnd", r.rangeEnd)
                    put("readSteps", r.readSteps); put("readExercise", r.readExercise)
                    put("readActiveCalories", r.readActiveCalories); put("readCalories", r.readCalories)
                    put("readDistance", r.readDistance)
                    put("historyGranted", r.historyGranted); put("sessionsComplete", r.sessionsComplete)
                    put("duplicatesRemoved", r.duplicatesRemoved); put("errors", JSArray(r.errors))
                    put("readStatus", JSObject().apply {
                        r.readStatus.forEach { (key, status) -> put(key, JSObject().apply {
                            put("checkedAt", status.checkedAt); put("readAt", status.readAt); put("state", status.state)
                        }) }
                    })
                    put("daily", JSArray().apply {
                        r.daily.forEach { d -> put(JSObject().apply {
                            put("date", d.date); put("steps", d.steps)
                            put("activeKcal", d.activeKcal); put("totalKcal", d.totalKcal)
                        }) }
                    })
                    put("sessions", JSArray().apply {
                        r.sessions.forEach { s -> put(JSObject().apply {
                            put("id", s.id); put("sourcePackage", s.sourcePackage); put("source", s.source)
                            put("kind", s.kind); put("title", s.title); put("date", s.date)
                            put("startMs", s.startMs); put("endMs", s.endMs); put("minutes", s.minutes)
                            put("kcal", s.kcal); put("calorieKind", s.calorieKind)
                            put("sessionReadAt", s.sessionReadAt); put("kcalReadAt", s.kcalReadAt)
                            put("kcalCheckedAt", s.kcalCheckedAt); put("kcalReadState", s.kcalReadState)
                            put("avgHr", s.avgHr); put("distanceMeters", s.distanceMeters); put("distanceCoverage", s.distanceCoverage)
                            put("distanceComplete", s.distanceComplete); put("distanceReason", s.distanceReason)
                            put("distanceReadAt", s.distanceReadAt); put("distanceCheckedAt", s.distanceCheckedAt)
                            put("distanceReadState", s.distanceReadState)
                        }) }
                    })
                })
            } catch (e: Exception) { reject(call, "Falha ao ler cardio e passos do Health Connect", e) }
        }
    }

    @PluginMethod
    fun getRecoverySnapshot(call: PluginCall) {
        val days = call.getInt("days", 28) ?: 28
        scope.launch {
            try {
                val r = health.getRecoverySnapshot(days)
                resolve(call, JSObject().apply {
                    put("generatedAt", r.generatedAt)
                    put("sleepLastMinutes", r.sleepLastMinutes)
                    put("sleepLastStartMs", r.sleepLastStartMs)
                    put("sleepLastEndMs", r.sleepLastEndMs)
                    put("sleep7dAvgMinutes", r.sleep7dAvgMinutes)
                    put("restingHrLatest", r.restingHrLatest)
                    put("restingHr7dAvg", r.restingHr7dAvg)
                    put("restingHr28dAvg", r.restingHr28dAvg)
                    put("hrvLatestMs", r.hrvLatestMs)
                    put("hrv7dAvgMs", r.hrv7dAvgMs)
                    put("hrv28dAvgMs", r.hrv28dAvgMs)
                    put("weightKg", r.weightKg)
                    put("bodyFatPct", r.bodyFatPct)
                    put("leanMassKg", r.leanMassKg)
                    put("sleepSource", r.sleepSource)
                    put("restingHrSource", r.restingHrSource)
                    put("hrvSource", r.hrvSource)
                    put("bodySource", r.bodySource)
                    put("daily", JSArray().apply {
                        r.daily.forEach { day ->
                            put(JSObject().apply {
                                put("date", day.date)
                                put("sleepMinutes", day.sleepMinutes)
                                put("sleepStart", day.sleepStart)
                                put("sleepEnd", day.sleepEnd)
                                put("fatPct", day.fatPct)
                                put("leanKg", day.leanKg)
                                put("waterKg", day.waterKg)
                                put("origin", day.origin)
                                put("restingHr", day.restingHr)
                                put("hrvMs", day.hrvMs)
                                put("weightKg", day.weightKg)
                            })
                        }
                    })
                    put("permissions", JSArray(r.permissions))
                })
            } catch (e: Exception) { reject(call, "Falha ao ler recuperação do Health Connect", e) }
        }
    }

    @PluginMethod
    fun requestHealthPermissions(call: PluginCall) {
        (activity as? MainActivity)?.requestHealthPermissions(call) ?: call.reject("Activity indisponível")
    }

    @PluginMethod
    fun requestNutritionPermissions(call: PluginCall) {
        (activity as? MainActivity)?.requestNutritionPermissions(call) ?: call.reject("Activity indisponível")
    }

    @PluginMethod
    fun syncNutritionDay(call: PluginCall) {
        val date = call.getString("date")?.trim().orEmpty()
        val mealsArray = call.getArray("meals") ?: JSArray()
        if (!date.matches(Regex("\\d{4}-\\d{2}-\\d{2}"))) return call.reject("Data de alimentação inválida")
        scope.launch {
            try {
                val meals = mutableListOf<HealthConnectRepository.NutritionMealSync>()
                for (i in 0 until mealsArray.length()) {
                    val o = mealsArray.optJSONObject(i) ?: continue
                    val microsObject = o.optJSONObject("micros")
                    val micros = mutableMapOf<String, Double>()
                    if (microsObject != null) {
                        val keys = microsObject.keys()
                        while (keys.hasNext()) {
                            val key = keys.next()
                            val value = microsObject.optDouble(key, 0.0)
                            if (value.isFinite() && value > 0.0) micros[key] = value
                        }
                    }
                    meals += HealthConnectRepository.NutritionMealSync(
                        mealType = o.optString("mealType", "snack").take(24),
                        name = o.optString("name", "Refeição TreinoApp").ifBlank { "Refeição TreinoApp" }.take(120),
                        time = o.optString("time", "12:00").take(5),
                        kcal = o.optDouble("kcal", 0.0).coerceAtLeast(0.0),
                        protein = o.optDouble("protein", 0.0).coerceAtLeast(0.0),
                        carbs = o.optDouble("carbs", 0.0).coerceAtLeast(0.0),
                        fat = o.optDouble("fat", 0.0).coerceAtLeast(0.0),
                        fiber = o.optDouble("fiber", 0.0).coerceAtLeast(0.0),
                        sodiumMg = o.optDouble("sodium", 0.0).coerceAtLeast(0.0),
                        micros = micros,
                        version = o.optLong("version", System.currentTimeMillis()),
                    )
                }
                val result = health.syncNutritionDay(date, meals)
                resolve(call, JSObject().apply {
                    put("written", result.written)
                    put("deletedDay", result.deletedDay)
                    put("permissionGranted", result.permissionGranted)
                })
            } catch (e: Exception) { reject(call, "Falha ao sincronizar alimentação no Health Connect", e) }
        }
    }

    @PluginMethod
    fun findHealthMatch(call: PluginCall) {
        val start = longArg(call, "startMs")
        val end = longArg(call, "endMs")
        scope.launch {
            try { resolve(call, matchToJs(health.findBestExerciseMatch(start, end))) }
            catch (e: Exception) { reject(call, "Falha ao buscar treino no Health Connect", e) }
        }
    }

    @PluginMethod
    fun listHealthExercises(call: PluginCall) {
        val hours = call.getInt("hours", 12) ?: 12
        val targetStart = longArgOrNull(call, "targetStartMs")
        val targetEnd = longArgOrNull(call, "targetEndMs")
        scope.launch {
            try {
                val rows = health.listRecentExerciseSessions(hours, targetStart, targetEnd)
                val arr = JSArray()
                rows.forEach { r ->
                    arr.put(JSObject().apply {
                        put("recordId", r.recordId)
                        put("sourceApp", r.sourceApp)
                        put("title", r.title)
                        put("exerciseType", r.exerciseType)
                        put("startMs", r.startMs)
                        put("endMs", r.endMs)
                        put("durationMin", r.durationMin)
                        put("confidence", r.confidence)
                        put("overlapRatio", r.overlapRatio)
                        put("startDiffMin", r.startDiffMin)
                        put("endDiffMin", r.endDiffMin)
                        put("avgHr", r.avgHr)
                        put("maxHr", r.maxHr)
                        put("minHr", r.minHr)
                        put("kcal", r.kcal)
                    })
                }
                resolve(call, JSObject().apply { put("records", arr); put("count", rows.size) })
            } catch (e: Exception) { reject(call, "Falha ao listar exercícios do Health Connect", e) }
        }
    }

    @PluginMethod
    fun getHealthExerciseDetail(call: PluginCall) {
        val recordId = call.getString("recordId") ?: return call.reject("recordId obrigatório")
        val start = longArg(call, "startMs")
        val end = longArg(call, "endMs")
        scope.launch {
            try {
                val detail = health.getExerciseDetail(recordId, start, end)
                if (detail == null) resolve(call, JSObject().apply { put("found", false) })
                else resolve(call, matchToJs(detail))
            } catch (e: Exception) { reject(call, "Falha ao carregar detalhes da sessão Health", e) }
        }
    }

    @PluginMethod
    fun probeHealthConnect(call: PluginCall) {
        scope.launch {
            try {
                val p = health.probeHealthConnect()
                val perms = JSArray(); p.grantedPermissions.forEach { perms.put(it) }
                val samples = JSArray()
                p.sampleSessions.forEach { r ->
                    samples.put(JSObject().apply {
                        put("recordId", r.recordId); put("sourceApp", r.sourceApp); put("title", r.title); put("exerciseType", r.exerciseType)
                        put("startMs", r.startMs); put("endMs", r.endMs); put("durationMin", r.durationMin)
                    })
                }
                resolve(call, JSObject().apply {
                    put("available", p.available); put("sdkStatus", p.sdkStatus); put("packageName", p.packageName)
                    put("grantedPermissions", perms)
                    put("readExercise", p.readExerciseGranted); put("writeExercise", p.writeExerciseGranted)
                    put("readHeartRate", p.readHeartRateGranted); put("readCalories", p.readCaloriesGranted)
                    put("instant24Count", p.instant24Count); put("instant7dCount", p.instant7dCount); put("local24Count", p.local24Count); put("samsung7dCount", p.samsung7dCount)
                    put("heartRate24Count", p.heartRate24Count); put("calories24Count", p.calories24Count)
                    put("instant24Error", p.instant24Error); put("instant7dError", p.instant7dError); put("local24Error", p.local24Error); put("samsung7dError", p.samsung7dError)
                    put("heartRateError", p.heartRateError); put("caloriesError", p.caloriesError); put("samples", samples)
                })
            } catch (e: Exception) { reject(call, "Falha no diagnóstico nativo do Health Connect", e) }
        }
    }

    @PluginMethod
    fun saveHealthLink(call: PluginCall) {
        val sid = call.getString("sessionId") ?: return call.reject("sessionId obrigatório")
        scope.launch {
            try {
                db.workoutDao().updateHealthLink(
                    sessionId = sid,
                    state = call.getString("state", "linked") ?: "linked",
                    recordId = call.getString("recordId"),
                    sourceApp = call.getString("sourceApp"),
                    confidence = call.getDouble("confidence", 1.0) ?: 1.0,
                    avgHr = call.getDouble("avgHr"),
                    maxHr = call.getDouble("maxHr"),
                    minHr = call.getDouble("minHr"),
                    kcal = call.getDouble("kcal"),
                    healthStartMs = longArgOrNull(call, "startMs"),
                    healthEndMs = longArgOrNull(call, "endMs"),
                    healthTitle = call.getString("title"),
                    healthExerciseType = call.getInt("exerciseType"),
                    heartRateSampleCount = call.getInt("heartRateSampleCount", 0) ?: 0,
                    heartRateSamplesJson = call.getArray("heartRateSamples")?.toString(),
                )
                resolve(call, JSObject().apply { put("saved", true) })
            } catch (e: Exception) { reject(call, "Falha ao salvar vínculo Health Connect", e) }
        }
    }

    @PluginMethod
    fun getHealthSyncResults(call: PluginCall) {
        scope.launch {
            try {
                val rows = db.workoutDao().healthSyncedSessions(50)
                val arr = JSArray()
                rows.forEach { r ->
                    arr.put(JSObject().apply {
                        put("sessionId", r.sessionId); put("state", r.healthState); put("recordId", r.healthRecordId)
                        put("sourceApp", r.healthSourceApp); put("confidence", r.healthConfidence)
                        put("avgHr", r.healthAvgHr); put("maxHr", r.healthMaxHr); put("minHr", r.healthMinHr); put("kcal", r.healthKcal)
                        put("startMs", r.healthStartMs); put("endMs", r.healthEndMs); put("title", r.healthTitle); put("exerciseType", r.healthExerciseType)
                        put("heartRateSampleCount", r.healthSampleCount); put("heartRateSamplesJson", r.healthSamplesJson)
                        val ds = r.healthStartMs ?: r.startMs; val de = r.healthEndMs ?: r.endMs
                        put("durationMin", ((de-ds)/60_000L).coerceAtLeast(1L)); put("linkedAt", r.healthSyncedAt)
                    })
                }
                resolve(call, JSObject().apply { put("results", arr) })
            } catch (e: Exception) { reject(call, "Falha ao carregar resultados do Health Connect", e) }
        }
    }

    @PluginMethod
    fun writeHealthSession(call: PluginCall) {
        val sid = call.getString("sessionId") ?: return call.reject("sessionId obrigatório")
        val name = call.getString("name", "TreinoApp") ?: "TreinoApp"
        val start = longArg(call, "startMs")
        val end = longArg(call, "endMs")
        scope.launch {
            try {
                val result = health.writeStrengthSession(sid, name, start, end)
                if (result.written && result.recordId != null) {
                    db.workoutDao().updateHealthLink(
                        sessionId = sid, state = "written", recordId = result.recordId, sourceApp = context.packageName,
                        confidence = 1.0, avgHr = null, maxHr = null, minHr = null, kcal = null,
                        healthStartMs = start, healthEndMs = end, healthTitle = name, healthExerciseType = ExerciseSessionRecord.EXERCISE_TYPE_STRENGTH_TRAINING,
                        heartRateSampleCount = 0, heartRateSamplesJson = null,
                    )
                }
                resolve(call, JSObject().apply {
                    put("written", result.written); put("recordId", result.recordId); put("reason", result.reason); put("errorClass", result.errorClass)
                })
            } catch (e: Exception) { reject(call, "Falha ao gravar sessão no Health Connect", e) }
        }
    }

    @PluginMethod
    fun syncWeight(call: PluginCall) {
        val arr = call.getArray("localWeights") ?: JSArray()
        val local = mutableListOf<Pair<String, Double>>()
        for (i in 0 until arr.length()) {
            val o = arr.optJSONObject(i) ?: continue
            val date = o.optString("date")
            val kg = o.optDouble("kg", 0.0)
            if (date.isNotBlank() && kg > 0) local += date to kg
        }
        scope.launch {
            try {
                val r = health.syncWeight(local)
                resolve(call, JSObject().apply { put("latestKg", r.latestKg); put("latestDate", r.latestDate); put("written", r.written) })
            } catch (e: Exception) { reject(call, "Falha ao sincronizar peso", e) }
        }
    }

    @PluginMethod
    fun saveWorkoutMirror(call: PluginCall) {
        val sid = call.getString("sessionId") ?: return call.reject("sessionId obrigatório")
        val sets = call.getArray("sets") ?: JSArray()
        scope.launch {
            try {
                val session = WorkoutSessionEntity(
                    sessionId = sid,
                    templateId = call.getString("templateId"),
                    name = call.getString("name", "Treino") ?: "Treino",
                    startMs = longArg(call, "startMs"),
                    endMs = longArg(call, "endMs"),
                    durationSec = (call.getInt("durationSec", 0) ?: 0).toLong(),
                    completedSets = call.getInt("completedSets", sets.length()) ?: sets.length(),
                    totalSets = call.getInt("totalSets", sets.length()) ?: sets.length(),
                    sessionRpe = call.getDouble("sessionRpe"),
                    contextTagsJson = call.getArray("contextTags")?.toString(),
                    sessionNote = call.getString("sessionNote")?.trim()?.take(500),
                )
                val nativeSets = mutableListOf<WorkoutSetEntity>()
                for (i in 0 until sets.length()) {
                    val o = sets.optJSONObject(i) ?: continue
                    nativeSets += WorkoutSetEntity(
                        id = o.optString("id").ifBlank { UUID.randomUUID().toString() },
                        sessionId = sid,
                        exercise = o.optString("exercise"),
                        setNumber = o.optInt("setNumber"),
                        weight = o.optDouble("weight"),
                        reps = o.optInt("reps"),
                        setType = o.optString("setType", "workset"),
                        completedAt = o.optLong("completedAt", session.endMs),
                        rir = if (o.has("rir") && !o.isNull("rir")) o.optInt("rir") else null,
                        rpe = if (o.has("rpe") && !o.isNull("rpe")) o.optDouble("rpe") else null,
                        startedAt = if (o.has("startedAt") && !o.isNull("startedAt")) o.optLong("startedAt") else null,
                        restBeforeSec = if (o.has("restBeforeSec") && !o.isNull("restBeforeSec")) o.optInt("restBeforeSec") else null,
                        timingQuality = o.optString("timingQuality", "legacy").ifBlank { "legacy" },
                        loadMode = o.optString("loadMode", o.optJSONObject("loadSnapshot")?.optString("mode") ?: "legacy").ifBlank { "legacy" },
                    )
                }
                db.workoutDao().upsertSession(session)
                db.workoutDao().upsertSets(nativeSets)
                HealthSyncScheduler.scheduleSoon(context)
                resolve(call, JSObject().apply { put("saved", true); put("sets", nativeSets.size) })
            } catch (e: Exception) { reject(call, "Falha ao salvar espelho nativo", e) }
        }
    }

    @PluginMethod
    fun syncNutritionData(call: PluginCall) {
        val goalObject = call.data.optJSONObject("goal")
        val foodsArray = call.getArray("foods") ?: JSArray()
        val entriesArray = call.getArray("entries") ?: JSArray()
        val recipesArray = call.getArray("recipes") ?: JSArray()
        val mealTemplatesArray = call.getArray("mealTemplates") ?: JSArray()
        scope.launch {
            try {
                val goal = goalObject?.let { o ->
                    NutritionGoalEntity(
                        kcal = o.optDouble("kcal", 0.0).coerceAtLeast(0.0),
                        protein = o.optDouble("protein", 0.0).coerceAtLeast(0.0),
                        carbs = o.optDouble("carbs", 0.0).coerceAtLeast(0.0),
                        fat = o.optDouble("fat", 0.0).coerceAtLeast(0.0),
                        microsJson = (o.optJSONObject("micros") ?: JSObject()).toString(),
                        updatedAt = o.optLong("updatedAt", System.currentTimeMillis()),
                    )
                }
                val foods = mutableListOf<NutritionFoodEntity>()
                for (i in 0 until foodsArray.length()) {
                    val o = foodsArray.optJSONObject(i) ?: continue
                    val id = o.optString("id").trim()
                    val name = o.optString("name").trim()
                    if (id.isBlank() || name.isBlank()) continue
                    foods += NutritionFoodEntity(
                        id = id,
                        name = name.take(160),
                        brand = o.optString("brand").trim().take(120),
                        servingName = o.optString("servingName", "porção").trim().ifBlank { "porção" }.take(60),
                        servingGrams = o.optDouble("servingGrams", 100.0).coerceAtLeast(0.1),
                        kcal100 = o.optDouble("kcal100", 0.0).coerceAtLeast(0.0),
                        protein100 = o.optDouble("protein100", 0.0).coerceAtLeast(0.0),
                        carbs100 = o.optDouble("carbs100", 0.0).coerceAtLeast(0.0),
                        fat100 = o.optDouble("fat100", 0.0).coerceAtLeast(0.0),
                        fiber100 = o.optDouble("fiber100", 0.0).coerceAtLeast(0.0),
                        sodium100 = o.optDouble("sodium100", 0.0).coerceAtLeast(0.0),
                        favorite = o.optBoolean("favorite", false),
                        source = o.optString("source", "manual").trim().ifBlank { "manual" }.take(24),
                        sourceId = o.optString("sourceId").trim().take(120),
                        barcode = o.optString("barcode").trim().take(48),
                        measuresJson = (o.optJSONArray("measures") ?: JSArray()).toString(),
                        microsJson = (o.optJSONObject("micros100") ?: JSObject()).toString(),
                        createdAt = o.optLong("createdAt", System.currentTimeMillis()),
                        updatedAt = o.optLong("updatedAt", System.currentTimeMillis()),
                        lastUsedAt = o.optLong("lastUsedAt", 0L),
                    )
                }
                val entries = mutableListOf<NutritionEntryEntity>()
                for (i in 0 until entriesArray.length()) {
                    val o = entriesArray.optJSONObject(i) ?: continue
                    val id = o.optString("id").trim()
                    val date = o.optString("date").trim()
                    val name = o.optString("name").trim()
                    if (id.isBlank() || date.isBlank() || name.isBlank()) continue
                    entries += NutritionEntryEntity(
                        id = id,
                        date = date.take(10),
                        time = o.optString("time").trim().take(5),
                        mealType = o.optString("mealType", "snack").trim().ifBlank { "snack" }.take(24),
                        foodId = o.optString("foodId").trim().takeIf { it.isNotBlank() },
                        name = name.take(160),
                        grams = o.optDouble("grams", 0.0).coerceAtLeast(0.0),
                        kcal = o.optDouble("kcal", 0.0).coerceAtLeast(0.0),
                        protein = o.optDouble("protein", 0.0).coerceAtLeast(0.0),
                        carbs = o.optDouble("carbs", 0.0).coerceAtLeast(0.0),
                        fat = o.optDouble("fat", 0.0).coerceAtLeast(0.0),
                        fiber = o.optDouble("fiber", 0.0).coerceAtLeast(0.0),
                        sodium = o.optDouble("sodium", 0.0).coerceAtLeast(0.0),
                        microsJson = (o.optJSONObject("micros") ?: JSObject()).toString(),
                        createdAt = o.optLong("createdAt", System.currentTimeMillis()),
                        updatedAt = o.optLong("updatedAt", System.currentTimeMillis()),
                    )
                }
                val recipes = mutableListOf<NutritionRecipeEntity>()
                for (i in 0 until recipesArray.length()) {
                    val o = recipesArray.optJSONObject(i) ?: continue
                    val id = o.optString("id").trim()
                    val name = o.optString("name").trim()
                    if (id.isBlank() || name.isBlank()) continue
                    recipes += NutritionRecipeEntity(
                        id = id,
                        name = name.take(160),
                        yieldGrams = o.optDouble("yieldGrams", 0.0).coerceAtLeast(0.0),
                        servings = o.optDouble("servings", 1.0).coerceAtLeast(1.0),
                        itemsJson = (o.optJSONArray("items") ?: JSArray()).toString(),
                        favorite = o.optBoolean("favorite", false),
                        createdAt = o.optLong("createdAt", System.currentTimeMillis()),
                        updatedAt = o.optLong("updatedAt", System.currentTimeMillis()),
                        lastUsedAt = o.optLong("lastUsedAt", 0L),
                    )
                }
                val mealTemplates = mutableListOf<NutritionMealTemplateEntity>()
                for (i in 0 until mealTemplatesArray.length()) {
                    val o = mealTemplatesArray.optJSONObject(i) ?: continue
                    val id = o.optString("id").trim()
                    val name = o.optString("name").trim()
                    if (id.isBlank() || name.isBlank()) continue
                    mealTemplates += NutritionMealTemplateEntity(
                        id = id,
                        name = name.take(160),
                        mealType = o.optString("mealType", "snack").trim().ifBlank { "snack" }.take(24),
                        itemsJson = (o.optJSONArray("items") ?: JSArray()).toString(),
                        createdAt = o.optLong("createdAt", System.currentTimeMillis()),
                        updatedAt = o.optLong("updatedAt", System.currentTimeMillis()),
                        lastUsedAt = o.optLong("lastUsedAt", 0L),
                    )
                }
                db.workoutDao().replaceAllNutrition(goal, foods, entries, recipes, mealTemplates)
                TreinoAppWidgetProvider.refreshNutrition(context)
                resolve(call, JSObject().apply {
                    put("synced", true)
                    put("foods", foods.size)
                    put("entries", entries.size)
                    put("recipes", recipes.size)
                    put("mealTemplates", mealTemplates.size)
                })
            } catch (e: Exception) { reject(call, "Falha ao sincronizar dados de alimentação", e) }
        }
    }

    @PluginMethod
    fun syncNativeDatabase(call: PluginCall) {
        val arr = call.getArray("records") ?: JSArray()
        val replace = call.getBoolean("replace", false) ?: false
        scope.launch {
            try {
                val sets = mutableListOf<WorkoutSetEntity>()
                for (i in 0 until arr.length()) {
                    val o = arr.optJSONObject(i) ?: continue
                    val sid = o.optString("sessionId").ifBlank { "legacy_${o.optString("data")}" }
                    sets += WorkoutSetEntity(
                        id = o.optString("id").ifBlank { UUID.randomUUID().toString() },
                        sessionId = sid,
                        exercise = o.optString("exercicio"),
                        setNumber = o.optInt("numSerie"),
                        weight = o.optDouble("carga"),
                        reps = o.optInt("reps"),
                        setType = o.optString("setType", "workset"),
                        completedAt = o.optLong("completedAt", o.optLong("finishedAt", 0L)),
                        rir = if (o.has("rir") && !o.isNull("rir")) o.optInt("rir") else null,
                        rpe = if (o.has("rpe") && !o.isNull("rpe")) o.optDouble("rpe") else null,
                        startedAt = if (o.has("setStartedAt") && !o.isNull("setStartedAt")) o.optLong("setStartedAt") else null,
                        restBeforeSec = if (o.has("restBeforeSec") && !o.isNull("restBeforeSec")) o.optInt("restBeforeSec") else null,
                        timingQuality = o.optString("timingQuality", "legacy").ifBlank { "legacy" },
                        loadMode = o.optString("loadMode", o.optJSONObject("loadSnapshot")?.optString("mode") ?: "legacy").ifBlank { "legacy" },
                    )
                }
                if (replace) db.workoutDao().replaceAllLegacy(sets) else db.workoutDao().upsertLegacySets(sets)
                resolve(call, JSObject().apply { put("synced", sets.size); put("replace", replace) })
            } catch (e: Exception) { reject(call, "Falha ao sincronizar banco nativo", e) }
        }
    }


    private fun longArgOrNull(call: PluginCall, key: String): Long? {
        val raw = call.data.opt(key)
        return when (raw) {
            is Number -> raw.toLong()
            is String -> raw.toLongOrNull() ?: raw.toDoubleOrNull()?.toLong()
            else -> null
        }
    }

    private fun longArg(call: PluginCall, key: String, default: Long = 0L): Long =
        longArgOrNull(call, key) ?: default

    private fun sanitizeFileName(name: String): String {
        val cleaned = name.map { ch ->
            if (ch.code < 32 || ch == '\\' || ch == '/' || ch == ':' || ch == '*' || ch == '?' || ch == '"' || ch == '<' || ch == '>' || ch == '|') '_' else ch
        }.joinToString("").trim().take(120)
        return cleaned.ifBlank { "TreinoApp_arquivo" }
    }

    private fun decodeDataUrl(dataUrl: String): ByteArray {
        val base64 = dataUrl.substringAfter(',', dataUrl)
        return Base64.decode(base64, Base64.DEFAULT)
    }

    private fun ensureLegacyStoragePermission() {
        if (Build.VERSION.SDK_INT <= 28 && ContextCompat.checkSelfPermission(context, Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
            throw SecurityException("Permissão de armazenamento não concedida")
        }
    }

    private fun saveToDownloads(fileName: String, mimeType: String, bytes: ByteArray): Pair<Uri, String> {
        if (Build.VERSION.SDK_INT >= 29) {
            val values = ContentValues().apply {
                put(MediaStore.MediaColumns.DISPLAY_NAME, fileName)
                put(MediaStore.MediaColumns.MIME_TYPE, mimeType)
                put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/TreinoApp")
                put(MediaStore.MediaColumns.IS_PENDING, 1)
            }
            val uri = context.contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                ?: throw IllegalStateException("Android não criou o arquivo em Downloads")
            try {
                context.contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                    ?: throw IllegalStateException("Android não abriu o arquivo para gravação")
                values.clear(); values.put(MediaStore.MediaColumns.IS_PENDING, 0)
                context.contentResolver.update(uri, values, null, null)
                return uri to "Downloads/TreinoApp/$fileName"
            } catch (e: Exception) {
                context.contentResolver.delete(uri, null, null)
                throw e
            }
        }
        ensureLegacyStoragePermission()
        val base = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "TreinoApp").apply { mkdirs() }
        val file = File(base, fileName)
        FileOutputStream(file).use { it.write(bytes) }
        MediaScannerConnection.scanFile(context, arrayOf(file.absolutePath), arrayOf(mimeType), null)
        return Uri.fromFile(file) to file.absolutePath
    }

    private fun saveToPictures(fileName: String, mimeType: String, bytes: ByteArray): Pair<Uri, String> {
        if (Build.VERSION.SDK_INT >= 29) {
            val values = ContentValues().apply {
                put(MediaStore.MediaColumns.DISPLAY_NAME, fileName)
                put(MediaStore.MediaColumns.MIME_TYPE, mimeType)
                put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/TreinoApp")
                put(MediaStore.MediaColumns.IS_PENDING, 1)
            }
            val uri = context.contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
                ?: throw IllegalStateException("Android não criou a imagem na galeria")
            try {
                context.contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                    ?: throw IllegalStateException("Android não abriu a imagem para gravação")
                values.clear(); values.put(MediaStore.MediaColumns.IS_PENDING, 0)
                context.contentResolver.update(uri, values, null, null)
                return uri to "Galeria/TreinoApp/$fileName"
            } catch (e: Exception) {
                context.contentResolver.delete(uri, null, null)
                throw e
            }
        }
        ensureLegacyStoragePermission()
        val base = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES), "TreinoApp").apply { mkdirs() }
        val file = File(base, fileName)
        FileOutputStream(file).use { it.write(bytes) }
        MediaScannerConnection.scanFile(context, arrayOf(file.absolutePath), arrayOf(mimeType), null)
        return Uri.fromFile(file) to file.absolutePath
    }

    private fun shareBytes(fileName: String, mimeType: String, bytes: ByteArray, title: String) {
        val dir = File(context.cacheDir, "shared").apply { mkdirs() }
        dir.listFiles()?.filter { it.isFile && System.currentTimeMillis() - it.lastModified() > 24 * 60 * 60 * 1000L }?.forEach { it.delete() }
        val file = File(dir, fileName)
        FileOutputStream(file).use { it.write(bytes) }
        val uri = FileProvider.getUriForFile(context, context.packageName + ".fileprovider", file)
        val send = Intent(Intent.ACTION_SEND).apply {
            type = mimeType
            putExtra(Intent.EXTRA_STREAM, uri)
            clipData = ClipData.newRawUri(fileName, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        val chooser = Intent.createChooser(send, title)
        activity.runOnUiThread { activity.startActivity(chooser) }
    }

    private fun matchToJs(m: HealthConnectRepository.Match) = JSObject().apply {
        put("found", m.found); put("confidence", m.confidence); put("recordId", m.recordId)
        put("sourceApp", m.sourceApp); put("title", m.title); put("exerciseType", m.exerciseType)
        put("startMs", m.startMs); put("endMs", m.endMs); put("durationMin", m.durationMin)
        put("avgHr", m.avgHr); put("maxHr", m.maxHr); put("minHr", m.minHr); put("kcal", m.kcal)
        put("heartRateSampleCount", m.heartRateSampleCount)
        val hr = JSArray()
        m.heartRateSamples.forEach { point ->
            hr.put(JSObject().apply { put("timeMs", point.timeMs); put("bpm", point.bpm) })
        }
        put("heartRateSamples", hr)
        put("candidateCount", m.candidateCount); put("overlapRatio", m.overlapRatio)
        put("startDiffMin", m.startDiffMin); put("endDiffMin", m.endDiffMin)
    }

    private fun serviceCall(call: PluginCall, action: String) {
        try { WorkoutForegroundService.send(context, action); call.resolve() }
        catch (e: Exception) { call.reject("Falha no serviço de treino", e) }
    }

    private fun resolve(call: PluginCall, result: JSObject) = activity.runOnUiThread { call.resolve(result) }
    private fun reject(call: PluginCall, message: String, error: Exception) = activity.runOnUiThread { call.reject(message, error) }
}
