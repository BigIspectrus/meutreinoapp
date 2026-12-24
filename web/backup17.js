(()=>{
'use strict';
const key='personal17';
window.restoreKeys17=Object.freeze(['nutritionMealDraftV1290','nutritionUsualPortionsV1290','nutritionPlansV1290','exerciseProfilesV1290','muscleGoalsV1291','recycleBinV12100','oneHandModeV12100','homeLayoutV1288','_rascunhoTreino','healthPendingV12','pesoCorporal','historicoTreinoV3','exerciciosCustomizadosV3','treinosTemplates','temaPreferido','userProfile','treinoMetas','conquistasDesbloqueadas','perfilPublico','treinoScores','timerSom','restVibration','restNotificationSound','backupConfig','descansoPadrao','effortMode','wakeLockEnabled','academiaModeEnabled','plateBarWeight','platePreset','healthLinksV12','healthHrMax','healthAutoSync','healthWriteEnabled','weeklyPlanV12','healthRecoveryCacheV12','healthActivityCacheV128','activityPreferencesV1283','movementGoalsV1286','nutritionGoalsV125','nutritionFoodsV125','nutritionEntriesV125','hydrationV1219','nutritionRecipesV1251','nutritionMealTemplatesV1251','nutritionHealthEnabledV1252']);
window.check17=d=>{
 if(!d||(d.app&&d.app!=='TreinoApp')||(!d.personal17&&!window.restoreKeys17.some(k=>d[k]!=null)))throw Error('Arquivo incompatível');
 const counts=[];
 for(const [k,name] of [['historicoTreinoV3','séries'],['treinosTemplates','fichas'],['nutritionEntriesV125','alimentos registrados']]){
  if(d[k]==null)continue;
  const a=JSON.parse(d[k]);if(!Array.isArray(a)||a.some(x=>!x||typeof x!=='object'||Array.isArray(x)))throw Error('Conteúdo inválido em '+name);
  counts.push(a.length+' '+name)
 }
 for(const name of ['pesoCorporal','nutritionGoalsV125','healthActivityCacheV128','healthRecoveryCacheV12','hydrationV1219','nutritionDayStatusV1285']){
  if(d[name]==null)continue;
  const obj=JSON.parse(d[name]);if(!obj||Array.isArray(obj)||typeof obj!=='object')throw Error('Formato incompatível · '+name)
 }
 if(d[key]){const extra=JSON.parse(d[key]);if(['choices','changes','milestones'].some(k=>extra?.[k]!=null&&!Array.isArray(extra[k])))throw Error('Lista inválida');
 if(extra?.choices?.some(x=>!Array.isArray(x)||x.length!==2))throw Error('Seleção inválida');
 if(!extra||typeof extra!=='object'||Array.isArray(extra))throw Error('Preferências inválidas')}
 return counts.join(' · ')||'Sem séries, fichas ou refeições'
};
window.restore17=(d,keys)=>{
 check17(d);
 const before=new Map([...keys,key,'nutritionDayStatusV1285'].map(k=>[k,localStorage.getItem(k)]));
 try{
  for(const k of [...keys,key])if(d[k]!=null)localStorage.setItem(k,String(d[k]));
  restaurarEstadoDiasBackupNutricao(d);
  for(const k of [...keys,key])if(d[k]!=null&&localStorage.getItem(k)!==String(d[k]))throw Error('Falha ao conferir a restauração');
  return true
 }catch(e){
  for(const [k,v] of before)if(localStorage.getItem(k)!==v)localStorage.removeItem(k);
  for(const [k,v] of before)if(v!==null&&localStorage.getItem(k)!==v)localStorage.setItem(k,v);
  throw e
 }
};
})();
