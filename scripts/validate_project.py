#!/usr/bin/env python3
from pathlib import Path
import json, re, subprocess, tempfile, sys, xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
errors=[]
def ok(cond,msg):
    if not cond: errors.append(msg)

def read(rel): return (ROOT/rel).read_text(encoding='utf-8')
version=read('VERSION').strip()
build=json.loads(read('BUILD.json'))
webbuild=json.loads(read('web/BUILD.json'))
pkg=json.loads(read('package.json'))
lock=json.loads(read('package-lock.json')) if (ROOT/'package-lock.json').exists() else None
gradle=read('android/app/build.gradle')
manifest=read('android/app/src/main/AndroidManifest.xml')
html=read('web/index.html')
sw=read('web/sw.js')

ok(re.match(r'^\d+\.\d+\.\d+$',version) is not None, 'VERSION inválido')
ok(build.get('version')==version, 'BUILD.json diverge do VERSION')
ok(webbuild.get('version')==version, 'web/BUILD.json diverge do VERSION')
ok(pkg.get('version')==version, 'package.json diverge do VERSION')
ok(lock is None or (lock.get('version')==version and lock.get('packages',{}).get('',{}).get('version')==version), 'package-lock.json diverge do VERSION')
ok(f"versionName '{version}'" in gradle, 'Gradle versionName diverge do VERSION')
ok(f"const APP_VERSION = '{version}';" in html, 'index.html diverge do VERSION')
ok(f"const APP_VERSION = '{version}';" in sw, 'Service Worker diverge do VERSION')
ok("applicationId 'com.treinoapp.app'" in gradle, 'Stable applicationId ausente')
ok("applicationId 'com.treinoapp.beta'" in gradle, 'Beta applicationId ausente')
ok('compileSdk 36' in gradle and 'targetSdk 36' in gradle and 'minSdk 26' in gradle, 'SDKs Android incorretos')
ok('fallbackToDestructiveMigration' not in '\n'.join(p.read_text(errors='ignore') for p in (ROOT/'android/app/src/main/java').rglob('*.kt')), 'Migração destrutiva proibida')
for token in ['FOREGROUND_SERVICE_HEALTH','ACTIVITY_RECOGNITION','POST_NOTIFICATIONS','READ_EXERCISE','READ_HEART_RATE','READ_TOTAL_CALORIES_BURNED','READ_HEALTH_DATA_IN_BACKGROUND','READ_SLEEP','READ_RESTING_HEART_RATE','READ_HEART_RATE_VARIABILITY','READ_BODY_FAT','READ_LEAN_BODY_MASS','WRITE_NUTRITION']:
    ok(token in manifest, f'Permissão/declaração Android ausente: {token}')
for token in ['WorkoutForegroundService','TreinoAppWidgetProvider','HealthPermissionsRationaleActivity']:
    ok(token in manifest, f'Componente Android ausente: {token}')
ok('android:dataExtractionRules="@xml/data_extraction_rules"' in manifest, 'Regras de backup Android ausentes')

# XML bem-formado
for p in (ROOT/'android/app/src/main/res').rglob('*.xml'):
    try: ET.parse(p)
    except Exception as e: errors.append(f'XML inválido {p.relative_to(ROOT)}: {e}')
try: ET.parse(ROOT/'android/app/src/main/AndroidManifest.xml')
except Exception as e: errors.append(f'AndroidManifest.xml inválido: {e}')

# IDs HTML duplicados
ids=re.findall(r'\bid=["\']([^"\']+)',html)
dups=sorted({x for x in ids if ids.count(x)>1})
ok(not dups, 'IDs HTML duplicados: '+', '.join(dups[:20]))

# Tipos de série obrigatórios
for st in ['workset','warmup','topset','backoff','dropset','cluster','fst7','restpause','myoreps','amrap']:
    ok(re.search(rf"\b{re.escape(st)}\s*:",html) is not None, f'Tipo de série ausente: {st}')

# APK/PWA offline: scripts principais precisam apontar para vendor local
for src in ['./vendor/chart.umd.js','./vendor/jspdf.umd.min.js','./vendor/qrcode.min.js']:
    ok(src in html, f'Biblioteca local não referenciada: {src}')
