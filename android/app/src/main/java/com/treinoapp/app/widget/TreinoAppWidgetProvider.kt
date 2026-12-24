package com.treinoapp.app.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.util.SizeF
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import com.treinoapp.app.MainActivity
import com.treinoapp.app.R
import com.treinoapp.app.nativebridge.WorkoutForegroundService
import com.treinoapp.app.data.TreinoDatabase
import java.time.LocalDate
import java.time.ZoneId
import java.time.temporal.TemporalAdjusters
import java.time.DayOfWeek
import java.time.Instant
import java.time.format.DateTimeFormatter
import java.util.Locale
import java.text.NumberFormat
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import org.json.JSONObject
import org.json.JSONArray
import kotlin.math.max

open class TreinoAppWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { updateOne(context, it) }
        val pending = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try { refreshNutrition(context) } finally { pending.finish() }
        }
    }

    override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) {
        updateOne(context, id)
    }

    override fun onDeleted(context: Context, ids: IntArray) { WidgetConfiguration.remove(context, ids) }

    override fun onRestored(context: Context, oldIds: IntArray, newIds: IntArray) {
        // Launcher IDs belong to this device; migrate only matching restored instances.
        oldIds.zip(newIds).forEach { (old, new) ->
            val mode = WidgetConfiguration.defaultMode(AppWidgetManager.getInstance(context).getAppWidgetInfo(new)?.provider?.className)
            WidgetConfiguration.save(context, new, WidgetConfiguration.load(context, old, mode))
        }
        WidgetConfiguration.remove(context, oldIds.filter { it !in newIds }.toIntArray())
        newIds.forEach { updateOne(context, it) }
    }

    companion object {
        private const val WIDGET_PREFS = "treino_widget_state"
        private const val WATER_QUEUE = "pendingWaterTaps"
        private val bottles = 1..5000
        private val nutritionLock = Any()
        fun pendingWater(context: Context): JSONArray = synchronized(nutritionLock) {
            val prefs = context.getSharedPreferences(WIDGET_PREFS, Context.MODE_PRIVATE)
            JSONArray(prefs.getString(WATER_QUEUE, "[]") ?: "[]")
        }

        fun waterList(context: Context): List<Int> = synchronized(nutritionLock) {
            val prefs = context.getSharedPreferences(WIDGET_PREFS, Context.MODE_PRIVATE)
            val date = LocalDate.now().toString()
            val base = JSONArray(prefs.getString("waterEntries", "[]") ?: "[]")
            val list = mutableListOf<Int>()
            if (prefs.getString("waterDate", "") == date) for (i in 0 until base.length()) list.add(base.getInt(i))
            val pending = pendingWater(context)
            for (i in 0 until pending.length()) {
                val tap = pending.getJSONObject(i)
                if (tap.optString("date") != date) continue
                val value = tap.getInt("ml")
                if (value > 0) list.add(value) else if (list.lastOrNull() == -value) list.removeAt(list.lastIndex)
            }
            list
        }

        fun queueWater(context: Context, undo: Boolean = false) = synchronized(nutritionLock) {
            val prefs = context.getSharedPreferences(WIDGET_PREFS, Context.MODE_PRIVATE)
            val ml = if (undo) -(waterList(context).lastOrNull() ?: return@synchronized false) else prefs.getInt("bottleMl", 500).takeIf { it in bottles } ?: 500
            val tap = JSONObject().put("id", java.util.UUID.randomUUID().toString())
                .put("date", LocalDate.now().toString()).put("ml", ml)
            prefs.edit().putString(WATER_QUEUE, pendingWater(context).put(tap).toString()).commit()
        }

        fun updateAll(context: Context) { MiniWidget.refresh(context); WidgetConfiguration.installed(context).forEach { updateOne(context, it) } }

        fun updateOne(context: Context, id: Int) {
            if (privateWidget19(context, id)) return
            val manager = AppWidgetManager.getInstance(context)
            val provider = manager.getAppWidgetInfo(id)?.provider ?: return
            if (provider.className !in WidgetConfiguration.providers.map { it.name }) return
            val settings = WidgetConfiguration.load(context, id, WidgetConfiguration.defaultMode(provider.className))
            val options = manager.getAppWidgetOptions(id)
            val views = if (Build.VERSION.SDK_INT >= 31) {
                val heights = when (settings.mode) {
                    WidgetMode.COMBINED -> listOf(184, 240, 320, 432, 510)
                    WidgetMode.NUTRITION -> listOf(156, 240, 320, 432, 510)
                    else -> listOf(156, 240, 320)
                }
                RemoteViews(listOf(170, 225, 275).flatMap { width -> heights.map { height ->
                    SizeF(width.toFloat(), height.toFloat()) to buildViewsForSize(context, id, settings, height, width)
                } }.toMap())
            } else buildViewsForSize(context, id, settings,
                options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 300),
                options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 270))
            manager.updateAppWidget(id, views)
        }

        suspend fun refreshNutrition(context: Context) {
            runCatching {
                val dao = TreinoDatabase.get(context).workoutDao()
                val date = LocalDate.now().toString()
                val entries = dao.nutritionEntriesForDate(date)
                val goal = dao.nutritionGoal()
                val changed = synchronized(nutritionLock) {
                    val prefs = context.getSharedPreferences(WIDGET_PREFS, Context.MODE_PRIVATE)
                    val previousDate = prefs.getString("nutritionDate", "").orEmpty()
                    val webDate = prefs.getString("nutritionWebDate", "").orEmpty()
                    if (webDate == date || entries.isEmpty()) return@synchronized false
                    val edit = prefs.edit().putString("nutritionDate", date)
                        .putFloat("nutritionKcal", entries.sumOf { it.kcal }.toFloat())
                        .putFloat("nutritionProtein", entries.sumOf { it.protein }.toFloat())
                        .putFloat("nutritionCarbs", entries.sumOf { it.carbs }.toFloat())
                        .putFloat("nutritionFat", entries.sumOf { it.fat }.toFloat())
                    // Uma meta copiada da Web pertence ao perfil da data em que foi calculada.
                    if (webDate.isBlank()) {
                        edit.putFloat("nutritionGoalKcal", (goal?.kcal ?: 0.0).toFloat())
                            .putFloat("nutritionGoalProtein", (goal?.protein ?: 0.0).toFloat())
                            .putFloat("nutritionGoalCarbs", (goal?.carbs ?: 0.0).toFloat())
                            .putFloat("nutritionGoalFat", (goal?.fat ?: 0.0).toFloat())
                            .putString("nutritionGoalDate", date)
                    } else if (previousDate != date && !prefs.contains("nutritionGoalDate")) {
                        edit.putString("nutritionGoalDate", webDate)
                    }
                    edit.apply()
                    true
                }
                if (changed) updateAll(context)
            }
        }

        fun saveState(context: Context, nextWorkout: String, weeklyDone: Int, weeklyTarget: Int, streak: Int,
            nutritionDate: String, kcal: Float, protein: Float, carbs: Float, fat: Float, goalKcal: Float,
            movement: JSONObject? = null,
            goalProtein: Float = 0f, goalCarbs: Float = 0f, goalFat: Float = 0f,
            nutritionProfile: String = "",
            hasWorkoutSuggestion: Boolean = nextWorkout.isNotBlank() && nextWorkout != "Treino",
            workoutDraftName: String = "",
            workoutDraftUntil: Long = 0L,
            weightHistory: String? = null,
            waterEntries: String? = null,
            waterMl: Int? = null,
            waterGoalMl: Int = 0,
            bottleMl: Int? = null,
            waterAck: Set<String> = emptySet(),
        ) {
            val edit = context.getSharedPreferences(WIDGET_PREFS, Context.MODE_PRIVATE).edit()
                .putString("nextWorkout", nextWorkout).putInt("weeklyDone", weeklyDone)
                .putInt("weeklyTarget", weeklyTarget).putInt("streak", streak)
                .putString("nutritionDate", nutritionDate).putFloat("nutritionKcal", kcal)
                .putFloat("nutritionProtein", protein).putFloat("nutritionCarbs", carbs)
                .putFloat("nutritionFat", fat).putFloat("nutritionGoalKcal", goalKcal)
                .putFloat("nutritionGoalProtein", goalProtein).putFloat("nutritionGoalCarbs", goalCarbs)
                .putFloat("nutritionGoalFat", goalFat)
                .putString("nutritionGoalDate", nutritionDate)
                .putBoolean("hasWorkoutSuggestion", hasWorkoutSuggestion)
                .putString("workoutDraftName", workoutDraftName.take(120))
                .putLong("workoutDraftUntil", workoutDraftUntil)
            if (bottleMl != null && bottleMl in bottles) edit.putInt("bottleMl", bottleMl)
            if (weightHistory != null) edit.putString("weightHistory", weightHistory)
            if (waterEntries != null) edit.putString("waterEntries", waterEntries)
            if (waterMl != null) {
                edit.putString("waterDate", nutritionDate)
                    .putInt("waterMl", waterMl.coerceAtLeast(0))
                    .putInt("waterGoalMl", waterGoalMl.coerceAtLeast(0))
            }
            if (nutritionProfile in setOf("standard", "training", "rest")) {
                edit.putString("nutritionProfile", nutritionProfile).putString("nutritionWebDate", nutritionDate)
            }
            if (movement != null) {
                for (key in listOf("date", "weekStart", "weekEnd", "zoneId", "stepsState", "cardioState"))
                    edit.putString("movement.$key", movement.optString(key, ""))
                for (key in listOf("steps", "minutes", "sessions", "stepsGoal", "minutesGoal", "sessionsGoal",
                    "sleepMin", "restBpm", "workoutMin", "workoutCount", "workoutKnown", "workoutKcal")) {
                    val value = if (movement.isNull(key)) -1.0 else movement.optDouble(key, -1.0)
                    edit.putFloat("movement.$key", if (value.isFinite() && value >= 0) value.toFloat() else -1f)
                }
                for (key in listOf("stepsReadAt", "cardioReadAt")) {
                    val value = movement.optLong(key, 0L)
                    edit.putLong("movement.$key", if (value in 1..System.currentTimeMillis()) value else 0L)
                }
                edit.putBoolean("movement.partial", movement.optBoolean("partial", true))
            }
            synchronized(nutritionLock) {
                // Commit the new base total and remove only taps included in that snapshot.
                if (waterMl != null && waterAck.isNotEmpty()) {
                    val pending = pendingWater(context)
                    val remaining = JSONArray()
                    for (i in 0 until pending.length()) {
                        val tap = pending.getJSONObject(i)
                        if (tap.optString("id") !in waterAck) remaining.put(tap)
                    }
                    if (remaining.length() != pending.length()) edit.putString(WATER_QUEUE, remaining.toString())
                }
                edit.apply()
            }
            updateAll(context)
        }

        internal fun buildViewsForSize(context: Context, id: Int, settings: WidgetOptions, height: Int, width: Int = 275): RemoteViews {
            // Only the launcher animates the tint. No service or extra widget updates.
            val ambient = settings.ambient && android.animation.ValueAnimator.areAnimatorsEnabled() &&
                context.getSystemService(android.os.PowerManager::class.java)?.isPowerSaveMode != true
            val views = RemoteViews(context.packageName, if (ambient) R.layout.widget_ambient else R.layout.widget_dashboard)
            val background = if (settings.translucent) R.drawable.widget_translucent else R.drawable.widget_background
            views.setInt(if (ambient) R.id.widgetAmbientRoot else R.id.widgetRoot, "setBackgroundResource", background)
            if (ambient) views.setInt(R.id.widgetRoot, "setBackgroundResource", 0)
            val prefs = context.getSharedPreferences(WIDGET_PREFS, Context.MODE_PRIVATE)
            val workout = context.getSharedPreferences(WorkoutForegroundService.PREFS, Context.MODE_PRIVATE)
            val combined = settings.mode == WidgetMode.COMBINED
            val food = settings.mode == WidgetMode.NUTRITION
            val training = settings.mode == WidgetMode.WORKOUT
            val movement = settings.mode == WidgetMode.MOVEMENT
            val scale = context.resources.configuration.fontScale.coerceAtLeast(1f)
            val contentHeight = (height - 109) / scale
            val narrow = width / scale < 224
            val medium = !settings.compact && (height - 117) / scale >= 111
            val large = !settings.compact && (height - 166) / scale >= 134
            fun dp(value: Int) = (value * context.resources.displayMetrics.density).toInt()
            if (!medium) {
                val pad = dp(8)
                views.setViewPadding(R.id.widgetRoot, pad, pad, pad, pad)
            }
            val summarySize = when {
                large && !narrow -> 17f
                contentHeight >= 60 -> 14f
                else -> 12f
            }
            if (combined) {
                val gap = dp(when { large -> 5; medium -> 3; contentHeight >= 60 -> 2; else -> 0 })
                for (section in listOf(R.id.widgetNutritionSection, R.id.widgetTrainingSection, R.id.widgetMovementSection))
                    views.setViewPadding(section, 0, gap, 0, gap)
            }
            val today = LocalDate.now()
            val locale = Locale.forLanguageTag("pt-BR")
            val dateFormat = DateTimeFormatter.ofPattern("dd/MM", locale)
            val whole = NumberFormat.getIntegerInstance(locale)
            val precise = NumberFormat.getNumberInstance(locale).apply { maximumFractionDigits = 1 }
            fun count(value: Number?) = value?.let { whole.format(it) } ?: "—"
            fun grams(value: Float?) = value?.let { precise.format(it.toDouble()) } ?: "—"
            fun number(key: String) = prefs.getFloat(key, -1f).takeIf { it.isFinite() && it >= 0f }
            fun progress(value: Float?, target: Float?, maximum: Int) =
                if (value != null && target != null && target > 0) (value.toDouble() / target * maximum).coerceIn(0.0, maximum.toDouble()).toInt() else 0
            fun visible(view: Int, show: Boolean) = views.setViewVisibility(view, if (show) View.VISIBLE else View.GONE)
            fun text(view: Int, value: CharSequence) = views.setTextViewText(view, value)
            fun size(view: Int, sp: Float) = views.setTextViewTextSize(view, TypedValue.COMPLEX_UNIT_SP, sp)
            fun pending(kind: String, tab: String, extra: String? = null): PendingIntent {
                val intent = Intent(context, MainActivity::class.java).apply {
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                    data = Uri.parse("treinoapp-widget://$id/$kind")
                    putExtra("openTab", tab)
                    if (extra != null) putExtra(extra, true)
                }
                return PendingIntent.getActivity(context, id, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            }
            val openDiary = pending("diary", "nutricao", "openFoodToday")
            val openText = pending("meal-text", "nutricao", "addMealText")
            val openWater = pending("water", "nutricao", "openWaterToday")
            val openMovement = pending("movement", "progresso", "openActivity")
            val openTraining = pending("train-list", "treinar")

            val now = System.currentTimeMillis()
            val active = workout.getBoolean(WorkoutForegroundService.KEY_ACTIVE, false)
            val paused = active && workout.getBoolean(WorkoutForegroundService.KEY_PAUSED, false)
            val draft = prefs.getString("workoutDraftName", "").orEmpty()
                .takeIf { prefs.getLong("workoutDraftUntil", 0L) > now }.orEmpty()
            val suggested = prefs.getString("nextWorkout", "").orEmpty()
            val canStartSuggested = prefs.getBoolean("hasWorkoutSuggestion", suggested.isNotBlank() && suggested != "Treino")
            val continuing = active || draft.isNotBlank()
            val workoutName = when {
                active -> workout.getString(WorkoutForegroundService.KEY_NAME, "").orEmpty().ifBlank { "Treino em andamento" }
                draft.isNotBlank() -> draft
                canStartSuggested -> suggested
                else -> "Treino em branco"
            }
            val done = workout.getInt(WorkoutForegroundService.KEY_DONE, 0).coerceAtLeast(0)
            val total = workout.getInt(WorkoutForegroundService.KEY_TOTAL, 0).coerceAtLeast(0)
            val weeklyDone = prefs.getInt("weeklyDone", 0).coerceAtLeast(0)
            val weeklyTarget = prefs.getInt("weeklyTarget", 4).coerceAtLeast(1)
            val start = workout.getLong(WorkoutForegroundService.KEY_STARTED, 0L)
            val pauseStart = workout.getLong(WorkoutForegroundService.KEY_PAUSED_AT, now)
            val pausedMs = workout.getLong(WorkoutForegroundService.KEY_PAUSED_TOTAL, 0L) + if (paused) max(0L, now - pauseStart) else 0L
            val minutes = if (active && start > 0L) (now - start - pausedMs).coerceAtLeast(0L) / 60_000L else 0L
            val exercise = workout.getString(WorkoutForegroundService.KEY_EXERCISE, "").orEmpty()
            val trainingAction = when {
                continuing -> "Continuar treino"
                canStartSuggested -> "Iniciar treino"
                else -> "Treino em branco"
            }
            val goTraining = pending("workout", "treinar", when {
                continuing -> "resumeWorkout"
                canStartSuggested -> "startNextWorkout"
                else -> "startBlankWorkout"
            })

            val savedDay = prefs.getString("nutritionDate", "").orEmpty()
            val foodToday = savedDay == today.toString()
            val goalToday = prefs.getString("nutritionGoalDate", savedDay) == today.toString()
            val kcal = number("nutritionKcal").takeIf { foodToday }
            val goal = number("nutritionGoalKcal").takeIf { goalToday && it != null && it > 0 }
            val profile = when (prefs.getString("nutritionProfile", "")) {
                "training" -> "Meta de treino"
                "rest" -> "Meta de descanso"
                else -> "Meta padrão"
            }
            val staleFood = when (savedDay) {
                "" -> "Abra o app para atualizar"
                today.minusDays(1).toString() -> "Dados de ontem"
                else -> runCatching { "Dados de ${LocalDate.parse(savedDay).format(dateFormat)}" }.getOrDefault("Abra o app para atualizar")
            }
            val ring = food && large && !narrow && kcal != null && goal != null
            val energy = when {
                kcal == null -> "— kcal"
                goal != null && !ring -> "${count(kcal)} / ${count(goal)} kcal"
                else -> "${count(kcal)} kcal"
            }
            val balance = when {
                kcal == null -> staleFood
                !goalToday -> "Abra o app para atualizar a meta"
                goal == null -> "Sem meta definida"
                kcal > goal -> "${count(kcal - goal)} kcal acima da meta"
                kcal < goal -> "Restam ${count(goal - kcal)} kcal"
                else -> "Meta de calorias atingida"
            }
            val todayString = today.toString()
            val dateLabel = today.format(dateFormat)
            val hasWater = (food || combined) && (prefs.contains("waterDate") || prefs.contains(WATER_QUEUE))
            val water = synchronized(nutritionLock) {
                val base = if (prefs.getString("waterDate", "") == todayString) prefs.getInt("waterMl", 0).coerceAtLeast(0) else 0
                val taps = pendingWater(context)
                base + (0 until taps.length()).sumOf { i ->
                    val tap = taps.getJSONObject(i)
                    if (tap.optString("date") == todayString) tap.optInt("ml") else 0
                }
            }
            val waterGoal = prefs.getInt("waterGoalMl", 0).coerceAtLeast(0)
            val waterFormat = NumberFormat.getNumberInstance(locale).apply { maximumFractionDigits = 3 }
            fun waterVolume(ml: Int) = if (ml < 1000) "$ml mL" else "${waterFormat.format(ml / 1000.0)} L"
            val waterTotal = waterVolume(water) + if (waterGoal > 0) " / ${waterVolume(waterGoal)}" else ""
            val dashboard = (food || combined) && large && width / scale >= 240 && (height - 165) / scale >= 265
            val order = settings.indicators.filter { it in "123" }.toList().distinct()
            visible(R.id.widgetVitals, dashboard && order.isNotEmpty())
            if (dashboard) {
                views.removeAllViews(R.id.widgetVitals)
                for (code in (order + listOf('1','2','3')).distinct()) {
                    val layout = when (code) { '1' -> R.layout.vital_walk; '2' -> R.layout.vital_sleep; else -> R.layout.vital_burn }
                    views.addView(R.id.widgetVitals, RemoteViews(context.packageName, layout))
                }
                visible(R.id.vitalWalk, '1' in order)
                visible(R.id.vitalSleep, '2' in order)
                visible(R.id.vitalBurn, '3' in order)
            }
            if (dashboard) {
                val zone = prefs.getString("movement.zoneId", "").orEmpty()
                val fresh = (zone.isBlank() || zone == ZoneId.systemDefault().id) &&
                    prefs.getString("movement.date", "") == todayString
                fun metric(key: String) = number("movement.$key")?.toInt()?.takeIf { fresh }
                val steps = metric("steps")
                val target = metric("stepsGoal")?.takeIf { it > 0 }
                val sleep = metric("sleepMin")?.takeIf { it > 0 }
                val pulse = metric("restBpm")?.takeIf { it > 0 }
                val calories = metric("workoutKcal")
                val minutes = metric("workoutMin")
                val sessions = metric("workoutCount")
                val known = metric("workoutKnown") ?: 0
                text(R.id.vitalWalkValue, count(steps))
                text(R.id.vitalWalkHint, when {
                    steps == null -> "Sem leitura"
                    target != null -> "${(100.0 * steps / target).toInt()}% da meta"
                    else -> "Hoje"
                })
                text(R.id.vitalSleepValue, sleep?.let { "${it / 60}h ${(it % 60).toString().padStart(2, '0')}" } ?: "—")
                text(R.id.vitalSleepHint, pulse?.let { "$it bpm repouso" } ?: if (sleep != null) "Última noite" else "Sem leitura")
                text(R.id.vitalBurnValue, calories?.let { "${count(it)} kcal" } ?: "—")
                text(R.id.vitalBurnHint, when {
                    active -> "Em treino"
                    sessions == 0 -> "Sem treino"
                    calories == null && minutes != null -> "$minutes min"
                    calories == null -> "Sem leitura"
                    known < (sessions ?: 0) -> "Parcial"
                    minutes != null -> "$minutes min"
                    else -> "Gastas hoje"
                })
                if (width / scale < 275) {
                    size(R.id.vitalBurnValue, 12f)
                    size(R.id.vitalSleepHint, 9f)
                }
                views.setOnClickPendingIntent(R.id.vitalWalk, openMovement)
                views.setOnClickPendingIntent(R.id.vitalSleep, pending("sleep", "progresso", "openSleep"))
                views.setOnClickPendingIntent(R.id.vitalBurn, pending("sessions", "historico"))
            }
            if (dashboard && width / scale >= 300 && (height - 165) / scale >= 295) {
                size(R.id.widgetTitle, 16f)
                if (food) size(R.id.widgetNutritionKcal, 30f)
                size(R.id.vitalWalkValue, 17f)
                size(R.id.vitalSleepValue, 17f)
                size(R.id.vitalBurnValue, 17f)
                views.setViewPadding(R.id.widgetMacros, 0, dp(6), 0, dp(4))
                views.setViewPadding(R.id.widgetHydration, 0, dp(4), 0, 0)
            }
            text(R.id.widgetTitle, if (dashboard) "Hoje · Visão geral" else if (combined) "Resumo do dia" else settings.mode.title)
            visible(R.id.widgetStatusChip, !narrow)
            text(R.id.widgetStatusChip, if (training && active) if (paused) "Pausado" else "Em treino" else dateLabel)
            visible(R.id.widgetNutritionSection, food || combined)
            visible(R.id.widgetTrainingSection, training || combined)
            visible(R.id.widgetMovementSection, movement || (combined && !dashboard))
            visible(R.id.widgetFoodActions, food)
            visible(R.id.widgetTextMealButton, food)
            visible(R.id.widgetMealButton, food && medium)
            visible(R.id.widgetReadyActions, food && large)
            visible(R.id.widgetOtherActions, training || movement)
            visible(R.id.widgetButton, training)
            visible(R.id.widgetBlankButton, training && !continuing && canStartSuggested)
            visible(R.id.widgetMovementButton, movement)
            visible(R.id.widgetCombinedActions, combined)

            if (food || combined) {
                text(R.id.widgetNutritionKcal, if (combined && medium && !narrow && goal != null && kcal != null) "${count(kcal)} / ${count(goal)} kcal" else if (combined) "Alimentação · ${count(kcal)} kcal" else energy)
                if (combined) {
                    size(R.id.widgetNutritionKcal, summarySize)
                    if (kcal == null) views.setContentDescription(R.id.widgetNutritionKcal, "Alimentação. $staleFood")
                }
                else if (narrow || contentHeight < 52) size(R.id.widgetNutritionKcal, 18f)
                else if (!medium) size(R.id.widgetNutritionKcal, 22f)
                text(R.id.widgetNutritionBalance, if (hasWater && !large) "Água · $waterTotal" else balance)
                if (contentHeight < 52) size(R.id.widgetNutritionBalance, 10f)
                text(R.id.widgetNutritionGoal, if (ring) "$profile · ${count(goal)} kcal" else profile)
                visible(R.id.widgetNutritionBalance, food)
                visible(R.id.widgetNutritionGoal, food && medium && goal != null)
                visible(R.id.widgetNutritionProgress, (food || combined) && medium && !ring && kcal != null && goal != null)
                views.setProgressBar(R.id.widgetNutritionProgress, 1000, progress(kcal, goal, 1000), false)
                visible(R.id.widgetNutritionRingBox, ring)
                visible(R.id.widgetHydration, hasWater && large)
                if (hasWater) {
                    if (large) {
                        text(R.id.widgetHydrationTotal, "Água · $waterTotal")
                        visible(R.id.widgetHydrationProgress, waterGoal > 0)
                        views.setProgressBar(R.id.widgetHydrationProgress, 1000, progress(water.toFloat(), waterGoal.toFloat(), 1000), false)
                        views.setOnClickPendingIntent(R.id.widgetHydration, openWater)
                    } else {
                        views.setTextColor(R.id.widgetNutritionBalance, 0xFF99DDF5.toInt())
                        views.setOnClickPendingIntent(R.id.widgetNutritionBalance, openWater)
                    }
                }
                if (ring && kcal != null && goal != null) {
                    val fraction = kcal.toDouble() / goal
                    text(R.id.widgetNutritionPercent, if (fraction >= 10) "999%+" else "${count(fraction * 100)}%")
                    views.setContentDescription(R.id.widgetNutritionRingBox, "${count(kcal)} de ${count(goal)} quilocalorias")
                    views.setImageViewBitmap(R.id.widgetNutritionRing, WidgetNutritionGraphics.ring(fraction))
                }
                val remaining = prefs.getBoolean("remaining.$id", false)
                val showMacros = (food || (combined && dashboard)) && medium && settings.showMacros && foodToday
                visible(R.id.widgetMacros, showMacros)
                if (showMacros) {
                    val switch = PendingIntent.getBroadcast(context, id, Intent(context, WaterTapReceiver::class.java)
                        .setAction("com.treinoapp.MACROS").putExtra("widget", id), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
                    views.setOnClickPendingIntent(R.id.widgetMacros, switch)
                    if (remaining && goalToday) text(R.id.widgetNutritionGoal, "Macros restantes · toque para voltar")
                    fun showMacro(valueId: Int, labelId: Int, barId: Int, key: String, targetKey: String, label: String, short: String) {
                        val value = number(key)
                        val target = number(targetKey).takeIf { goalToday && it != null && it > 0 }
                        text(labelId, if (remaining && target != null) "Falta $short" else if (narrow) short else label)
                        text(valueId, if (remaining && target != null && value != null) "${grams((target-value).coerceAtLeast(0f))} g" else if (target == null) "${grams(value)} g" else "${grams(value)} / ${grams(target)} g")
                        if (width / scale < 255) size(valueId, 10f)
                        views.setContentDescription(valueId, if (remaining && target != null && value != null) "$label, faltam ${grams((target-value).coerceAtLeast(0f))} gramas" else if (target == null) "$label: ${grams(value)} gramas" else "$label: ${grams(value)} de ${grams(target)} gramas")
                        visible(barId, value != null && target != null)
                        views.setProgressBar(barId, 1000, progress(if (remaining && target != null && value != null) (target-value).coerceAtLeast(0f) else value, target, 1000), false)
                    }
                    showMacro(R.id.widgetNutritionProtein, R.id.widgetProteinGoal, R.id.widgetProteinProgress, "nutritionProtein", "nutritionGoalProtein", "Proteína", "Prot")
                    showMacro(R.id.widgetNutritionCarbs, R.id.widgetCarbsGoal, R.id.widgetCarbsProgress, "nutritionCarbs", "nutritionGoalCarbs", "Carboidratos", "Carb")
                    showMacro(R.id.widgetNutritionFat, R.id.widgetFatGoal, R.id.widgetFatProgress, "nutritionFat", "nutritionGoalFat", "Gorduras", "Gord")
                }
            }
            if (training || combined) {
                val title = if (active && exercise.isNotBlank() && !combined) exercise else workoutName
                val detail = when {
                    active -> listOfNotNull(if (paused) "Pausado" else null, if (total > 0) "$done/$total séries" else "Adicione exercícios",
                        if (!narrow && medium) "${minutes} min" else null).joinToString(" · ")
                    draft.isNotBlank() -> "Sessão guardada"
                    canStartSuggested -> "Próximo treino · $weeklyDone/$weeklyTarget na semana"
                    else -> "Adicione os exercícios na sessão"
                }
                text(R.id.widgetWorkout, if (combined) "Treino · $title" else title)
                size(R.id.widgetWorkout, if (combined) summarySize else if (medium && !narrow) 24f else 18f)
                if (contentHeight < 54) size(R.id.widgetSubtitle, 10f)
                text(R.id.widgetSubtitle, detail)
                visible(R.id.widgetSubtitle, training || (combined && large))
                if (combined && large) {
                    text(R.id.widgetSubtitle, if (active) detail else "$weeklyDone de $weeklyTarget treinos na semana")
                    size(R.id.widgetSubtitle, 11f)
                }
                val showProgress = (training || combined) && medium && (!active || total > 0)
                visible(R.id.widgetProgress, showProgress)
                if (showProgress) {
                    val value = if (active) done else weeklyDone
                    val target = if (active) total else weeklyTarget
                    views.setProgressBar(R.id.widgetProgress, 100, progress(value.toFloat(), target.toFloat(), 100), false)
                }
                visible(R.id.widgetTrainingStats, training && large)
                text(R.id.widgetStatLeftValue, if (active && total > 0) "$done/$total" else "$weeklyDone/$weeklyTarget")
                text(R.id.widgetStatLeftLabel, if (active && total > 0) "séries concluídas" else "treinos na semana")
                text(R.id.widgetStatRightValue, if (active) "$minutes min" else count(prefs.getInt("streak", 0)))
                text(R.id.widgetStatRightLabel, if (active) "duração da sessão" else "dias seguidos")
            }
            if (movement || combined) {
                val zone = prefs.getString("movement.zoneId", "").orEmpty()
                val sameZone = zone.isBlank() || zone == ZoneId.systemDefault().id
                val sameDay = sameZone && prefs.getString("movement.date", "") == todayString
                val monday = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
                val sameWeek = sameZone && prefs.getString("movement.weekStart", "") == monday.toString() &&
                    prefs.getString("movement.weekEnd", "") == monday.plusDays(6).toString()
                val steps = number("movement.steps").takeIf { sameDay }
                val stepGoal = number("movement.stepsGoal").takeIf { it != null && it > 0 }
                val cardio = number("movement.minutes").takeIf { sameWeek }
                val sessions = number("movement.sessions").takeIf { sameWeek }
                val partial = prefs.getBoolean("movement.partial", true)
                val noPermission = listOf("stepsState", "cardioState").any { prefs.getString("movement.$it", "") == "denied" }
                val stepsLabel = if (steps == null) "Passos · sem leitura" else "${count(steps)} passos"
                text(R.id.widgetSteps, stepsLabel)
                size(R.id.widgetSteps, if (combined) summarySize else if (medium && !narrow) 25f else 18f)
                visible(R.id.widgetStepsProgress, (movement || combined) && medium && steps != null && stepGoal != null)
                views.setProgressBar(R.id.widgetStepsProgress, 100, progress(steps, stepGoal, 100), false)
                text(R.id.widgetStepsGoal, "Meta de hoje · ${count(stepGoal)} passos")
                visible(R.id.widgetStepsGoal, movement && medium && stepGoal != null)
                val weekly = if (cardio == null && sessions == null) "Cardio da semana · sem leitura"
                    else "${count(cardio)} min · ${count(sessions)} ${if (sessions == 1f) "sessão" else "sessões"}" +
                        if (partial) " · parcial" else " de cardio"
                text(R.id.widgetMovementWeek, weekly)
                if (contentHeight < 54) size(R.id.widgetMovementWeek, 10f)
                visible(R.id.widgetMovementWeek, movement || (combined && large))
                val stamp = DateTimeFormatter.ofPattern(if (narrow) "dd/MM HH:mm" else "dd/MM 'às' HH:mm", locale)
                val recent = listOf("stepsReadAt", "cardioReadAt").map { prefs.getLong("movement.$it", 0L) }.filter { it in 1..now }.maxOrNull()
                val read = when {
                    noPermission -> "Health Connect · revise permissões"
                    recent == null -> "Health Connect · aguardando leitura"
                    else -> "Leitura ${Instant.ofEpochMilli(recent).atZone(ZoneId.systemDefault()).format(stamp)}"
                }
                text(R.id.widgetMovementRead, read)
                visible(R.id.widgetMovementRead, movement && contentHeight >= 65)
                val minutesGoal = number("movement.minutesGoal")?.takeIf { it > 0 }
                text(R.id.widgetMovementGoals, "Meta semanal · ${count(minutesGoal)} min de cardio")
                visible(R.id.widgetMovementGoals, movement && large && minutesGoal != null)
            }

            val tightFoodActions = food && medium && width / scale < 260
            val mealText = when {
                tightFoodActions && narrow -> "Texto"
                tightFoodActions || narrow -> "Por texto"
                else -> "Refeição por texto"
            }
            text(R.id.widgetTextMealButton, mealText)
            text(R.id.widgetMealButton, if (tightFoodActions && narrow) "Alim." else if (tightFoodActions) "Alimento" else "+ Alimento")
            text(R.id.widgetButton, trainingAction)
            text(R.id.widgetMovementButton, "Ver cardio e passos")
            views.setOnClickPendingIntent(R.id.widgetTextMealButton, openText)
            views.setOnClickPendingIntent(R.id.widgetMealButton, pending("meal", "nutricao", "addMeal"))
            val bottle = prefs.getInt("bottleMl", 500)
            val addWater = PendingIntent.getBroadcast(context, id,
                Intent(context, WaterTapReceiver::class.java),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            text(R.id.widgetWaterButton, "+" + waterVolume(bottle))
            size(R.id.widgetWaterButton, if (narrow) 11f else if (width / scale < 275) 12f else 13f)
            views.setContentDescription(R.id.widgetWaterButton, "Adicionar ${waterVolume(bottle)} de água")
            views.setOnClickPendingIntent(R.id.widgetWaterButton, addWater)
            views.setOnClickPendingIntent(R.id.widgetReadyMealButton, pending("ready-meal", "nutricao", "openReadyMeals"))
            views.setOnClickPendingIntent(R.id.widgetButton, goTraining)
            views.setOnClickPendingIntent(R.id.widgetBlankButton, pending("blank-workout", "treinar", "startBlankWorkout"))
            views.setOnClickPendingIntent(R.id.widgetMovementButton, openMovement)
            if (combined) {
                val (label, action) = when (settings.primaryAction) {
                    WidgetAction.TEXT_MEAL -> "Refeição por texto" to openText
                    WidgetAction.USUAL -> "Refeição habitual" to pending("usual", "nutricao", "openUsual17")
                    WidgetAction.WORKOUT -> trainingAction to goTraining
                    WidgetAction.MOVEMENT -> "Ver cardio e passos" to openMovement
                }
                val waterShortcut = width / scale >= 215
                visible(R.id.widgetCombinedWater, waterShortcut)
                text(R.id.widgetCombinedWater, "+" + waterVolume(bottle))
                size(R.id.widgetCombinedWater, 12f)
                views.setContentDescription(R.id.widgetCombinedWater, "Adicionar ${waterVolume(bottle)} de água")
                views.setOnClickPendingIntent(R.id.widgetCombinedWater, addWater)
                if (waterShortcut && !large && hasWater) {
                    text(R.id.widgetCombinedWater, "+${waterVolume(bottle)}\n${waterVolume(water)} hoje")
                    size(R.id.widgetCombinedWater, 11f)
                }
                text(R.id.widgetCombinedButton, if (waterShortcut && width / scale < 260 && settings.primaryAction == WidgetAction.TEXT_MEAL) "Por texto" else label)
                views.setOnClickPendingIntent(R.id.widgetCombinedButton, action)
                views.setOnClickPendingIntent(R.id.widgetNutritionSection, openDiary)
                views.setOnClickPendingIntent(R.id.widgetTrainingSection, if (continuing) goTraining else openTraining)
                views.setOnClickPendingIntent(R.id.widgetMovementSection, openMovement)
            }
            views.setOnClickPendingIntent(R.id.widgetRoot, when (settings.mode) {
                WidgetMode.COMBINED -> pending("dashboard", "dashboard")
                WidgetMode.NUTRITION -> openDiary
                WidgetMode.WORKOUT -> openTraining
                WidgetMode.MOVEMENT -> openMovement
            })
            val config = Intent(context, WidgetConfigActivity::class.java)
                .setData(Uri.parse("treinoapp-widget://$id/configure"))
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
            views.setOnClickPendingIntent(R.id.widgetConfigure,
                PendingIntent.getActivity(context, id, config, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
            return views
        }
    }
}
class TreinoNutritionWidgetProvider : TreinoAppWidgetProvider()
class TreinoWorkoutWidgetProvider : TreinoAppWidgetProvider()
class TreinoMovementWidgetProvider : TreinoAppWidgetProvider()

internal fun privateWidget19(ctx: Context, id: Int): Boolean {
    if (!ctx.getSharedPreferences("privacy19", Context.MODE_PRIVATE).getBoolean("hidden", false)) return false
    val views = android.widget.RemoteViews(ctx.packageName, com.treinoapp.app.R.layout.widget_private19)
    val intent = android.content.Intent(ctx, com.treinoapp.app.MainActivity::class.java)
    val open = android.app.PendingIntent.getActivity(ctx, id, intent, android.app.PendingIntent.FLAG_IMMUTABLE)
    views.setOnClickPendingIntent(com.treinoapp.app.R.id.private19, open)
    android.appwidget.AppWidgetManager.getInstance(ctx).updateAppWidget(id, views)
    return true
}
