const {chromium}=require('playwright-core'),fs=require('fs');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({viewport:{width:360,height:720},isMobile:true,hasTouch:true,serviceWorkers:'block'});const assert=require('node:assert/strict'),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);p.setDefaultNavigationTimeout(60000);
await p.route('**/*',r=>{let path=new URL(r.request().url()).pathname;let f='web'+(path=='/'?'/index.html':path);return fs.existsSync(f)?r.fulfill({path:f}):r.abort()});
await p.goto('http://localhost/');
await p.waitForTimeout(1150);
await p.evaluate(()=>{
 fecharNovidades();
 const hist=[],meals=[],weights={},links={};
 for(let j=0;j<55;j++){
  const date=dataOffsetNutricao(hoje(),-j),start=Date.parse(date+'T10:00:00');
  weights[date]=74+j/10;
  links['s'+j]={avgHr:125,maxHr:164,heartRateSamples:[1,2,3].flatMap(i=>[0,30,90].map((t,k)=>({timeMs:start+i*120000+t*1000,bpm:[105,150,120][k]})))};
  meals.push({id:'m'+j,date,time:'08:40',name:'ALIMENTO_PRIVADO',mealType:'breakfast',grams:100,kcal:450+j,protein:30,fat:10,carbs:55});
  for(let i=1;i<=3;i++)hist.push({id:j+'-'+i,sessionId:'s'+j,data:date,exercicio:'Supino </script> & teste',grupo:'Peito',templateNome:'ROTINA_PRIVADA',sessionNote:'NOTA_PRIVADA',carga:50,loadSnapshot:{mode:'total'},numSerie:i,reps:10-j%4,setType:'workset',rir:0,startedAt:start,finishedAt:start+600000,setStartedAt:start+i*120000,completedAt:start+i*120000+30000,timingQuality:'exact',restBeforeSec:i===1?null:90})
 }
 localStorage.setItem('pesoCorporal',JSON.stringify(weights));_cache.peso=null;
 localStorage.setItem('healthLinksV12',JSON.stringify(links));
 localStorage.setItem('historicoTreinoV3',JSON.stringify(hist));_cache.hist=null;
 salvarRegistrosNutricaoLocal(meals);
 irParaAba('config');abrirCategoriaConfig('dados');
});
await p.locator('[onclick*="openPerformance154"]').first().click();
await p.locator('dialog[open]').getByText('Alimentos e macros',{exact:true}).click();
let offline;
for(const type of ['html','pdf','csv','json','png']){
 const modal=p.locator('dialog[open]');
 await modal.locator('select').selectOption(type);
 const pending=p.waitForEvent('download',{timeout:15000});
 await modal.getByText('Salvar arquivo',{exact:true}).click();
 const dl=await pending,path=await dl.path(),buf=fs.readFileSync(path);
 console.log(type,buf.length,await modal.locator('[role=status]').innerText());
 assert(buf.length>400);
 const raw=buf.toString();
 for(const key of ['NOTA_PRIVADA','ROTINA_PRIVADA','ALIMENTO_PRIVADO'])assert(!raw.includes(key));
 if(type==='json'){const o=JSON.parse(raw);assert.equal(o.days.length,55);assert.equal(o.days[0].sessions[0].sets[0].drop,30);assert.equal(o.days.at(-1).kg,74);assert.equal(o.days[0].sessions[0].sets[0].rir,0)}
 if(type==='pdf')assert(raw.startsWith('%PDF'));
 if(type==='png')assert.equal(buf[1],80);
 if(type==='html'){offline=path+'.html';fs.copyFileSync(path,offline)}
}
const page=await b.newPage({viewport:{width:360,height:720}});page.on('pageerror',e=>errors.push(e.message));
await page.context().setOffline(true);await page.goto(require('url').pathToFileURL(offline).href);
console.log('offline',await page.locator('body').innerText().then(t=>t.slice(0,200)),errors);
fs.unlinkSync(offline);assert.equal(await page.locator('nav button').count(),6);
for(const item of await page.locator('nav button').allTextContents()){
 await page.locator('nav').getByText(item,{exact:true}).click();
 assert(await page.locator('main').innerText());
 if(item==='Recuperação')assert((await page.locator('main').innerText()).includes('90–119'));
 if(item==='Visão geral')assert((await page.locator('main').innerText()).includes('Peso e treino por semana'));
 assert.equal(await page.evaluate(()=>document.body.scrollWidth),360);
}
await page.locator('details summary').first().click();
assert((await page.locator('details').first().innerText()).includes('Supino'));
await page.locator('select').first().selectOption('7');
assert.equal(await page.locator('details').count(),7);
await p.evaluate(()=>{document.querySelector('dialog[open]').close();irParaAba('progresso');ativarSubTab('central')});
await p.getByText('Desempenho e relatório',{exact:true}).click();
assert.equal(await p.locator('dialog[open] nav button').count(),6);
await p.locator('dialog[open] nav').getByText('Diário').click();
assert((await p.locator('dialog[open] main').innerText()).includes('450'));
assert.deepEqual(errors,[]);console.log('OK · central e exportação');
}finally{await b.close()}})()