ok('fonts.googleapis.com' not in html, 'Google Fonts remoto ainda presente')

# JS inline deve ter sintaxe válida. Remove script externo e testa blocos sem type JSON.
scripts=[]
for m in re.finditer(r'<script(?P<attrs>[^>]*)>(?P<body>.*?)</script>',html,re.S|re.I):
    if 'src=' in m.group('attrs').lower(): continue
    body=m.group('body')
    if body.strip(): scripts.append(body)
if scripts:
    with tempfile.NamedTemporaryFile('w',suffix='.js',delete=False,encoding='utf-8') as f:
        f.write('\n'.join(scripts)); tmp=f.name
    r=subprocess.run(['node','--check',tmp],capture_output=True,text=True)
    ok(r.returncode==0,'JavaScript do index inválido: '+(r.stderr.strip()[-1000:] if r.stderr else 'erro desconhecido'))

# Handler inline: apenas funções nomeadas simples; métodos/expressões complexos ficam fora.
handlers=set(re.findall(r'\bon(?:click|change|input|submit)=["\']\s*([A-Za-z_$][\w$]*)\s*\(',html))
functions=set(re.findall(r'\bfunction\s+([A-Za-z_$][\w$]*)\s*\(',html)) | set(re.findall(r'\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(',html))
activity=read('web/activity.js')
movement=read('web/movement.js')
functions |= set(re.findall(r'\bfunction\s+([A-Za-z_$][\w$]*)\s*\(',movement))
movement_check=subprocess.run(['node','--check',str(ROOT/'web/movement.js')],capture_output=True,text=True)
ok(movement_check.returncode==0,'JavaScript de peso/metas inválido: '+movement_check.stderr)
ok('./movement.js' in html and './movement.js' in sw, 'Peso/metas fora do APK/shell offline')
nutrition_days=read('web/nutrition-days.js')
functions |= set(re.findall(r'\bfunction\s+([A-Za-z_$][\w$]*)\s*\(',nutrition_days))
days_check=subprocess.run(['node','--check',str(ROOT/'web/nutrition-days.js')],capture_output=True,text=True)
ok(days_check.returncode==0,'JavaScript de conclusão alimentar inválido: '+days_check.stderr)
ok('./nutrition-days.js' in html and './nutrition-days.js' in sw, 'Conclusão alimentar fora do APK/shell offline')
functions |= set(re.findall(r'\bfunction\s+([A-Za-z_$][\w$]*)\s*\(',activity))
meal_builder=read('web/meal-builder.js')
functions |= set(re.findall(r'\bfunction\s+([A-Za-z_$][\w$]*)\s*\(',meal_builder))
meal_check=subprocess.run(['node','--check',str(ROOT/'web/meal-builder.js')],capture_output=True,text=True)
ok(meal_check.returncode==0,'JavaScript de montagem de refeição inválido: '+meal_check.stderr)
ok('./meal-builder.js' in html and './meal-builder.js' in sw, 'Montagem de refeição fora do APK/shell offline')
activity_check=subprocess.run(['node','--check',str(ROOT/'web/activity.js')],capture_output=True,text=True)
ok(activity_check.returncode==0,'JavaScript de atividade inválido: '+activity_check.stderr)
# Os handlers também são declarados pelos módulos locais carregados pela página.
for module in re.findall(r'<script[^>]+src="\./([\w-]+\.js)"',html):
    source=read('web/'+module)
    functions.update(re.findall(r'\bfunction\s+([A-Za-z_$][\w$]*)\s*\(',source))
    functions.update(re.findall(r'\bwindow\.([A-Za-z_$][\w$]*)\s*=(?!=)',source))
missing=sorted(h for h in handlers if h not in functions and h not in {'prompt','confirm','alert'})
ok(not missing,'Handlers sem função declarada: '+', '.join(missing[:30]))

