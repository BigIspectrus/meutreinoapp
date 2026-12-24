package com.treinoapp.app

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.OnBackPressedCallback
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.activity.result.contract.ActivityResultContracts
import androidx.health.connect.client.PermissionController
import com.getcapacitor.BridgeActivity
import com.getcapacitor.PluginCall
import com.treinoapp.app.nativebridge.HealthConnectRepository
import com.treinoapp.app.nativebridge.HealthSyncScheduler
import com.treinoapp.app.nativebridge.TreinoNativePlugin
import com.treinoapp.app.nativebridge.FoodLabelPlugin
import com.treinoapp.app.nativebridge.ExternalBackupRepository
import com.treinoapp.app.nativebridge.ExternalBackupScheduler
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class MainActivity : BridgeActivity() {
    private var pendingHealthCall: PluginCall? = null
    private var pendingNutritionCall: PluginCall? = null
    private var pendingCoreCall: PluginCall? = null
    private var pendingBackupFolderCall: PluginCall? = null
    private lateinit var healthRepository: HealthConnectRepository

    private val backupFolderLauncher = registerForActivityResult(ActivityResultContracts.OpenDocumentTree()) { uri ->
        val call = pendingBackupFolderCall
        pendingBackupFolderCall = null
        if (call != null) {
            if (uri == null) call.resolve(com.getcapacitor.JSObject().apply { put("cancelled", true) })
            else CoroutineScope(Dispatchers.IO).launch {
                try {
                    val repository = ExternalBackupRepository(this@MainActivity)
                    repository.setFolder(uri)
                    runOnUiThread { call.resolve(com.getcapacitor.JSObject(repository.status().toString())) }
                } catch (error: Exception) { runOnUiThread { call.reject(error.message ?: "Não foi possível usar esta pasta.") } }
            }
        }
    }

    private val healthPermissionsLauncher = registerForActivityResult(
        PermissionController.createRequestPermissionResultContract()
    ) { granted ->
        pendingHealthCall?.let { call ->
            val result = com.getcapacitor.JSObject()
            result.put("granted", granted.containsAll(healthRepository.requiredPermissions))
            result.put("backgroundGranted", androidx.health.connect.client.permission.HealthPermission.PERMISSION_READ_HEALTH_DATA_IN_BACKGROUND in granted)
            result.put("grantedCount", granted.size)
            result.put("requiredCount", healthRepository.requestablePermissions().size)
            call.resolve(result)
        }
        pendingHealthCall = null
    }

    private val corePermissionsLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { result ->
        val ok = result.values.all { it }
        pendingCoreCall?.resolve(com.getcapacitor.JSObject().apply {
            put("granted", ok)
            put("notifications", Build.VERSION.SDK_INT < 33 || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED)
            put("activityRecognition", Build.VERSION.SDK_INT < 29 || checkSelfPermission(Manifest.permission.ACTIVITY_RECOGNITION) == PackageManager.PERMISSION_GRANTED)
        })
        pendingCoreCall = null
    }

    private val nutritionPermissionsLauncher = registerForActivityResult(
        PermissionController.createRequestPermissionResultContract()
    ) { granted ->
        pendingNutritionCall?.resolve(com.getcapacitor.JSObject().apply {
            put("granted", granted.containsAll(healthRepository.nutritionPermissions))
            put("grantedCount", granted.intersect(healthRepository.nutritionPermissions).size)
            put("requiredCount", healthRepository.nutritionPermissions.size)
        })
        pendingNutritionCall = null
    }


    private var locked17 = true
    private var showing17 = false
    private val privacyPrefs get() = getSharedPreferences("privacy17", MODE_PRIVATE)
    private val authenticators17 = androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_WEAK or
        androidx.biometric.BiometricManager.Authenticators.DEVICE_CREDENTIAL

    fun privacyEnabled() = privacyPrefs.getBoolean("lock", false)
    fun changePrivacy(enabled: Boolean, call: PluginCall) {
        if (enabled && androidx.biometric.BiometricManager.from(this).canAuthenticate(authenticators17) !=
            androidx.biometric.BiometricManager.BIOMETRIC_SUCCESS) {
            call.reject("Bloqueio indisponível")
            return
        }
        if (!privacyPrefs.edit().putBoolean("lock", enabled).commit()) {
            call.reject("Não foi possível salvar")
            return
        }
        locked17 = false
        if (enabled) window.addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE)
        else window.clearFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE)
        call.resolve()
    }

    override fun onStop() {
        if (privacyEnabled() && !showing17) {
            locked17 = true
            window.decorView.findViewById<android.view.View>(android.R.id.content)?.visibility = android.view.View.INVISIBLE
        }
        super.onStop()
    }

    override fun onResume() {
        super.onResume()
        if (!privacyEnabled() || !locked17 || showing17) return
        window.addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE)
        val panel = window.decorView.findViewById<android.view.View>(android.R.id.content)
        panel.visibility = android.view.View.INVISIBLE
        showing17 = true
        val prompt = androidx.biometric.BiometricPrompt(this, androidx.core.content.ContextCompat.getMainExecutor(this),
            object : androidx.biometric.BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: androidx.biometric.BiometricPrompt.AuthenticationResult) {
                    showing17 = false
                    locked17 = false
                    panel.visibility = android.view.View.VISIBLE
                }
                override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                    showing17 = false
                    finish()
                }
            })
        prompt.authenticate(androidx.biometric.BiometricPrompt.PromptInfo.Builder()
            .setTitle("Desbloquear TreinoApp").setAllowedAuthenticators(authenticators17).build())
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        healthRepository = HealthConnectRepository(this)
        registerPlugin(Privacy17::class.java)
        registerPlugin(Device18::class.java)
        registerPlugin(TreinoNativePlugin::class.java)
        registerPlugin(FoodLabelPlugin::class.java)
        registerPlugin(com.treinoapp.app.nativebridge.LocalNetworkPlugin::class.java)
        super.onCreate(savedInstanceState)
        installLauncherShortcuts()
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            private var handling = false
            override fun handleOnBackPressed() {
                if (handling) return
                val view = bridge?.webView ?: run { moveTaskToBack(true); return }
                if (ViewCompat.getRootWindowInsets(view)?.isVisible(WindowInsetsCompat.Type.ime()) == true) {
                    WindowInsetsControllerCompat(window, view).hide(WindowInsetsCompat.Type.ime())
                    return
                }
                handling = true
                view.evaluateJavascript("Boolean(window.tratarVoltarApp && window.tratarVoltarApp('android'))") { result ->
                    handling = false
                    if (result != "true" && !isFinishing && !isDestroyed) moveTaskToBack(true)
                }
            }
        })
        HealthSyncScheduler.ensurePeriodic(this)
        ExternalBackupScheduler.ensure(this)
        routeIntent(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        routeIntent(intent)
    }

    fun requestHealthPermissions(call: PluginCall) {
        if (!healthRepository.isAvailable()) {
            call.resolve(com.getcapacitor.JSObject().apply { put("granted", false); put("available", false) })
            return
        }
        pendingHealthCall = call
        healthPermissionsLauncher.launch(healthRepository.requestablePermissions())
    }

    fun chooseBackupFolder(call: PluginCall) {
        if (pendingBackupFolderCall != null) { call.reject("O seletor de pasta já está aberto."); return }
        pendingBackupFolderCall = call
        backupFolderLauncher.launch(null)
    }

    fun requestNutritionPermissions(call: PluginCall) {
        if (!healthRepository.isAvailable()) {
            call.resolve(com.getcapacitor.JSObject().apply { put("granted", false); put("available", false) })
            return
        }
        pendingNutritionCall = call
        nutritionPermissionsLauncher.launch(healthRepository.nutritionPermissions)
    }

    fun requestCorePermissions(call: PluginCall) {
        val permissions = mutableListOf<String>()
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            permissions += Manifest.permission.POST_NOTIFICATIONS
        }
        if (Build.VERSION.SDK_INT >= 29 && checkSelfPermission(Manifest.permission.ACTIVITY_RECOGNITION) != PackageManager.PERMISSION_GRANTED) {
            permissions += Manifest.permission.ACTIVITY_RECOGNITION
        }
        if (Build.VERSION.SDK_INT <= 28 && checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
            permissions += Manifest.permission.WRITE_EXTERNAL_STORAGE
        }
        if (permissions.isEmpty()) {
            call.resolve(com.getcapacitor.JSObject().apply {
                put("granted", true); put("notifications", true); put("activityRecognition", true)
            })
        } else {
            pendingCoreCall = call
            corePermissionsLauncher.launch(permissions.toTypedArray())
        }
    }

    private fun installLauncherShortcuts() {
        if (Build.VERSION.SDK_INT < 25) return
        try {
            fun shortcut(id: String, label: String, tab: String, extra: String? = null): android.content.pm.ShortcutInfo {
                val launch = Intent(this, MainActivity::class.java).setAction(Intent.ACTION_VIEW).putExtra("openTab", tab)
                if (extra != null) launch.putExtra(extra, true)
                return android.content.pm.ShortcutInfo.Builder(this, id).setShortLabel(label).setLongLabel(label)
                    .setIcon(android.graphics.drawable.Icon.createWithResource(this, com.treinoapp.app.R.mipmap.ic_launcher)).setIntent(launch).build()
            }
            getSystemService(android.content.pm.ShortcutManager::class.java)?.setDynamicShortcuts(listOf(
                shortcut("workout", "Meus treinos", "treinar"),
                shortcut("meal-text", "Refeição por texto", "nutricao", "addMealText"),
                shortcut("weight", "Registrar peso", "progresso", "recordWeight"),
                shortcut("water", "Registrar água", "nutricao", "openWaterToday")
            ))
        } catch (_: Exception) { /* Launcher sem suporte: manter o acesso normal pelo aplicativo. */ }
    }

    private fun routeIntent(intent: Intent?) {
        val tab = intent?.getStringExtra("openTab") ?: return
        val safe = if (tab in setOf("dashboard", "treinar", "nutricao", "historico", "progresso", "config")) tab else "treinar"
        fun requested(key: String) = intent.getBooleanExtra(key, false)
        bridge?.webView?.postDelayed({
            val action = when {
                safe == "progresso" && requested("recordWeight") -> "window.TreinoCompanionFeatures?.openWeight"
                safe == "progresso" && requested("openSleep") -> "window.abrirSonoWidget"
                safe == "progresso" && requested("openActivity") -> "window.abrirCardioPassos"
                safe == "nutricao" && requested("openUsual17") -> "window.openUsual17"
                safe == "nutricao" && requested("addMealText") -> "window.abrirRefeicaoTextoWidget"
                safe == "nutricao" && requested("addMeal") -> "window.abrirRefeicaoWidget"
                safe == "nutricao" && requested("openReadyMeals") -> "window.abrirRefeicoesProntasWidget"
                safe == "nutricao" && requested("openWaterToday") -> "window.abrirAguaWidget"
                safe == "nutricao" && requested("openFoodToday") -> "window.abrirDiaAlimentacaoWidget"
                safe == "treinar" && requested("startBlankWorkout") -> "window.iniciarTreinoEmBranco"
                safe == "treinar" && requested("resumeWorkout") -> "window.continuarTreinoWidget"
                safe == "treinar" && requested("startNextWorkout") -> "window.iniciarTreinoWidget"
                else -> "window.irParaAba"
            }
            val js = "(function route(attempt){const action=$action;if(document.readyState==='complete'&&typeof action==='function'){action('$safe');}else if(attempt<40){setTimeout(()=>route(attempt+1),250);}})(0);"
            bridge.webView.evaluateJavascript(js, null)
        }, 350)
    }
}
