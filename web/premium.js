(()=>{
'use strict';
const $=id=>document.getElementById(id),all=(q,p=document)=>[...p.querySelectorAll(q)],make=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;return e},
btn=(t,f)=>{const b=make('button',t,'btn btn-ghost');b.type='button';b.onclick=f;return b},
fmt=n=>n==null?'—':n.toLocaleString('pt-BR',{maximumFractionDigits:1}),day=dataOffsetNutricao,
put=(k,v)=>localStorage.setItem('ui152'+k,JSON.stringify(v)),get=(k,d)=>{try{return JSON.parse(localStorage.getItem('ui152'+k))??d}catch{return d}};
const dialog=make('dialog','','panel152'),body=make('div'),title=make('strong'),head=make('header');
head.append(title,btn('Fechar',()=>dialog.close()));dialog.append(head,body);document.body.append(dialog);
function open(t,...nodes){title.textContent=t;body.replaceChildren(...nodes);if(!dialog.open)dialog.showModal();body.scrollTop=0}
const back=window.back15;window.back15=()=>{if(dialog.open){dialog.close();return true}return back()};
let start;
dialog.addEventListener('touchstart',e=>{start=body.scrollTop===0&&e.target.closest('header')?e.touches[0].clientY:null},{passive:true});
dialog.addEventListener('touchend',e=>{if(start!=null&&e.changedTouches[0].clientY-start>90)dialog.close();start=null});
function reorder(items,label,commit){
 const list=make('div');
 function show(){
 list.replaceChildren();
 items.forEach((item,i)=>{
 const row=make('div','','sort152'),handle=btn('⠿',()=>{});handle.setAttribute('aria-label','Arrastar para reorganizar');
 const move=j=>{if(j<0||j>=items.length||i===j)return;items.splice(j,0,...items.splice(i,1));show();commit(items)};
 handle.onpointerdown=e=>{handle.setPointerCapture(e.pointerId);row.style.opacity='.5'};
 handle.onpointercancel=()=>row.style.opacity='';
 handle.onpointerup=e=>{row.style.opacity='';move([...list.children].indexOf(document.elementFromPoint(e.clientX,e.clientY)?.closest('.sort152')))};
 row.append(handle,label(item),btn('↑',()=>move(i-1)),btn('↓',()=>move(i+1)));list.append(row)
 })
 }show();return list
}
const bar=$('oneHandWorkout'),action=$('oneHandMainAction'),info=make('small','','compare152'),mini=btn('',()=>irParaAba('treinar'));
mini.id='mini152';mini.hidden=true;document.body.append(mini);
const focus=()=>{const on=get('focus',false);bar.classList.toggle('focus152',on);toggle.textContent=on?'Ver tudo':'Foco'};
const toggle=btn('',()=>{put('focus',!get('focus',false));focus()});focus();window.focus16=toggle;
const controls=make('div','','controls152');
window.order16=()=>{
 const cards=getExerciseCards(),parent=cards[0]?.parentElement;
 if(!parent||cards.some(c=>c.parentElement!==parent))return;
 open('Ordem do treino',reorder([...cards],c=>make('span',c.dataset.ex),ordered=>{
 if(!parent.isConnected||ordered.some(c=>!c.isConnected))return dialog.close();
 const slots=cards.map(c=>{const slot=document.createComment('slot');c.before(slot);return slot});
 ordered.forEach((c,i)=>slots[i].replaceWith(c));cards.splice(0,cards.length,...ordered);
 salvarRascunho();agendarTreinoUmaMao()
 }))
};
bar.append(controls);$('oneHandFields').after(info);
let lastToken,prior,started,session,completed;
setInterval(()=>{
 if(document.hidden)return;
 const s=_oneHandState,rest=Math.max(0,Math.ceil((_timerEndTime-Date.now())/1000));
 mini.hidden=!treinoAtivoTemplate||_currentTab==='treinar'||!rest||!timerRestante||!!window._treinoPaused;
 if(!mini.hidden)mini.textContent='Descanso · '+Math.floor(rest/60)+':'+String(rest%60).padStart(2,'0')+' ›';
 if(!treinoAtivoTemplate||!s?.row||_currentTab!=='treinar')return;
 const rows=linhasValidasTreino(),done=rows.filter(r=>r.querySelector('.serie-check.checked')).length;
 if(session!==s.sessionId||!started){started=Date.now();session=s.sessionId;completed=done;lastToken=null}
 const mode=capturarTipoCargaSerie(s.row).mode;
 if(lastToken!==s.token+mode){
 lastToken=s.token+mode;
 const prev=obterUltimaSessao(getHist().filter(r=>r.exercicio===s.card.dataset.ex&&(r.machine17||'')===(window.machineName17?.(s.card.dataset.ex)||'')&&tipoCargaRegistro(r)===mode))?.[1]||[];
 prior=prev[all('.serie-row',s.card).indexOf(s.row)];
 }
 const weight=Number($('oneHandWeight').value),delta=prior?.carga>0&&weight>0?(weight/prior.carga-1)*100:null;
 const reps=Number($('oneHandReps').value),previousReps=Number(prior?.reps??prior?.repeticoes);
 const change=reps>0&&previousReps>0?reps-previousReps:0;
 const line=prior?'Anterior · '+prior.carga+' × '+(prior.reps??prior.repeticoes??'—')+(prior.rir!=null?' · RIR '+prior.rir:'')+(delta?' · '+(delta>0?'+':'')+fmt(delta)+'%':'')+(change?' · '+(change>0?'+':'')+change+' reps':''):'';
 info.classList.toggle('changed161',!!(change||delta));
 const count=done-completed,elapsed=(Date.now()-started)/60000;
 const mins=count>0?(elapsed+1.5)/(count+1)*(rows.length-done):null;
 const text=[line,mins>=1?'Faltam cerca de '+Math.round(mins)+' min':''].filter(Boolean).join(' · ');
 if(info.textContent!==text)info.textContent=text;
},650);
let held,ignoreRelease=false;
action.addEventListener('click',e=>{
 if(e.isTrusted&&ignoreRelease){ignoreRelease=false;e.preventDefault();e.stopImmediatePropagation()}
},true);
action.addEventListener('contextmenu',e=>e.preventDefault());
action.addEventListener('pointerdown',()=>{
 ignoreRelease=false;const s=_oneHandState;if(s?.action!=='complete'||!Experience.previous(s))return;
 held=setTimeout(()=>{
 if(_oneHandState?.token!==s.token||_oneHandState.action!=='complete'||document.hidden)return;
 const last=Experience.previous(s);if(!last)return;
 for(const [id,v] of [['oneHandWeight',last.weight],['oneHandReps',last.reps]]){
 const input=$(id);input.value=v;input.dispatchEvent(new Event('input',{bubbles:true}))
 }
 ignoreRelease=true;action.click()
 },700)
});
for(const ev of ['pointerup','pointercancel','pointerleave'])action.addEventListener(ev,()=>clearTimeout(held));
const summary=make('details');summary.append(make('summary','Análise detalhada'));$('coachSummary').before(summary);summary.append($('coachSummary'));
const originalMeal=refeicaoSugeridaNutricao;
refeicaoSugeridaNutricao=function(){
 const now=new Date(),votes=new Map();
 for(const x of getRegistrosNutricao()){
 if(!x.time||x.date<day(hoje(),-28)||x.date>=hoje())continue;
 const [h,m]=x.time.split(':').map(Number);
 if(Math.abs(h*60+m-now.getHours()*60-now.getMinutes())<=60){
 if(!votes.has(x.mealType))votes.set(x.mealType,new Set());votes.get(x.mealType).add(x.date)
 }}
 return [...votes].filter(x=>x[1].size>=2).sort((a,b)=>b[1].size-a[1].size)[0]?.[0]||originalMeal()
};
function calc(input){
 const s=input.replaceAll(',','.').replaceAll(' ','');
 if(!/^\d+(?:\.\d+)?(?:[+*/-]\d+(?:\.\d+)?)*$/.test(s))return;
 let total=0;
 for(const part of s.match(/[+-]?[^+-]+/g)){
 const [first,...terms]=part.split(/([*/])/);let v=Number(first);
 while(terms.length){const op=terms.shift(),n=Number(terms.shift());v=op==='*'?v*n:v/n}
 total+=v
 }
 if(Number.isFinite(total)&&total>0)return +total.toFixed(4)
}
const amount=$('nutritionAddAmount');
amount.after(btn('Calcular',()=>{
 const input=make('input');input.placeholder='150+30 ou 200/2';input.type='text';
 const result=make('p');input.oninput=()=>result.textContent='Resultado · '+fmt(calc(input.value));
 open('Quantidade',input,result,btn('Usar resultado',()=>{const n=calc(input.value);if(!n)return;amount.value=n;amount.dispatchEvent(new Event('input',{bubbles:true}));dialog.close()}));input.focus()
}));

function dateInput(d){const n=make('input');n.type='date';n.value=d;return n}
function batch(){
 const date=_nutritionDate,initial=getRegistrosNutricao(),source=dateInput(date),target=dateInput(date),list=make('div'),preview=make('p'),meal=make('select'),mode=make('select'),error=make('p');
 meal.add(new Option('Manter refeições',''));for(const m of NUTRITION_MEALS)meal.add(new Option(m.label,m.id));
 for(const m of ['Copiar','Mover / ajustar','Excluir','Só simular'])mode.add(new Option(m));
 mode.selectedIndex=1;
 let checks=[];
 function selected(){
 return checks.filter(x=>x.check.checked).map(({entry,input})=>{
 const r=structuredClone(entry),g=calc(input.value);if(mode.selectedIndex===2)return r;
 if(!g||g>100000||!r.grams)return null;
 if(g!==r.grams){
 const ratio=g/r.grams;
 for(const k of ['kcal','protein','carbs','fat','fiber','sodium'])if(r[k]!=null)r[k]=arredondarNutricao(r[k]*ratio);
 for(const k in r.micros||{})r.micros[k]=arredondarNutricao(r.micros[k]*ratio);
 r.grams=g;r.serving=normalizarPorcaoRegistradaNutricao({unit:'grams',amount:g,gramsPerUnit:1,name:'g'},g)
 }
 r.date=target.value;r.mealType=meal.value||r.mealType;return r
 })
 }
 function update(){
 const rows=selected();error.textContent='';
 if(rows.includes(null)){preview.textContent='Confira os pesos em gramas.';return}
 const base=initial.filter(e=>e.date===target.value&&([0,3].includes(mode.selectedIndex)||!rows.some(r=>r.id===e.id)));
 const sum=totaisNutricao(base.concat(mode.selectedIndex===2?[]:rows)),goals=getMetasNutricao(target.value);
 preview.textContent=rows.length+' selecionados · Prévia do dia '+['kcal','protein','carbs','fat'].map((k,i)=>['kcal','P','C','G'][i]+' '+fmt(sum[k])+(goals?.[k]?' / '+fmt(goals[k]):'')).join(' · ');
 save.hidden=mode.selectedIndex===3
 }
 function draw(){
 list.replaceChildren();checks=[];
 for(const m of NUTRITION_MEALS){
 const items=initial.filter(e=>e.date===source.value&&e.mealType===m.id);if(!items.length)continue;
 list.append(btn(m.label+' · selecionar grupo',()=>{const group=checks.filter(x=>x.entry.mealType===m.id),on=group.some(x=>!x.check.checked);group.forEach(x=>x.check.checked=on);update()}));
 for(const entry of items){
 const row=make('label','','batch152'),check=make('input'),input=make('input');check.type='checkbox';input.value=String(entry.grams);input.setAttribute('aria-label','Gramas de '+entry.name);input.oninput=()=>{check.checked=true;update()};check.onchange=update;row.append(check,entry.name,input,'g');list.append(row);checks.push({entry,input})
 }}
 if(!checks.length)list.textContent='Sem alimentos nesta data.';update()
 }
 const save=btn('Aplicar seleção',()=>{
 const rows=selected(),op=mode.selectedIndex;
 if(!rows.length||rows.includes(null)||op===3||!target.value||target.value>hoje()){error.textContent='Confira a seleção, o peso e a data.';return}
 if(_uxInlineEntry||JSON.stringify(getRegistrosNutricao())!==JSON.stringify(initial)){error.textContent='Feche a edição individual e abra a lista novamente.';return}
 if(op===2&&!confirm('Excluir '+rows.length+' registro(s)?'))return;
 const next=op===0?[...initial]:initial.filter(x=>!rows.some(r=>r.id===x.id));
 if(op!==2)for(const r of rows){if(op===0){r.id=gerarId('meal');r.createdAt=Date.now()}r.updatedAt=Date.now();next.push(r)}
 salvarRegistrosNutricaoLocal(next);dialog.close();dadosNutricaoAlterados('',false);
 const after=JSON.stringify(getRegistrosNutricao());
 window.undo15('Diário atualizado',()=>{if(JSON.stringify(getRegistrosNutricao())!==after)return toast('O diário mudou. Confira os registros.','warn');salvarRegistrosNutricaoLocal(initial);dadosNutricaoAlterados('',false)})
 });
 source.onchange=()=>{mode.selectedIndex=0;draw()};mode.onchange=target.onchange=meal.onchange=update;
 open('Reutilizar e editar','Origem',source,list,mode,'Destino',target,meal,preview,error,save);draw()
}
const tools=make('details','','tools151 extra152');tools.append(make('summary','Editar, repetir e ver distribuição'),btn('Escolher refeições e alimentos',batch));
const proteins=make('div');tools.append(proteins);
const viewChoice=document.querySelector('.diary-choice');
if(viewChoice)tools.append(viewChoice);$('nutritionMeals').before(tools);
tools.ontoggle=()=>{
 if(!tools.open)return;
 const items=getRegistrosNutricao().filter(e=>e.date===_nutritionDate),sum=totaisNutricao(items);
 proteins.replaceChildren(make('p','Proteína por refeição'));
 for(const m of NUTRITION_MEALS){
 const p=totaisNutricao(items.filter(e=>e.mealType===m.id)).protein,progress=make('progress');progress.max=sum.protein||1;progress.value=p;
 proteins.append(make('small',m.label+' · '+fmt(p)+' g'),progress)
 }
};
const draw=window.drawDiary151;window.drawDiary151=rows=>{draw(rows);if(tools.open)tools.ontoggle()};
const fav=btn('Frequentes desta refeição',()=>{
 const counts=new Map(),m=$('nutritionAddMeal').value;
 for(const e of getRegistrosNutricao())if(e.mealType===m&&e.foodId)counts.set(e.foodId,(counts.get(e.foodId)||0)+1);
 const foods=getItensCatalogoPessoalNutricao().filter(f=>counts.has(f.id)).sort((a,b)=>Number(!!b.favorite)-Number(!!a.favorite)||counts.get(b.id)-counts.get(a.id));
 open('Mais usados',...foods.slice(0,16).map(f=>btn((f.favorite?'★ ':'')+f.name,()=>{dialog.close();selecionarAlimentoNutricao(f.id)})));
 if(!foods.length)body.textContent='Registre alimentos nesta refeição para criar a lista.'
});
$('nutritionAddMeal').parentElement.parentElement.after(fav);
function report(){
 const end=day(hoje(),-((new Date().getDay()+6)%7)-1);
 const inputs=[-6,0,-13,-7].map(n=>dateInput(day(end,n)));
 const result=make('div'),calendar=make('div','','days152'),month=make('input');month.type='month';month.value=hoje().slice(0,7);
 const map=new Map(),at=d=>{if(!map.has(d))map.set(d,{});return map.get(d)};
 for(const e of getRegistrosNutricao()){let r=at(e.date);r.kcal=(r.kcal||0)+Number(e.kcal)}
 for(const [d,v] of Object.entries(getPesosParaTendencia()))at(d).kg=v.kg;
 for(const r of getAtividadeHealth().daily)at(r.date).steps=r.steps;
 for(const e of getHist())at(e.data).work=1;
 const keys=['kg','kcal','steps','work'],labels=['Peso médio (kg)','Consumo médio (kcal)','Passos médios','Dias de treino'],colors=['#b58aff','#54c89f','#58a6ff','#ef9d48'];
 function plot(){
 result.replaceChildren();const [a,b,c,d]=inputs.map(x=>x.value);
 const range=(x,y)=>{const rows=[];while(x&&x<=y&&rows.length<367){rows.push(at(x));x=day(x,1)}return rows};
 const ranges=[range(a,b),range(c,d)];
 if(ranges.some(r=>!r.length||r.length>366)){result.textContent='Escolha períodos de 1 a 366 dias.';return}
 result.append(make('p','A × B · médias dos dias com registro'));
 keys.forEach((key,i)=>{
 const values=ranges.map(r=>r.map(x=>x[key]).filter(Number.isFinite));
 const line=make('p',labels[i]+' · '+values.map(v=>key==='work'?v.length:v.length?fmt(v.reduce((x,y)=>x+y,0)/v.length):'—').join(' × '));
 line.style.borderLeft='4px solid '+colors[i];line.style.paddingLeft='8px';result.append(line)
 });
 const canvas=make('canvas');canvas.width=640;canvas.height=260;canvas.style.width='100%';result.append(canvas,make('small','Período A · cada cor usa a própria escala. Toque para ver o dia.' ));
  const detail=make('p');result.append(detail);
 const ctx=canvas.getContext('2d'),rows=ranges[0];
 const x=i=>12+i*616/Math.max(1,rows.length-1);
 keys.forEach((k,i)=>{
 const vals=rows.map(r=>r[k]).filter(Number.isFinite),lo=Math.min(...vals),hi=Math.max(...vals);
 ctx.strokeStyle=ctx.fillStyle=colors[i];ctx.lineWidth=4;let prev;
 rows.forEach((r,j)=>{if(!Number.isFinite(r[k])){prev=null;return}
 const y=k==='work'?250:hi===lo?120:225-(r[k]-lo)*205/(hi-lo);
 if(prev&&k!=='work'){ctx.beginPath();ctx.moveTo(...prev);ctx.lineTo(x(j),y);ctx.stroke()}
 ctx.fillRect(x(j)-4,y-4,8,8);prev=[x(j),y]
 })
 });
 const notes=get('notes',{});rows.forEach((r,i)=>{if(notes[day(a,i)]){ctx.fillStyle='#eab75c';ctx.fillRect(10+i*616/Math.max(1,rows.length-1),0,4,260)}});
canvas.onclick=e=>{const i=Math.max(0,Math.min(rows.length-1,Math.round((e.offsetX*640/canvas.clientWidth-12)*(rows.length-1)/616)));detail.textContent=day(a,i).split('-').reverse().join('/')+' · '+(notes[day(a,i)]||'')+' · '+keys.map((k,j)=>fmt(rows[i][k])+' '+['kg','kcal','passos','treino'][j]).join(' · ')}
 }
 function monthView(){
 calendar.replaceChildren();if(!month.value)return;
 for(let d=month.value+'-01';d.startsWith(month.value+'-');d=day(d,1)){
 const record=at(d),b=btn(d.slice(-2)+(get('notes',{})[d]?'•':''),()=>{timeline(d)});
 b.style.background='linear-gradient(to right,'+keys.map((k,i)=>(Number.isFinite(record[k])?colors[i]:'#8797b22b')+' '+i*25+'% '+(i+1)*25+'%').join(',')+') bottom/100% 5px no-repeat';calendar.append(b)
 }}
 inputs.forEach(n=>n.onchange=plot);month.onchange=monthView;
 open('Semana e evolução',btn('Registros do dia',()=>timeline()),btn('Recordes pessoais',records),'A · última semana completa ou período livre',inputs[0],inputs[1],'B · comparação',inputs[2],inputs[3],result,'Calendário de registros',month,calendar);plot();monthView()
}

const nav=all('.bnav-btn[data-tab]'),names=nav.map(b=>b.textContent.trim()),routes=nav.map(b=>()=>b.click());
names.push('Peso','Cardio','Comparar','Água');routes.push(()=>abrirTelaPeso(),()=>abrirCardioPassos(),report,()=>abrirAguaWidget());
const pref=make('details','','tools151');pref.append(make('summary','Barra inferior e páginas'));
const defaults=[0,1,2,3,4];
function navigation(){
 all('.custom152').forEach(n=>n.remove());
 const order=get('nav',defaults);
 nav.forEach((b,i)=>{b.classList.toggle('hide152',!order.includes(i));b.style.order=order.indexOf(i)});
 order.forEach((k,i)=>{
 if(k<5)return;
 const b=make('button','','custom152');b.style.order=i;b.onclick=routes[k];b.classList.add('bnav-btn');
 const icon=make('span','','bnav-icon');icon.innerHTML=iconeUI(['trend','activity','trend','drop'][k-5]);b.append(icon,names[k]);nav[0].parentElement.append(b)
 })
}
const picks=defaults.map(i=>{
 const select=make('select');names.forEach((n,j)=>select.add(new Option(n,j)));select.value=get('nav',defaults)[i];pref.append(select);return select
});
pref.append(btn('Salvar barra',()=>{
 const order=picks.map(s=>+s.value);
 if(new Set(order).size!==5)return toast('Escolha cinco áreas diferentes.','warn');
 put('nav',order);navigation();toast('Barra atualizada','success')
}));
pref.id='bar155';$('appearance155').append(pref);
const pages=btn('☰',()=>{
 const grid=make('div','','pages154');
 grid.append(...names.map((n,i)=>btn(n,()=>{dialog.close();routes[i]()})));
 open('Páginas',grid)
});
pages.setAttribute('aria-label','Todas as páginas');pages.classList.add('pages152');document.querySelector('.header-right').prepend(pages);
window.addEventListener('load',navigation);
window.report152=report;
const today=document.querySelector('.v-today');
function organize(grid){
 const cards=all('.v-tile',grid),labels=cards.map(c=>c.firstChild.textContent);
 const hidden=get('hide',[]),order=get('order',[]);
 const hour=new Date().getHours(),after=hour>=17;
 const empty=n=>cards[labels.indexOf(n)]?.lastChild.textContent.startsWith('0 ');
 const priority=treinoAtivoTemplate?'Treino':hour<10?'Sono':empty('Água')?'Água':empty('Alimentação')?'Alimentação':after?'Passos':'Treino';
 const rank=n=>order.includes(n)?order.indexOf(n):n===priority?-1:100;
 cards.forEach((c,i)=>{c.style.order=rank(labels[i]);c.classList.toggle('hide152',hidden.includes(labels[i]))});
 const edit=btn('Organizar',()=>{
 const list=reorder([...labels].sort((a,b)=>rank(a)-rank(b)),n=>{
 const label=make('label',n),check=make('input');check.type='checkbox';check.checked=!hidden.includes(n);
 check.onchange=()=>{if(check.checked)hidden.splice(hidden.indexOf(n),1);else hidden.push(n);put('hide',hidden);cards[labels.indexOf(n)].classList.toggle('hide152',!check.checked)};label.prepend(check);return label
 },arr=>{put('order',arr);cards.forEach((c,i)=>c.style.order=arr.indexOf(labels[i]))});
 open('Cartões do Início',list,btn('Restaurar automático',()=>{put('hide',[]);put('order',[]);dialog.close();renderizarDashboard()}))
 });
 const row=make('div','','organize155');
 edit.textContent='Organizar cartões';
 row.append(edit);
 document.querySelector('#appearance155 .organize155')?.remove();$('appearance155').append(row)
}
if(today){
 const watch=new MutationObserver(()=>{const grid=today.querySelector('.indicators16');if(grid&&!grid.dataset.ready){grid.dataset.ready='1';organize(grid)}});
 watch.observe(today,{childList:true});
}

 // Sessão: manter a edição independente do relógio de descanso.
 const haptic=pattern=>{if(localStorage.getItem('pulseHaptic')!=='0'&&navigator.userActivation?.hasBeenActive)navigator.vibrate?.(pattern)};
 const readRest=()=>get('rests',{});
 window.rest153=(row,fallback)=>{
  const kind=row.querySelector('.ativo-tipo')?.value,override=readRest()[kind];
  return override==null?fallback:override
 };
 const textField=(value,type='text')=>{const el=make('input');el.type=type;el.value=value??'';return el};
 function setup(card=_oneHandState?.card){
  if(!card?.isConnected)return;
  const name=card.dataset.ex,field=make('textarea');
  field.value=get('machine:'+name,'');field.maxLength=400;field.placeholder='Banco, polia, pegada…';
  const times=readRest(),group=make('details');group.append(make('summary','Intervalos por tipo de série'));
  const inputs=Object.keys(SET_TYPES).map(k=>{
   const input=textField(times[k],'number');input.min=0;input.max=3600;input.placeholder='Usar intervalo do treino';
   group.append(make('label',SET_TYPES[k]+' · segundos'),input);return [k,input]
  });
  open(name,'Regulagem do aparelho',field,group,btn('Salvar ajustes',()=>{
   const values={};
   for(const [k,input] of inputs){
    if(!input.checkValidity())return input.reportValidity();
    if(input.value!=='')values[k]=Number(input.value)
   }
   put('rests',values);put('machine:'+name,field.value.trim());dialog.close();haptic(18)
  }))
 }
 window.machine16=setup;
 const progress=make('div','','segments153'),clock=make('small','','clock153'),note=make('small','','note153');
 $('oneHandSetNumber').after(clock,progress);$('oneHandExercise').after(note);
 let signature='';
 function editLast(){
  const row=_ultimaSerieConcluida;
  if(!row?.isConnected||!row.querySelector('.serie-check.checked'))return;
  const fields=['.ativo-carga','.ativo-reps','.ativo-rir'].map(q=>row.querySelector(q));
  if(fields.some(x=>!x))return;
  const values=fields.map(x=>x.value);
  const [w,r,effort]=fields.map(x=>{const y=x.cloneNode(true);y.removeAttribute('id');y.removeAttribute('class');y.removeAttribute('onchange');y.removeAttribute('oninput');y.value=x.value;y.disabled=y.readOnly=false;return y});
  w.step='any';r.min=1;r.step=1;r.required=true;
  const error=make('small');
  open('Corrigir série '+numeroSerieSessao(row),row.closest('.exercicio-card').dataset.ex,$('oneHandWeightLabel').textContent,w,'Repetições',r,'RIR',effort,error,btn('Salvar correção',()=>{
   if(!row.isConnected||row!==_ultimaSerieConcluida||!row.querySelector('.serie-check.checked')||fields.some((x,i)=>x.value!==values[i]))return dialog.close();
   if(!r.checkValidity()||!w.checkValidity()||Number(w.value)<0||values[0]&&!w.value){error.textContent='Confira a carga e as repetições.';return}
   fields.forEach((x,i)=>{x.value=[w,r,effort][i].value;x.dispatchEvent(new Event('change',{bubbles:true}))});
   salvarRascunho();agendarTreinoUmaMao();dialog.close();haptic(20)
  }))
 }
 const last=btn('Última série',()=>{
  const row=_ultimaSerieConcluida;if(!row?.isConnected)return;
  open('Última série',row.closest('.exercicio-card').dataset.ex+' · '+numeroSerieSessao(row),btn('Corrigir valores',editLast),btn('Desfazer conclusão',()=>{dialog.close();if(row===_ultimaSerieConcluida)desfazerUltimaSerie()}))
 });
 controls.append(last);last.hidden=true;
 const oldPrepare=prepararAcoesDescanso;
 prepararAcoesDescanso=function(row){
  oldPrepare(row);haptic([18,45,24]);
  if(!document.body.classList.contains('quiet-motion')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)progress.animate([{opacity:.3},{opacity:1}],{duration:390})
 };
 const summaryModal=$('modalResumoSessao');
 new MutationObserver(()=>{if(summaryModal.classList.contains('open'))haptic([50,60,80])}).observe(summaryModal,{attributes:true,attributeFilter:['class']});
 const setError=$('oneHandSetError');
 new MutationObserver(()=>{if(setError.textContent)haptic([28,55,28,55,28])}).observe(setError,{childList:true});
 setInterval(()=>{
  if(document.hidden||!treinoAtivoTemplate||_currentTab!=='treinar')return;
  const s=_oneHandState;
  last.hidden=!_ultimaSerieConcluida?.isConnected||!_ultimaSerieConcluida.querySelector('.serie-check.checked');
  if(!s?.row){clock.textContent='';progress.replaceChildren();note.textContent='';signature='';return}
  const {card,row}=s,rows=all('.serie-row',card).filter(r=>r.dataset.skipped!=='1'),name=card.dataset.ex;
  const positions=rows.map(r=>r===row?'now':r.querySelector('.serie-check.checked')?'done':'wait');
  const config=get('machine:'+name,''),key=JSON.stringify([s.token,positions,config,s.action,s.rest>0]);
  if(key!==signature){
   signature=key;
   progress.replaceChildren(...positions.map(k=>make('i','',k)));
   progress.setAttribute('aria-label','Série '+(rows.indexOf(row)+1)+' de '+rows.length);
   const prev=s.rest>0?obterUltimaSessao(getHist().filter(e=>e.exercicio===name&&(e.machine17||'')===(window.machineName17?.(name)||'')&&tipoCargaRegistro(e)===capturarTipoCargaSerie(row).mode))?.[1]?.[rows.indexOf(row)]:null;
   note.textContent=[config,prev?'Última vez · '+textoCargaCurta(prev)+' × '+prev.reps:''].filter(Boolean).join(' · ');
   note.onclick=setup
  }
  const seconds=Math.max(0,Math.floor((Date.now()-Number(row.dataset.setStartedAt))/1000));
  const stamp=s.action==='complete'&&Number.isFinite(seconds)?' · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):'';
  if(clock.textContent!==stamp)clock.textContent=stamp
 },500);
 let delTimer,delLoop;
 document.addEventListener('pointerdown',e=>{
  const key=e.target.closest('#pulsePad [data-key="⌫"]');if(!key)return;
  delTimer=setTimeout(()=>{delLoop=setInterval(()=>{if(key.isConnected&&key.offsetWidth)key.click();else clearInterval(delLoop)},105)},450)
 });
 for(const ev of ['pointercancel','pointerup','visibilitychange'])document.addEventListener(ev,()=>{clearTimeout(delTimer);clearInterval(delLoop)});
 // A medida muda, a massa permanece.
 const unit=$('nutritionAddUnit');
 let savedGrams=0,selectedFood;
 const oldPreview=atualizarPreviaRegistroNutricao;
 atualizarPreviaRegistroNutricao=function(){
  const result=oldPreview.apply(this,arguments);
  selectedFood=alimentoSelecionadoMontagemNutricao()||getItensCatalogoPessoalNutricao().find(x=>x.id===_nutritionSelectedFoodId);
  savedGrams=selectedFood?quantidadeSelecionadaNutricao(selectedFood):0;
  return result
 };
 unit.addEventListener('change',()=>{
  if(!selectedFood||selectedFood.id!==_nutritionSelectedFoodId||!(savedGrams>0))return;
  const before=amount.value;amount.value='1';const factor=quantidadeSelecionadaNutricao(selectedFood);
  amount.value=factor>0?String(+(savedGrams/factor).toFixed(6)):before
 },true);
 function foodInfo(f){
  if(!f)return;
  const items=getRegistrosNutricao().filter(x=>x.foodId===f.id).sort((a,b)=>b.date.localeCompare(a.date));
  const grams=items.map(x=>+x.grams).filter(x=>x>0).sort((a,b)=>a-b);
  open(f.name,make('strong',f.sourceEdition||fonteAlimentoNutricao(f.source)||'Cadastro pessoal'),
   make('small',f.sourceId||f.brand||'Confira a referência na embalagem'),
   make('p',items.length?items.length+' registros · última vez '+items[0].date.split('-').reverse().join('/')+' · porção mediana '+fmt(grams[Math.floor(grams.length/2)])+' g':'Sem consumo registrado para este alimento.'),
   btn('Criar uma variante',()=>{
    dialog.close();
    const variant={...f,name:f.name+' (variante)',source:'manual',favorite:false,builtIn:false};
    for(const k of ['id','library','sourceId','sourceUrl','sourceEdition','barcode','aliases','checkedAt','reviewEquivalent'])delete variant[k];
    abrirModalAlimentoNutricao(null,variant)
   }))
 }
 const foodButton=btn('Fonte e histórico',()=>foodInfo(selectedFood));foodButton.hidden=true;amount.parentElement.parentElement.after(foodButton);
 const budget=make('small','','budget153');$('nutritionMealDraft').before(budget);
 const draftRender=renderizarMontagemRefeicaoNutricao;
 renderizarMontagemRefeicaoNutricao=function(){
  const out=draftRender.apply(this,arguments),draft=TreinoMealBuilder.data();budget.textContent='';foodButton.hidden=!TreinoMealBuilder.selected();
  if(!draft||draft.mode==='planned'||!draft.items.length)return out;
  const goal=getMetasNutricao(draft.date);if(!goal)return out;
  const totals=totaisNutricao(getRegistrosNutricao().filter(x=>x.date===draft.date).concat(draft.items.map(x=>calcularPorGramasNutricao(x.food,+x.grams||0))));
  budget.textContent='Restante · '+['kcal','protein','carbs','fat'].map((k,i)=>['','P ','C ','G '][i]+fmt(goal[k]-totals[k])+(i?'g':' kcal')).join(' · ');return out
 };
 const proteinDraw=tools.ontoggle;
 tools.ontoggle=()=>{
  proteinDraw();if(!tools.open)return;
  const items=getRegistrosNutricao().filter(x=>x.date===_nutritionDate),sum=totaisNutricao(items);
  if(!items.length){proteins.replaceChildren(make('p','Registre uma refeição para comparar calorias e proteínas.'));return}
  proteins.append(make('p','Calorias por refeição'));
  for(const m of NUTRITION_MEALS){
   const k=totaisNutricao(items.filter(x=>x.mealType===m.id)).kcal,bar=make('progress');bar.max=sum.kcal||1;bar.value=k;proteins.append(make('small',m.label+' · '+fmt(k)+' kcal'),bar)
  }
 };
 const voice=btn('Ditar',()=>{abrirRefeicaoPorTexto();if(!$('dictateMeal').hidden)$('dictateMeal').click()});
 if(isNativeAndroid())tools.append(voice);
 document.addEventListener('contextmenu',e=>{
  const row=e.target.closest('.nutrition-entry'),card=e.target.closest('.exercicio-card'),tile=e.target.closest('.weight-record');
  if(e.target.closest('input,textarea,select')||!row&&!card&&!tile)return;
  e.preventDefault();
  if(row){
   const item=getRegistrosNutricao().find(x=>x.id===row.dataset.entryId);if(!item)return;
   const f=getItensCatalogoPessoalNutricao().find(x=>x.id===item.foodId);
   open(item.name,btn('Editar',()=>{dialog.close();abrirEdicaoRegistroNutricao(item.id)}),btn('Mover',()=>{dialog.close();row.querySelector('.drag151')?.click()}));
   if(f)body.append(btn('Fonte e histórico',()=>foodInfo(f)))
  }else if(card)card.querySelector('.flow-ex-menu')?.click();else tile.querySelector('[data-weight-edit]')?.click()
 });

 function timeline(date=hoje()){
  const pick=dateInput(date),rows=[],notes=get('notes',{}),field=make('textarea');
  pick.onchange=()=>{if(pick.value)timeline(pick.value)};
  field.placeholder='Como foi o dia?';field.maxLength=600;field.value=notes[date]||'';
  const saveNote=btn('Guardar anotação',()=>{
   const updated=get('notes',{});if(field.value.trim())updated[date]=field.value.trim();else delete updated[date];
   put('notes',updated);saveNote.textContent='Anotação salva';haptic(20)
  });
  const add=(time,text,run)=>rows.push({time:time||'',text,run});
  for(const x of getRegistrosNutricao())if(x.date===date)add(x.time,x.name+' · '+fmt(x.grams)+' g',()=>{irParaAba('nutricao');selecionarDataNutricao(date);abrirEdicaoRegistroNutricao(x.id)});
  for(const x of getHist())if(x.data===date)add(x.hora||x.time,x.exercicio+' · '+textoCargaCurta(x)+' × '+x.reps,()=>abrirEditarRegistro(x.id));
  const weight=getPesosParaTendencia()[date];if(weight)add('',fmt(weight.kg)+' kg',()=>abrirRegistroPeso(date));
  const water=TreinoHydration.summary(date);
  if(water.totalMl)add('','Água · '+fmt(water.totalMl)+' mL',()=>{abrirAguaWidget();selecionarDataNutricao(date)});
  const activity=getAtividadeHealth();
  for(const s of activity.sessions||[])if(s.date===date)add(s.startMs?new Date(s.startMs).toTimeString().slice(0,5):'','Cardio · '+(TreinoActivityData.kinds[s.kind]||s.title||'Atividade'),()=>abrirCardioPassos());
  const list=make('div','','list153');
  rows.sort((a,b)=>String(b.time).localeCompare(String(a.time)));
  for(const x of rows)list.append(btn((x.time?String(x.time).slice(0,5)+' · ':'')+x.text,()=>{dialog.close();x.run()}));
  if(!rows.length)list.append(make('p','Sem registros nesta data.'),btn('Registrar refeição',()=>{dialog.close();irParaAba('nutricao');selecionarDataNutricao(date);abrirRegistroNutricao(refeicaoSugeridaNutricao())}));
  const status=make('small',activity.generatedAt?'Movimento atualizado em '+new Date(activity.generatedAt).toLocaleString('pt-BR'):'Movimento sem sincronização registrada');
  const compare=make('p');
  if(date===hoje()){
   const now=new Date().toTimeString().slice(0,5),items=getRegistrosNutricao();
   const past=[date,day(date,-1)].map(d=>items.filter(x=>x.date===d&&x.time&&x.time.slice(0,5)<=now));
   if(past.every(x=>x.length))compare.textContent='Até '+now+' · hoje e ontem · '+past.map(x=>fmt(totaisNutricao(x).kcal)+' kcal').join(' × ')
  }
  open('Registros do dia',pick,status,compare,list,field,saveNote)
 }
 function records(){
  const byEx=new Map();
  for(const r of getHist()){
   if(!setContaParaPR(r)||!(+r.reps>0)||!(+r.carga>0))continue;
   const name=r.exercicio,entry=byEx.get(name)||{weight:0,reps:0,volume:0};
   if(+r.carga>entry.weight){entry.weight=+r.carga;entry.date=r.data}
   entry.reps=Math.max(entry.reps,+r.reps);entry.volume=Math.max(entry.volume,volumeRegistro(r)||0);byEx.set(name,entry)
  }
  const list=make('div','','list153');
  for(const [name,r] of [...byEx].sort(([a],[b])=>a.localeCompare(b,'pt-BR'))){
   list.append(btn(name+' · '+fmt(r.weight)+' kg · '+r.date.split('-').reverse().join('/')+'\nMáx. '+r.reps+' reps · melhor volume por série '+fmt(r.volume)+' kg',()=>{dialog.close();abrirInsightsExercicio(name)}))
  }
  open('Recordes pessoais','Melhores marcas independentes em séries de trabalho com carga em kg.',byEx.size?list:make('p','Complete uma série com carga em kg e repetições para ver suas marcas.'))
 }
 window.timeline153=timeline;
 const looks=make('details','','tools151');looks.append(make('summary','Aparência por área'),btn('Preto AMOLED',()=>mudarTema('amoled')));
 for(const [id,label] of [['aba-treinar','Treino'],['aba-nutricao','Alimentação'],['sub-peso','Peso'],['sub-atividade','Movimento']]){
  const region=$(id)|| (label==='Movimento'?$('activityChart')?.closest('[id^=sub-]'):null);if(!region)continue;
  const row=make('label',label),color=textField(get('color'+id,'#83bafa'),'color');
  function apply(){const v=get('color'+id,'');if(/^#[0-9a-f]{6}$/i.test(v)){region.style.setProperty('--accent153',v);region.classList.add('accent153')}else region.classList.remove('accent153')}
  color.onchange=()=>{put('color'+id,color.value);apply()};apply();
  row.append(color,btn('Padrão',e=>{e.preventDefault();put('color'+id,'');apply()}));looks.append(row)
 }
 pref.before(looks);
 const timings=new Map();
 const diagnostic=btn('Desempenho local',()=>{
  let size=0;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);size+=new Blob([k,localStorage.getItem(k)]).size}
  const health=getAtividadeHealth();
  open('Desempenho',fmt(size/1048576)+' MB de registros e preferências',make('p',health.generatedAt?'Movimento · '+new Date(health.generatedAt).toLocaleString('pt-BR'):'Movimento sem leitura disponível'),make('small','Última abertura até o próximo quadro'),...[...timings].map(([name,ms])=>make('p',name+' · '+Math.round(ms)+' ms'+(ms>350?' · lenta':''))))
 });
 document.getElementById('diagnostic155').append(diagnostic);
 const titleNode=$('headerContextTitle');
 let frame;
 if(titleNode)window.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(()=>{titleNode.classList.toggle('reduced153',scrollY>55);frame=null})},{passive:true});
 window.visualViewport?.addEventListener('resize',()=>{
  const gap=Math.max(0,innerHeight-visualViewport.height-visualViewport.offsetTop);
  document.documentElement.style.setProperty('--ime161',(visualViewport.scale===1?gap:0)+'px');
  const field=document.activeElement;
  if(field?.matches('textarea,input,select')&&field.closest('.modal,dialog')&&!field.readOnly)requestAnimationFrame(()=>{if(field!==document.activeElement)return;
   const rect=field.getBoundingClientRect(),sheet=field.closest('.meal-sheet-body')?.getBoundingClientRect();
   const bottom=sheet?.bottom??(visualViewport.offsetTop+visualViewport.height-70);
   if(rect.bottom>bottom-8||rect.top<(sheet?.top??visualViewport.offsetTop)+8)field.scrollIntoView({block:'center',behavior:'instant'})})
 });
 const protectedButtons=new WeakMap();
 document.addEventListener('click',e=>{
  const b=e.target.closest('#nutritionAddSave,#oneHandMainAction,[onclick*="salvarPeso("]');
  if(!b)return;
  const key=b.textContent+(_oneHandState?.token||''),prev=protectedButtons.get(b);
  if(prev?.key===key&&performance.now()-prev.time<470){e.preventDefault();e.stopImmediatePropagation();return}
  protectedButtons.set(b,{key,time:performance.now()})
 },true);
 const pendingKey='pendingWeight';
 $('valorPeso').addEventListener('input',()=>put(pendingKey,{d:$('dataPeso').value,v:$('valorPeso').value,t:Date.now()}));
 const weightOpen=abrirRegistroPeso;
 abrirRegistroPeso=function(date=''){
  const result=weightOpen.apply(this,arguments),p=get(pendingKey,null);
  if(!date&&p?.d===$('dataPeso').value&&Date.now()-p.t<86400000&&!$('valorPeso').value)$('valorPeso').value=p.v;
  return result
 };
 const weightSave=salvarPeso;
 salvarPeso=function(){const result=weightSave.apply(this,arguments);if(!$('valorPeso').value||getPesosParaTendencia()[$('dataPeso').value]?.kg===Number($('valorPeso').value.replace(',','.')))put(pendingKey,null);return result};

const positions=new Map(),go=irParaAba;
irParaAba=function(id){
 const from=_currentTab;
 if(from!==id)positions.set(from,scrollY);
 const startTime=performance.now(),result=go.apply(this,arguments);
 if(!document.hidden)requestAnimationFrame(()=>timings.set(id,performance.now()-startTime));
 if(from!==id&&positions.has(id)&&!['progresso','treinar','config'].includes(id))scrollTo({top:positions.get(id),behavior:'instant'});
 return result
};
const idle=window.requestIdleCallback||((fn)=>setTimeout(fn,900));
idle(()=>{if(!document.hidden&&!treinoAtivoTemplate){getHist();getRegistrosNutricao()}});
})();