# Arquitetura nativa mínima
kt='\n'.join(p.read_text(encoding='utf-8') for p in (ROOT/'android/app/src/main/java').rglob('*.kt'))
for token in ['PARTIAL_WAKE_LOCK','FOREGROUND_SERVICE_TYPE_HEALTH','HealthConnectRepository','PeriodicWorkRequestBuilder','Room.databaseBuilder','com.treinoapp.beta']:
    ok(token in kt or token in gradle, f'Recurso nativo esperado ausente: {token}')
ok('replaceAllLegacy' in kt, 'Sincronização do histórico legado ausente')


# Integração Health avançada / v12.1
plugin=read('android/app/src/main/java/com/treinoapp/app/nativebridge/TreinoNativePlugin.kt')
repo=read('android/app/src/main/java/com/treinoapp/app/nativebridge/HealthConnectRepository.kt')
dbkt=read('android/app/src/main/java/com/treinoapp/app/data/TreinoDatabase.kt')
for bad in ['call.getDouble("startMs"','call.getDouble("endMs"','call.getDouble("startedAt"','call.getDouble("targetStartMs"','call.getDouble("targetEndMs"']:
    ok(bad not in plugin, 'Timestamp ainda lido via getDouble no bridge: '+bad)
for token in ['longArgOrNull','getHealthExerciseDetail','heartRateSamples','heartRateSampleCount']:
    ok(token in plugin, f'Bridge Health avançado ausente: {token}')
for token in ['HeartRatePoint','readDetailedMetrics','BPM_MIN','heartRateSamples','getExerciseDetail']:
    ok(token in repo, f'Leitura Health detalhada ausente: {token}')
migrations=[f'MIGRATION_{i}_{i+1}' for i in range(1,8)]
ok('version = 8' in dbkt and all('val '+m in dbkt for m in migrations) and '.addMigrations('+', '.join(migrations)+')' in dbkt, 'Cadeia de migrações Room 1 a 8 incompleta')
for token in ['modalDetalhesSessao','abrirDetalhesTreino','compartilharSessaoDetalhada','renderHealthPerformance','healthPerformanceChart','calcularZonasFc','calcularFcPorExercicio','normalizarAmostrasHealth','performance.js','openPerformance154']:
    ok(token in html, f'UI de detalhes/performance/relatório ausente: {token}')
performance=read('web/performance.js')
for token in ['getHealthLinks()', 'normalizarAmostrasHealth(health)', 'calcularRecuperacaoSeries(rows,samples)', 'health.avgHr', 'health.maxHr', 'offline(data,dates)', 'bridge.shareTextFile']:
    ok(token in performance, f'Relatório interativo ou integração Health ausente: {token}')
ok('healthLinksV12:localStorage.getItem' in html, 'Backup não inclui vínculos Health')
ok('DATA_SCHEMA_VERSION = 18' in html or 'DATA_SCHEMA_VERSION=18' in html, 'Schema web v18 esperado para integrações e análises')

# Alimentação offline / v12.5.0
entities=read('android/app/src/main/java/com/treinoapp/app/data/NativeEntities.kt')
dao=read('android/app/src/main/java/com/treinoapp/app/data/NativeWorkoutDao.kt')
bridge=read('src/native-bridge.js')
for token in ['aba-nutricao','nutritionGoalsV125','nutritionFoodsV125','nutritionEntriesV125','salvarMetasNutricao','salvarAlimentoNutricao','salvarRegistroNutricao','copiarRefeicaoAnteriorNutricao','renderizarSemanaNutricao']:
    ok(token in html, f'Recurso de alimentação v12.5.0 ausente: {token}')
for token in ['NutritionGoalEntity','NutritionFoodEntity','NutritionEntryEntity']:
    ok(token in entities, f'Entidade Room de alimentação ausente: {token}')
ok('replaceAllNutrition' in dao, 'Transação Room da alimentação ausente')
ok('syncNutritionData' in plugin and 'syncNutritionData' in bridge, 'Sincronização nativa da alimentação ausente')
for token in ['nutritionGoalsV125:localStorage.getItem','nutritionFoodsV125:localStorage.getItem','nutritionEntriesV125:localStorage.getItem']:
    ok(token in html, f'Backup da alimentação incompleto: {token}')

