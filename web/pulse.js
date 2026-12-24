/* Android 13.0 · extend the current storage, navigation and workout lifecycle. */
(()=>{
'use strict';
const $=id=>document.getElementById(id), settings=['pulseHaptic','pulseFabToggle','pulseMotion','pulsePadToggle'];
const enabled=id=>localStorage.getItem(id)!==null?localStorage.getItem(id)==='1':id!=='pulseMotion';
function applySettings(){
 if(window.Chart)Chart.defaults.animation.duration=enabled('pulseMotion')||matchMedia('(prefers-reduced-motion: reduce)').matches?0:220;
 document.body.classList.toggle('quiet-motion',enabled('pulseMotion'));
 document.body.classList.toggle('no-pulse-fab',!enabled('pulseFabToggle'));
 for(const id of settings)$(id).checked=enabled(id);
 for(const id of ['oneHandWeight','oneHandReps'])$(id).readOnly=enabled('pulsePadToggle');
}
for(const id of settings)$(id).onchange=()=>{localStorage.setItem(id,$(id).checked?'1':'0');applySettings()};
applySettings();
function buzz(duration){if(enabled('pulseHaptic')&&navigator.userActivation?.hasBeenActive)navigator.vibrate?.(duration)}
const metrics=new Map();
function time(label,fn){const t=performance.now();try{return fn()}finally{
 const value=performance.now()-t,stat=metrics.get(label)||{peak:0,count:0};
 metrics.set(label,{last:value,peak:Math.max(stat.peak,value),count:stat.count+1});
}}
$('pulsePerf').ontoggle=()=>{
 $('pulsePerfData').innerHTML='<p>Tempo de processamento local · última / maior duração</p>'+[...metrics].map(([name,m])=>'<div>'+esc(name)+' <b>'+Math.round(m.last)+' / '+Math.round(m.peak)+' ms</b></div>').join('');
};
// Copy on read so editors can safely mutate quantities, servings and micronutrients.
const readDiary=getRegistrosNutricao;
let cacheRaw=null,cacheRows=[];
getRegistrosNutricao=function(){
 const raw=localStorage.getItem(NUTRITION_ENTRIES_KEY)||'[]';
 if(raw!==cacheRaw){cacheRows=readDiary();cacheRaw=raw}
 return cacheRows.map(e=>({...e,micros:{...e.micros},serving:e.serving?{...e.serving}:e.serving}));
};
const windows=new WeakMap();
window.renderWindowed=(host,items,render)=>{
 windows.get(host)?.disconnect();host.replaceChildren();
 const more=document.createElement('button');more.type='button';more.className='btn btn-outline pulse-more';
 let index=0;
 function add(){
  if(index&&more.parentNode!==host)return;
  const frag=document.createDocumentFragment(),end=Math.min(index+12,items.length);
  for(;index<end;index++){
   let node=render(items[index]);
   if(typeof node==='string'){const t=document.createElement('template');t.innerHTML=node;node=t.content}
   frag.append(node);
  }
  more.remove();host.append(frag);
  if(index<items.length){more.textContent='Mostrar mais · '+(items.length-index)+' restantes';host.append(more)}
  else windows.get(host)?.disconnect();
 }
 more.onclick=add;add();
 if(more.isConnected&&window.IntersectionObserver){
  const observer=new IntersectionObserver(entries=>{
   if(more.parentNode!==host)return observer.disconnect();
   if(entries.some(e=>e.isIntersecting))add();
  },{rootMargin:'160px'});
  windows.set(host,observer);observer.observe(more);
 }
};
let lazy;
window.scheduleHomeCharts=()=>{
 lazy?.disconnect();
 lazy=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){
  lazy.unobserve(e.target);
  if(e.target.id==='homeSlotCharts')drawHomeCharts(getHist());else drawHomeWeight();
  ajustarGraficosInicio();
 }},{rootMargin:'120px'});
 lazy.observe($('homeSlotCharts'));
 const weight=$('homeSlotWeight');
 if(Object.keys(getPeso()).length>1){$('dashPesoCard').style.display='block';lazy.observe(weight)}
 else $('dashPesoCard').style.display='none';
};
if(window.Chart){
 Chart.defaults.interaction.mode='index';Chart.defaults.interaction.intersect=false;

 Chart.defaults.events=['mousemove','mouseout','click','touchstart','touchmove'];
}
const preview=prepararTextoRefeicao, search=renderizarBuscaAlimentosNutricao;
prepararTextoRefeicao=function(){return time('Prévia da refeição',()=>preview.apply(this,arguments))};
renderizarBuscaAlimentosNutricao=function(){return time('Busca de alimentos',()=>search.apply(this,arguments))};
let navClick=false;
document.addEventListener('click',e=>{navClick=!!e.target.closest('.bnav-btn');queueMicrotask(()=>navClick=false)},true);
const nav=irParaAba,positions=new Map();
irParaAba=function(id){
 const from=_currentTab;
 if(from!==id)positions.set(from,window.scrollY);
 const result=time(HEADER_CONTEXTS[id]?.[0]||id,()=>nav.apply(this,arguments));
 if(from!==id&&_currentTab===id){
  if(!treinoAtivoTemplate&&['historico','config','nutricao'].includes(id)&&positions.has(id)&&!_uxNavigatingBack&&navClick)window.scrollTo({top:positions.get(id),behavior:'instant'});
 }
 return result;
};
const tapTimes=new WeakMap();
document.addEventListener('click',e=>{
 const b=e.target.closest('#nutritionAddSave,#oneHandMainAction,.serie-check,#hydrationAdd,#modalWeightEntry .btn-primary,[data-pulse-action],.serie-start,#modalContextoSessao .btn-primary,#modalConfirmar .btn-primary,#modalConsumeNutritionPlan .btn-primary');
 if(!b)return;
 const now=performance.now();
 if(now-(tapTimes.get(b)??-1000)<340){e.preventDefault();e.stopImmediatePropagation();return}
 tapTimes.set(b,now);
 if(b.matches('#hydrationAdd,.serie-check,#oneHandMainAction')){
 const wasChecked=b.classList.contains('checked'),before=b.dataset.action;
 queueMicrotask(()=>{
 if(b.id==='hydrationAdd'||(!wasChecked&&b.classList.contains('checked'))||before==='start'&&b.dataset.action==='complete'){
  buzz(b.id==='hydrationAdd'?14:24);
  if(!enabled('pulseMotion')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)b.animate([{transform:'scale(.96)'},{transform:'scale(1)'}],{duration:180});
 }
 });
 }
},true);
function keyboard(){
 const gap=Math.max(0,innerHeight-(visualViewport?.height||innerHeight)-(visualViewport?.offsetTop||0));
 document.body.classList.toggle('pulse-keyboard',gap>120);
 if(gap>120&&document.activeElement?.matches('input,textarea'))document.activeElement.scrollIntoView({block:'nearest'});
}
window.visualViewport?.addEventListener('resize',keyboard);
const theme=aplicarTema;
function themeIcon(){
 $('btnTema').innerHTML='<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true">'+(window._temaEfetivo==='light'?'<path d="M20 14A9 9 0 0 1 10 4a9 9 0 1 0 10 10Z"/>':'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>')+'</svg>';
}
aplicarTema=function(){theme.apply(this,arguments);themeIcon()};
themeIcon();

