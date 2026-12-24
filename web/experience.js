/* Experiência de sessão: sugestões são provisórias até confirmação no celular. */
const Experience=(()=>{
 'use strict';
 const $=id=>document.getElementById(id),bar=$('oneHandWorkout');
 const fields=[['oneHandWeight','.ativo-carga','weight'],['oneHandReps','.ativo-reps','reps']];
 function previous({card,row}){
  if(!row||!card)return null;
  const rows=[...card.querySelectorAll('.serie-row')];
  const done=rows.slice(0,rows.indexOf(row)).reverse().find(r=>
   r.querySelector('.serie-check.checked')&&r.dataset.skipped!=='1'&&
   r.querySelector('.ativo-tipo')?.value===row.querySelector('.ativo-tipo')?.value&&
   capturarTipoCargaSerie(r).mode===capturarTipoCargaSerie(row).mode);
  if(!done)return null;
  return {weight:done.querySelector('.ativo-carga').value,reps:done.querySelector('.ativo-reps').value};
 }
 const strip=document.createElement('nav');strip.className='ex-route';strip.setAttribute('aria-label','Exercícios da sessão');
 $('vSetNav').after(strip);
 const hint=document.createElement('small');hint.className='ex-suggestion';$('oneHandFields').after(hint);
 const incoming=document.createElement('div');incoming.className='ex-incoming';$('oneHandReceipt').after(incoming);
 let signature='',lastCard,restWas=false,restEnd=0,routeSession;
 function accept(state){
  const last=previous(state);
  if(!last||!state.row)return;
  for(const [id,css,key] of fields){
   const input=$(id),target=state.row.querySelector(css);
   if(input.dataset.suggested===state.token&&input.dataset.token===state.token&&!target.value&&last[key]===input.value){
    target.value=input.value;target.dispatchEvent(new Event('input',{bubbles:true}));
   }
  }
 }
 function session(state){
  const {card,row,action,rest,token}=state;
  const resting=rest>0&&action==='start';
  if(routeSession!==state.sessionId){restWas=false;signature='';routeSession=state.sessionId;lastCard=null;restEnd=0}
  if(restWas&&!resting&&action==='start')restEnd=Date.now()+6500;
  restWas=resting;
  const phase=action==='resume'?'paused':resting?'rest':action==='complete'?'running':!row?'finished':Date.now()<restEnd?'ready':'start';
  if(bar.dataset.stage!==phase)bar.dataset.stage=phase;
  if(phase==='ready')$('oneHandStateLabel').textContent='Descanso concluído';
  const cards=getExerciseCards().filter(c=>!c.classList.contains('skipped'));
  const statuses=cards.map(c=>c===card&&row?'now':serieEmFoco(c)?'wait':'done');
  const sig=JSON.stringify([cards.map(c=>c.dataset.ex),statuses,action,resting]);
  if(signature!==sig||lastCard!==card){
   signature=sig;lastCard=card;
   strip.replaceChildren();
   cards.forEach((c,i)=>{
    const b=document.createElement('button');b.type='button';b.dataset.state=statuses[i];
    b.textContent=statuses[i]==='done'?'✓':String(i+1);
    b.setAttribute('aria-label',(i+1)+' · '+c.dataset.ex);
    b.onclick=()=>{
     if(!c.isConnected)return;
     if(action==='complete'&&c!==card||resting||statuses[i]==='done')return c.querySelector('.flow-ex-menu')?.click();
     focarExercicioCard(c,false);agendarTreinoUmaMao();
    };
    strip.append(b);
   });
   strip.hidden=cards.length<2;
   const current=strip.querySelector('[data-state=now]');
   if(current)strip.scrollLeft=current.offsetLeft-strip.offsetLeft-strip.clientWidth/2+20;
   incoming.replaceChildren();incoming.hidden=true;
   const prev=_ultimaSerieConcluida?.closest('.exercicio-card');
   const dest=action==='next'?state.other:resting?card:null;
   if(prev?.isConnected&&dest&&dest!==prev&&!serieEmFoco(prev)){
    incoming.hidden=false;
    const title=document.createElement('strong');title.textContent='✓ '+prev.dataset.ex+' concluído';
    const line=document.createElement('span');line.textContent='A seguir · '+dest.dataset.ex+' · '+dest.querySelectorAll('.serie-row:not(.flow-set-skipped)').length+' séries';
    const swap=document.createElement('button');swap.type='button';swap.textContent='Substituir';
    swap.onclick=()=>{dest.querySelector('.flow-ex-menu')?.click();document.querySelector('[data-flow-swap-open]')?.click()};
    incoming.append(title,line,swap);
   }
  }
  const last=(action==='start'||action==='complete')&&!resting?previous(state):null;
  let hasSuggestion=false;
  for(const [id,css,key] of fields){
   const input=$(id);
   if(last?.[key]&&!row.querySelector(css).value&&!row.dataset['edited'+key]&&document.activeElement!==input){
    input.value=last[key];input.dataset.suggested=token;input.classList.add('proposed');hasSuggestion=true;
   }else if(document.activeElement!==input){input.classList.remove('proposed');delete input.dataset.suggested}
  }
  hint.hidden=!hasSuggestion;
  if(hasSuggestion)hint.textContent='Em destaque · sugestão da série anterior';
 }
 document.addEventListener('input',e=>{
  for(const [id,css,key] of fields)if(e.target.id===id&&_oneHandState?.row)_oneHandState.row.dataset['edited'+key]='1';
 });
 for(const name of ['focusin','focusout','visibilitychange','click'])document.addEventListener(name,()=>{
  if(treinoAtivoTemplate)requestAnimationFrame(solicitarWakeLock);
 });
 setInterval(()=>{if(!document.hidden&&(treinoAtivoTemplate||_wakeLock))solicitarWakeLock()},1500);
 return {session,accept,previous};
})();
window.Experience=Experience;

