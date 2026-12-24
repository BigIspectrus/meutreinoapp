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
  new PerformanceObserver(list=>{for(const e of list.getEntries()){lag20.count++;lag20.max=Math.max(lag20.max,Math.round(e.duration))}}).observe({type:'longtask'})
 }
})();