// Home: derive progress from the same goals and day as the diary.
const drop='<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2S5 11 5 15a7 7 0 0 0 14 0c0-4-7-13-7-13Z"/></svg>';
const icon=name=>name==='drop'?drop:iconeUI(name);
const fmt=n=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:1});
function ring(label,value,goal,unit,tone,action){
 const pct=goal?Math.round(value*100/goal):null;
 return '<button type="button" class="pulse-ring" style="--tone:'+tone+'" data-pulse-action="'+action+'"><span class="pulse-dial"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="35"/><circle cx="40" cy="40" r="35" pathLength="100" stroke-dasharray="'+Math.min(100,pct||0)+' 100" opacity="'+(pct?1:0)+'"/></svg><b>'+(pct===null?'—':pct+'%')+'</b></span><strong>'+label+'</strong><small>'+fmt(value)+' '+unit+'</small></button>';
}
function drawDay(){
 const host=$('dashNutritionToday');if(!host)return;
 const day=hoje(),goals=getMetasNutricao(day),water=TreinoHydration.summary(day),entries=getRegistrosNutricao(),tot=totaisNutricao(entries.filter(e=>e.date===day));
 host.innerHTML='<section class="pulse-day"><div class="pulse-between"><strong>Metas de hoje</strong><button data-pulse-action="diary">'+(goals?fmt(goals.kcal)+' kcal':'Definir metas')+iconeUI('arrow')+'</button></div><div class="pulse-rings">'+
 ring('Energia',Math.round(tot.kcal),goals?.kcal,'kcal','var(--primary)','diary')+
 ring('Proteína',tot.protein,goals?.protein,'g','var(--pulse-mint)','diary')+
 ring('Água',water.totalMl,water.goalMl,'mL','var(--pulse-water)','water')+'</div></section>';
}
function drawWeek(){
 const week=$('homeSlotWeek').querySelector('.home-week');if(!week)return;
 const day=hoje(),start=dataOffsetNutricao(day,-((new Date(day+'T12:00:00').getDay()+6)%7));
 const sets=[new Set(getHist().map(e=>e.data)),new Set(getRegistrosNutricao().map(e=>e.date)),new Set(getAtividadeHealth().daily.filter(e=>e.steps>0).map(e=>e.date))];
 const names=['Treino','Alimentação','Passos'];
 week.querySelector('.pulse-days')?.remove();
 week.insertAdjacentHTML('beforeend','<section class="pulse-days">'+['S','T','Q','Q','S','S','D'].map((label,i)=>{
  const date=dataOffsetNutricao(start,i),marks=sets.map(s=>s.has(date)&&date<=day);
  return '<button type="button" data-pulse-date="'+date+'" aria-label="'+date.split('-').reverse().join('/')+' · '+(names.filter((n,j)=>marks[j]).join(', ')||'Sem registros')+'" class="'+(day===date?'today':'')+'">'+label+'<b>'+date.slice(-2)+'</b><span>'+marks.map(m=>'<i class="'+(m?'on':'')+'"></i>').join('')+'</span></button>';
 }).join('')+'<footer><i></i>Treino<i></i>Alimentação<i></i>Passos</footer></section>');
}
const home=aplicarPainelInicio;
aplicarPainelInicio=function(){
 home();drawDay();drawWeek();
 const head=$('dashHero').querySelector('.home-greeting');
 if(head){
  const avatar=head.querySelector('.home-avatar');if(avatar)avatar.remove();
  const edit=document.querySelector('.home-customize-bar button')?.cloneNode(true);
  if(edit){edit.setAttribute('aria-label','Personalizar início');edit.innerHTML=iconeUI('settings');head.append(edit)}
 }
 const main=$('homeMainCards'),work=$('homeSlotWorkout'),food=$('homeSlotNutrition');
 if(!localStorage.getItem(HOME_LAYOUT_KEY)&&food.parentNode===main)main.prepend(food);
 if(work.parentNode===main&&(treinoAtivoTemplate||getRascunhoValido()))main.prepend(work);
 const today=getHist().filter(r=>r.data===hoje());
 if(today.length&&!treinoAtivoTemplate&&!getRascunhoValido()){
  const last=obterUltimaSessao(today);
  if(last)work.querySelector('.home-workout')?.insertAdjacentHTML('afterbegin','<button class="pulse-finished" data-pulse-action="last">'+iconeUI('activity')+' '+esc(last[1][0].templateNome||'Treino')+' · '+last[1].length+' séries hoje ›</button>');
 }
};
const updateHeader=atualizarCabecalhoAdaptavel;
atualizarCabecalhoAdaptavel=function(){updateHeader();if(_currentTab==='dashboard'){
 $('headerContextTitle').textContent='TreinoApp';$('headerContextSubtitle').textContent='';
}};
renderizarNutricaoDashboard=drawDay;
const openLayout=abrirPersonalizacaoInicio;
abrirPersonalizacaoInicio=function(){
 openLayout();
 if(!localStorage.getItem(HOME_LAYOUT_KEY)){
  const a=_homeLayoutDraft.cards;a.unshift(...a.splice(a.findIndex(c=>c.id==='nutrition'),1));renderizarEditorPainel();
 }
};
const editor=renderizarEditorPainel;
renderizarEditorPainel=function(){
 editor();
 const host=$('homeLayoutEditor');
 [...host.children].forEach((row,i)=>{
 const grip=document.createElement('button');grip.type='button';grip.className='pulse-grip';grip.textContent='⠿';grip.setAttribute('aria-label','Arrastar cartão');row.prepend(grip);
 let to=i;
 grip.onpointerdown=e=>{grip.setPointerCapture(e.pointerId);row.classList.add('moving')};
 grip.onpointermove=e=>{
  if(!grip.hasPointerCapture(e.pointerId))return;
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.home-layout-row');
  if(!target)return;
  to=[...host.children].indexOf(target);
  for(const el of host.children)el.classList.toggle('destination',el===target);
  const modal=host.closest('.modal');const bounds=modal.getBoundingClientRect();
  if(e.clientY<bounds.top+85)modal.scrollTop-=12;else if(e.clientY>bounds.bottom-85)modal.scrollTop+=12;
 };
 grip.onpointercancel=()=>renderizarEditorPainel();
 grip.onpointerup=()=>{const a=_homeLayoutDraft.cards;if(to>=0&&to!==i)a.splice(to,0,a.splice(i,1)[0]);renderizarEditorPainel()};
 });
};
function sheet(id,title){
 document.body.insertAdjacentHTML('beforeend','<div class="modal-overlay" id="'+id+'"><section class="modal" role="dialog" aria-modal="true" aria-label="'+title+'"><div class="pulse-between"><div class="modal-title">'+title+'</div><button class="pulse-close modal-close-ui" type="button" aria-label="Fechar">×</button></div><div class="pulse-content"></div></section></div>');
 const overlay=$(id);overlay.onclick=e=>{if(e.target===overlay||e.target.closest('.pulse-close'))fecharModal(id)};
 return overlay.querySelector('.pulse-content');
}
const quick=sheet('pulseQuick','Registro rápido');
document.body.insertAdjacentHTML('beforeend','<button id="pulseFab" type="button" aria-label="Registro rápido">'+iconeUI('plus')+'</button>');
document.querySelector('.header-right').prepend($('pulseFab'));
$('pulseFab').onclick=()=>{
 window.shortcuts151(quick,false,icon);
 $('pulseQuick').classList.add('open');
};
document.addEventListener('click',e=>{
 const day=e.target.closest('[data-pulse-date]')?.dataset.pulseDate;
 if(day){_nutritionDate=day;irParaAba('nutricao');return}
 const action=e.target.closest('[data-pulse-action]')?.dataset.pulseAction;
 if(!action)return;
 fecharModal('pulseQuick');
 switch(action){
 case 'recipes':abrirDiaAlimentacaoWidget();abrirBibliotecaNutricao();break;
 case 'sync':if(isNativeAndroid())Promise.allSettled([sincronizarAtividadesHealth(true),carregarRecoveryHealth(true)]).then(()=>abrirCardioPassos());else abrirCardioPassos();break;
 case 'last':{const last=obterUltimaSessao(getHist().filter(r=>r.data===hoje()));if(last)abrirDetalhesTreino(last[0]);break}
 case 'text':abrirRefeicaoTextoWidget();break;
 case 'food':abrirDiaAlimentacaoWidget();abrirRegistroNutricao(refeicaoSugeridaNutricao());break;
 case 'water':abrirAguaWidget();break;
 case 'weight':abrirRegistroPeso();break;
 case 'workout':irParaAba('treinar');break;
 case 'cardio':abrirCardioPassos();break;
 case 'diary':abrirDiaAlimentacaoWidget();if(!getMetasNutricao())abrirMetasNutricao();break;
 }
});

