/* Histórico incremental no Android. Uma revisão só é visível após o commit completo. */
(()=>{
'use strict';
if(!isNativeAndroid())return;
const plugin=window.Capacitor?.Plugins?.Device18;
if(!plugin)return;
const keys=[...new Set([...window.restoreKeys17,'personal17','nutritionDayStatusV1285'])];
const dirty=new Set(keys);
let timer,stopped=false,queue=Promise.resolve(),failed=false;
const commands=(action,extra={})=>plugin.history({action,...extra});
function save(force=false){
 clearTimeout(timer);
 const task=async()=>{
  if(stopped)return;
  if(force)keys.forEach(k=>dirty.add(k));
  if(!dirty.size)return;
  const batch=[...dirty];dirty.clear();
  const json=JSON.stringify(Object.fromEntries(batch.map(k=>[k,localStorage.getItem(k)])));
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
window.storage18={schedule,save,restore,list:async()=>{
 await save().catch(()=>{});
 const result=await commands('list');return {...result,failed}
},clear:async()=>{
 stopped=true;clearTimeout(timer);await queue.catch(()=>{});try{await commands('clear')}catch(e){stopped=false;throw e}
}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)save().catch(()=>{})});
setTimeout(()=>save().catch(()=>{}),1700);
})();