(()=>{
 const $=id=>document.getElementById(id),host=$('nutritionMeals'),dateBar=document.querySelector('.nutrition-datebar');
 const element=(tag,cls='',text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
 const button=(text,action)=>{const b=element('button','',text);b.type='button';b.onclick=action;return b};
 const days=element('div','week151'),toggle=button('',()=>{host.classList.toggle('line151');localStorage.setItem('diary151',host.classList.contains('line151')?'line':'cards');drawDiary151(getRegistrosNutricao().filter(r=>r.date===_nutritionDate))});
 const weekButton=button('Semana',()=>{
  const open=days.classList.toggle('expanded16');weekButton.setAttribute('aria-expanded',String(open));
 });
 weekButton.className='weekToggle16';weekButton.setAttribute('aria-expanded','false');
 dateBar.after(weekButton,days);host.before(toggle);toggle.className='diary-choice';
 host.classList.toggle('line151',localStorage.getItem('diary151')!=='cards');
 function canLeave(){
  if(!_uxInlineEntry)return true;
  if(uxQuantidadeAlterada()&&!confirm('Descartar a alteração de quantidade?'))return false;
  fecharQuantidadeInlineUX();return true;
 }
 window.drawDiary151=rows=>{
  const date=_nutritionDate,start=dataOffsetNutricao(date,-((new Date(date+'T12:00:00').getDay()+6)%7));
  const entries=getRegistrosNutricao(),marks=getEstadoDiasNutricao();
  days.replaceChildren();
  for(let i=0;i<7;i++){
   const d=dataOffsetNutricao(start,i),items=entries.filter(x=>x.date===d);
   const b=button('',()=>{if(canLeave())selecionarDataNutricao(d)});
   b.append(element('small','','STQQSSD'[i]),element('strong','',d.slice(-2)));
   b.dataset.state=estadoDiaNutricao(d,items,marks).state;
   b.setAttribute('aria-pressed',String(d===date));
   b.setAttribute('aria-label',d.split('-').reverse().join('/')+(b.dataset.state==='complete'?' · concluído':items.length?' · parcial':' · sem registro'));
   days.append(b);
  }
  const line=host.classList.contains('line151');
  toggle.textContent=line?'Linha do tempo · Ver cartões':'Cartões · Ver linha do tempo';
  for(const meal of host.querySelectorAll('details[data-meal]')){
   const list=rows.filter(r=>r.mealType===meal.dataset.meal).sort((a,b)=>String(a.time||'').localeCompare(String(b.time||'')));
   const summary=meal.querySelector('summary');
   summary.querySelector('.diary-snippet')?.remove();
   if(line&&list.length){
    const snippet=element('span','diary-snippet');
    snippet.textContent=(list[0].time?list[0].time+' · ':'')+list.map(r=>r.name).join(', ');
    summary.append(snippet);
   }
   meal.style.order=line&&list[0]?.time?String(Number(list[0].time.replace(':',''))):'1500';
  }
  for(const row of host.querySelectorAll('.nutrition-entry')){
   if(row.querySelector('.drag151'))continue;
   const handle=button('⠿',()=>openMove(row));handle.className='drag151';handle.setAttribute('aria-label','Mover alimento para outra refeição');row.prepend(handle);
   handle.onpointerdown=e=>startDrag(e,row);
  }
 };
 function move(id,meal,before,undo=false){
  const rows=getRegistrosNutricao(),r=rows.find(x=>x.id===id);
  if(!r||r.date!==_nutritionDate||r.mealType!==before||!NUTRITION_MEALS.some(m=>m.id===meal)||before===meal)return;
  if(!canLeave())return;
  r.mealType=meal;r.updatedAt=Date.now();
  try{salvarRegistrosNutricaoLocal(rows)}catch{return toast('Não foi possível salvar a mudança.','error')}
  dadosNutricaoAlterados('',false);
  if(!undo)window.undo15('Alimento movido',()=>move(id,before,meal,true));
 }
 function openMove(row){
  const existing=row.parentElement.querySelector('.move151');
  if(existing){existing.remove();return}
  const options=element('div','move151'),from=row.closest('[data-meal]').dataset.meal;
  for(const meal of NUTRITION_MEALS)if(meal.id!==from)options.append(button(meal.label,()=>move(row.dataset.entryId,meal.id,from)));
  row.after(options);
 }
 function startDrag(e,row){
  if(!e.isPrimary||e.button!==0)return;
  const handle=e.currentTarget,from=row.closest('[data-meal]').dataset.meal;
  let over=null,moved=false,frame=0,y=e.clientY,x=e.clientX;
  handle.setPointerCapture(e.pointerId);
  const draw=()=>{
   const speed=y<100?-9:y>innerHeight-125?9:0;
   if(speed)scrollBy(0,speed);
   const next=document.elementFromPoint(x,y)?.closest('#nutritionMeals details[data-meal]');
   if(next!==over){over?.classList.remove('drop151');over=next;over?.classList.add('drop151')}
   frame=requestAnimationFrame(draw);
  };
  handle.onpointermove=event=>{
   y=event.clientY;x=event.clientX;
   if(!moved&&Math.hypot(y-e.clientY,x-e.clientX)>9){
    moved=true;row.classList.add('moving151');draw();
   }
  };
  handle.onpointerup=handle.onpointercancel=handle.onlostpointercapture=event=>{
   handle.onpointerup=handle.onpointercancel=handle.onpointermove=handle.onlostpointercapture=null;
   cancelAnimationFrame(frame);row.classList.remove('moving151');over?.classList.remove('drop151');
   if(moved){
    handle.onclick=null;setTimeout(()=>handle.onclick=()=>openMove(row),300);
    if(event.type==='pointerup'&&over)move(row.dataset.entryId,over.dataset.meal,from);
   }
  };
 }
 let usageKey,usage;
 window.rankFood151=(foods,q)=>{
  const meal=$('nutritionAddMeal').value,raw=localStorage.getItem(NUTRITION_ENTRIES_KEY)||'';
  if(usageKey?.raw!==raw||usageKey?.meal!==meal){
   usageKey={raw,meal};usage=new Map();
   for(const r of getRegistrosNutricao()){
    const id=r.foodId;if(!id)continue;
    const v=usage.get(id)||{count:0,same:0};v.count++;if(r.mealType===meal)v.same++;usage.set(id,v);
   }
  }
  return foods.map(f=>({f,...usage.get(f.id),exact:normalizarBuscaNutricao(f.name)===q}))
   .sort((a,b)=>(b.count||0)-(a.count||0)||(b.same||0)-(a.same||0)||Number(!!b.f.favorite)-Number(!!a.f.favorite)||Number(b.exact)-Number(a.exact)||a.f.name.localeCompare(b.f.name,'pt-BR')).map(x=>x.f);
 };
 const weightDate=element('div','day151'),historyDate=element('div','day151');
 $('weightPageHistory').before(weightDate);$('histBusca').before(historyDate);
 let weightDay='',historyDay='';
 function dayFilter(type,value){
  const weight=type==='peso',target=weight?weightDate:historyDate;
  if(weight){
   weightDay=value;
   const weights=getPesosParaTendencia();
   renderizarHistoricoPeso([],value?(weights[value]?{[value]:weights[value]}:{}):weights);
  }else{historyDay=value;$('histBusca').value=value;renderizarHistorico()}
  target.replaceChildren(button('‹',()=>shift(type,-1)),button(value?value.split('-').reverse().join('/')+' · Limpar':'Hoje',()=>dayFilter(type,value?'':hoje())),button('›',()=>shift(type,1)));
 }
 function shift(type,n){
  if(type==='nutricao'){if(canLeave())selecionarDataNutricao(dataOffsetNutricao(_nutritionDate,n));return}
  const d=dataOffsetNutricao((type==='peso'?weightDay:historyDay)||hoje(),n);
  if(d>hoje())return;
  if(type==='peso')document.querySelector('#sub-peso .v-tabs button:last-child')?.click();
  dayFilter(type,d);
 }
 for(const [target,type] of [[weightDate,'peso'],[historyDate,'historico']]){
  target.append(button('‹',()=>shift(type,-1)),button('Hoje',()=>dayFilter(type,hoje())),button('›',()=>shift(type,1)));
 }
 let touch;
 document.addEventListener('touchstart',e=>{
  touch=null;
  if(document.body.classList.contains('noSwipe18')||document.querySelector('dialog[open]'))return;
  if(e.touches.length!==1||e.target.closest('input,select,textarea,button,canvas,.modal-overlay,svg,.v-tabs,.drag151,[contenteditable],.nutrition-entry,.activity-period'))return;
  const t=e.touches[0];if(t.clientX<30||t.clientX>innerWidth-30)return;
  const type=_currentTab==='progresso'?_currentSubTab:_currentTab;
  if(!['nutricao','peso','historico'].includes(type)||type==='nutricao'&&$('aba-nutricao').dataset.page!=='0')return;
  touch={x:t.clientX,y:t.clientY,type};
 },{passive:true});
 document.addEventListener('touchend',e=>{
  if(!touch)return;const start=touch;touch=null;
  const t=e.changedTouches[0],dx=t.clientX-start.x;
  if(Math.abs(dx)>85&&Math.abs(t.clientY-start.y)<36)shift(start.type,dx<0?1:-1);
 },{passive:true});
})();

(()=>{
 'use strict';
 const $=id=>document.getElementById(id),nav=document.querySelector('.v-settings');
 const make=(tag,text='')=>{const n=document.createElement(tag);n.textContent=text;return n};
 const button=(label,action)=>{const b=make('button',label);b.type='button';b.className='v-row';b.onclick=action;return b};
 const catalog={
  text:['Por texto','Refeição por texto','history'],water:['Água','Água','drop'],weight:['Peso','Peso','trend'],cardio:['Cardio','Cardio e passos','activity'],
  food:['Alimento','Adicionar alimento','food'],workout:['Treino','Treinar','train'],diary:['Diário','Diário alimentar','food'],
  sync:['Atualizar','Atualizar Health Connect','activity'],recipes:['Receitas','Receitas e refeições prontas','food']
 };
 const defaults=Object.keys(catalog).slice(0,6);
 const chosen=()=>Object.keys(catalog).filter(k=>localStorage.getItem('shortcut151.'+k)==='1'||localStorage.getItem('shortcut151.'+k)===null&&defaults.includes(k));
 window.shortcuts151=(host,small,renderIcon)=>{
  host.replaceChildren();
  for(const k of chosen()){
   const [short,title,icon]=catalog[k],b=make('button',small?short:k==='workout'&&treinoAtivoTemplate?'Voltar ao treino':title);
   b.type='button';b.dataset.pulseAction=k;
   if(!small)b.insertAdjacentHTML('afterbegin',renderIcon(icon));
   host.append(b);
  }
 };
 const settings=make('details'),header=make('summary','Tamanho e atalhos');
 settings.className='tools151';settings.append(header);
 const density=make('select');density.setAttribute('aria-label','Espaçamento e tamanho');
 for(const [key,name] of Object.entries({compact:'Compacto',normal:'Confortável',large:'Ampliado'}))density.add(new Option(name,key));
 density.value=localStorage.getItem('density151')||'normal';
 document.body.dataset.density=density.value;
 density.onchange=()=>{document.body.dataset.density=density.value;localStorage.setItem('density151',density.value)};
 settings.append(density,make('p','Escolha os atalhos do botão +.'));
 for(const [key,[,label]] of Object.entries(catalog)){
  const row=make('label'),c=make('input');c.type='checkbox';c.checked=chosen().includes(key);
  c.onchange=()=>{
   if(!c.checked&&chosen().length===1){c.checked=true;return toast('Mantenha pelo menos um atalho.','warn')}
   localStorage.setItem('shortcut151.'+key,c.checked?'1':'0');
  };
  row.append(c,label);settings.append(row);
 }
 const search=make('input'),results=make('div');
 search.type='search';search.placeholder='Buscar ajustes, backup, vibração…';search.setAttribute('aria-label','Buscar ajustes');
 const menus=[...nav.children];
 const appearance=make('details');appearance.id='appearance155';appearance.className='section155';
 appearance.append(make('summary','Tela, cores e atalhos'),settings);
 nav.prepend(search,results,appearance);
 const report=make('details'),info=make('div');
 report.id='diagnostic155';report.className='tools151';report.append(make('summary','Diagnóstico e integridade dos dados'),info,button('Verificar novamente',inspect));nav.append(report);
 report.ontoggle=()=>{if(report.open)inspect()};
 const labels=[];
 function heading(name,before){
  if(!before)return;
  const h=make('h3',name);h.className='label155';labels.push(h);before.before(h);
 }
 const [profile,training,health,backup,app,...devices]=menus;
 const preferences=devices.filter(n=>n.matches('.alerts16,.goals16'));
 nav.append(profile,appearance,training,...preferences,health,...devices.filter(n=>!preferences.includes(n)),app,backup,report);
 heading('Pessoal',profile);heading('Preferências',training);heading('Integrações',health);heading('Sistema',app);
 search.oninput=()=>{
  const term=normalizarBuscaNutricao(search.value.trim());results.replaceChildren();
  labels.forEach(h=>h.hidden=!!term);
  const sections=[...appearance.querySelectorAll('details')];
  for(const n of [...menus,appearance,report])n.hidden=!!term;
  for(const n of menus)if(term&&normalizarBuscaNutricao(n.textContent).includes(term))n.hidden=false;
  for(const n of sections)n.hidden=!!term;
  if(!term)return;
  for(const panel of [...sections,report]){
   if(panel!==report&&normalizarBuscaNutricao(appearance.firstChild.textContent).includes(term)){appearance.hidden=false;appearance.open=true;panel.hidden=false}
   if(normalizarBuscaNutricao(panel.innerText+' '+panel.textContent+(panel===report?' health dados armazenamento relógio widgets backup':' tamanho fonte botões favoritos')).includes(term)){
    if(panel!==report){appearance.hidden=false;appearance.open=true}panel.hidden=false;panel.open=true;
   }
  }
  for(const card of document.querySelectorAll('#aba-config [data-settings-group]')){
   if(card.hidden||card.style.display==='none')continue;
   const title=card.querySelector('.card-title')?.textContent?.trim()||card.dataset.settingsGroup;
   if(normalizarBuscaNutricao(card.textContent+' '+card.dataset.settingsGroup).includes(term))results.append(button(title.slice(0,68),()=>{abrirCategoriaConfig(card.dataset.settingsGroup);card.scrollIntoView({block:'start'})}));
  }
  if(!results.children.length&&menus.every(n=>n.hidden)&&report.hidden&&appearance.hidden)results.textContent='Nenhum ajuste encontrado. Tente outra palavra.';
 };
 const time=t=>Number(t)>0?new Date(Number(t)).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'sem registro';
 async function inspect(){
  const box=make('div');info.replaceChildren(box);
  const line=(key,value)=>box.append(make('p',key+' · '+value));
  let issues=0;
  function audit(key,title,check){
   try{
    const list=JSON.parse(localStorage.getItem(key)||'[]');
    if(!Array.isArray(list))throw Error();
    const ids=new Set();let bad=0;
    for(const item of list){
     if(!item||!check(item)||(item.id&&ids.has(item.id)))bad++;
     if(item?.id)ids.add(item.id);
    }
    line(title,list.length.toLocaleString('pt-BR')+' registros'+(bad?' · revisar '+bad:''));
    issues+=bad;
   }catch{issues++;line(title,'formato inesperado')}
  }
  audit(NUTRITION_ENTRIES_KEY,'Alimentação',x=>x.date&&x.name&&Number.isFinite(+x.kcal));
  audit('historicoTreinoV3','Histórico',x=>x.data&&x.exercicio);
  try{
   const ids=JSON.parse(localStorage.getItem('hydrationV1219')||'{}').widgetIds||[];
   if(!Array.isArray(ids)||ids.length!==new Set(ids).size){issues++;line('Água','revisar identificadores do widget')}
  }catch{issues++;line('Água','formato inesperado')}
  line('Verificação local',issues?'Há itens para revisar. Nenhum dado alterado.':'Sem inconsistências nos campos verificados');
  line('Movimento',time(getAtividadeHealth().generatedAt));line('Envio aos widgets',time(localStorage.getItem('widgetSent151')));
  if(isNativeAndroid()){
   const bridge=window.TreinoNativeBridge;
   try{const h=await bridge.getHealthStatus();line('Health Connect',!h.available?'indisponível':h.granted?'permissões concedidas':'verifique as permissões')}catch{line('Health Connect','falha na consulta')}
   try{const b=await bridge.getExternalBackupStatus();line('Backup externo',!b.configured?'sem pasta':!b.permission?'sem acesso':b.enabled?'ativo':'inativo')}catch{line('Backup externo','falha na consulta')}
  }
  try{const {usage}=await navigator.storage.estimate();line('Armazenamento web estimado',(usage/1048576).toLocaleString('pt-BR',{maximumFractionDigits:1})+' MB')}catch{}
 }
 let last=0;
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden||!isNativeAndroid()||treinoAtivoTemplate||Date.now()-last<300000||!['dashboard','progresso'].includes(_currentTab))return;
  last=Date.now();
  Promise.allSettled([sincronizarAtividadesHealth(),carregarRecoveryHealth(false,true)]).then(()=>{if(_currentTab==='dashboard'&&!document.hidden)renderizarDashboard()});
 });
})();

