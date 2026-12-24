/* Camada visual sem escrita no diário ou nas preferências. */
(()=>{
'use strict';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const motion=()=>!document.hidden&&!reduced.matches&&!document.body.classList.contains('quiet-motion');
const nav=document.getElementById('bottomNav');
const selected=()=>nav?.querySelector('.bnav-btn.active');
let current=selected();
if(nav)new MutationObserver(()=>{
 const next=selected();
 if(!next||current===next)return;
 const direction=current&&current.compareDocumentPosition(next)&Node.DOCUMENT_POSITION_PRECEDING?-1:1;
 document.body.style.setProperty('--from19',direction*10+'px');
 current=next;
 if(motion())next.querySelector('.bnav-icon')?.animate([{translate:direction*10+'px 0',opacity:.6},{translate:'0 0',opacity:1}],{duration:200,easing:'ease-out'})
}).observe(nav,{attributes:true,subtree:true,attributeFilter:['class']});
const icons=['train','food','trend','settings','activity','heart','moon','drop'];
document.querySelectorAll('.modal-title,.card-title').forEach(n=>{
 const t=n.firstChild;
 if(t?.nodeType!==3||!/^\s*\p{Extended_Pictographic}/u.test(t.data))return;
 const keys=[/treino|exerc|série/i,/alimento|meta.*diária|receita|refei|catálogo/i,/peso|relatório|meta|evolu/i,/backup|editar|ajuste/i,/corrida|cardio/i,/saúde|frequência/i,/sono/i,/água/i];
 const index=keys.findIndex(r=>r.test(n.textContent));
 if(index<0)return;
 t.data=t.data.replace(/^\s*\p{Extended_Pictographic}\uFE0F?\s*/u,'');
 n.insertAdjacentHTML('afterbegin',iconeUI(icons[index]))
});
document.addEventListener('click',event=>{
 const target=event.target.closest?.('button');
 if(!target||target.disabled||!motion())return;
 if(target.matches('#oneHandFields button,.sort152 button,.hydration-actions button')&&localStorage.getItem('pulseHaptic')!=='0')navigator.vibrate?.(9)
},true);
if(!window.Chart?.register)return;
Chart.defaults.font.family='Inter,system-ui,sans-serif';
Chart.register({
 id:'treinoVisual19',
 beforeInit(chart){
  const cfg=chart.config.options;
  if(!motion())cfg.animation=false;
  else if(cfg.animation==null)cfg.animation={duration:410,easing:'easeOutCubic'};
  if(chart.config.type!=='line')return;
  const tool=cfg.plugins?.tooltip;
  if(tool!==false&&cfg.plugins!==false){
   cfg.plugins??={};
   cfg.plugins.tooltip={backgroundColor:'#101a2bf2',borderColor:'#394861',borderWidth:1,cornerRadius:13,padding:11,...tool};
   cfg.interaction??={mode:'index',intersect:false}
  }
  for(const d of chart.data.datasets){
   if(d.type&&d.type!=='line'||d.stepped)continue;
   d.pointHoverRadius??=5;d.pointHitRadius??=10;
   if(d.data.length>14&&d.pointRadius==null)d.pointRadius=0;
   if(d.tension==null)d.cubicInterpolationMode='monotone';
   if(d.fill===true&&typeof d.borderColor==='string'&&/^#[\da-f]{6}$/i.test(d.borderColor)){
    const color=d.borderColor;
    d.backgroundColor=({chart:c})=>{
     const a=c.chartArea;if(!a)return color+'22';
     const g=c.ctx.createLinearGradient(0,a.top,0,a.bottom);
     g.addColorStop(0,color+'45');g.addColorStop(1,color+'02');return g
    }
   }
  }
 },
 afterDatasetsDraw(c){
  if(c.config.type!=='line'||!c.tooltip?.opacity)return;
  const x=c.tooltip.getActiveElements()[0]?.element?.x;if(!Number.isFinite(x))return;
  const ctx=c.ctx;ctx.save();ctx.beginPath();ctx.strokeStyle='#8ea0bf99';ctx.setLineDash([3,4]);
  ctx.moveTo(x,c.chartArea.top);ctx.lineTo(x,c.chartArea.bottom);ctx.stroke();ctx.restore()
 }
})
})();
