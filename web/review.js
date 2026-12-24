(()=>{
'use strict';
const $=id=>document.getElementById(id),num=n=>n==null?'—':Number(n).toLocaleString('pt-BR',{maximumFractionDigits:1});
const voice=$('dictateMeal');
voice.hidden=!window.TreinoNativeBridge?.isNative?.();
voice.onclick=async()=>{
 const draft=TreinoMealBuilder.data(),field=$('mealTextInput');
 if(!draft||voice.disabled)return;
 if(_mealTextRows&&!confirm('Adicionar o ditado ao texto e refazer a prévia? Os ajustes da prévia atual serão redefinidos.'))return;
 voice.disabled=true;
 try{
  const result=await TreinoNativeBridge.dictateMeal();
  if(!result.text||draft!==TreinoMealBuilder.data()||!modoTextoRefeicao())return;
  const text=result.text.trim()
   .replace(/^(café da manhã|almoço|jantar|ceia|lanche)\s*[,.:\-]?\s*(?=\d)/i,'$1 - ')
   .replace(/(\d)\s+vírgula\s+(\d)/gi,'$1,$2')
   .replace(/([^\s,\-])\s+(?:e\s+)?(?=\d+(?:[.,]\d+)?\s*(?:g\b|kg\b|ml\b|gramas?\b|mililitros?\b|unidades?\b))/gi,'$1, ')
   .replace(/,\s*,/g,',');
  const next=[field.value.trim(),text.replace(/^,\s*/,'')].filter(Boolean).join('\n');
  if(next.length>=6000)return toast('O ditado não cabe neste rascunho. Divida em duas partes.','warn');
  field.value=next;alterarTextoRefeicao();prepararTextoRefeicao();
 }catch{toast('Ditado indisponível. Use o microfone do teclado.','info')}
 finally{voice.disabled=false}
};
let swipe=null,block=null;
document.addEventListener('pointerdown',e=>{
 const row=e.target.closest('.nutrition-entry[data-entry-id]');
 swipe=row?{row,x:e.clientX,y:e.clientY}:null;
});
document.addEventListener('pointercancel',()=>swipe=null);
document.addEventListener('pointerup',e=>{
 const s=swipe;swipe=null;
 if(!s||Math.abs(e.clientX-s.x)<52||Math.abs(e.clientY-s.y)>28||!s.row.isConnected)return;
 block=s.row;setTimeout(()=>{if(block===s.row)block=null},400);
 const prev=$('diaryActions');prev?.remove();if(prev?.dataset.id===s.row.dataset.entryId)return;
 const id=s.row.dataset.entryId,bar=document.createElement('div');
 bar.id='diaryActions';bar.dataset.id=id;
 bar.innerHTML=['Quantidade','Duplicar','Mover','Excluir'].map(label=>'<button type="button">'+label+'</button>').join('');
 s.row.after(bar);
 bar.onclick=ev=>{
  const i=[...bar.children].indexOf(ev.target);if(i<0)return;
  if(_uxInlineEntry&&uxQuantidadeAlterada())return toast('Salve a quantidade em edição primeiro.','info');
  const rows=getRegistrosNutricao(),entry=rows.find(x=>x.id===id);
  if(!entry||entry.date!==_nutritionDate)return;
  bar.remove();
  if(i===0)return s.row.querySelector('.ux-entry-main').click();
  if(i===1){
   if(!confirm('Duplicar '+entry.name+' nesta refeição?'))return;
   const now=Date.now();
   try{salvarRegistrosNutricaoLocal([...rows,{...entry,id:gerarId('food-entry'),createdAt:now,updatedAt:now}])}
   catch{return toast('Não foi possível duplicar.','error')}
   dadosNutricaoAlterados('Alimento duplicado');return;
  }
  abrirEdicaoRegistroNutricao(id);
  if(i===2)$('nutritionEntryMeal').focus();else excluirRegistroNutricao();
 };
});
document.addEventListener('click',e=>{if(block?.contains(e.target)&&e.isTrusted){e.stopImmediatePropagation();e.preventDefault();block=null}},true);
const avg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
const month=d=>d.slice(0,7),key=d=>d.toISOString().slice(0,10);
function aggregate(m,h,entries,activity,weights){
 const inside=r=>r&&month(r)===m&&r<=hoje();
 const rows=h.filter(r=>inside(r.data)),sessions=Object.values(agruparSessoes(rows));
 const food=entries.filter(e=>inside(e.date)),days=new Set(food.map(e=>e.date)).size,tot=totaisNutricao(food);
 const daily=activity.daily.filter(d=>inside(d.date)),steps=daily.filter(d=>d.steps!=null).map(d=>d.steps);
 const cardio=activity.sessions.filter(e=>inside(e.date)),known=cardio.length||daily.some(d=>d.cardioKnown);
 const times=sessions.map(a=>({sec:Math.max(...a.map(r=>Number(r.durationSec)||0)),count:a.length})).filter(t=>t.sec>0);
 const values=Object.keys(weights).filter(inside).sort().map(k=>Number(weights[k])).filter(v=>v>0);
 return [sessions.length,rows.length,avg(times.map(t=>t.sec/60)),avg(times.map(t=>t.count*3600/t.sec)),days,days?tot.kcal/days:null,days?tot.protein/days:null,avg(steps),known?cardio.length:null,known?cardio.reduce((n,e)=>n+e.minutes,0):null,avg(values),values.length>1?values.at(-1)-values[0]:null];
}
const labels=['Treinos','Séries','Min / treino','Séries / hora¹','Dias com refeições','Kcal / dia','Proteína g / dia','Passos / dia','Cardios','Min de cardio','Peso médio kg','Variação kg'];
function calendar(){
 const year=Number($('reviewA').value.slice(0,4)),metric=$('reviewMetric').value;
 if(!year)return;
 const data=new Map(),add=(d,n)=>{if(d&&d<=hoje()&&Number.isFinite(n))data.set(d,(data.get(d)||0)+n)};
 if(metric==='train')getHist().forEach(r=>add(r.data,1));
 if(metric==='food')getRegistrosNutricao().forEach(r=>add(r.date,r.kcal));
 if(metric==='weight')Object.entries(getPeso()).forEach(([d,v])=>add(d,Number(v)));
 if(metric==='steps')getAtividadeHealth().daily.forEach(d=>add(d.date,d.steps));
 if(metric==='cardio')getAtividadeHealth().sessions.forEach(r=>add(r.date,r.minutes));
 const start=new Date(Date.UTC(year,0,1)),dates=[];
 for(let d=new Date(start);d.getUTCFullYear()===year;d.setUTCDate(d.getUTCDate()+1))dates.push(key(d));
 const max=Math.max(1,...dates.map(d=>data.get(d)||0)),unit={train:'séries',food:'kcal',weight:'kg',steps:'passos',cardio:'min'}[metric];
 const description=d=>d.split('-').reverse().join('/')+' · '+(data.has(d)?num(data.get(d))+' '+unit:'sem registro');
 const host=$('reviewYear');
 host.innerHTML='<p>'+year+' · '+dates.filter(d=>data.has(d)).length+' dias com registro</p><div class="review-grid">'+'<i></i>'.repeat((start.getUTCDay()+6)%7)+dates.map(d=>'<button type="button" data-day="'+d+'" aria-label="'+description(d)+'" style="--intensity:'+(data.has(d)?.25+.75*data.get(d)/max:.05)+'" '+(d>hoje()?'disabled':'')+'></button>').join('')+'</div>';
 $('reviewDay').textContent='Toque em um dia para consultar. Quanto mais intenso, maior o valor.';
 function inspect(day){
  if(!day||day>hoje()||!dates.includes(day))return;
  const records=getHist().filter(r=>r.data===day),meals=getRegistrosNutricao().filter(e=>e.date===day),tot=totaisNutricao(meals);
  const movement=getAtividadeHealth(),steps=movement.daily.find(r=>r.date===day)?.steps;
  const cardio=movement.sessions.filter(r=>r.date===day),water=TreinoHydration.summary(day),weight=getPeso()[day];
  const lines=[
   ['Treino',records.length?new Set(records.map(getSessionKey)).size+' sessão(ões) · '+records.length+' séries':'—'],
   ['Alimentação',meals.length?num(tot.kcal)+' kcal · '+num(tot.protein)+' g proteína':'—'],
   ['Água',water.entries.length?num(water.totalMl)+' mL':'—'],
   ['Passos',num(steps)],['Cardio',cardio.length?num(cardio.reduce((s,r)=>s+r.minutes,0))+' min':'—'],
   ['Peso',weight?num(weight)+' kg':'—']
  ];
  const info=$('reviewDay');
  info.innerHTML='<span class="day-switch"><button aria-label="Dia anterior">‹</button><strong>'+day.split('-').reverse().join('/')+'</strong><button aria-label="Dia seguinte">›</button></span>'+lines.map(([label,value])=>'<span class="day-stat">'+label+'<b>'+esc(value)+'</b></span>').join('')+'<button class="btn btn-outline">Abrir diário deste dia</button>';
  const [prev,next,open]=info.querySelectorAll('button');
  prev.disabled=day===dates[0];next.disabled=day===hoje()||day===dates.at(-1);
  prev.onclick=()=>inspect(dataOffsetNutricao(day,-1));next.onclick=()=>inspect(dataOffsetNutricao(day,1));
  open.onclick=()=>{_nutritionDate=day;irParaAba('nutricao')};
  host.querySelector('.selected-day')?.classList.remove('selected-day');
  const cell=host.querySelector('[data-day="'+day+'"]');cell.classList.add('selected-day');
  cell.parentElement.scrollLeft=cell.offsetLeft-cell.parentElement.clientWidth/2;
 }
 host.onclick=e=>{if(e.target.dataset.day)inspect(e.target.dataset.day)};
 const grid=host.querySelector('.review-grid');grid.scrollLeft=grid.querySelector('[data-day="'+hoje()+'"]')?.offsetLeft-grid.clientWidth/2||grid.scrollWidth;
}
function compare(){
 const a=$('reviewA').value,b=$('reviewB').value;
 if(!a||!b){$('reviewStats').textContent='Escolha os dois meses.';return}
 const data=[getHist(),getRegistrosNutricao(),getAtividadeHealth(),getPeso()],x=aggregate(a,...data),y=aggregate(b,...data);
 const sessions=Object.values(agruparSessoes(data[0].filter(r=>month(r.data)===a&&r.data<=hoje())));
 const exercises=new Map();
 for(const rows of sessions)for(const ex of new Set(rows.map(r=>r.exercicio)))exercises.set(ex,(exercises.get(ex)||0)+1);
 const top=[...exercises].sort((a,b)=>b[1]-a[1])[0];
 const days=new Set(sessions.map(rows=>rows[0].data)).size;
 $('reviewHighlights').innerHTML='<b>'+days+(days===1?' dia':' dias')+' de treino · '+x[4]+(x[4]===1?' dia':' dias')+' de diário</b>'+(top?'<p>Mais frequente · '+esc(top[0])+' em '+top[1]+(top[1]===1?' treino':' treinos')+'</p>':'')+(x[8]?' <p>'+x[8]+' cardio(s) · '+num(x[9])+' min</p>':'');
 const short=m=>m.split('-').reverse().join('/');
 $('reviewStats').innerHTML='<div><b>Indicador</b><b>'+short(a)+'</b><b>'+short(b)+'</b></div>'+labels.map((l,i)=>'<div><span>'+l+'</span><b>'+num(x[i])+'</b><span>'+num(y[i])+'</span></div>').join('')+'<p>Mês atual até hoje. Médias só nos dias registrados. Variação entre a primeira e a última pesagem. ¹ Média por sessão com duração conhecida, incluindo descansos.</p>';
 window.monthInsights(a,b,...data);
 calendar();
}
function records(){
 const best=new Map();
 for(const r of getHist()){
  const load=Number(r.carga),mode=tipoCargaRegistro(r);
  if(r.data>hoje()||!r.exercicio||mode==='assistance'||!Number.isFinite(load)||load<0||!(r.reps>0)||!['workset','topset','backoff','amrap'].includes(normalizarSetType(r.setType)))continue;
  const id=JSON.stringify([r.exercicio,mode]),old=best.get(id);
  if(!old||load>Number(old.carga)||load===Number(old.carga)&&Number(r.reps)>Number(old.reps))best.set(id,r);
 }
 $('reviewRecords').innerHTML='<p>Maior carga por padrão de registro. Em empate, mais repetições. Confira se o aparelho é o mesmo.</p>'+([...best.values()].sort((a,b)=>a.exercicio.localeCompare(b.exercicio,'pt-BR')).map(r=>'<article><b>'+esc(r.exercicio)+'</b><br>'+esc(textoCargaRegistro(r))+' × '+Number(r.reps)+' · '+esc(r.data.split('-').reverse().join('/'))+'</article>').join('')||'Sem séries comparáveis.');
}
$('reviewRecords').parentElement.ontoggle=e=>{if(e.target.open)records()};
function stable(){
 const list=analisarEvolucaoContextual().filter(r=>r.status==='stable');
 $('reviewStable').innerHTML='<p>Séries comparáveis com desempenho estável. Verifique a técnica e o esforço antes de mudar a carga.</p>'+(list.map(r=>'<article><b>'+esc(r.ex)+'</b><br>'+esc(r.reason)+'</article>').join('')||'Nenhum caso com dados suficientes.');
}
$('reviewStable').parentElement.ontoggle=e=>{if(e.target.open)stable()};
const photos=$('reviewPhotos'),stage=$('photoStage'),urls={};
function updatePhotos(){
 stage.hidden=$('photoControls').hidden=!(urls.before&&urls.after);
 stage.style.setProperty('--split',$('divider').value+'%');
 $('afterImg').style.transform='translate('+$('photoX').value+'%,'+$('photoY').value+'%) scale('+Number($('zoomPhoto').value)/100+')';
}
function releasePhotos(){
 for(const side of ['before','after']){
  if(urls[side])URL.revokeObjectURL(urls[side]);
  delete urls[side];$(side+'Img').removeAttribute('src');$(side+'File').value='';
 }
 photos.querySelectorAll('input[type=range]').forEach(f=>f.value=f.defaultValue);updatePhotos();
}
for(const side of ['before','after']){
 const img=$(side+'Img');
 $(side+'File').onchange=e=>{
  const file=e.target.files[0];if(!file)return;
  if(urls[side])URL.revokeObjectURL(urls[side]);
  urls[side]=URL.createObjectURL(file);img.src=urls[side];updatePhotos();
 };
 img.onerror=()=>{releasePhotos();toast('Escolha uma imagem válida.','warn')};
}
photos.ontoggle=()=>{if(!photos.open)releasePhotos()};
$('photoControls').oninput=updatePhotos;
stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);move(e)};
stage.onpointermove=e=>{if(stage.hasPointerCapture(e.pointerId))move(e)};
function move(e){const rect=stage.getBoundingClientRect();$('divider').value=(e.clientX-rect.left)*100/rect.width;updatePhotos()}
new MutationObserver(()=>{if(!$('sub-review').classList.contains('active')||!$('aba-progresso').classList.contains('active'))photos.open=false}).observe($('aba-progresso'),{attributes:true,subtree:true,attributeFilter:['class']});
window.showReview=()=>{
 const now=hoje(),last=month(dataOffsetNutricao(month(now)+'-01',-1));
 for(const id of ['reviewA','reviewB']){const el=$(id);el.max=month(now);if(!el.value)el.value=id==='reviewA'?month(now):last;el.onchange=compare}
 $('reviewMetric').onchange=calendar;compare();
 if($('reviewRecords').parentElement.open)records();if($('reviewStable').parentElement.open)stable();
};
})();
(()=>{
const $=id=>document.getElementById(id),fmt=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:1}),mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const shapes=[
 [[0,'M50 45 Q36 39 26 49 L29 63 Q37 69 50 63Z'],[3,'M32 43 Q17 42 16 61 L25 58Z'],[6,'M22 61 Q14 65 14 83 L21 87 Q28 73 22 61'],[8,'M14 84 L21 88 L11 114 L5 111Z'],[13,'M49 66 L32 67 L36 98 L49 104Z'],[9,'M35 102 Q25 126 34 155 L44 155 L49 116Z'],[12,'M34 161 Q27 179 38 204 L43 204 L44 163Z']],
 [[2,'M50 29 L43 29 Q43 39 29 43 L50 64Z'],[5,'M32 44 Q15 43 16 62 L26 58Z'],[1,'M28 49 L49 67 L44 88 L33 80Z'],[7,'M21 60 Q13 67 14 85 L22 86 L26 68Z'],[8,'M14 87 L21 89 L11 114 L5 111Z'],[14,'M35 84 L49 92 L49 101 L34 99Z'],[11,'M34 101 Q26 112 32 122 Q42 129 49 120 L49 103Z'],[10,'M32 124 L48 127 L44 156 L34 156Z'],[12,'M34 161 Q24 180 38 204 L43 204 L44 163Z']],
];
function atlas(rows){
 const counts=WORKOUT_MUSCLES.map(()=>({direct:0,assist:0,ex:new Set()})),unmapped=new Set(),profiles=new Map();
 for(const row of rows){
  if(row.setType==='warmup')continue;
  let map=row.muscleSnapshot?mapaMuscularRegistro(row):profiles.get(row.exercicio);
  if(!map){map=mapaMuscularRegistro(row);profiles.set(row.exercicio,map)}
  if(!map.primary.length)unmapped.add(row.exercicio);
  for(const role of ['primary','secondary'])for(const name of new Set(map[role])){
   const c=counts[WORKOUT_MUSCLES.indexOf(name)];if(!c)continue;
   c[role==='primary'?'direct':'assist']++;c.ex.add(row.exercicio);
  }
 }
 const max=Math.max(1,...counts.map(c=>c.direct)),host=$('muscleAtlas');
 const figure=(parts,i)=>'<svg viewBox="0 0 100 222" aria-label="'+(i?'Costas':'Frente')+'"><g fill="currentColor" opacity=".12"><ellipse cx="50" cy="17" rx="11" ry="14"/><path d="M44 29H56L58 38 78 45 85 62 96 120 89 124 73 75 66 99 71 125 62 205 69 216H55L50 143 45 216H31L38 205 29 125 34 99 27 75 11 124 4 120 15 62 22 45 42 38Z"/></g>'+['','translate(100 0) scale(-1 1)'].map(transform=>'<g transform="'+transform+'">'+parts.concat([[4,'M17 46 Q10 50 13 65 L17 60 L23 44Z']]).map(([id,d])=>'<path data-muscle="'+id+'" fill="var(--primary)" fill-opacity="'+(counts[id].direct ? .3+.7*counts[id].direct/max : .09)+'" d="'+d+'"><title>'+esc(WORKOUT_MUSCLES[id])+'</title></path>').join('')+'</g>').join('')+'</svg>';
 host.innerHTML='<p>Séries principais no mês · quanto mais intenso, mais séries. Aquecimentos ficam de fora.</p><div id="atlasFigures">'+shapes.map(figure).join('')+'</div><select id="atlasChoice" aria-label="Grupo muscular">'+WORKOUT_MUSCLES.map((m,i)=>'<option value="'+i+'">'+esc(m)+' · '+counts[i].direct+'</option>').join('')+'</select><article id="atlasInfo"></article>'+(unmapped.size?'<details><summary>Sem músculo principal · '+unmapped.size+'</summary>'+[...unmapped].map(ex=>'<button class="btn btn-ghost">'+esc(ex)+'</button>').join('')+'</details>':'');
 host.querySelectorAll('details button').forEach(btn=>btn.onclick=()=>abrirPerfilExercicio(btn.textContent,true));
 function select(i){
  const c=counts[i];$('atlasChoice').value=i;
  for(const el of host.querySelectorAll('[data-muscle]'))el.classList.toggle('picked',Number(el.dataset.muscle)===i);
  $('atlasInfo').innerHTML='<b>'+c.direct+' principais · '+c.assist+' secundárias</b><br>'+esc([...c.ex].join(' · ')||'Sem séries associadas')+'<p>Registros antigos sem classificação salva usam o perfil atual.</p>';
 }
 $('atlasChoice').onchange=e=>select(Number(e.target.value));
 $('atlasFigures').onclick=e=>{if(e.target.dataset.muscle)select(Number(e.target.dataset.muscle))};
 select(Math.max(0,counts.findIndex(c=>c.direct===max)));
}
function energy(month,entries,weights){
 const days=datasMesEstadoNutricao(month).filter(d=>d<hoje()),marks=getEstadoDiasNutricao(),byDay=new Map();
 for(const e of entries){if(!byDay.has(e.date))byDay.set(e.date,[]);byDay.get(e.date).push(e)}
 const kcal=[],points=[];
 days.forEach((d,i)=>{
  const rows=byDay.get(d)||[],v=totaisNutricao(rows).kcal;
  if(v>0&&estadoDiaNutricao(d,rows,marks).state==='complete')kcal.push(v);
  if(Number(weights[d])>0)points.push([i,Number(weights[d])]);
 });
 const first=points.filter(p=>p[0]<7),last=points.filter(p=>p[0]>=days.length-7);
 let html='<p>'+kcal.length+' de '+days.length+' dias encerrados com alimentação concluída · '+points.length+' pesagens.</p>';
 if(days.length>=21&&kcal.length>=days.length*.85&&first.length>=3&&last.length>=3){
  const start=mean(first.map(p=>p[1])),diff=mean(last.map(p=>p[1]))-start;
  html+='<p>Diferença entre médias das semanas inicial e final · '+fmt(diff)+' kg</p>';
  if(Math.abs(diff)/start<=.005){
   const avg=mean(kcal),sorted=kcal.slice().sort((a,b)=>a-b);
   html+='<strong>≈ '+fmt(Math.round(avg/10)*10)+' kcal/dia de manutenção</strong><p>Metade central das ingestões registradas entre '+fmt(sorted[Math.floor(kcal.length*.25)])+' e '+fmt(sorted[Math.floor(kcal.length*.75)])+' kcal. Essa variação descreve o consumo.</p>';
  }else html+='<p>Peso em mudança. A ingestão média de '+fmt(mean(kcal))+' kcal/dia não permite estimar a manutenção por este método.</p>';
 }else html+='<p>Dados insuficientes para estimar a manutenção.</p>';
 $('dailyEnergy').innerHTML=html+'<p>Critérios do app · 21 dias passados no mês, 85% concluídos e 3 pesagens em cada semana de ponta. Se as médias variarem até 0,5%, usamos o consumo médio como aproximação. Omissões e retenção de líquidos podem distorcer o valor. Suas metas permanecem manuais.</p>';
}
window.monthInsights=(a,b,h,entries,activity,weights)=>{
 const inMonth=(d,m)=>d?.slice(0,7)===m&&d<=hoje(),rows=h.filter(r=>inMonth(r.data,a));
 const sessions=m=>Object.values(agruparSessoes(h.filter(r=>inMonth(r.data,m))));
 const now=sessions(a),before=sessions(b),minutes=group=>Math.max(0,...group.map(r=>Number(r.durationSec)||0))/60;
 const total=now.reduce((s,g)=>s+minutes(g),0),diff=now.length-before.length;
 const cardios=activity.sessions.filter(s=>inMonth(s.date,a)),days=new Set(rows.map(r=>r.data));
 let streak=0,run=0;
 const dates=datasMesEstadoNutricao(a).filter(d=>d<=hoje());
 for(const d of dates){run=days.has(d)?run+1:0;streak=Math.max(streak,run)}
 $('monthStory').innerHTML='<div class="storyStats">'+[[now.length,'treinos'],[total?Math.round(total):'—','min registrados'],[streak,'dias seguidos']].map(([v,l])=>'<div><strong>'+v+'</strong>'+l+'</div>').join('')+'</div><p>'+(diff>0?'+':'')+diff+' treino(s) em relação a '+b.split('-').reverse().join('/')+' · maior sequência dentro do mês.</p><div class="storyBars">'+dates.map(d=>'<i title="'+d+'" class="'+(days.has(d)?'trained':cardios.some(s=>s.date===d)?'moved':'')+'"></i>').join('')+'</div><p>Um traço por dia · azul para musculação e verde para cardio sem musculação.</p>';
 const rates=groups=>groups.filter(g=>minutes(g)>0).map(g=>({id:g[0].templateId,name:g[0].templateNome||'Treino',date:g[0].data,minutes:minutes(g),sets:g.filter(r=>r.setType!=='warmup').length}));
 const prev=rates(before);
 $('sessionRates').innerHTML='<p>Séries sem aquecimento por hora, incluindo descansos. Comparação com a média das sessões do mesmo modelo no outro mês. Maior ritmo não indica melhor execução.</p>'+(rates(now).sort((x,y)=>y.date.localeCompare(x.date)).map(s=>{
 const base=prev.filter(p=>s.id&&s.id===p.id),rate=60*s.sets/s.minutes;
 return '<article><b>'+esc(s.name)+' · '+esc(s.date.slice(8))+'/'+esc(a.slice(5))+'</b><br>'+s.sets+' séries em '+fmt(s.minutes)+' min · '+fmt(rate)+'/h<br>'+(base.length?'Referência · '+fmt(mean(base.map(p=>60*p.sets/p.minutes)))+'/h':'Sem modelo comparável')+'</article>';
 }).join('')||'Sem sessões com duração registrada.');
 atlas(rows);energy(a,entries,weights);
};
})();
