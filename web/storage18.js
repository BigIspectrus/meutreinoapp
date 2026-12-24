/* Histórico incremental no Android. Uma revisão só é visível após o commit completo. */
(()=>{
'use strict';
if(!isNativeAndroid())return;
const plugin=window.TreinoNativeBridge?.historyStore?{history:window.TreinoNativeBridge.historyStore}:window.Capacitor?.Plugins?.Device18;
if(!plugin)return;
const keys=[...new Set([...window.restoreKeys17,'personal17','nutritionDayStatusV1285'])];
// Bulk values live in SQLite. WebView stores only uncommitted edits and small settings.
const bulk=new Set(['historicoTreinoV3','nutritionEntriesV125','nutritionFoodsV125','healthLinksV12','healthActivityCacheV128','healthRecoveryCacheV12']);
const committed=new Map(),staged=new Map(),format='sqliteBulk204',deltaPrefix='@diff204:';
let compact=false;
function pack(k,value){
 const base=committed.get(k);
 if(!compact||!revision||!base||!value||value.length<65536)return value;
 let i=0,j=0,n=Math.min(base.length,value.length);
 while(i<n&&base.charCodeAt(i)===value.charCodeAt(i))i++;
 while(i+j<n&&base.charCodeAt(base.length-j-1)===value.charCodeAt(value.length-j-1))j++;
 if(i+j<8192)return value;
 const encoded=deltaPrefix+JSON.stringify([revision,i,j,value.slice(i,value.length-j)]);
 return encoded.length<value.length?encoded:value
}
async function unpack(k,copy){
 const entry=raw(k);
 if(!entry?.startsWith(deltaPrefix))return entry;
 const [id,i,j,part]=JSON.parse(entry.slice(deltaPrefix.length));
 const base=(id===revision?copy:(await commands('read',{revision:id})).data)[k];
 if(typeof base!=='string'||i+j>base.length||i<0||j<0||typeof part!=='string')throw Error('Alteração pendente incompatível.');
 return base.slice(0,i)+part+base.slice(base.length-j)
}
function release(names){
 if(!compact)return;
 for(const k of names)if(bulk.has(k)&&!pending.has(k)&&!dirty.has(k)&&cache.get(k)===committed.get(k)&&raw(k)!=null)(window.removeCommitted204||remove).call(localStorage,k)
}
const dirty=new Set(),tracked=new Set(keys),cache=new Map();
const marker='sqlite203',journal='sqlitePending203';
const proto=Storage.prototype,read=proto.getItem,set=proto.setItem,remove=proto.removeItem;
const raw=k=>read.call(localStorage,k);
let mounted=false,recovery=false,revision=0;
const pending=new Set();
try{for(const k of JSON.parse(raw(journal)||'[]'))if(tracked.has(k))pending.add(k)}catch{for(const k of keys)if(raw(k)!=null)pending.add(k)}
function mark(k){
 if(pending.has(k))return;
 set.call(localStorage,journal,JSON.stringify([...pending,k]));pending.add(k)
}
function acknowledge(names){
 for(const k of names)if(!dirty.has(k))pending.delete(k);
 if(pending.size)set.call(localStorage,journal,JSON.stringify([...pending]));
 else remove.call(localStorage,journal)
}
proto.getItem=function(k){
 if(mounted&&this===localStorage&&tracked.has(k))return cache.get(k)??null;
 return read.call(this,k)
};
for(const [method,original] of [['setItem',set],['removeItem',remove]])proto[method]=function(k,...args){
 if(stopped||this!==localStorage||!tracked.has(k))return original.call(this,k,...args);
 const previous=mounted?cache.get(k):raw(k),next=method==='removeItem'?null:String(args[0]);
 if(previous===next)return;
 const had=pending.has(k);
 mark(k);
 let result;
 try{
  if(mounted&&compact&&bulk.has(k)){
   // A tombstone distinguishes a deletion from an interrupted marker write.
   set.call(this,k,next===null?'@deleted204':pack(k,next));
   cache.set(k,next);
   if((k==='historicoTreinoV3'||k==='nutritionFoodsV125')&&next!==null&&previous!=null)window.history17?.(k,previous,next);
  }else{
   result=original.call(this,k,...args);
   if(mounted)cache.set(k,next)
  }
 }catch(e){if(!had)acknowledge([k]);throw e}
 schedule(k);
 return result
};
function mount(data){
 for(const k of keys){
  const value=data[k]??null;committed.set(k,value);
  cache.set(k,pending.has(k)?(staged.has(k)?staged.get(k):raw(k)):value)
 }
 staged.clear();
 mounted=true;invalidarCache()
}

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
  try{
   const result=await commands('save',{json});revision=result?.revision||revision;
   for(const k of batch)committed.set(k,values[k]);
   acknowledge(batch);release(batch);failed=false;
   if(compact&&batch.some(k=>bulk.has(k))&&typeof agendarEspelhoBackupExterno==='function')agendarEspelhoBackupExterno()
  }
  catch(e){batch.forEach(k=>dirty.add(k));failed=true;throw e}
 };
 queue=queue.catch(()=>{}).then(task);
 return queue
}
function schedule(k){
 if(stopped||!keys.includes(k))return;
 dirty.add(k);clearTimeout(timer);
 timer=setTimeout(()=>save().catch(()=>{}),350)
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
 const latest=(await commands('list')).items[0];if(!latest&&Object.values(snapshot).every(x=>x==null)){mount({});return}
 const {data}=await commands('read',{revision:latest.id});
 if(keys.some(k=>(data[k]??null)!==snapshot[k]))throw Error('Os dados mudaram durante a verificação. Tente novamente.');
 revision=latest.id;
 if(!mounted)mount(data);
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
async function initialize(){
 const current=raw(marker);compact=raw(format)==='1';
 if(compact&&!current){recovery=true;throw Error("Marcador indisponível")}
 if(current){
  recovery=true;
  const {items}=await commands('list');
  const latest=items[0];
  if(latest){
   let copy;
   try{copy=(await commands('read',{revision:latest.id})).data}
   catch{
    // The last verified browser mirror is retained independently of SQLite.
    const mirror=Object.fromEntries(keys.map(k=>[k,raw(k)]));
    if(compact||invalid(mirror).length||!Object.values(mirror).some(x=>x!=null))throw Error('Cópia incompleta');
    await commands('repair',{json:JSON.stringify(mirror)});
    copy=(await commands('read',{revision:(await commands('list')).items[0].id})).data
   }
   if(invalid(copy).length)throw Error('Dados inválidos no banco');
   revision=latest.id;
   const changed=[];
   for(const k of keys){
    if(compact&&bulk.has(k)){
     if(pending.has(k)){
      if(raw(k)==null)pending.delete(k);
      else{staged.set(k,raw(k)==='@deleted204'?null:await unpack(k,copy));dirty.add(k)}
     }
     continue
    }
    if(pending.has(k)){dirty.add(k);continue}
    const value=copy[k]??null;
    if(value===raw(k))continue;
    if(raw(k)==null&&value!=null)set.call(localStorage,k,value);
    else changed.push(k)
   }
   // A prior APK or local import may have written directly to the mirror.
   for(const k of changed){mark(k);dirty.add(k)}
   mount(copy);
  }else if(compact)throw Error('Banco local indisponível');else keys.forEach(k=>dirty.add(k));
  recovery=false
 }else keys.forEach(k=>dirty.add(k));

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
 if(!mounted||!compact||localStorage.getItem('verified202')!==APP_VERSION){
  await verify();
  set.call(localStorage,marker,'1');set.call(localStorage,format,'1');compact=true;release(bulk)
 }else await save();
 return true
}
let starting;
function init(){return starting??=initialize().catch(e=>{failed=true;throw e})}
window.storage18={schedule,save,restore,verify,init,requiresRecovery:()=>recovery,
 status:()=>({mounted,compact,revision,pending:pending.size,failed}),list:async()=>{
 await save().catch(()=>{});
 const result=await commands('list');return {...result,failed}
},clear:async()=>{
 stopped=true;clearTimeout(timer);indexedDB.deleteDatabase('TreinoAppRecovery202');await queue.catch(()=>{});try{await commands('clear');mounted=false;cache.clear();remove.call(localStorage,marker);remove.call(localStorage,format);remove.call(localStorage,journal)}catch(e){stopped=false;throw e}
}};
window.addEventListener('pagehide',()=>save().catch(()=>{}));
document.addEventListener('visibilitychange',()=>{if(document.hidden)save().catch(()=>{})});
})();
