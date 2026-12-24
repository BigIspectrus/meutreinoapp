/* Retomar edições locais. Nunca salvar uma edição em nome da pessoa. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),key='editor204',get=()=>{try{return JSON.parse(localStorage.getItem(key)||'{}')}catch{return {}}};
const value=id=>$(id)?.value||'';
const editors={
 modalHomeLayout:['Painel inicial',()=>'',()=>abrirPersonalizacaoInicio()],
 modalFoodLabel:['Tabela nutricional',()=>'',()=>abrirLeitorRotulo()],
 modalConsumeNutritionPlan:['Consumo planejado',()=>_nutritionPlanToConsume,id=>abrirConfirmacaoConsumoPlano(id)],
 modalMeta:['Meta de carga',()=>value('editMetaId'),id=>abrirModalMeta(id||null)],
 modalEditarRegistro:['Editar série',()=>value('editRegId'),id=>abrirEditarRegistro(id)],
 modalNutritionFood:['Alimento',()=>value('nutritionFoodId'),(id,d)=>abrirModalAlimentoNutricao(id||null,d.source)],
 modalNutritionEntry:['Editar alimento do diário',()=>value('nutritionEntryId'),id=>abrirEdicaoRegistroNutricao(id)],
 modalNutritionRecipe:['Receita',()=>value('nutritionRecipeId'),id=>abrirReceitaNutricao(id||null)],
 modalNutritionGoals:['Metas de alimentação',()=>'',()=>abrirMetasNutricao()],
 modalMovementGoals:['Metas de movimento',()=>'',()=>abrirMetasMovimento()],
 modalMuscleGoals:['Metas de séries',()=>'',()=>abrirMetasSeriesMusculares()],
 modalExerciseProfile:['Aparelho',()=>_exerciseEditingName,ex=>abrirPerfilExercicio(ex)],
 modalNutritionSaveMeal:['Refeição pronta',()=>value('nutritionSaveMealType'),id=>abrirSalvarRefeicaoProntaNutricao(id)],
 modalNutritionMealEditor:['Editar refeição',()=>JSON.stringify([nutritionMealEdit?.kind,nutritionMealEdit?.reference]),id=>startNutritionMealEditor(...JSON.parse(id))],
 modalAddSessaoEx:['Exercício da sessão',()=>window._treinoSessionId||'',()=>abrirAddExSessao()]
};
const controls=m=>[...m.querySelectorAll('input,textarea,select')].filter(e=>!['password','file','hidden','submit','button'].includes(e.type)&&!e.readOnly&&!e.id.startsWith("retro")&&!/token|secret|password|apiKey|pairing/i.test(e.id));
const fieldKey=(e,i)=>e.id||e.name+'@'+i;
function values(m){
 return Object.fromEntries(controls(m).map((e,i)=>[fieldKey(e,i),/radio|checkbox/.test(e.type)?e.checked:e.value]))
}
function extra(id){
 switch(id){
  case 'modalHomeLayout':return {layout:_homeLayoutDraft};
  case 'modalFoodLabel':return {text:_foodLabelRaw};
  case 'modalNutritionFood':return {source:_nutritionFoodImportDraft,measures:_nutritionMeasureDraft};
  case 'modalNutritionRecipe':return {items:_nutritionRecipeItems};
  case 'modalExerciseProfile':return {favorites:_exerciseFavoriteDraft};
  case 'modalNutritionMealEditor':return {rows:nutritionMealEdit?.rows,originals:nutritionMealEdit?.originals};
  case 'modalAddSessaoEx':return {target:_addSessaoTargetEx};
  default:return {}
 }
}
let paused=false;
const owned=new Set();
const iconLabels={'×':'Fechar','✕':'Fechar','✖':'Fechar','‹':'Anterior','›':'Próximo','↑':'Mover para cima','↓':'Mover para baixo','+':'Aumentar','−':'Diminuir','…':'Mais opções'};
function caption(m){
 for(const b of m.querySelectorAll('button:not([aria-label]):not([aria-labelledby])')){
  const name=iconLabels[b.textContent.trim()];
  if(name&&b.title)b.setAttribute('aria-label',b.title);
  else if(name&&b.matches('.modal-close,[onclick*="fecharModal"]'))b.setAttribute('aria-label','Fechar');
  else if(name&&['↑','↓','…'].includes(b.textContent.trim()))b.setAttribute('aria-label',name)
 }
 for(const input of controls(m)){
  const label=input.previousElementSibling;
  if(!input.labels?.length&&!input.hasAttribute('aria-label')&&label?.tagName==='LABEL'&&!label.htmlFor&&input.id)label.htmlFor=input.id
 }
}

function store(d){
 try{if(Object.keys(d).length)localStorage.setItem(key,JSON.stringify(d));else localStorage.removeItem(key)}
 catch{toast('Sem espaço para o rascunho desta edição.','warn')}
}
function discard(id){const d=get();delete d[id];store(d);owned.delete(id)}
function record(m){
 const id=m?.id;if(paused||!editors[id]||!m.classList.contains('open'))return;
 const saved=get(),ref=editors[id][1]();
 if(saved[id]&&!owned.has(id)&&saved[id].ref!==ref)return;
 saved[id]={ref,fields:values(m),...extra(id),date:_nutritionDate,time:Date.now()};
 store(saved);owned.add(id)
}
function resume(id){
 const d=get()[id],m=$(id);if(!d||!m||!editors[id])return;
 if(id==='modalAddSessaoEx'&&(!d.ref||d.ref!==window._treinoSessionId||d.target!==(_addSessaoTargetEx||'')))return toast('Retome a sessão e o mesmo exercício primeiro.','info');
 paused=true;
 try{
  if(!m.classList.contains('open')){
   if(id.startsWith('modalNutrition')&&d.date){irParaAba('nutricao');selecionarDataNutricao(d.date)}
   editors[id][2](d.ref,d)
  }
  if(!m.classList.contains('open')||editors[id][1]()!==d.ref)return toast('O registro original não está disponível.','warn');
  if(id==='modalNutritionMealEditor'&&d.rows){
   const ids=rows=>JSON.stringify(rows?.map(x=>[x.id,x.foodId,x.grams,x.updatedAt]));
   if(ids(d.originals)!==ids(nutritionMealEdit.originals))return toast('A refeição mudou. Revise os dados atuais.','warn');
   nutritionMealEdit.rows=d.rows;renderNutritionMealEditor()
  }
  if(id==='modalHomeLayout'&&d.layout){_homeLayoutDraft=normalizarPainelInicio(d.layout);renderizarEditorPainel()}
  if(id==='modalFoodLabel')_foodLabelRaw=d.text||'';
  if(id==='modalNutritionRecipe'){_nutritionRecipeItems=d.items||[];renderizarItensReceitaNutricao()}
  if(id==='modalNutritionFood'){_nutritionMeasureDraft=d.measures||[];renderizarMedidasAlimentoNutricao()}
  if(id==='modalExerciseProfile'){_exerciseFavoriteDraft=d.favorites||[];renderizarFavoritosPerfil()}
  controls(m).forEach((e,i)=>{
   const k=fieldKey(e,i);if(!Object.hasOwn(d.fields,k))return;
   const v=d.fields[k];
   if(e.type==='checkbox'||e.type==='radio')e.checked=!!v;
   else if(e.tagName!=='SELECT'||[...e.options].some(o=>o.value===v))e.value=v
  });
  if(id==='modalFoodLabel')atualizarBaseRotulo();
  if(id==='modalNutritionMealEditor')renderNutritionMealEditorTotals();
  owned.add(id);toast('Edição retomada. Confira os valores antes de salvar.','info')
 }finally{paused=false}
}
function offer(){
 $('draft204')?.remove();if(document.querySelector('dialog[open],.modal-overlay.open'))return;
 const list=get();
 for(const [k,d] of Object.entries(list))if(!editors[k]||!d?.time||Date.now()-d.time>=7*864e5||k==='modalAddSessaoEx'&&getRascunhoValido()?.sessionId!==d.ref)delete list[k];
 store(list);
 const id=Object.keys(list).filter(k=>editors[k]&&Date.now()-list[k].time<7*864e5).sort((a,b)=>list[b].time-list[a].time)[0];
 if(!id)return;
 const bar=document.createElement('div');bar.id='draft204';bar.setAttribute('role','region');bar.setAttribute('aria-label','Edição pendente');
 for(const [label,run] of [['Retomar · '+editors[id][0],()=>{resume(id);if(owned.has(id))bar.remove()}],['Descartar',()=>{discard(id);offer()}]]){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=run;bar.append(b)
 }
 document.body.prepend(bar)
}
for(const event of ['input','change'])document.addEventListener(event,e=>record(e.target.closest?.('.modal-overlay')),true);
document.addEventListener('click',e=>{
 const m=e.target.closest?.('.modal-overlay');
 if(m&&editors[m.id]&&e.target.closest('button,.context-chip'))queueMicrotask(()=>record(m))
},true);
for(const m of document.querySelectorAll('.modal-overlay')){
 let was=m.classList.contains('open'),trigger;
 new MutationObserver(()=>{
  const open=m.classList.contains('open');if(open===was)return;was=open;
  if(open){
   trigger=document.activeElement;caption(m);
   if(!m.hasAttribute('role'))m.setAttribute('role','dialog');
   const title=m.querySelector('.modal-title,h2,h3');
   if(title&&!m.hasAttribute('aria-label')){title.id||=m.id+'-title';m.setAttribute('aria-labelledby',title.id)}
   if(editors[m.id]&&!owned.has(m.id)&&get()[m.id]?.ref===editors[m.id][1]())resume(m.id);
   $('draft204')?.remove()
  }else{
   if(owned.has(m.id))discard(m.id);
   if(trigger?.isConnected&&trigger!==document.body&&!document.querySelector('dialog[open],.modal-overlay.open'))trigger.focus({preventScroll:true});
   if(localStorage.getItem(key))offer()
  }
 }).observe(m,{attributes:true,attributeFilter:['class']})
}
window.addEventListener('load',()=>setTimeout(offer,800));
function persistVisible(){
 const m=uxTopModal();
 if(m&&editors[m.id]&&(owned.has(m.id)||m.id==='modalFoodLabel'&&value('foodLabelText')))record(m)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)persistVisible()});
window.addEventListener('pagehide',persistVisible);
document.addEventListener('keydown',e=>{
 if(e.key!=='Tab'||document.querySelector('dialog[open]'))return;
 const top=uxTopModal();if(!top)return;
 const list=[...top.querySelectorAll('button,a[href],input,textarea,select,summary,[tabindex="0"]')].filter(x=>!x.disabled&&x.tabIndex>=0&&x.getClientRects().length);
 if(!list.length)return;
 const i=list.indexOf(document.activeElement);
 if(i<0||e.shiftKey&&i===0||!e.shiftKey&&i===list.length-1){e.preventDefault();list[e.shiftKey?list.length-1:0].focus()}
});
})();