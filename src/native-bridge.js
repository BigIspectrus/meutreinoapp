import { Capacitor, registerPlugin, SystemBars } from '@capacitor/core';

const Native = registerPlugin('TreinoNative');
const DeviceStore = registerPlugin('Device18');
const BarcodeScanner = registerPlugin('CapacitorBarcodeScanner');
const FoodLabel = registerPlugin('FoodLabel');
const LocalNetwork = registerPlugin('LocalNetwork');
const native = () => Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

function call(method, payload = {}) {
  if (!native()) return Promise.resolve({ native: false, available: false });
  return Native[method](payload);
}

window.TreinoNativeBridge = {
  historyStore: payload => DeviceStore.history(payload),
  isNative: native,
  localNetwork: (method,data={}) => native() ? LocalNetwork[method](data) : Promise.resolve({connected:false}),
  scanLocalPair: () => native() ? BarcodeScanner.scanBarcode({hint:17,scanInstructions:'Leia o QR Code do TreinoApp PC',scanButton:false,cameraDirection:1,scanOrientation:1,cancelButtonAccessibilityLabel:'Cancelar pareamento',android:{scanningLibrary:'mlkit'}}) : Promise.resolve({}),
  readFoodLabel: source => native() ? FoodLabel.readLabel({source:source||'camera'}) : Promise.resolve({native:false,available:false}),
  setSystemBarsStyle: style => native() ? SystemBars.setStyle({ style }).then(() => call('setWindowBackground', {light:style==='LIGHT'})) : Promise.resolve({native:false}),
  getNativeInfo: () => call('getNativeInfo'),
  getNativeStorageInfo: () => call('getNativeStorageInfo'),
  openUrl: url => call('openUrl', { url }),
  requestCorePermissions: () => call('requestCorePermissions'),
  getWorkoutState: () => call('getWorkoutState'),
  startWorkout: data => call('startWorkout', data),
  updateWorkout: data => call('updateWorkout', data),
  pauseWorkout: () => call('pauseWorkout'),
  resumeWorkout: () => call('resumeWorkout'),
  finishWorkout: data => call('finishWorkout', data || {}),
  startRest: data => call('startRest', data),
  adjustRest: deltaSeconds => call('adjustRest', { deltaSeconds }),
  skipRest: () => call('skipRest'),
  configureRestAlerts: data => call('configureRestAlerts', data || {}),
  testRestAlert: () => call('testRestAlert'),
  testWatchSetAction: () => call('testWatchSetAction'),
  acknowledgeSetStart: data => call('acknowledgeSetStart', data || {}),
  openNotificationSettings: () => call('openNotificationSettings'),
  dictateMeal: () => call('dictateMeal'),
  pendingWater: () => call('pendingWater'),
  updateWidgetState: data => call('updateWidgetState', data),
  openWidgetSettings: () => call('openWidgetSettings'),
  chooseBackupFolder: () => call('chooseBackupFolder'),
  getExternalBackupStatus: () => call('getExternalBackupStatus'),
  configureExternalBackup: data => call('configureExternalBackup', data || {}),
  stageExternalBackup: content => call('stageExternalBackup', { content }),
  writeExternalBackup: () => call('writeExternalBackup'),
  saveTextFile: data => call('saveTextFile', data || {}),
  saveBase64File: data => call('saveBase64File', data || {}),
  shareTextFile: data => call('shareTextFile', data || {}),
  saveImageToGallery: data => call('saveImageToGallery', data || {}),
  shareImage: data => call('shareImage', data || {}),
  getHealthStatus: () => call('getHealthStatus'),
  getRecoverySnapshot: data => call('getRecoverySnapshot', data || {}),
  getActivitySnapshot: data => call('getActivitySnapshot', data || {}),
  requestHealthPermissions: () => call('requestHealthPermissions'),
  requestNutritionPermissions: () => call('requestNutritionPermissions'),
  getHealthSyncResults: () => call('getHealthSyncResults'),
  listHealthExercises: data => call('listHealthExercises', data || {}),
  getHealthExerciseDetail: data => call('getHealthExerciseDetail', data || {}),
  probeHealthConnect: () => call('probeHealthConnect'),
  saveHealthLink: data => call('saveHealthLink', data || {}),
  findHealthMatch: data => call('findHealthMatch', data),
  writeHealthSession: data => call('writeHealthSession', data),
  syncWeight: data => call('syncWeight', data),
  syncNativeDatabase: data => call('syncNativeDatabase', data),
  saveWorkoutMirror: data => call('saveWorkoutMirror', data),
  syncNutritionData: data => call('syncNutritionData', data || {}),
  syncNutritionDay: data => call('syncNutritionDay', data || {}),
  scanBarcode: () => native() ? BarcodeScanner.scanBarcode({
    hint: 17,
    scanInstructions: 'Aponte para o código de barras do alimento',
    scanButton: false,
    cameraDirection: 1,
    scanOrientation: 1,
    cancelButtonAccessibilityLabel: 'Cancelar leitura',
    torchButtonOnAccessibilityLabel: 'Desligar lanterna',
    torchButtonOffAccessibilityLabel: 'Ligar lanterna',
    android: { scanningLibrary: 'mlkit' }
  }) : Promise.resolve({ native:false, available:false }),
};