# Catálogo e praticidade / v12.5.1
for token in ['nutritionRecipesV1251','nutritionMealTemplatesV1251','abrirCatalogoNutricao','lerCodigoBarrasNutricao','buscarCodigoOpenFoodFactsNutricao','carregarTacoNutricao','alimentoUsdaNutricao','adicionarMedidaAlimentoNutricao','salvarReceitaNutricao','salvarRefeicaoProntaNutricao']:
    ok(token in html, f'Recurso de alimentação v12.5.1 ausente: {token}')
for token in ['NutritionRecipeEntity','NutritionMealTemplateEntity','measuresJson','barcode']:
    ok(token in entities, f'Entidade/campo Room v12.5.1 ausente: {token}')
for token in ['nutritionRecipesV1251:localStorage.getItem','nutritionMealTemplatesV1251:localStorage.getItem']:
    ok(token in html, f'Backup v12.5.1 incompleto: {token}')
ok('android.permission.CAMERA' in manifest, 'Permissão da câmera para código de barras ausente')
ok("@capacitor/barcode-scanner" in pkg.get('dependencies',{}), 'Plugin oficial de código de barras ausente')
ok('scanBarcode' in bridge and 'CapacitorBarcodeScanner' in bridge, 'Bridge do leitor de código de barras ausente')
taco_path=ROOT/'web/data/taco-v4.json'
ok(taco_path.exists(), 'Catálogo TACO offline ausente')
if taco_path.exists():
    try:
        taco=json.loads(taco_path.read_text(encoding='utf-8'))
        ok(len(taco.get('foods',[]))==597, 'Catálogo TACO deve conter 597 alimentos')
        ok(all('micros100' in food for food in taco.get('foods',[])), 'Catálogo TACO sem micronutrientes v12.5.2')
    except Exception as e: errors.append(f'Catálogo TACO inválido: {e}')

# Integrações e análises / v12.5.2
ok((ROOT/'web/data/common-foods.js').exists(), 'Banco de alimentos comuns offline ausente')
ok('src="./data/common-foods.js"' in html and "'./data/common-foods.js'" in sw, 'Banco comum não carregado ou fora do shell offline')
for token in ['getAlimentosDisponiveisNutricao','referenciaComumNutricao','liquidGramsPerMl','TBCA / USP']:
    ok(token in html, f'Recurso de catálogo comum ausente: {token}')
for token in ['NUTRITION_MICROS','micros100','importarLoteAlimentosNutricao','abrirRelatorioMensalNutricao','correlacaoNutricao','nutritionHealthEnabledV1252','sincronizarNutritionHealthRecentes']:
    ok(token in html, f'Recurso de alimentação v12.5.2 ausente: {token}')
for token in ['microsJson','NutritionRecord','syncNutritionDay','nutritionPermissions']:
    ok(token in entities or token in repo or token in plugin, f'Persistência/Health v12.5.2 ausente: {token}')
ok('requestNutritionPermissions' in bridge and 'syncNutritionDay' in bridge, 'Bridge de nutrição Health Connect ausente')

# Foco, cabeçalho adaptável e atalhos / v12.6.0
for token in ['atualizarCabecalhoAdaptavel','headerContextTitle','iniciarProximaSerieDescanso','desfazerUltimaSerie','restInlineNext','toggleVisaoGeralTreino','workout-overview','renderizarAtalhosNutricao','copiarDiaAnteriorNutricao','nutritionQuickFoods']:
    ok(token in html, f'Recurso de experiência v12.6.0 ausente: {token}')

# Exercícios flexíveis durante a sessão / v12.6.1
for token in ['selecionarFonteAddSessao','addSessaoNovoNome','salvarExercicioNovoDaSessao','definirExercicioPulado','desfazerAlteracaoExercicioSessao','sessionExerciseChanges','oferecerAtualizacaoTemplateSessao','moverExercicioSessao','session-origin-badge']:
    ok(token in html, f'Recurso de sessão v12.6.1 ausente: {token}')