// Session tools never create sets or change the saved routine.
const pad=sheet('pulsePad','Ajustar série'),timeline=sheet('pulseTimeline','Seu treino');
let selectedToken,selectedSession;
const stepKey=ex=>'pulseStep:'+ex;
function stepFor(field,state=estadoTreinoUmaMao()){
 const mode=capturarTipoCargaSerie(state?.row).mode;
 return field.id==='oneHandReps'||mode==='plates'?1:Number(localStorage.getItem(stepKey(state?.card?.dataset.ex)))||Number(state?.row?.dataset.inc)||2.5;
}
function showPad(field){
 if(!enabled('pulsePadToggle')||!_oneHandState?.row||field.disabled)return;
 const initial=_oneHandState,weight=field.id==='oneHandWeight',ex=initial.card.dataset.ex;
 const decimal=weight&&capturarTipoCargaSerie(_oneHandState.row).mode!=='plates';
 const last=window.Experience?.previous(initial);
 const lastValue=last?.[weight?'weight':'reps'];
 selectedToken=field.dataset.token;selectedSession=field.dataset.sessionId;
 let value=field.value,replace=true;
 pad.innerHTML='<p>'+esc(ex)+' · '+esc(tituloSerieSessao(initial.row))+' · '+esc(weight?$('oneHandWeightLabel').textContent:'Repetições')+'</p><div class="pad-line"><button data-key="-">−</button><output></output><button data-key="+">+</button></div>'+
 (decimal?'<label>Incremento <select>'+[...new Set([.25,.5,1,1.25,2,2.5,5,10,stepFor(field)])].map(v=>'<option value="'+v+'" '+(v===stepFor(field)?'selected':'')+'>'+fmt(v)+' kg</option>').join('')+'</select></label>':'')+
 (lastValue?'<button class="btn btn-ghost btn-sm" data-key="last">Repetir anterior · '+esc(lastValue)+'</button>':'')+'<div class="pad-grid">'+['1','2','3','4','5','6','7','8','9',decimal?',':'Limpar','0','⌫'].map(k=>'<button data-key="'+k+'">'+k+'</button>').join('')+'</div><div class="pad-end">'+(weight?'<button class="btn btn-ghost" data-key="next">Ir para reps ›</button>':'')+'<button class="btn btn-primary" data-key="ok">Confirmar</button></div>';
 const output=pad.querySelector('output'),update=()=>output.textContent=value.replace('.',',')||'—';update();
 const sel=pad.querySelector('select');if(sel)sel.onchange=()=>localStorage.setItem(stepKey(ex),sel.value);
 pad.onclick=e=>{
  const key=e.target.dataset.key;if(!key)return;
  if(key==='last'){value=lastValue;replace=true;update();return}
  if(key==='ok'||key==='next'){
   const state=estadoTreinoUmaMao();
   if(state?.token!==selectedToken||String(state.sessionId||'')!==selectedSession||window._treinoPaused){fecharModal('pulsePad');return toast('A série mudou. Abra a edição novamente.','info')}
   if(!value||!Number.isFinite(Number(value))||Number(value)<0||(!decimal&&!Number.isInteger(Number(value)))||(!weight&&Number(value)<1))return toast('Confira o valor.','warn');
   const target=state.row.querySelector(weight?'.ativo-carga':'.ativo-reps');
   target.value=String(Number(value));target.dispatchEvent(new Event('input',{bubbles:true}));
   fecharModal('pulsePad');field.blur();agendarTreinoUmaMao();
   if(key==='next')requestAnimationFrame(()=>{if(_oneHandState?.token===state.token)showPad($('oneHandReps'))});
   return;
  }
  if(key==='+'||key==='-')value=String(Math.max(0,Math.round((Number(value)+(key==='+'?1:-1)*stepFor(field,initial))*100)/100));
  else if(key==='⌫')value=value.slice(0,-1);
  else if(key==='Limpar')value='';
  else if(key===','){if(!value.includes('.'))value=(value||'0')+'.'}
  else if(replace||value.length<7)value=(replace?'':value)+key;
  replace=false;update();
 };
 $('pulsePad').classList.add('open');
}
for(const id of ['oneHandWeight','oneHandReps']){
 const field=$(id);let start=null,swiped=false;
 field.addEventListener('pointerdown',e=>{swiped=false;start=field.readOnly?[e.clientX,e.clientY,field.dataset.token]:null});
 field.addEventListener('pointercancel',()=>start=null);
 field.addEventListener('pointerup',e=>{
  if(!start||start[2]!==field.dataset.token||Math.abs(e.clientY-start[1])>26)return;
  const dx=e.clientX-start[0];if(Math.abs(dx)<36)return;
  swiped=true;field.value=String(Math.max(0,Math.round((Number(field.value)+Math.sign(dx)*stepFor(field))*100)/100));
  field.dispatchEvent(new Event('input',{bubbles:true}));buzz(12);
 });
 field.addEventListener('click',()=>{if(!swiped)showPad(field);swiped=false});
 field.addEventListener('keydown',e=>{if(field.readOnly&&['Enter',' '].includes(e.key)){e.preventDefault();showPad(field)}});
}
const phase=$('oneHandStateLabel');
phase.insertAdjacentHTML('afterend','<button type="button" id="pulseTrack"></button>');
const track=$('pulseTrack');track.insertAdjacentHTML('afterend','<small id="prior182" hidden></small>');
let skipTimer;
window.showSkipUndo=(row,undo)=>{
 clearTimeout(skipTimer);$('pulseUndo')?.remove();
 const button=document.createElement('button');
 button.id='pulseUndo';button.textContent='Série '+numeroSerieSessao(row)+' pulada · Desfazer';
 button.onclick=()=>{undo();button.remove()};
 $('toastContainer').append(button);skipTimer=setTimeout(()=>button.remove(),6000);
};
let lastKey='',prior='';
function progress(){
 const rows=linhasValidasTreino(),done=rows.filter(r=>r.querySelector('.serie-check.checked')).length;
 const elapsed=(Date.now()-Number(window._treinoStartedAt)-Number(window._treinoTotalPausedMs||0))/1000;
 const estimate=done>=2&&done<rows.length&&!window._treinoPaused&&elapsed>0?new Date(Date.now()+elapsed/done*(rows.length-done)*1000).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'';
 return done+'/'+rows.length+' séries'+(estimate?' · fim ~'+estimate:'');
}
function updateTrack(){
 const state=_oneHandState;if(!state||$('oneHandWorkout').hidden)return;
 const {row,card}=state,mode=capturarTipoCargaSerie(row).mode;
 const key=[state.sessionId,state.token,mode].join('/');
 if(key!==lastKey){
  lastKey=key;prior='';
  if(row){
   const history=getHist().filter(r=>r.exercicio===card.dataset.ex&&tipoCargaRegistro(r)===mode&&r.data<=hoje());
   const last=obterUltimaSessao(history)?.[1]?.find(r=>Number(r.numSerie)===Number(numeroSerieSessao(row)));
   if(last)prior='Anterior · '+textoCargaRegistro(last)+' × '+last.reps;
  }
 }
 const label=progress();
 const content='<span>'+esc(label)+'</span><small>'+esc('Séries e músculos')+' ›</small>';
 if(track.innerHTML!==content)track.innerHTML=content;
 track.title=prior;
 const last=$('prior182');
 if(last&&last.textContent!==prior){last.textContent=prior;last.hidden=!prior}
 window.pulseRest(state.rest);
}
const hand=renderizarTreinoUmaMao;
renderizarTreinoUmaMao=function(){hand();updateTrack()};
track.onclick=()=>{
 const cards=getExerciseCards();timeline.innerHTML='<p>'+esc(progress())+'</p>'+cards.map((card,i)=>'<button data-index="'+i+'"><strong>'+esc(card.dataset.ex)+'</strong><small>'+[...card.querySelectorAll('.serie-row')].map((r,j)=>(card.classList.contains('skipped')||r.dataset.skipped==='1'?'–':r.querySelector('.serie-check.checked')?'✓':r===_oneHandState?.row?'●':'○')+' '+(j+1)).join('　')+'</small></button>').join('')+'<p>✓ Feita　● Atual　○ Pendente　– Pulada</p>';
 window.builder18.overview(timeline,cards);
 timeline.onclick=e=>{const btn=e.target.closest('button[data-index]');if(!btn)return;const card=cards[btn.dataset.index];fecharModal('pulseTimeline');if(card?.isConnected)focarExercicioCard(card,false)};
 $('pulseTimeline').classList.add('open');
};
let restPeak=0,restKey='';
window.pulseRest=sec=>{
 const key=_ultimaSerieConcluida?.dataset.completedAt||'';
 if(!sec||key!==restKey){restPeak=0;restKey=key}
 restPeak=Math.max(restPeak,sec,Number(timerTotal)||0);
 const amount=sec>0?Math.min(100,100*sec/restPeak):0;
 for(const id of ['oneHandRestTime','restInlineTime'])$(id)?.style.setProperty('--rest',amount+'%');
};
document.addEventListener('DOMContentLoaded',()=>{
 aplicarPainelInicio();atualizarCabecalhoAdaptavel();themeIcon();scheduleHomeCharts();
});
})();

