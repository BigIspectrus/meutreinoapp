const {chromium}=require('playwright-core'),fs=require('fs');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({viewport:{width:360,height:720},isMobile:true,hasTouch:true,serviceWorkers:'block'});const assert=require('node:assert/strict'),errors=[];p.on('pageerror',e=>errors.push(e.stack));p.setDefaultTimeout(15000);p.setDefaultNavigationTimeout(60000);
await p.route('**/*',async r=>{let path=new URL(r.request().url()).pathname;if(path.endsWith('/nutrition-diary.js'))await new Promise(resolve=>setTimeout(resolve,500));let f='web'+(path=='/'?'/index.html':path);return fs.existsSync(f)?r.fulfill({path:f}):r.abort()});
await p.goto('http://localhost/');
await p.waitForTimeout(1150);
await p.evaluate(()=>fecharNovidades());
for(const id of ['dashboard','treinar','nutricao','progresso','config']){
 await p.evaluate(id=>{irParaAba(id);if(id==='progresso')ativarSubTab('central');scrollTo(0,0)},id);
 await p.waitForTimeout(230);
 if(process.env.SHOT)await p.screenshot({path:'apk-teste/v154-'+id+'.png'});
 const text=await p.locator('#aba-'+id).innerText();
 assert(!/conquista|batalha|🏆|\bXP\b|desafio semanal/i.test(text));
 assert.equal(await p.evaluate(()=>document.body.scrollWidth),360);
 if(id==='dashboard'){
  await p.click('#dashboardMoreToggle');
  assert(!/conquista|batalha|🏆|\bXP\b|desafio semanal/i.test(await p.innerText('#aba-dashboard')));
 }
 if(id==='progresso'){
  await p.click('#sub-central summary');
  await p.getByText('Aquecimento e calculadora de 1RM',{exact:true}).click();
  assert((await p.innerText('#sub-rm')).includes('Aquecimento'));
  await p.evaluate(()=>ativarSubTab('metas'));
  assert(await p.locator('#metasList').isVisible());
 }
 if(id==='nutricao'){
  await p.locator('.nutrition-primary-actions>button').first().click();
  assert((await p.innerText('#mealPicker15')).includes('código de barras'));
  await p.evaluate(()=>fecharModal('mealPicker15'));
  for(const k of [1,2,3,0]){
   if(k===3)await p.getByText('Análises de alimentação',{exact:true}).click();else await p.locator('#aba-nutricao>.v-tabs button').nth(k).click();
   assert.equal(await p.locator('.nutrition-primary-actions').isVisible(),k===0);
   assert(!await p.locator('.week151').isVisible());if(!k){await p.click('.weekToggle16');assert(await p.locator('.week151').isVisible())}
  }
 }
 if(id==='config'){
  const f=p.locator('.v-settings input[type=search]');
  await f.fill('barra inferior');assert(await p.locator('#bar155').isVisible());
  await f.fill('integridade');assert(await p.locator('#diagnostic155').isVisible());
  await f.fill('');await p.locator('.v-settings>.v-row').filter({hasText:'Relatórios'}).click();
  assert(await p.locator('[onclick*="openPerformance154"]').first().isVisible());
 }
}
assert.deepEqual(errors,[]);console.log('OK · navegação e opções');
}finally{await b.close()}})()
