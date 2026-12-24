package com.treinoapp.app.widget

import android.content.Context
import android.view.View
import android.widget.TextView
import com.treinoapp.app.R
import com.treinoapp.app.data.NutritionEntryEntity
import com.treinoapp.app.data.NutritionGoalEntity
import com.treinoapp.app.data.TreinoDatabase
import com.treinoapp.app.nativebridge.ActivityHealthRepository
import com.treinoapp.app.nativebridge.WorkoutForegroundService
import java.time.LocalDate
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

/** Android simulado: usa SharedPreferences, RemoteViews/resources e Room reais.
 * Não representa teste físico de launcher ou Samsung Health/Galaxy Watch. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class AndroidCriticalCasesTest {
    private lateinit var context: Context

    @Before fun setup() {
        context = RuntimeEnvironment.getApplication()
        context.getSharedPreferences("treino_widget_state", Context.MODE_PRIVATE).edit().clear().commit()
        context.getSharedPreferences(WorkoutForegroundService.PREFS, Context.MODE_PRIVATE).edit().clear().commit()
    }

    private fun closeDatabase() {
        val field = TreinoDatabase::class.java.getDeclaredField("INSTANCE").apply { isAccessible = true }
        (field.get(null) as? TreinoDatabase)?.close()
        field.set(null, null)
    }

    @After fun cleanup() { closeDatabase() }

    private fun build(height: Int = 400, mode: WidgetMode = WidgetMode.NUTRITION): View =
        TreinoAppWidgetProvider.buildViewsForSize(context, 1, WidgetOptions(mode), height).apply(context, null)

    private fun text(view: View, id: Int) = view.findViewById<TextView>(id).text.toString()

    private fun save(date: String = LocalDate.now().toString()) {
        TreinoAppWidgetProvider.saveState(context, "Treino A", 2, 4, 3, date, 400f, 30f, 50f, 10f, 2000f)
    }

    @Test fun waterTapSurvivesStaleSnapshotAndAcknowledgesOnlyIncludedTaps() {
        val today = LocalDate.now().toString()
        fun snapshot(ml: Int, ids: Set<String> = emptySet()) {
            TreinoAppWidgetProvider.saveState(context, "", 0, 0, 0, today, 0f, 0f, 0f, 0f, 0f,
                waterMl = ml, bottleMl = 250, waterAck = ids)
        }
        snapshot(0)
        TreinoAppWidgetProvider.queueWater(context)
        val first = TreinoAppWidgetProvider.pendingWater(context).getJSONObject(0)
        assertEquals(250, first.getInt("ml"))
        assertEquals(today, first.getString("date"))
        TreinoAppWidgetProvider.queueWater(context)
        snapshot(0)
        assertEquals(2, TreinoAppWidgetProvider.pendingWater(context).length())
        snapshot(250, setOf(first.getString("id")))
        assertEquals(1, TreinoAppWidgetProvider.pendingWater(context).length())
        assertEquals("Água · 500 mL", text(build(156), R.id.widgetNutritionBalance))
    }

    @Test fun miniWaterUndoKeepsTheEarlierBottle() {
        TreinoAppWidgetProvider.saveState(context, "", 0, 0, 0, LocalDate.now().toString(),
            0f, 0f, 0f, 0f, 0f, waterMl = 250, waterEntries = "[250]", bottleMl = 1000)
        TreinoAppWidgetProvider.queueWater(context)
        assertEquals(listOf(250, 1000), TreinoAppWidgetProvider.waterList(context))
        TreinoAppWidgetProvider.queueWater(context, true)
        assertEquals(listOf(250), TreinoAppWidgetProvider.waterList(context))
    }

    @Test fun currentDayShowsCaloriesAndMacrosWithoutWebView() {
        save(); val view = build()
        assertEquals("400 kcal", text(view, R.id.widgetNutritionKcal))
        assertEquals("30 g", text(view, R.id.widgetNutritionProtein))
        assertEquals("50 g", text(view, R.id.widgetNutritionCarbs))
        assertEquals("10 g", text(view, R.id.widgetNutritionFat))
        assertEquals("Meta padrão · 2.000 kcal", text(view, R.id.widgetNutritionGoal))
    }

    @Test fun previousDayIsNeverShownAsToday() {
        save(LocalDate.now().minusDays(1).toString()); val view = build()
        assertEquals("— kcal", text(view, R.id.widgetNutritionKcal))
        assertEquals("Dados de ontem", text(view, R.id.widgetNutritionBalance))
        assertEquals(View.GONE, view.findViewById<View>(R.id.widgetMacros).visibility)
    }

    @Test fun compactWidgetKeepsFoodAndButtons() {
        save(); val view = build(156)
        assertEquals(View.GONE, view.findViewById<View>(R.id.widgetMacros).visibility)
        assertEquals(View.VISIBLE, view.findViewById<View>(R.id.widgetTextMealButton).visibility)
        assertEquals(View.VISIBLE, view.findViewById<View>(R.id.widgetNutritionKcal).visibility)
    }

    @Test fun mealShortcutDoesNotResetActiveWorkout() {
        save()
        val prefs = context.getSharedPreferences(WorkoutForegroundService.PREFS, Context.MODE_PRIVATE)
        prefs.edit().putBoolean(WorkoutForegroundService.KEY_ACTIVE, true)
            .putString(WorkoutForegroundService.KEY_NAME, "Sessão ativa")
            .putInt(WorkoutForegroundService.KEY_DONE, 3).putInt(WorkoutForegroundService.KEY_TOTAL, 12).commit()
        val view = build()
        assertEquals("Continuar treino", text(build(mode = WidgetMode.WORKOUT), R.id.widgetButton))
        assertTrue(view.findViewById<View>(R.id.widgetMealButton).performClick())
        val intent = shadowOf(RuntimeEnvironment.getApplication()).nextStartedActivity
        assertNotNull(intent); assertEquals("nutricao", intent.getStringExtra("openTab")); assertTrue(intent.getBooleanExtra("addMeal", false))
        assertTrue(prefs.getBoolean(WorkoutForegroundService.KEY_ACTIVE, false)); assertEquals(3, prefs.getInt(WorkoutForegroundService.KEY_DONE, 0))
    }

    private fun meal(id: String, date: String, kcal: Double) = NutritionEntryEntity(
        id = id, date = date, time = "12:00", mealType = "lunch", foodId = null, name = "Dados fictícios",
        grams = 100.0, kcal = kcal, protein = 30.0, carbs = 50.0, fat = 10.0,
        fiber = 0.0, sodium = 0.0, createdAt = 1L, updatedAt = 1L,
    )

    @Test fun widgetReadsRoomAndDataSurvivesDatabaseReopen() = runBlocking(Dispatchers.IO) {
        val today = LocalDate.now().toString(); val yesterday = LocalDate.now().minusDays(1).toString()
        val db = TreinoDatabase.get(context)
        db.workoutDao().replaceAllNutrition(NutritionGoalEntity(kcal = 2000.0, protein = 150.0, carbs = 200.0, fat = 60.0, updatedAt = 1L),
            emptyList(), listOf(meal("today", today, 400.0), meal("yesterday", yesterday, 900.0)), emptyList(), emptyList())
        TreinoAppWidgetProvider.refreshNutrition(context)
        val prefs = context.getSharedPreferences("treino_widget_state", Context.MODE_PRIVATE)
        assertEquals(today, prefs.getString("nutritionDate", "")); assertEquals(400f, prefs.getFloat("nutritionKcal", -1f), 0f)
        closeDatabase()
        val reopened = TreinoDatabase.get(context)
        assertEquals(1, reopened.workoutDao().nutritionEntriesForDate(today).size)
        assertEquals(2000.0, reopened.workoutDao().nutritionGoal()!!.kcal, 0.0)
        prefs.edit().putString("nutritionDate", yesterday).putFloat("nutritionKcal", 900f).commit()
        TreinoAppWidgetProvider.refreshNutrition(context)
        assertEquals(today, prefs.getString("nutritionDate", "")); assertEquals(400f, prefs.getFloat("nutritionKcal", -1f), 0f)
        TreinoAppWidgetProvider.saveState(context, "", 0, 4, 0, today, 420f, 32f, 51f, 12f, 2400f,
            nutritionProfile = "training")
        TreinoAppWidgetProvider.refreshNutrition(context)
        assertEquals(420f, prefs.getFloat("nutritionKcal", -1f), 0f)
        assertEquals(2400f, prefs.getFloat("nutritionGoalKcal", -1f), 0f)
    }

    @Test @Config(sdk = [33]) fun healthUnavailableDoesNotCreateValuesOrSuccessfulReads() = runBlocking {
        val snapshot = ActivityHealthRepository(context).snapshot(30)
        assertFalse(snapshot.available); assertTrue(snapshot.daily.isEmpty()); assertTrue(snapshot.sessions.isEmpty())
        assertEquals(6, snapshot.readStatus.size)
        snapshot.readStatus.values.forEach { assertEquals("unavailable", it.state); assertNull(it.readAt) }
    }

    @org.junit.Test fun incrementalRevisionsPreserveUnchangedPartsAndRejectCorruption() {
        val history = com.treinoapp.app.HistoryStore(context)
        try {
            val big = "treino".repeat(50000)
            val initial = org.json.JSONObject().put("hist",big).put("weight","1")
            history.commit(initial,false)
            val first = history.list().getJSONObject(0).getLong("id")
            history.commit(initial,false)
            org.junit.Assert.assertEquals(1,history.list().length())
            history.commit(org.json.JSONObject().put("weight","2"),false)
            org.junit.Assert.assertEquals("1",history.restore(first).getString("weight"))
            repeat(13) { history.commit(org.json.JSONObject().put("weight",(it+3).toString()),false) }
            org.junit.Assert.assertEquals(12,history.list().length())
            val last = history.list().getJSONObject(0).getLong("id")
            org.junit.Assert.assertEquals(big,history.restore(last).getString("hist"))
            history.writableDatabase.execSQL("DELETE FROM parts WHERE seq=1")
            org.junit.Assert.assertTrue(runCatching { history.restore(last) }.isFailure)
            org.junit.Assert.assertTrue(runCatching { history.commit(initial,false,true) }.isFailure)
            val mirror = org.json.JSONObject().put("hist",big).put("weight","15")
            history.commit(mirror,false,true)
            org.junit.Assert.assertEquals(big,history.restore(last).getString("hist"))
            org.junit.Assert.assertEquals("15",history.restore(last).getString("weight"))
            history.commit(org.json.JSONObject().put("weight",org.json.JSONObject.NULL),false)
            val cleared = history.list().getJSONObject(0).getLong("id")
            org.junit.Assert.assertFalse(history.restore(cleared).has("weight"))
            org.junit.Assert.assertEquals(big,history.restore(cleared).getString("hist"))
            val k="nutritionEntriesV125"
            for(rows in listOf("[1,2]","[1,3,4]","[1,3]","[]")){
                history.commit(org.json.JSONObject().put(k,rows),false)
                history.readableDatabase.rawQuery("SELECT payload FROM fields201 WHERE area=? ORDER BY slot",arrayOf(k)).use { cursor ->
                    val list=mutableListOf<String>()
                    while(cursor.moveToNext()) list.add(cursor.getString(0))
                    org.junit.Assert.assertEquals(rows,list.joinToString(",","[","]"))
                }
            }
            history.commit(null,true)
            org.junit.Assert.assertEquals(0,history.list().length())
        } finally { history.close() }
    }
}