(()=>{
 const $=id=>document.getElementById(id);
 function focus(on){
  document.body.classList.toggle('pulse-focus',on);
  $('pulseFocus').setAttribute('aria-pressed',String(on));$('pulseFocus').textContent=on?'Ampliar':'Foco';
 }
 window.togglePulseFocus=()=>{const on=!document.body.classList.contains('pulse-focus');localStorage.setItem('pulseFocus',on?'1':'0');focus(on)};
 focus(localStorage.getItem('pulseFocus')==='1');
 let photoUrl,requestId=0;
 function display(blob){
  if(photoUrl)URL.revokeObjectURL(photoUrl);
  photoUrl=blob?URL.createObjectURL(blob):null;
  const image=$('machinePhoto');
  if(photoUrl)image.src=photoUrl;else image.removeAttribute('src');
  image.hidden=$('machineDelete').hidden=!photoUrl;
 }
 function photoStore(ex,mode,blob){
  return new Promise((resolve,reject)=>{
   const open=indexedDB.open('treino-machine-photos',1);
   open.onupgradeneeded=()=>open.result.createObjectStore('photos');
   open.onerror=()=>reject(open.error);
   open.onsuccess=()=>{
    const db=open.result,tx=db.transaction('photos',mode==='get'?'readonly':'readwrite'),store=tx.objectStore('photos'),key=chaveExercicioSessao(ex);
    const request=mode==='put'?store.put(blob,key):mode==='delete'?store.delete(key):store.get(key);
    tx.oncomplete=()=>{db.close();resolve(request.result)};
    tx.onabort=()=>{db.close();reject(tx.error)};
   };
  });
 }
 window.machineProfile=(ex,setup=[])=>{
  ['Seat','Back','Cable','Grip'].forEach((id,i)=>$('machine'+id).value=setup[i]||'');
  $('machineSetup').open=false;$('machineFile').value='';display(null);
  const id=++requestId;
  photoStore(ex,'get').then(blob=>{if(requestId===id)display(blob)}).catch(()=>console.warn('Fotos indisponíveis'));
 };
 $('machineFile').onchange=async e=>{
  const file=e.target.files[0],ex=_exerciseEditingName;if(!file||!ex)return;
  const id=++requestId;e.target.value='';
  try{
   if(file.size>20000000||!file.type.startsWith('image/'))throw Error();
   const image=await createImageBitmap(file),scale=Math.min(1,1000/Math.max(image.width,image.height)),canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
   canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);image.close();
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.82));
   if(!blob)throw Error();if(id!==requestId)return;
   await photoStore(ex,'put',blob);if(id===requestId)display(blob);
  }catch{toast('Não foi possível salvar a foto. Use uma imagem de até 20 MB.','error')}
 };
 $('machineDelete').onclick=async()=>{
  if(!confirm('Remover a foto deste aparelho?'))return;
  const id=++requestId;
  try{await photoStore(_exerciseEditingName,'delete');if(id===requestId)display(null)}catch{toast('Não foi possível remover a foto.','error')}
 };
})();