ok("_sessionExerciseChanges=[];_sessionOrderChanged=false" in html, 'Estado de alterações da sessão não é reiniciado com segurança')

# Fundação v12.4
for token in ['modalContextoSessao','sessionRpe','sessionContext','setStartedAt','restBeforeSec','iniciarSeriePrecisao','selRestVibration','configureRestAlerts','openNotificationSettings']:
    ok(token in html or token in plugin or token in read('src/native-bridge.js'), f'Recurso v12.4.0 ausente: {token}')
service=read('android/app/src/main/java/com/treinoapp/app/nativebridge/WorkoutForegroundService.kt')
for token in ['setLocalOnly(false)','WearableExtender','KEY_REST_VIBRATION','KEY_REST_SOUND','createRestAlertChannel']:
    ok(token in service, f'Aviso Android/relógio v12.4.0 ausente: {token}')

# Feedback personalizado e correção Wear OS / v12.4.1
for token in ['gerarAnaliseSessaoV1241','basesComparaveisV1241','fadigaIntraSessaoV1241','smart-insight-card','smart-technical','testarAvisoGalaxyWatch']:
    ok(token in html, f'Recurso v12.4.1 ausente: {token}')
for token in ['NotificationManagerCompat','setBridgeTag','ACTION_TEST_REST_ALERT','treinoapp_rest_v3_']:
    ok(token in service, f'Correção Wear OS v12.4.1 ausente: {token}')
ok('testRestAlert' in plugin and 'testRestAlert' in read('src/native-bridge.js'), 'Teste nativo de aviso para relógio ausente')

# Início de série pelo Galaxy Watch / v12.4.2
for token in ['testarBotaoGalaxyWatch','aplicarInicioSeriePrecisao','localizarSeriePendenteNativa','pendingSetStartedAt','acknowledgeSetStart','nextOrdinal']:
    ok(token in html or token in plugin or token in read('src/native-bridge.js'), f'Recurso v12.4.2 ausente: {token}')
for token in ['ACTION_START_NEXT_SET','ACTION_TEST_WATCH_SET_ALERT','KEY_PENDING_SET_STARTED_AT','KEY_NEXT_TOKEN','targetPendingIntent','addAction','WATCH_CONFIRMATION_NOTIFICATION_ID']:
    ok(token in service, f'Ação Wear OS v12.4.2 ausente: {token}')
ok('testWatchSetAction' in plugin and 'testWatchSetAction' in read('src/native-bridge.js'), 'Teste nativo do botão do relógio ausente')

# Interface focada / v12.3
for token in ['serie-compact-trigger','atualizarFocoSeries','data-settings-group','dashboardSecondary','selEffortMode','Evolução &amp; Health']:
    ok(token in html, f'Recurso v12.3 ausente: {token}')
ok('exerciseCardsHeight' in html and 'H=Math.max(1350' in html, 'Imagem compartilhada não usa altura dinâmica')
ok('Object.entries(exs).slice(0,7)' not in html, 'Imagem compartilhada ainda limita a quantidade de exercícios')

# Performance & Recovery / v12.2
for token in ['getRecoverySnapshot','SleepSessionRecord','RestingHeartRateRecord','HeartRateVariabilityRmssdRecord','BodyFatRecord','LeanBodyMassRecord']:
    ok(token in repo or token in plugin, f'Recurso Recovery Health ausente: {token}')
for token in ['ativo-rir','ativo-rpe','calcularRecuperacaoSeries','setMarkersV122','calcularPrsAvancadosDaSessao','calcularSugestaoProgressaoExercicio','sub-recovery','sub-agenda','weeklyPlanV12','renderizarAgendaMensal','modalExerciseInsights']:
    ok(token in html, f'Recurso v12.2 ausente: {token}')
ok('rir' in read('android/app/src/main/java/com/treinoapp/app/data/NativeEntities.kt') and 'rpe' in read('android/app/src/main/java/com/treinoapp/app/data/NativeEntities.kt'), 'Room não persiste RIR/RPE')
ok("onclick='abrirDetalhesTreino(${jsArg(sessionKey)})'" in html, 'Botão Detalhes ainda pode quebrar por aspas no HTML dinâmico')

