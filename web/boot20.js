(()=>{
 'use strict';
 const flag='boot20',started=performance.now();
 try{
  const failures=Number(localStorage.getItem(flag))||0;
  if(failures>=2){location.replace('./rescue20.html');return}
  let failed=false,ready=false;
  function fail(){
   if(ready||failed)return;
   failed=true;localStorage.setItem(flag,String(failures+1))
  }
  window.addEventListener('error',fail);
  window.addEventListener('unhandledrejection',fail);
  window.ready20=()=>{
   ready=true;
   if(!failed)localStorage.removeItem(flag);
   window.start20=Math.round(performance.now()-started)
  };
  addEventListener('load',()=>setTimeout(()=>{if(!ready)fail()},15000));
 }catch{}
})();

(()=>{
 let saved;
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){saved={url:location.href,y:scrollY,node:document.elementFromPoint(innerWidth/2,innerHeight/2)};return}
  const prev=saved;saved=null;
  if(prev?.y>0&&prev.url===location.href&&prev.node?.isConnected&&prev.node.getClientRects().length&&!scrollY&&!document.querySelector('dialog[open],.modal-overlay.open'))scrollTo(0,prev.y)
 });
 if(window.PerformanceObserver?.supportedEntryTypes?.includes('longtask')){
  window.lag20={count:0,max:0};
  new PerformanceObserver(list=>{for(const e of list.getEntries()){const m=window.tabStats201?.();if(m){m.count++;m.max=Math.max(m.max,Math.round(e.duration))}lag20.count++;lag20.max=Math.max(lag20.max,Math.round(e.duration))}}).observe({type:'longtask'})
 }
})();

(()=>{
 window.perTab201={};
 const label=()=>document.querySelector('.lab17[open] header strong')?.textContent.trim()||document.querySelector('.modal-overlay.open')?.id||document.querySelector('.tab-content.active')?.id?.replace(/^aba-/,'')||'Abertura';
 window.tabStats201=()=>window.perTab201[label()]??={max:0,count:0};
 window.measure201=(id,start)=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(document.getElementById('aba-'+id)?.classList.contains('active'))tabStats201().last=Math.round(performance.now()-start)
 }));
 const key='resume201';
 let timer,ready=false;
 function remember(){
  if(!ready)return;
  try{
   const tab=document.querySelector('.tab-content.active');if(!tab)return;
   const fields={};
   for(const input of tab.querySelectorAll('input[type=search][id],select[id]')){
    if(!/busca|search|filter|filtro|period|query/i.test(input.id)||input.closest('.modal-overlay'))continue;
    fields[input.id]=input.value.slice(0,150)
   }
   localStorage.setItem(key,JSON.stringify({tab:tab.id.slice(4),fields,y:scrollY,time:Date.now(),period:tab.querySelector('#periodoSel .active')?.dataset.p,session:treinoAtivoTemplate?window._treinoSessionId:null}))
  }catch{}
 }
 for(const e of ['scroll','input','change'])addEventListener(e,()=>{clearTimeout(timer);timer=setTimeout(remember,350)},{passive:true});
 addEventListener('pagehide',remember);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){remember();try{if(treinoAtivoTemplate)salvarRascunho()}catch{}}});
 window.resume201=()=>{
  ready=true;
  try{
   const state=JSON.parse(localStorage.getItem(key));if(!state||Date.now()-state.time>864e5||location.search||location.hash||_currentTab!=='dashboard'||document.querySelector('dialog[open],.modal-overlay.open'))return;
   const root=document.getElementById('aba-'+state.tab);if(!root)return;
   if(state.tab==='treinar'&&state.session&&getRascunhoValido()?.sessionId===state.session&&!treinoAtivoTemplate)continuarTreinoWidget();
   else if(state.tab!=='dashboard')irParaAba(state.tab);
   if(state.period)for(const b of root.querySelectorAll('#periodoSel [data-p]'))if(b.dataset.p===state.period&&!b.classList.contains('active'))b.click();
   requestAnimationFrame(()=>{
    if(_currentTab!==state.tab)return;
    for(const [id,val] of Object.entries(state.fields)){
     const input=document.getElementById(id);if(!root.contains(input)||!input||input.disabled||input.type!=='search'&&input.tagName!=='SELECT')continue;
     if(input.tagName==='SELECT'&&![...input.options].some(o=>o.value===val))continue;
     input.value=val;input.dispatchEvent(new Event(input.tagName==='SELECT'?'change':'input',{bubbles:true}))
    }
    requestAnimationFrame(()=>{if(_currentTab===state.tab&&!scrollY)scrollTo(0,state.y)})
   })
  }catch{}
 }
})();
