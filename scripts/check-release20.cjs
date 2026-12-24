const {chromium}=require('playwright-core'),fs=require('fs');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({viewport:{width:360,height:720},isMobile:true,hasTouch:true,serviceWorkers:'block'});const assert=require('node:assert/strict'),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);p.setDefaultNavigationTimeout(60000);
await p.route('**/*',r=>{let path=new URL(r.request().url()).pathname;let f='web'+(path=='/'?'/index.html':path);return fs.existsSync(f)?r.fulfill({path:f}):r.abort()});
await p.goto('http://localhost/');
await p.waitForTimeout(1150);
await p.evaluate(()=>{
 fecharNovidades();
 for(const section of ['training','nutrition','body','recovery']){
  features18[section]();
  const labels=[...document.querySelectorAll('.lab17 button')].map(x=>x.textContent);
  if(new Set(labels).size!==labels.length)throw Error('Ação repetida em '+section);
  document.querySelector('.lab17').close()
 }
});
for(const width of [320,360,412]){
 await p.setViewportSize({width,height:740});
 await p.evaluate(()=>{
  features18.map19();
  const buttons=[...document.querySelectorAll('.bodyMap202 button')];
  if(buttons.length!==6||buttons.some((b,i)=>b.scrollWidth>b.clientWidth+1||i&&b.getBoundingClientRect().top<buttons[i-1].getBoundingClientRect().bottom))throw Error('Mapa sobreposto');
  buttons[3].click();document.querySelector('.lab17').close();
 })
}
await p.evaluate(()=>{
 localStorage.setItem('nutritionGoalsV125',JSON.stringify({kcal:1463,protein:185,carbs:50,fat:30}));
 const items=[{id:'a',date:'2026-01-12',name:'Banana teste',grams:100,kcal:120,protein:2,carbs:24,fat:1},{id:'b',date:'2026-01-13',name:'Leite teste',grams:150,kcal:80,protein:6,carbs:12,fat:0}];
 const initial=localStorage.getItem(NUTRITION_ENTRIES_KEY);
 localStorage.setItem(NUTRITION_ENTRIES_KEY,JSON.stringify(items));irParaAba('nutricao');
 for(const [d,k,p,c,f] of [['12',120,2,24,1],['13',80,6,12,0],['14',0,0,0,0],['12',120,2,24,1]]){
  selecionarDataNutricao('2026-01-'+d);
  const total=totaisNutricao(getRegistrosNutricao(_nutritionDate)),summary=document.getElementById('nutritionSummary').innerText;
  const content=document.getElementById('nutritionMeals').textContent;
  if(content.includes('Banana teste')!==(d==='12')||content.includes('Leite teste')!==(d==='13'))throw Error('Lista do dia '+d+' '+content.slice(0,250));
  if(total.kcal!==k||total.protein!==p||total.carbs!==c||total.fat!==f||!summary.includes(String(k))||getRegistrosNutricao().length!==2)throw Error('Dia '+d+' '+summary)
 }
 if(initial==null)localStorage.removeItem(NUTRITION_ENTRIES_KEY);else localStorage.setItem(NUTRITION_ENTRIES_KEY,initial);
 selecionarDataNutricao(hoje());irParaAba('dashboard')
});
await p.evaluate(()=>{let d=hoje(),t=Date.now();_cache.hist=[0,1,2].map(i=>({data:dataOffsetNutricao(d,-i),id:'a'+i,sessionId:'b'+i,exercicio:'Supino',templateId:'x',setType:'workset',carga:40,reps:10,numSerie:1,rir:2,setStartedAt:t-45000-i*864e5,completedAt:t-i*864e5,sides20:{Esquerdo:{load:20,reps:5},Direito:{load:20,reps:6}}}));localStorage.setItem('healthRecoveryCacheV12',JSON.stringify({daily:_cache.hist.map((r,i)=>({date:r.data,sleepStart:t-8*36e5-i*864e5,sleepEnd:t-i*864e5,fatPct:21,leanKg:60}))}));});
await p.evaluate(async()=>{
 for(const f of ["session20","sessionsByTime20","stimulus20","bilateral20","cut20","composition20","calendarBody20","closeMacros20","menu20","scale20","sleep20","customDates20","speed20","exercise","training","nutrition","recovery","body","changes","progress20"]){
  await features18[f]();
  if(!document.querySelector('.lab17[open]')?.innerText.trim())throw Error(f)
 }
 const ensure=(condition,msg)=>{if(!condition)throw Error(msg)};
 const prefs=JSON.parse(localStorage.getItem('personal17')||'{}');
 localStorage.setItem('personal17',JSON.stringify({...prefs,pairs201:{20:1,15:2,10:0}}));
 const result=features18.plates201([20,15,10],30);
 ensure(result.rest===0&&result.used[0][0]===15&&result.used[0][1]===2,'Anilhas com estoque');
 ensure(features18.plates201([20,15,10],28).rest===8,'Peso incompleto');
 ensure(features18.query201('media de passos em 14 dias')[0].includes('sem dados'),'Dias sem dados');
 features18.report202();ensure(document.querySelector('.lab17').innerText.includes('Resumo mensal'),'Resumo mensal');
 features18.bilateral20();ensure(document.querySelector('.lab17').innerText.includes('Esquerdo'),'Gráfico por lado');

 history17('nutritionRecipesV1251','[{"id":"r","name":"Receita A"}]','[{"id":"r","name":"Receita B"}]');
 features18.changes();ensure(document.querySelector('.lab17').innerText.includes('Receita A'),'Histórico de receitas');
 history17('pesoCorporal','{"2026-01-01":70}','{"2026-01-01":71}');
 features18.changes();
 if(!document.querySelector('.lab17').innerText.includes('01/01/2026'))throw Error('Histórico de peso');
 document.querySelector('.lab17').close();
 const row=document.createElement('div');
 row.innerHTML='<input class="ativo-carga" value="12"><input class="ativo-reps" value="8">';
 const card=document.createElement('div');card.className='exercicio-card';card.dataset.ex='Supino';card.append(row);
 const state=_oneHandState;
 try{
 _oneHandState={row,card};features18.sides20();
 if(document.querySelectorAll('.lab17 input').length<4)throw Error('Unilateral')
 }finally{_oneHandState=state}
});
await p.evaluate(async code=>{
 const original='[{"id":"1","date":"2026-01-01","name":"Arroz"}]',weight='{"2026-01-01":80}';
 localStorage.setItem('nutritionEntriesV125','{invalid');localStorage.setItem('pesoCorporal',weight);
 const copies=[{nutritionEntriesV125:original,pesoCorporal:'{}'},{nutritionEntriesV125:'[bad'}];
 const plugin={history:async({action,revision,json})=>{
  if(action==='list')return {items:copies.map((_,id)=>({id})).reverse()};
  if(action==='read')return {data:copies[revision]};
  if(action==='save')copies.push(JSON.parse(json));
 }};
 window.TreinoNativeBridge.historyStore=plugin.history;
 new Function('isNativeAndroid','window',code)(()=>true,Object.assign(window,{Capacitor:{Plugins:{Device18:plugin}}}));
 if(!await storage18.init()||localStorage.getItem('nutritionEntriesV125')!==original||localStorage.getItem('pesoCorporal')!==weight)throw Error('Recuperação seletiva');
 await storage18.verify();
},fs.readFileSync('web/storage18.js','utf8'));
let blockNative204=false;const database=[];
p.setDefaultTimeout(6000);await p.exposeFunction('nativeDb203',async ({action,json,revision})=>{
 if(action==='list')return {items:database.map((_,id)=>({id:id+1})).reverse()};
 if(action==='read')return {data:database[revision-1]};
 if(action==='save'){
  if(blockNative204)return new Promise(()=>{});
  const next={...database.at(-1),...JSON.parse(json)};
  database.push(next);return {revision:database.length}
 }
 if(action==='clear'){database.length=0;return {}}
 throw Error(action)
});
await p.route('**/native-bridge.js',r=>r.fulfill({contentType:'text/javascript',body:`
window.TreinoNativeBridge={isNative:()=>document.currentScript?.src?.endsWith('/storage18.js')||false,historyStore:window.nativeDb203}
`}));
await p.evaluate(()=>localStorage.clear());
await p.reload();await p.waitForFunction(()=>window.storage18?.status().mounted);
await p.evaluate(async()=>{
 localStorage.setItem('pesoCorporal','{"2026-01-02":78}');
 await storage18.verify()
});
assert.equal(database.at(-1).pesoCorporal,'{"2026-01-02":78}');
await p.evaluate(()=>{delete localStorage.pesoCorporal});
await p.reload();await p.waitForFunction(()=>window.storage18?.status().mounted);
assert.equal(await p.evaluate(()=>localStorage.getItem('pesoCorporal')),'{"2026-01-02":78}');
await p.evaluate(async()=>{
 localStorage.setItem('pesoCorporal','{"2026-01-02":77}');
 await storage18.save();
 localStorage.removeItem('pesoCorporal');await storage18.save()
});
assert.equal(database.at(-1).pesoCorporal,null);
await p.reload();await p.waitForFunction(()=>window.storage18?.status().mounted);
assert.equal(await p.evaluate(()=>localStorage.getItem('pesoCorporal')),null);
p.setDefaultTimeout(45000);
const today=await p.evaluate(()=>hoje());
const entries=[],sets=[];
for(let i=0;i<1825;i++){
 const date=new Date(Date.parse(today+'T12:00:00Z')-i*86400000).toISOString().slice(0,10);
 for(let j=0;j<10;j++)entries.push({id:'n'+i+'-'+j,date,time:'12:00',mealType:'lunch',name:'Arroz '+j,foodId:'f'+j,kcal:100,protein:5,carbs:15,fat:2,grams:100,createdAt:Date.parse(date),updatedAt:Date.parse(date),micros:{}});
 if(i%2===0)for(let j=0;j<16;j++)sets.push({data:date,id:'h'+i+'-'+j,sessionId:'s'+i,templateId:'ficha',templateNome:'Treino A',grupo:'Costas',exercicio:'Remada '+(j%4),numSerie:Math.floor(j/4)+1,carga:45,reps:10,rir:2,setType:'workset',completedAt:Date.parse(date)+j*120000+30000,setStartedAt:Date.parse(date)+j*120000,restBeforeSec:90,loadSnapshot:{mode:'total'}});
}
await p.evaluate(async()=>{await storage18.save()});
database.push({...database.at(-1),nutritionEntriesV125:JSON.stringify(entries),historicoTreinoV3:JSON.stringify(sets)});
await p.reload();await p.waitForFunction(()=>window.storage18?.status().mounted&&window.start20!=null);
const stats=await p.evaluate(async()=>{
 fecharNovidades();const n=performance.now();irParaAba('nutricao');selecionarDataNutricao(hoje());
 const time=performance.now();for(let i=1;i<=7;i++)selecionarDataNutricao(dataOffsetNutricao(hoje(),-i));
 const switched=performance.now();
 features18.report202();const report=performance.now();document.querySelector('.lab17').close();
 const rows=getRegistrosNutricao();rows[502].kcal=222;salvarRegistrosNutricaoLocal(rows);await storage18.save();
 return [getHist().length,rows.length,totaisNutricao(getRegistrosNutricao(hoje())).kcal,Math.round(time-n),Math.round((switched-time)/7),Math.round(report-switched),window.start20,Object.keys(localStorage).includes('nutritionEntriesV125')]
});
console.log(stats);assert.deepEqual(stats.slice(0,3),[sets.length,entries.length,1000]);assert.equal(stats[7],false);
assert.equal(JSON.parse(database.at(-1).nutritionEntriesV125)[502].kcal,222);
await p.evaluate(()=>{
 abrirReceitaNutricao();let input=document.getElementById('nutritionRecipeName');input.value='Teste de retomada';input.dispatchEvent(new Event('input',{bubbles:true}))
});
await p.reload();await p.waitForFunction(()=>window.start20!=null);await p.evaluate(()=>fecharNovidades());
await p.waitForTimeout(950);await p.evaluate(()=>{if(!document.querySelector('#draft204'))abrirReceitaNutricao();else document.querySelector('#draft204 button').click()});
assert.equal(await p.inputValue('#nutritionRecipeName'),'Teste de retomada');
await p.evaluate(()=>fecharModal('modalNutritionRecipe'));
for(const width of [320,360,412]){
await p.setViewportSize({width,height:800});
for(const tab of ['dashboard','treinar','nutricao','historico','config']){
 await p.evaluate(tab=>irParaAba(tab),tab);
 await p.waitForTimeout(220);
 const audit=await p.evaluate(()=>{
 const all=[...document.querySelectorAll('body *')].filter(x=>x.offsetWidth&&x.getClientRects().length&&x.checkVisibility({contentVisibilityAuto:true,visibilityProperty:true}));
 const orphan=all.filter(b=>b.matches('button,input,textarea,select')&&!b.textContent.trim()&&!b.title&&!b.getAttribute('aria-label')&&!b.getAttribute('aria-labelledby')&&!b.labels?.length&&!b.placeholder);
 const overflow=all.filter(x=>x.getBoundingClientRect().right>innerWidth+1&&x.getBoundingClientRect().left>=0&&!x.parentElement.closest('dialog,[hidden]')).filter(x=>{for(let par=x.parentElement;par&&par!==document.body;par=par.parentElement)if(getComputedStyle(par).overflowX!=='visible')return false;return true});
 return [innerWidth,document.documentElement.scrollWidth,overflow.slice(0,4).map(x=>x.id||x.className),orphan.slice(0,3).map(x=>x.id||x.className)]
 });
 assert.equal(audit[1],width,tab+' com rolagem horizontal');assert.deepEqual(audit[3],[],tab+' controles sem nome');
}}
await p.evaluate(async()=>{await storage18.save()});
const count=database.length;
await p.waitForTimeout(1100);
assert.equal(database.length,count,'Gravação em ciclo');
blockNative204=true;await p.evaluate(()=>{
 const rows=getRegistrosNutricao();rows[530].kcal=555;
 // Simula a interrupção antes da próxima transação SQLite.
 window.TreinoNativeBridge.historyStore=()=>new Promise(()=>{});
 localStorage.setItem('nutritionEntriesV125',JSON.stringify(rows))
});
await p.reload({waitUntil:'commit'});blockNative204=false;await p.waitForFunction(()=>window.start20!=null);
assert.equal(await p.evaluate(()=>getRegistrosNutricao()[530].kcal),555);
assert.equal(JSON.parse(database.at(-1).nutritionEntriesV125)[530].kcal,555);
assert.deepEqual(errors,[]);console.log("OK 20.4");
}finally{await b.close()}})()
