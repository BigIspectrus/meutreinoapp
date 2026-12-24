const {chromium}=require('playwright-core'),fs=require('fs');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({viewport:{width:360,height:720},isMobile:true,hasTouch:true,serviceWorkers:'block'});const assert=require('node:assert/strict'),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);p.setDefaultNavigationTimeout(60000);
await p.route('**/*',r=>{let path=new URL(r.request().url()).pathname;let f='web'+(path=='/'?'/index.html':path);return fs.existsSync(f)?r.fulfill({path:f}):r.abort()});
await p.goto('http://localhost/');
await p.waitForTimeout(1150);
await p.evaluate(()=>fecharNovidades());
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
assert.deepEqual(errors,[]);console.log("OK 20");
}finally{await b.close()}})()