(()=>{
 const $=id=>document.getElementById(id),details=$('pulseFoodTools'),panel=$('pulseFoodPanel');
 const n=v=>formatarNutricao(v,1);
 let activeDate='',foods=[],entries=[],total,goals;
 function init(){
  if(!details.open)return;
  activeDate=_nutritionDate;
  entries=getRegistrosNutricao().filter(e=>e.date===activeDate);
  total=totaisNutricao(entries);goals=getMetasNutricao(activeDate);
  foods=catalogoTextoRefeicao().sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
  panel.innerHTML='<p>Proteína por refeição · '+n(total.protein)+' g</p>'+NUTRITION_MEALS.map(m=>{
   const g=totaisNutricao(entries.filter(e=>e.mealType===m.id)).protein;
   return '<div class="protein-row"><span>'+esc(nomeRefeicaoNutricao(m.id))+'</span><progress max="'+Math.max(1,total.protein)+'" value="'+g+'"></progress><b>'+n(g)+' g</b></div>';
  }).join('')+
  '<label>Buscar alimento<input id="portionQuery" type="search" placeholder="Ex.: banana"></label><select aria-label="Alimento" id="portionFood"></select>'+
  '<div class="machine-grid"><label>Servido (g)<input type="number" inputmode="decimal" value="100" min="0" id="portionServed"></label><label>Sobrou (g)<input type="number" inputmode="decimal" placeholder="0" min="0" id="portionLeft"></label></div>'+
  '<div id="portionResult" aria-live="polite"></div><button type="button" class="btn btn-primary" id="portionAdd">Levar à montagem</button>'+
  '<label>Comparar com<input type="search" id="otherQuery" placeholder="Digite outro alimento"></label><select id="otherFood" aria-label="Segundo alimento"></select><label>Base da comparação<select id="compareBase"><option value="100">100 g de cada</option><option value="serving">Mesma porção consumida</option><option value="energy">Mesmas calorias</option></select></label><div id="portionCompare"></div>';
  function options(prefix){
   const query=normalizarBuscaNutricao($(prefix+'Query').value).split(' ').filter(Boolean);
   const matches=foods.map((f,i)=>[f,i]).filter(([f])=>query.every(t=>normalizarBuscaNutricao(f.name+' '+(f.brand||'')).includes(t)));
   $(prefix+'Food').innerHTML='<option value="">'+(matches.length?'Escolher alimento':'Sem resultados')+'</option>'+matches.map(([f,i])=>'<option value="'+i+'">'+esc(f.name+(f.brand?' · '+f.brand:''))+'</option>').join('');
   if(query.length&&matches.length===1)$(prefix+'Food').value=matches[0][1];
  }
  for(const prefix of ['portion','other'])options(prefix);
  panel.oninput=e=>{if(e.target.id==='portionQuery')options('portion');if(e.target.id==='otherQuery')options('other');calculate()};
  panel.onchange=calculate;
  $('portionAdd').onclick=()=>{
   const item=calculate();if(!item||activeDate!==_nutritionDate)return;
   if(rascunhoRefeicaoPendente())return toast('Conclua a montagem em andamento antes de incluir outra porção.','info');
   abrirRegistroNutricao(refeicaoSugeridaNutricao());
   const b=window.TreinoMealBuilder;
   if(!b.active()||b.data().date!==activeDate||b.items().length)return;
   b.add(item.food,item.grams,'grams',item.grams);
   renderizarMontagemRefeicaoNutricao();renderizarBuscaAlimentosNutricao();
  };
  calculate();
 }
 function calculate(){
  const food=foods[$('portionFood').value],other=foods[$('otherFood').value],a=$('portionServed'),b=$('portionLeft'),grams=Number(a.value)-Number(b.value);
  const result=$('portionResult'),compare=$('portionCompare'),add=$('portionAdd');
  result.replaceChildren();compare.replaceChildren();add.disabled=true;
  if(!food)return;
  if(!a.validity.valid||!b.validity.valid||!Number.isFinite(grams)||grams<=0){result.textContent='A porção servida precisa ser maior que a sobra.';return}
  const values=calcularPorGramasNutricao(food,grams);
  const macros=v=>n(v.kcal)+' kcal · P '+n(v.protein)+' g · C '+n(v.carbs)+' g · G '+n(v.fat)+' g';
  result.innerHTML='<b>'+n(grams)+' g consumidos</b><p>'+macros(values)+'</p><p>Dia simulado · '+macros(totaisNutricao([...entries,values]))+'</p>';
  if(goals){
   for(const [key,label] of [['kcal','calorias'],['protein','proteínas']]){
    const gap=goals[key]-total[key],per=food[key+'100'];
    if(goals[key]>0&&gap>0&&per>0)result.insertAdjacentHTML('beforeend','<p>Para completar '+label+' do dia · '+n(gap*100/per)+' g deste alimento</p>');
   }
  }
  add.disabled=false;
  if(other){
   const base=$('compareBase').value,amount=base==='100'?100:grams;
   const equivalent=base==='energy'?grams*food.kcal100/other.kcal100:amount;
   if(!Number.isFinite(equivalent)||equivalent<=0)compare.textContent='Não há calorias suficientes para comparar por energia.';
   else compare.innerHTML=[[food,amount],[other,equivalent]].map(([f,q])=>'<p><strong>'+esc(f.name)+' · '+n(q)+' g</strong><br>'+macros(calcularPorGramasNutricao(f,q))+'</p>').join('');
  }
  return {food,grams};
 }
 details.ontoggle=init;window.refreshFoodTools=init;
})();