(()=>{
 const ids=['weightEvolutionChart','activityChart','activityStepsChart','meuGrafico','healthPerformanceChart'];
 const dialog=document.createElement('dialog');dialog.className='zoom151';
 dialog.innerHTML='<button type="button" class="btn btn-ghost">Fechar gráfico</button><p></p><div><canvas></canvas></div><output>Deslize pelo gráfico para comparar valores.</output>';
 document.body.append(dialog);
 let zoom;
 dialog.querySelector('button').onclick=()=>dialog.close();
 dialog.onclose=()=>{zoom?.destroy();zoom=null};
 const back=window.back15;
 window.back15=()=>{if(dialog.open){dialog.close();return true}return back()};
 const format=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:2});
 function expand(source){
  const data=source.data,datasets=data.datasets.map((d,i)=>({...d,data:[...d.data],hidden:!source.isDatasetVisible(i)}));
  const unit=source.canvas.id==='weightEvolutionChart'?' kg':'';
  const values=datasets.filter(d=>!d.hidden).flatMap(d=>d.data).filter(Number.isFinite);
  dialog.querySelector('p').textContent=(source.canvas.getAttribute('aria-label')||'Evolução')+(values.length?' · mín. '+format(Math.min(...values))+unit+' · máx. '+format(Math.max(...values))+unit:'');
  const out=dialog.querySelector('output');out.textContent='Deslize para comparar com o ponto anterior.';
  dialog.showModal();
  const canvas=dialog.querySelector('canvas');
  zoom=new Chart(canvas,{type:source.config.type,data:{labels:[...(data.labels||[])],datasets},
   options:{responsive:true,maintainAspectRatio:false,animation:false,events:[],locale:'pt-BR',plugins:{legend:{display:false}},scales:source.config.options.scales?structuredScales(source):{}},
   plugins:[{id:'cursor151',afterDraw(c){
    const x=c.getActiveElements()[0]?.element?.x;if(!Number.isFinite(x))return;
    const ctx=c.ctx;ctx.save();ctx.strokeStyle='#799ddc';ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(x,c.chartArea.top);ctx.lineTo(x,c.chartArea.bottom);ctx.stroke();ctx.restore();
   }}]});
  function point(e){
   if(!zoom)return;
   const idx=zoom.scales.x?.getValueForPixel(e.clientX-canvas.getBoundingClientRect().left);
   if(!Number.isInteger(idx)||idx<0||idx>=zoom.data.labels.length)return;
   const active=[],parts=[zoom.data.labels[idx]];
   datasets.forEach((ds,i)=>{
    const v=ds.data[idx],prev=ds.data[idx-1];if(ds.hidden||!Number.isFinite(v))return;
    active.push({datasetIndex:i,index:idx});
    parts.push((ds.label||'Valor')+' · '+format(v)+unit+(Number.isFinite(prev)?' ('+(v>prev?'+':'')+format(v-prev)+unit+')':''));
   });
   out.textContent=parts.join('\n');zoom.setActiveElements(active);zoom.draw();
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);point(e)};canvas.onpointermove=point;
 }
 function structuredScales(source){
  return Object.fromEntries(Object.entries(source.scales).map(([id,s])=>[id,{type:s.type,position:s.position,ticks:{maxTicksLimit:6,color:getComputedStyle(dialog).color},grid:{color:'#8196b330'}}]));
 }
 window.addEventListener('load',()=>{
  if(!window.Chart)return;
  for(const id of ids){
   const canvas=document.getElementById(id);if(!canvas)continue;
   const b=document.createElement('button');b.className='zoomButton151';b.type='button';b.textContent='Ampliar e comparar ↗';
   b.onclick=()=>{const chart=Chart.getChart(canvas);if(chart)expand(chart)};
   const parent=canvas.closest('.activity-chart-wrap')||canvas;
   parent.after(b);
   new ResizeObserver(()=>{b.hidden=!canvas.offsetWidth||!canvas.offsetHeight||!Chart.getChart(canvas)}).observe(canvas);
  }
 });
 const key='resume151';
 function remember(){
  try{
   if(treinoAtivoTemplate||!['dashboard','progresso','historico','nutricao','treinar'].includes(_currentTab)){localStorage.removeItem(key);return}
   const meal=document.getElementById('modalNutritionAdd').classList.contains('open')&&window.TreinoMealBuilder.active();
   localStorage.setItem(key,JSON.stringify({time:Date.now(),day:hoje(),tab:_currentTab,sub:_currentSubTab,date:_nutritionDate,page:document.getElementById('aba-nutricao').dataset.page,y:scrollY,meal}));
  }catch{}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)remember()});
 window.addEventListener('pagehide',remember);
 window.addEventListener('load',()=>{
  let saved;try{saved=JSON.parse(localStorage.getItem(key));localStorage.removeItem(key)}catch{return}
  if(!saved||saved.day!==hoje()||Date.now()-saved.time>3600000||saved.tab==='dashboard'&&!saved.y)return;
  let touched=false;
  const stop=()=>touched=true;
  document.addEventListener('pointerdown',stop,{once:true});
  setTimeout(()=>{
   document.removeEventListener('pointerdown',stop);
   if(touched||document.hidden||treinoAtivoTemplate||_currentTab!=='dashboard'||document.querySelector('.modal-overlay.open')||getRascunhoValido())return;
   irParaAba(saved.tab);
   if(saved.tab==='progresso'&&document.getElementById('sub-'+saved.sub))ativarSubTab(saved.sub);
   if(saved.tab==='nutricao'){
    if(saved.date)selecionarDataNutricao(saved.date);
    document.querySelectorAll('#aba-nutricao > .v-tabs button')[Number(saved.page)]?.click();
    if(saved.meal)retomarRascunhoRefeicao();
   }
   requestAnimationFrame(()=>scrollTo(0,saved.y));
  },950);
 });
})();
