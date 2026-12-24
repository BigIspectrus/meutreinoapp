/* Histórico incremental no Android. Uma revisão só é visível após o commit completo. */
(()=>{
'use strict';
if(!isNativeAndroid())return;
const plugin=window.Capacitor?.Plugins?.Device18;
if(!plugin)return;
const keys=[...new Set([...window.restoreKeys17,'personal17','nutritionDayStatusV1285'])];
const dirty=new Set(keys);
let initialized=false,timer,stopped=false,queue=Promise.resolve(),failed=false;
const commands=(action,extra={})=>plugin.history({action,...extra});
function save(force=false){
 clearTimeout(timer);
 const task=async()=>{
  if(stopped||!initialized)return;
  if(force)keys.forEach(k=>dirty.add(k));
  if(!dirty.size)return;
  const batch=[...dirty];dirty.clear();
  const values=Object.fromEntries(batch.map(k=>[k,localStorage.getItem(k)]));
  if(invalid(values).length){batch.forEach(k=>dirty.add(k));failed=true;throw Error('Dados inconsistentes. Cópia anterior protegida.')}
  const json=JSON.stringify(values);
  try{await commands('save',{json});failed=false}
  catch(e){batch.forEach(k=>dirty.add(k));failed=true;throw e}
 };
 queue=queue.catch(()=>{}).then(task);
 return queue
}
function schedule(k){
 if(stopped||!keys.includes(k))return;
 dirty.add(k);clearTimeout(timer);
 timer=setTimeout(()=>save().catch(()=>{}),1200)
}
async function restore(revision){
 if(treinoAtivoTemplate||getRascunhoValido()||rascunhoRefeicaoPendente())throw Error('Conclua ou guarde os registros em aberto antes de restaurar.');
 const {data}=await commands('read',{revision});
 const summary=check17(data);
 if(!confirm('Restaurar esta versão completa?\n'+summary+'\nOs registros posteriores serão substituídos.'))return;
 const before=keys.map(k=>localStorage.getItem(k));
 if(!await salvarSnapshotSeguro('antes_restauracao_sqlite'))throw Error('Não foi possível proteger a versão atual.');
 if(keys.some((k,i)=>localStorage.getItem(k)!==before[i]))throw Error('Os dados mudaram. Selecione a versão novamente.');
 try{
  for(const k of keys)if(data[k]==null)localStorage.removeItem(k);
  for(const k of keys)if(data[k]!=null)localStorage.setItem(k,data[k]);
  for(const k of keys)if(localStorage.getItem(k)!==(data[k]??null))throw Error('Conferência de restauração falhou')
 }catch(e){
  keys.forEach((k,i)=>{if(localStorage.getItem(k)!==before[i])localStorage.removeItem(k)});
  keys.forEach((k,i)=>{if(before[i]!=null&&before[i]!==localStorage.getItem(k))localStorage.setItem(k,before[i])});
  throw Error('Não foi possível restaurar. Confira o espaço disponível.')
 }
 localStorage.removeItem('_nativeDbSyncedSchema');invalidarCache();
 await save(true).catch(()=>{});location.reload()
}
const arrays=new Set(['historicoTreinoV3','treinosTemplates','nutritionEntriesV125','nutritionRecipesV1251','nutritionFoodsV125','nutritionMealTemplatesV1251','nutritionPlansV1290']);
const objects=new Set(['pesoCorporal','personal17','hydrationV1219','healthActivityCacheV128','healthRecoveryCacheV12','nutritionDayStatusV1285']);
function invalid(data){
 return Object.keys(data).filter(k=>{
  if(data[k]==null||!arrays.has(k)&&!objects.has(k))return false;
  try{
   const v=JSON.parse(data[k]);
   if(arrays.has(k))return !Array.isArray(v)||v.some(x=>!x||typeof x!=='object'||Array.isArray(x));
   return !v||typeof v!=='object'||Array.isArray(v)
  }catch{return true}
 })
}
async function verify(){
 if(!initialized)throw Error('Verificação do armazenamento pendente.');
 const snapshot=Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]));
 await save(true);
 const latest=(await commands('list')).items[0];if(!latest&&Object.values(snapshot).every(x=>x==null))return;
 const {data}=await commands('read',{revision:latest.id});
 if(keys.some(k=>(data[k]??null)!==snapshot[k]))throw Error('Os dados mudaram durante a verificação. Tente novamente.');
 localStorage.setItem('verified202',APP_VERSION)
}
async function guardarOriginais202(values){
 return new Promise(resolve=>{
  const request=indexedDB.open('TreinoAppRecovery202',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('quarantine',{autoIncrement:true});
  request.onerror=request.onblocked=()=>resolve(false);
  request.onsuccess=()=>{
   const db=request.result,tx=db.transaction('quarantine','readwrite');
   tx.objectStore('quarantine').add({time:Date.now(),values});
   tx.oncomplete=()=>{db.close();resolve(true)};
   tx.onabort=()=>{db.close();resolve(false)}
  }
 })
}
async function init(){
 const snap=Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),bad=invalid(snap);
 if(bad.length){
  const pending=new Set(bad);
  const recovery=await guardarOriginais202(Object.fromEntries(bad.map(k=>[k,snap[k]])));
  if(!recovery){location.replace('./rescue20.html');return false}
  for(const v of (await commands('list')).items){
   let copy;try{copy=(await commands('read',{revision:v.id})).data}catch{continue}
   if(invalid(copy).length)continue;
   for(const k of pending)if(copy[k]!=null&&localStorage.getItem(k)===snap[k]){
    localStorage.setItem(k,copy[k]);pending.delete(k)
   }
   if(!pending.size)break
  }
  invalidarCache();
  if(pending.size){location.replace('./rescue20.html');return false}
  setTimeout(()=>toast('Dados inválidos recuperados da última cópia íntegra disponível. Confira os registros recentes.','info'),1300)
 }
 initialized=true;
 if(localStorage.getItem('verified202')!==APP_VERSION)await verify();
 else setTimeout(()=>save().catch(()=>{}),1700);
 return true
}
window.storage18={schedule,save,restore,verify,init,list:async()=>{
 await save().catch(()=>{});
 const result=await commands('list');return {...result,failed}
},clear:async()=>{
 stopped=true;clearTimeout(timer);indexedDB.deleteDatabase('TreinoAppRecovery202');await queue.catch(()=>{});try{await commands('clear')}catch(e){stopped=false;throw e}
}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)save().catch(()=>{})});
})();
