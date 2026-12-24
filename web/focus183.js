// Compact presentation for the existing one-handed session controller.
(()=>{
'use strict';
const $=id=>document.getElementById(id),bar=$('oneHandWorkout'),nav=$('vSetNav'),rest=$('oneHandRestControls');
const make=(tag,cls='',text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
const set=(n,v)=>{if(n.textContent!==v)n.textContent=v};
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const paths={
 swap:'M4 7h16l-4-4m4 14H4l4 4M20 7l-4 4M4 17l4-4',
 tune:'M4 7h5m4 0h7M4 17h9m4 0h3M9 5v4h4V5zM13 15v4h4v-4z',
 plus:'M5 12h14M12 5v14',history:'M3 4v6h6M4 9a9 9 0 1 1 0 6m8-8v5l3 2',
 back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',menu:'M5 12h.2m6.8 0h.2m6.8 0h.2',
 check:'M4 12l5 5L20 6',play:'M7 4l12 8-12 8Z'
};
function icon(id){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
 const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',paths[id]);svg.append(path);return svg
}
function button(label,id,fn){
 const b=make('button','quick183',label);b.type='button';b.prepend(icon(id));b.onclick=fn;return b
}
nav.querySelectorAll('button').forEach((b,i)=>b.replaceChildren(icon(['back','next','menu'][i])));
const total=make('time','elapsed183'),title=$('treinoAtivoNome');
title.after(total);
const meter=make('div','meter183'),fill=make('div');meter.append(fill);bar.prepend(meter);
const caption=make('span','caption183'),history=make('div','history183');
$('oneHandExercise').after(caption);
const mode=button('Tipo de carga','tune',()=>{if(_oneHandState?.card)abrirEscolhaCarga(_oneHandState.card)});
const prior=make('span');let offer19;
const apply19=make('button');apply19.type='button';apply19.hidden=true;
history.append(prior,mode,apply19);$('goal18').after(history);
const ring=make('button','ring183');ring.type='button';ring.setAttribute('aria-label','Ajustar tempo de descanso');
const original=make('small'),seconds=$('oneHandRestTime'),old=seconds.parentElement;
ring.append(make('small','','Descanso'),seconds,original);old.replaceWith(ring);
const footer=make('div','actions183');
$('oneHandMainAction').after(footer);
const current=()=>_oneHandState?.card;
const actions={
 swap:button('Substituir','swap',()=>TreinoQuickFlow.shortcut(current(),'swap')),
 history:button('Histórico','history',()=>showHistory()),
 adjust:button('Ajustar','tune',()=>{if(!_oneHandState?.row)return;builder18.editPending(current(),_oneHandState.row)}),
 rest:button('Intervalo','tune',()=>editTimer()),
 add:button('Exercício','plus',()=>abrirAddExSessao()),
 set:button('Série','plus',()=>TreinoQuickFlow.shortcut(current(),'set')),
 menu:button('Opções','menu',()=>abrirOpcoesUmaMao())
};
const sheet=make('dialog','panel152 focusSheet183'),head=make('header'),heading=make('strong'),content=make('div');
const close=make('button','btn btn-ghost','Fechar');close.type='button';close.onclick=()=>sheet.close();
head.append(heading,close);sheet.append(head,content);document.body.append(sheet);
const back=window.back15;window.back15=()=>{if(!sheet.open)return back?.();sheet.close();return true};
function show(name){
 set(heading,name);content.replaceChildren();if(!sheet.open)sheet.showModal();content.scrollTop=0
}
function showHistory(){
 const card=current();if(!card)return;
 show(card.dataset.ex);
 const suggestion=window.advice183?.(card.dataset.ex,capturarTipoCargaSerie(_oneHandState?.row).mode);
 if(suggestion)content.append(make('p','',suggestion));
 const by=Object.values(agruparSessoes(getHist().filter(r=>r.exercicio===card.dataset.ex))).sort((a,b)=>getSessionTimestamp(b)-getSessionTimestamp(a));
 if(!by.length)content.append(make('p','','Sem registros anteriores.'));
 for(const rows of by.slice(0,6)){
  content.append(make('strong','',rows[0].data.split('-').reverse().join('/')));
  for(const r of rows)content.append(make('span','',setTypeLabel(r.setType)+' · '+textoCargaRegistro(r)+' × '+r.reps+(r.rir!=null?' · RIR '+r.rir:'')))
 }
}
function editTimer(){
 const row=_ultimaSerieConcluida,session=window._treinoSessionId;
 if(_timerEndTime<=Date.now()||window._treinoPaused)return;
 show('Ajustar descanso');
 const presets=make('div','choices183'),input=make('input'),label=make('label','','Tempo restante em segundos');
 Object.assign(input,{type:'number',min:1,max:3600,step:1,required:true,inputMode:'numeric',value:Math.ceil((_timerEndTime-Date.now())/1000)});
 for(const value of [60,90,120,150]){
  const b=make('button','btn btn-ghost',clock(value));b.onclick=()=>input.value=value;presets.append(b)
 }
 label.append(input);content.append(presets,label);
 const card=row?.closest('.exercicio-card');
 function apply(future){
  if(!input.reportValidity())return;
  if(session!==window._treinoSessionId||_ultimaSerieConcluida!==row||window._treinoPaused||_timerEndTime<=Date.now()){
   sheet.close();return toast('O descanso mudou ou terminou.','info')
  }
  const n=Number(input.value);
  const delta=n-Math.ceil((_timerEndTime-Date.now())/1000);
  if(delta)adicionarTempoTimer(delta);
  if(future&&card?.isConnected){
   for(const r of card.querySelectorAll('.serie-row')){
    if(!seriePendenteSessao(r)||serieEmAndamento(r))continue;
    const p=r.dataset.plan18?JSON.parse(r.dataset.plan18):{type:r.querySelector('.ativo-tipo').value,reps:card.dataset.repRange||'livre',rir:''};
    builder18.attach(r,{},{...p,type:r.querySelector('.ativo-tipo').value,rest:n})
   }
   card.dataset.rest=String(n);
   if(!salvarRascunho())toast('Não foi possível salvar o ajuste no rascunho.','warn')
  }
  sheet.close();agendarTreinoUmaMao()
 }
 const now=make('button','btn btn-primary','Aplicar só agora');now.onclick=()=>apply(false);content.append(now);
 if(card&&!card.dataset.block18&&[...card.querySelectorAll('.serie-row')].some(seriePendenteSessao)){
  const future=make('button','btn btn-outline','Agora e nas próximas de '+card.dataset.ex);future.onclick=()=>apply(true);content.append(future)
 }else if(card?.dataset.block18)content.append(make('small','','Neste grupo, os próximos intervalos seguem o tempo da rodada.'))
}
ring.onclick=editTimer;
$('oneHandReceiptText').onclick=()=>{if(_ultimaSerieConcluida)window.correct183(_ultimaSerieConcluida)};
function dotAction(dot){
 const card=current(),row=card?.querySelectorAll('.serie-row')[Array.from($('vSetDots').children).indexOf(dot)];
 if(!row||window._treinoPaused)return;
 if(row.querySelector('.serie-check.checked'))window.correct183(row);
 else if(row.dataset.skipped==='1'||serieEmAndamento(row))card.querySelector('.flow-ex-menu')?.click();
 else builder18.editPending(card,row)
}
$('vSetDots').addEventListener('click',e=>{const dot=e.target.closest('[data-status]');if(dot)dotAction(dot)});
const shortLoad=r=>tipoCargaRegistro(r)==='legacy'?String(r.carga).replace('.',',')+' kg':textoCargaCurta(r);
let priorKey='',baseline,receiptKey='',actionsKey='',expire=0;
function render(state){
 if(!state||bar.hidden)return;
 const {card,row,action,rest:remaining}=state;
 const resting=remaining>0&&action!=='complete'&&action!=='resume';
 const running=action==='complete',paused=action==='resume',blank=treinoAtivoTemplate?.isBlank;
 const phase=paused?'pause':running?'run':resting?(remaining<=10?'low':'rest'):row?'ready':'end';
 if(bar.dataset.focus!==phase)bar.dataset.focus=phase;
 const elapsed=Math.max(0,Date.now()-Number(window._treinoStartedAt)-getPausaAcumuladaAgora());
 set(total,clock(elapsed/1000));
 const rows=linhasValidasTreino(),done=rows.filter(r=>r.querySelector('.serie-check.checked')).length;
 fill.style.width=(rows.length?100*done/rows.length:0)+'%';
 const ex=card?.dataset.ex,load=capturarTipoCargaSerie(row).mode,kind=row?.querySelector('.ativo-tipo')?.value;
 const num=numeroSerieSessao(row);
 const source=ex?window.machineName17?.(ex)||'':'';
 const ref=[state.sessionId,state.token,load,kind,source].join('|');
 if(priorKey!==ref){
  priorKey=ref;baseline=null;
  offer19=window.suggestion19?.(state);
  if(row){
   const earlier=getHist().filter(r=>r.exercicio===ex&&tipoCargaRegistro(r)===load&&r.data<=hoje()&&(r.machine17||'')===source);
   baseline=obterUltimaSessao(earlier)?.[1]?.find(r=>Number(r.numSerie)===num&&normalizarSetType(r.setType)===kind)
  }
 }
 const group=card?.dataset.group||'';
 const tag=kind==='workset'?'Trabalho':kind?setTypeLabel(kind):'';
 const amount=Number(row?.querySelector('.ativo-carga')?.value);
 const side=load==='side'&&amount>0?String(Math.round(amount*200)/100).replace('.',',')+' kg nos dois lados':'';
 set(caption,[side||(group==='Outros'?'':group),tag,card?.dataset.wait205==='1'?'Na fila':'',row?.dataset.parts205?'Execução anotada':''].filter(Boolean).join(' · '));
 caption.hidden=!caption.textContent;
 const goal=$('goal18'),p=row?.dataset.plan18?JSON.parse(row.dataset.plan18):null;
 const plan=[card?.dataset.block18?JSON.parse(card.dataset.block18).kind:'',p?.reps&&p.reps!=='livre'?p.reps+' reps':'',p&&p.rir!==''?'RIR '+(String(p.rir)==='4'?'4+':p.rir):''].filter(Boolean).join(' · ');
 if(goal.querySelector('span'))set(goal.querySelector('span'),plan?'Meta · '+plan:'');
 goal.hidden=!plan&&!goal.querySelector('button');
 mode.hidden=!row||load!=='legacy'||running||paused;
 prior.hidden=!baseline;
 let text='';
 if(baseline){
  text='Última vez · '+shortLoad(baseline)+' × '+baseline.reps+(baseline.rir!=null?' · RIR '+(baseline.rir===4?'4+':baseline.rir):'');
  const w=row.querySelector('.ativo-carga').value,r=row.querySelector('.ativo-reps').value;
  if(running&&load!=='legacy'&&w!==''&&r&&+r>0){
   const dw=+w-baseline.carga,dr=+r-baseline.reps;
   if(!dw&&dr)text+=' · '+(dr>0?'+':'')+dr+' reps';
   if(dw&&!dr)text+=' · '+(dw>0?'+':'')+Number(dw.toFixed(2)).toLocaleString('pt-BR')+(load==='plates'?' placas':' kg')
  }
 }
 const input=row?.querySelector('.ativo-carga');
 apply19.hidden=!offer19||paused||running||resting||!input||!!row.dataset.editedweight||+input.value!==offer19.base;
 if(!apply19.hidden){
  apply19.textContent='Testar '+offer19.value+' '+offer19.unit;
  apply19.onclick=()=>{
   if(!row.isConnected||+input.value!==offer19.base||!confirm(offer19.reason+' Aplicar '+offer19.value+' '+offer19.unit+'?'))return;
   input.value=offer19.value;row.dataset.editedweight='1';input.dispatchEvent(new Event('input',{bubbles:true}));apply19.hidden=true
  }
 }
 set(prior,text);history.hidden=mode.hidden&&prior.hidden&&apply19.hidden;
 const prev=_ultimaSerieConcluida?.isConnected?_ultimaSerieConcluida:null;
 const id=prev?.dataset.completedAt||'';
 if(id!==receiptKey){receiptKey=id;expire=Number(id)+8500}
 const receipt=$('oneHandReceipt');
 receipt.classList.toggle('expired183',!id||Date.now()>expire);
 if(prev&&id&&action!=='complete'){
  const previous=prev.closest('.exercicio-card'),finished=!serieEmFoco(previous);
  const title=previous!==card?previous.dataset.ex+(finished?'':' · S'+numeroSerieSessao(prev)):'Série '+numeroSerieSessao(prev);
  const prevMode=capturarTipoCargaSerie(prev).mode;
  const weight=prev.querySelector('.ativo-carga').value;
  const result=prevMode==='body'?prev.querySelector('.ativo-reps').value+' reps':weight+(prevMode==='plates'?' placas':' kg')+' × '+prev.querySelector('.ativo-reps').value;
  set($('oneHandReceiptText'),'✓ '+title+' · '+result+[window.fatigue19?.(prev)].filter(Boolean).map(v=>' · '+v).join(''))
 }
 const time=running?Math.max(0,Math.floor((Date.now()-Number(row.dataset.setStartedAt))/1000)):0;
 set($('oneHandStateLabel'),running?'Em andamento · '+clock(time):paused?'Treino pausado':resting?'Próxima série':bar.dataset.stage==='ready'?'Descanso concluído':row?'Pronta para iniciar':'');
 if(resting){
  set(original,(remaining>timerTotal?'Inicial · ':'de ')+clock(timerTotal));
  ring.style.setProperty('--angle',(360*Math.min(1,remaining/Math.max(1,timerTotal)))+'deg')
 }
 const main=$('oneHandMainAction');
 if(action==='start')set(main,'Iniciar série '+num);
 if(action==='finish')set(main,'Revisar e finalizar');
 const list=paused?[]:running?['set','history','menu']:row?[resting?'swap':'history',resting?'rest':'adjust',blank?'menu':'add']:['history','menu'];
 const k=list.join();
 if(k!==actionsKey){actionsKey=k;footer.replaceChildren(...list.map(t=>actions[t]))}
 footer.hidden=!list.length;
}
window.render183=render;
})();
