const {chromium}=require('playwright-core'),fs=require('fs');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({viewport:{width:360,height:720},isMobile:true,hasTouch:true,serviceWorkers:'block'});const assert=require('node:assert/strict'),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);p.setDefaultNavigationTimeout(60000);
await p.route('**/*',r=>{let path=new URL(r.request().url()).pathname;let f='web'+(path=='/'?'/index.html':path);return fs.existsSync(f)?r.fulfill({path:f}):r.abort()});
await p.goto('http://localhost/');
await p.waitForTimeout(1150);
await p.evaluate(()=>{fecharNovidades();document.documentElement.style.cssText+=';--safe-area-inset-top:36px;--safe-area-inset-bottom:24px;';irParaAba('dashboard')});
async function inspect(name){
 for(const width of [320,380,412]){
  await p.setViewportSize({width,height:720});await p.waitForTimeout(230);
  const result=await p.evaluate(()=>{
   const dialog=document.querySelector('.panel152[open]'),box=dialog?.getBoundingClientRect(),header=dialog?.querySelector('header');
   const targets=dialog?[...dialog.querySelectorAll('.sort152>:nth-child(2)')]:[...document.querySelectorAll('.ex-card-header .ex-name')];
   return [Math.round(box?.top||0),Math.round(box?.bottom||0),header?.querySelector('button').offsetWidth,targets.map(n=>n.offsetWidth),dialog?.firstElementChild.nextElementSibling.scrollWidth||document.body.scrollWidth]
  });
  console.log(name,width,result);
  if(width===380&&process.env.SHOT)await p.screenshot({path:'apk-teste/v154-'+name+'.png'});
  if(name!=='workout'){assert(result[0]>=36);assert(result[1]<=696);assert(result[2]<130)}
  for(const x of result[3])assert(x>=110);
  assert(result[4]<=width)
 }
 if(name!=='workout')await p.click('.panel152 header button')
}
await p.click('.pages152');await inspect('pages');
await p.evaluate(()=>timeline153());await inspect('day');
await p.evaluate(()=>{irParaAba('treinar');selecionarTreino({id:'test',nome:'Costas',exercicios:['Remada Curvada','Barra Fixa','T-Bar / Remada Pronada','Meio Terra','Remada Baixa','Puxada Alta'],series:3},null)});
await p.waitForTimeout(650);
for(const [title,key] of [['Aparelho','machine'],['Ordem','order']]){
 await p.click('#vSetNav button:last-child');await p.locator('#flowExerciseMain').getByText(title==='Ordem'?'Ordem dos exercícios':title,{exact:true}).click();await inspect(key)
}
await p.evaluate(()=>{document.body.classList.add('v-detail','workout-overview');document.querySelector('.ex-card-header').scrollIntoView({block:'center'})});
await inspect('workout');
assert.deepEqual(errors,[]);
}finally{await b.close()}})()
