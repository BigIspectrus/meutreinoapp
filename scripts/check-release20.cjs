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
