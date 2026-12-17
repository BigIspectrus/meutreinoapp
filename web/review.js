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
  const text=result.text.trim().replace(/\s+(?:e\s+)?(?=\d+(?:[.,]\d+)?\s*(?:g\b|kg\b|ml\b|gramas?\b|mililitros?\b|unidades?\b))/gi,', ').replace(/,\s*,/g,',');
  const next=[field.value.trim(),text.replace(/^,\s*/,'')].filter(Boolean).join('\n');
  if(next.length>=6000)return toast('O ditado não cabe neste rascunho. Divida em duas partes.','warn');
  field.value=next;alterarTextoRefeicao();$('mealTextStatus').textContent='Confira o ditado e as quantidades antes de ver a prévia.';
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
 host.onclick=e=>{const day=e.target.dataset.day;if(day)$('reviewDay').textContent=description(day)};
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