# Interface móvel / v12.7: apresentação incluída no APK e recursos offline.
mobilecss=ROOT/'web/mobile-ui.css'
ok(mobilecss.exists() and 'href="./mobile-ui.css"' in html, 'Interface móvel não referenciada no HTML')
ok("'./mobile-ui.css'" in sw, 'Interface móvel fora do shell offline')
for token in ['iniciarSugestaoDashboardUI','filtrarTreinosUI','workoutRestChipUI','nutritionDayContext','ui-modal-open','aria-current','partialConfirmed']:
    ok(token in html, f'Recurso de interface móvel ausente: {token}')
if mobilecss.exists():
    ok('prefers-reduced-motion' in mobilecss.read_text(encoding='utf-8'), 'Movimento reduzido não suportado')

# Atividade e widget / v12.8
for asset in ['activity.js','activity.css']:
    ok((ROOT/'web'/asset).exists() and './'+asset in html and './'+asset in sw, 'Asset atividade/offline ausente: '+asset)
for token in ['READ_STEPS','READ_ACTIVE_CALORIES_BURNED','READ_HEALTH_DATA_HISTORY']:
    ok(token in manifest, 'Permissão opcional de atividade ausente: '+token)
for token in ['getActivitySnapshot','nutritionDate','goalKcal']:
    ok(token in plugin, 'Bridge atividade/widget ausente: '+token)
ok('healthActivityCacheV128:localStorage.getItem' in html, 'Cache de atividade fora do backup')
ok('readStatus' in plugin and 'kcalReadAt' in plugin, 'Horários individuais não serializados no bridge')
for token in ['quality','readTrackingVersion','lastAttemptAt','currentInfo','savedInfo','failure']:
    ok(token in activity, 'Rastreio de atualização ausente: '+token)
ok('activityReadStatus' in html and 'Atualização de cada dado' in html, 'Painel de leituras individuais ausente')
ok('activityPreferencesV1283:localStorage.getItem' in html and 'carregarPreferenciasAtividade' in activity, 'Preferências não persistidas/incluídas no backup')
ok("testImplementation 'org.robolectric:robolectric:4.17'" in gradle, 'Infraestrutura de testes Android críticos ausente')
widget_layout=read('android/app/src/main/res/layout/widget_treinoapp.xml')
for token in ['widgetNutritionKcal','widgetNutritionProtein','widgetNutritionCarbs','widgetNutritionFat','widgetMealButton']:
    ok(token in widget_layout, 'Elemento alimentação/widget ausente: '+token)

# Widgets configuráveis / v12.8.7
for token in ['TreinoNutritionWidgetProvider','TreinoWorkoutWidgetProvider','TreinoMovementWidgetProvider','WidgetConfigActivity']:
    ok(token in manifest, 'Componente de widget configurável ausente: '+token)
widget_dashboard=read('android/app/src/main/res/layout/widget_dashboard.xml')
for token in ['widgetConfigure','widgetTrainingSection','widgetNutritionSection','widgetMovementSection','widgetSteps','widgetMovementRead','widgetMovementButton']:
    ok(token in widget_dashboard, 'Elemento widget configurável ausente: '+token)
for kind in ['', '_nutrition', '_workout', '_movement']:
    info=read('android/app/src/main/res/xml/treinoapp'+kind+'_widget_info.xml')
    ok('WidgetConfigActivity' in info and 'reconfigurable|configuration_optional' in info, 'Configuração de widget ausente: '+kind)
ok('openWidgetSettings' in plugin and 'openWidgetSettings' in read('src/native-bridge.js'), 'Gerenciador nativo de widgets ausente')
ok('resumoMovimentoWidget' in read('web/movement.js') and 'movement:{...resumoMovimentoWidget(),...painelSaudeWidget(hist,hoje())}' in html, 'Espelho de movimento do widget ausente')

if errors:
    print('VALIDAÇÃO FALHOU')
    for e in errors: print(' -',e)
    sys.exit(1)
print(f'OK TreinoApp v{version}: estrutura Web + Android validada.')
