/* Navegação da v15. Reutiliza as mesmas telas, dados e rotas de widgets. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),q=(s,el=document)=>el.querySelector(s),all=(s,el=document)=>[...el.querySelectorAll(s)];
const el=(tag,cls='',txt='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=txt;return n};
function button(label,fn,cls='v-row'){
 const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;
}
function switcher(host,names,change){
 const nav=el('div','v-tabs');
 function select(i){
  [...nav.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
  change(i);
 }
 names.forEach((name,i)=>nav.append(button(name,()=>select(i),'')));
 host.prepend(nav);select(0);return select;
}
function grid(items){
 const g=el('div','v-grid');
 for(const [title,value,fn,color] of items){
  const b=button('',fn,'v-tile');b.style.setProperty('--tile',color||'var(--primary)');
  const glyph={'Peso':'trend','Último peso':'trend','Treino':'train','Musculação':'train','Água':'drop','Sono':'moon','Sono e recuperação':'moon','Passos':'walk','Cardio':'activity','Alimentação':'food'};
  const caption=el('span');
  caption.innerHTML=iconeUI(glyph[title]||'trend');caption.append(title);
  b.append(caption,el('strong','',value));g.append(b);
 }
 return g;
}
function overview(id){
 if(_currentTab==='progresso')ativarSubTab(id);
 else{_currentSubTab=id;irParaAba('progresso')}
 scrollTo(0,0);
}
const nutrition=$('aba-nutricao'),train=$('aba-treinar'),more=$('aba-config'),progress=$('aba-progresso');
const label=(sel,t)=>{const n=q(sel);if(n)n.lastChild.textContent=t};
label('[data-tab="historico"]','Evolução');label('[data-tab="treinar"]','Treino');label('[data-tab="config"]','Ajustes');
HEADER_CONTEXTS.progresso=['Evolução','Indicadores e histórico'];
HEADER_CONTEXTS.treinar[0]='Treino';
HEADER_CONTEXTS.config=['Ajustes',''];
const hub=el('section','sub-content');hub.id='sub-central';progress.prepend(hub);
const overviewLink=()=>button('‹  Central de evolução',()=>overview('central'),'v-return');
for(const node of all('#aba-progresso>.sub-content:not(#sub-central),#aba-historico'))node.prepend(overviewLink());
let period=30;
function displayStats(){
 const today=hoje(),start=dataOffsetNutricao(today,1-period),range=d=>d>=start&&d<=today;
 const weights=Object.entries(getPesosParaTendencia()).filter(([d])=>range(d)).sort(([a],[b])=>a.localeCompare(b));
 const hist=getHist().filter(r=>range(r.data)),food=getRegistrosNutricao().filter(e=>range(e.date));
 const days=new Set(food.map(e=>e.date)).size;
 const health=getAtividadeHealth();
 const nights=(parseJSONSeguro(localStorage.getItem('healthRecoveryCacheV12')||'{}',{})?.daily||[]).filter(d=>range(d.date)&&d.sleepMinutes>0);
 const fmt=v=>v.toLocaleString('pt-BR',{maximumFractionDigits:1});
 const kg=weights.at(-1)?.[1]?.kg;
 const sessions=contarSessoes(hist);
 const daily=(health.daily||[]).filter(d=>range(d.date)&&Number.isFinite(d.steps)&&d.stepsKnown!==false);
 const average=(rows,key)=>rows.reduce((a,d)=>a+d[key],0)/rows.length;
 const cardio=(health.sessions||[]).filter(s=>range(s.date));
 hub.replaceChildren();
 const toolbar=el('div','v-tabs');
 for(const n of [7,30,90]){const b=button(n+' dias',()=>{period=n;window.statsDays16=n;displayStats()},'');b.setAttribute('aria-pressed',String(n===period));toolbar.append(b)}
 const top=el('div','section-actions155');
 top.append(button('Histórico de treinos',()=>irParaAba('historico')),button('Desempenho e relatório',()=>window.openPerformance154()));
 const tiles=grid([
  ['Peso',kg?fmt(kg)+' kg':'Ver pesagens',()=>overview('peso'),'#ba99ff'],
  ['Musculação',sessions+(sessions===1?' sessão':' sessões'),()=>overview('evolucao')],
  ['Cardio',cardio.length?cardio.length+' sessões':'Modalidades',()=>overview('atividade'),'#ffad76'],
  ['Passos',daily.length?fmt(Math.round(average(daily,'steps')))+' / dia':'Ver passos',()=>openSteps(),'#52c9c5'],
  ['Sono e recuperação',nights.length?fmt(average(nights,'sleepMinutes')/60)+' h / noite':'Ver recuperação',()=>overview('recovery'),'#c39fff'],
  ['Alimentação',days?fmt(Math.round(totaisNutricao(food).kcal/days))+' kcal / dia':'Ver análises',()=>{irParaAba('nutricao');foodPage(3)},'#53cea1']
 ]);
 const categories=el('div','categories16');
 const items=[...tiles.children];
 for(const [name,...nodes] of [['Corpo',items[0]],['Desempenho',items[1]],['Saúde',...items.slice(2,5)],['Nutrição',items[5]]]){
  const section=el('section');section.append(el('h3','label155',name),...nodes);categories.append(section);
 }
 const feature=(title,id)=>button(title,()=>window.features18[id](),'action18');
 const groups18=categories.children;
 groups18[0].append(feature('Peso, desempenho, fotos e medidas','body'));
 groups18[1].append(feature('Recuperação e rendimento','recovery'),feature('Desempenho por exercício','coach19'));
 groups18[2].append(feature('Modalidades e percursos','cardio'));
 const exportBtn=button('Exportar',()=>window.openPerformance154('export'),'export16');
 const header=el('div','head16');header.append(el('strong','','Resumo do período'),exportBtn);
 const reports197=el('div','extras18');
 reports197.append(feature('Resumo semanal','week197'),feature('Resumo mensal','report202'),feature('Comparar períodos','reports'));
 hub.append(header,toolbar,reports197,categories,top);
 const more=el('details','section155');
 more.append(el('summary','','Ferramentas de treino'));
 for(const [id,name] of Object.entries({metas:'Metas de carga e previsões',streak:'Frequência e recordes',rm:'Aquecimento e calculadora de 1RM'}))more.append(button(name,()=>overview(id)));
 hub.append(button('Balanço mensal',()=>overview('review')),button('Calendário e agenda',()=>overview('agenda')),more);
}
const sub=ativarSubTab;
ativarSubTab=function(id){
 sub(id);
 if(id==='central')displayStats();
 if(id==='recovery')window.drawRecovery15?.();
 const title={evolucao:'Musculação',review:'Balanço',recovery:'Recuperação',agenda:'Agenda',streak:'Frequência',metas:'Metas',rm:'Calculadoras'}[id];
 if(title&&_currentTab==='progresso')$('headerContextTitle').textContent=title;
 if(id==='peso')weightPage(0);
 if(id==='atividade')movementPage(0);
};
const weight=$('sub-peso'),chart=q('.weight-evolution-card',weight),history=el('section','card');
history.append($('weightPageHistory'),$('weightShowMore'));weight.append(history);
const weightPage=switcher(weight,['Tendência','Simular','Histórico'],i=>{
 [chart,$('weightPageProjection'),history].forEach((n,k)=>n.hidden=i!==k);
 if(i===1&&$('weightProjection'))TreinoWeightProjection.render();
 if(i===0&&_currentTab==='progresso'&&_currentSubTab==='peso')requestAnimationFrame(()=>window.Chart?.getChart?.('weightEvolutionChart')?.resize());
});
q('.weight-summary-card',weight).after(q('.v-tabs',weight));
irParaSimulacaoPeso=()=>{if(_currentTab!=='progresso'||_currentSubTab!=='peso')abrirTelaPeso();weightPage(1);$('weightPageProjection').scrollIntoView({block:'nearest'})};
const movement=$('sub-atividade'),steps=$('activityStepsTitle').closest('section'),moveCards=all(':scope>section',movement);
const movementPage=switcher(movement,['Cardio','Passos'],i=>{
 moveCards.forEach(n=>{if(n!==moveCards[0]&&n!==$('activityMovementGoals')&&n!==moveCards.at(-1))n.classList.toggle('v-off',i===1?n!==steps:n===steps)});
 q('h2',moveCards[0]).textContent=i===1?'Passos por dia':'Cardio do período';
 $('activityOverviewStats').classList.toggle('v-off',i===1);
 q('.cardio-jump',movement)?.classList.add('v-off');
 if(i===1)window.Chart?.getChart?.('activityStepsChart')?.resize();
});
function openSteps(){overview('atividade');movementPage(1)}
for(const n of [weight,movement])n.prepend(q('.v-return',n));
const settingsCards=all('[data-settings-group]',more);
const [models,equipment]=settingsCards.filter(n=>n.dataset.settingsGroup==='treinos');
for(const n of [models,equipment]){n.removeAttribute('data-settings-group');n.classList.remove('settings-active');train.append(n)}
const exerciseList=el('div','v-grid');equipment.append(exerciseList);
// O início do treino tem prioridade sobre os avisos e utilitários.
const utility=el('div','utilities155');
const timer=$('timerCardMobile'),toggle=$('maisOpcoesBtn'),extra=$('maisOpcoesContent');
toggle.firstChild.textContent='Registro manual e utilitários ';
toggle.setAttribute('role','button');toggle.tabIndex=0;
toggle.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle.click()}};
extra.append(timer,$('notifBanner'));utility.append(toggle,extra);
train.insertBefore(utility,models);
const trainExtras=el('div','extras18');
trainExtras.append(button('Treino curto',()=>window.features18.shortSession(),'action18'),button('Ciclos e aparelhos',()=>window.features18.training(),'action18'));
train.prepend(trainExtras);
const controls=[...train.children].filter(n=>n!==$('treinoAtivoCard')&&n!==models&&n!==equipment);
const trainPage=switcher(train,['Fichas','Editar fichas','Exercícios'],i=>{
 controls.forEach(n=>n.classList.toggle('v-off',i!==0));
 models.classList.toggle('v-off',i!==1);equipment.classList.toggle('v-off',i!==2);
 if(i===1)renderizarListaTreinosSalvos();
 if(i===2){
  exerciseList.replaceChildren();
  for(const [group,list] of Object.entries(obterExerciciosSalvos())){
   const box=el('details','v-group');box.append(el('summary','',group));
   for(const name of list)box.append(button(name,()=>abrirPerfilExercicio(name)));
   exerciseList.append(box);
  }
 }
});
q('.v-tabs',train).children[1].hidden=true;
window.routineMenu16=t=>{
 const menu=el('dialog','panel152 routineMenu16');
 const choose=(title,fn)=>button(title,()=>{menu.close();fn()});
 menu.append(el('strong','',t.nome),choose('Editar ficha',()=>abrirModalTreino(t.id)),
 choose('Duplicar ficha',()=>duplicarTreino(t.id)),
 choose('Excluir ficha',()=>confirmarAcao('Excluir ficha?',t.nome+' · O histórico será mantido.',()=>apagarTreino(t.id))),
 choose('Fechar',()=>{}));
 menu.onclose=()=>menu.remove();document.body.append(menu);menu.showModal();
};
const preferences=settingsCards.find(n=>n.querySelector('#selRestNotificationSound'));
if(preferences){
 const theme=preferences.querySelector('.config-item');
 if(theme?.textContent.includes('Tema'))settingsCards.find(n=>n.dataset.settingsGroup==='perfil')?.append(theme);
 preferences.dataset.settingsGroup='alerts';
 q('.card-title',preferences).textContent='Descanso, som e notificações';
}
const erase=q('button[onclick*="Apagar todos os dados"]',more);
if(erase){
 const danger=el('details','section155');erase.before(danger);
 danger.append(el('summary','','Excluir dados do aparelho'),erase);
}
const groups={perfil:'Meu perfil e tema',treinos:'Controles de treino',health:'Health Connect e relógio',dados:'Relatórios e backup',app:'Sobre o aplicativo'};
const settingsNav=el('section','v-settings');
q(':scope>.section-heading',more)?.classList.add('v-off');
q('.settings-hub',more).after(settingsNav);
let settingsPosition=0;
const oldCategory=abrirCategoriaConfig;
abrirCategoriaConfig=function(group){
 if(!settingsNav.hidden)settingsPosition=scrollY;
 if(group==='alerts'){
  all('[data-settings-group]',more).forEach(n=>n.classList.toggle('settings-active',n===preferences));
 }else oldCategory(group);
 settingsNav.hidden=true;settingsBack.hidden=false;
 $('runtimeStorageNote').classList.toggle('v-off',group!=='dados');scrollTo(0,0);
};
function showSettings(){
 settingsNav.hidden=false;settingsBack.hidden=true;
 $('runtimeStorageNote').classList.add('v-off');all('[data-settings-group]',more).forEach(n=>n.classList.remove('settings-active'));
}
function returnToSettings(){
 showSettings();requestAnimationFrame(()=>{if(_currentTab==='config'&&!settingsNav.hidden)scrollTo({top:settingsPosition,behavior:'instant'})});
}
const settingsBack=button('‹  Todos os ajustes',returnToSettings,'v-return');more.prepend(settingsBack);
for(const [key,name] of Object.entries(groups))settingsNav.append(button(name,()=>abrirCategoriaConfig(key)));
for(const [name,node] of [['Widgets da tela inicial',$('nativeWidgetsCard')],['Computador na rede local',settingsCards.find(n=>n.textContent.includes('Computador na rede'))]]){
 if(node&&(!name.startsWith('Widgets')||isNativeAndroid()))settingsNav.append(button(name,()=>{abrirCategoriaConfig(node.dataset.settingsGroup);node.scrollIntoView()}));
}
if(preferences)settingsNav.append(button('Som, vibração e descanso',()=>abrirCategoriaConfig('alerts'),'v-row alerts16'));
settingsNav.append(button('Metas de alimentação e água',()=>{
 irParaAba('nutricao');
 const choice=el('dialog','panel152 routineMenu16');
 choice.append(button('Calorias e nutrientes',()=>{choice.close();abrirMetasNutricao()}),button('Garrafa e meta diária',()=>{
  choice.close();abrirAguaWidget();
  const toggle=$('hydrationGoalToggle');if(toggle?.getAttribute('aria-expanded')!=='true')toggle?.click();
 }),button('Fechar',()=>choice.close()));
 document.body.append(choice);choice.onclose=()=>choice.remove();choice.showModal();
},'v-row goals16'));
showSettings();

// Diário e ferramentas
const actions=q('.nutrition-primary-actions',nutrition);
const textMeal=q(':scope>button[onclick*="abrirRefeicaoPorTexto"]',nutrition);
const planner=q(':scope>button[onclick*="abrirPlanejamento"]',nutrition);
const tools=q('.nutrition-more-tools',nutrition);
$('nutritionDayContext').after($('nutritionDayStatus'),actions);
const parts=[...nutrition.children];
const library=el('section','v-library'),analytics=el('section'),plan=el('section');
nutrition.append(plan,library,analytics);
for(const [title,run] of [
 ['Meus alimentos',()=>abrirGerenciadorAlimentosNutricao()],
 ['Novo alimento e medidas',()=>abrirModalAlimentoNutricao()],
 ['Buscar no catálogo',()=>abrirCatalogoNutricao()],
 ['Receitas e refeições prontas',()=>abrirBibliotecaNutricao()],
 ['Importar alimentos em JSON',()=>$('nutritionFoodBatchFile').click()],
 ['Revisar duplicados',()=>abrirConciliacaoAlimentos()],
 ['Código de barras',()=>lerCodigoBarrasNutricao()]
 ])library.append(button(title,run));
const [mine,create,catalog,recipes,importFood,duplicates,barcode]=[...library.children];
const manage=el('details','section155');
manage.append(el('summary','','Importar e revisar duplicados'),importFood,duplicates);
library.replaceChildren(mine,recipes,el('h3','label155','Adicionar à biblioteca'),create,catalog,barcode,manage);
analytics.append(button('Metas e micronutrientes',()=>abrirMetasNutricao()),button('Relatório mensal',()=>abrirRelatorioMensalNutricao()),$('nutritionWeekly'));
if(planner){planner.textContent='Planejar refeições';plan.append(planner)}
plan.prepend(button('Completar macros',()=>window.features18.closeMacros20()),button('Cardápio e compras',()=>window.features18.menu20()),button('Comparar e trocar alimentos',()=>window.features18.compareFood197()),button('Quanto cabe hoje?',()=>window.features18.portions19()),button('Montar refeição por metas',()=>window.features18.compose19()),button('Metas, preparo e outras ferramentas',()=>window.features18.nutrition()));
plan.append($('coachFood'));
q('summary',$('coachFood')).textContent='Compras e substituições';
analytics.append($('pulseFoodTools'));
const daily=parts.filter(n=>n.parentElement===nutrition&&!n.matches('.nutrition-datebar,#nutritionDayContext'));
const foodPage=switcher(nutrition,['Diário','Planejamento','Biblioteca','Análises'],i=>{
 nutrition.dataset.page=i;
 daily.forEach(n=>n.classList.toggle('v-off',i!==0||n===tools));
 [plan,library,analytics].forEach((n,k)=>n.hidden=k+1!==i);
 $('coachFood').open=false;
 for(const n of [q('.nutrition-datebar',nutrition),$('nutritionDayContext')])n?.classList.toggle('v-off',i>1);
 if(i===3){renderizarSemanaNutricao();window.weekBalance15?.()}
});
const dietTabs=q('.v-tabs',nutrition);
dietTabs.children[1].style.order='1';
dietTabs.children[3].hidden=true;
analytics.prepend(button('‹ Voltar ao diário',()=>foodPage(0)));
library.append(button('Análises de alimentação',()=>foodPage(3)));
const picker=el('div','modal-overlay');picker.id='mealPicker15';
const sheet=el('div','modal');sheet.append(button('Fechar',()=>fecharModal(picker.id),'btn btn-ghost btn-sm'),el('h2','modal-title','Registrar refeição'));
for(const [name,fn] of [
 ['Digitar refeição',()=>abrirRefeicaoPorTexto()],
 ...(isNativeAndroid()?[['Ditar refeição',()=>{abrirRefeicaoPorTexto();$('dictateMeal')?.click()}]]:[]),
 ['Buscar alimento',()=>abrirRegistroNutricao(refeicaoSugeridaNutricao())],
 ['Ler código de barras',()=>lerCodigoBarrasNutricao()],
 ['Refeições prontas',()=>abrirBibliotecaNutricao(true)],
 ['Copiar dia anterior',()=>copiarDiaAnteriorNutricao()]
])sheet.append(button(name,()=>{fecharModal(picker.id);fn()}));
picker.append(sheet);document.body.append(picker);
const add=q('button',actions);add.textContent='+ Refeição';add.onclick=()=>picker.classList.add('open');
if(textMeal)textMeal.textContent='Por texto';
const directText=q('.meal-text-shortcut',nutrition);
if(directText){actions.append(directText);directText.textContent='Por texto';directText.setAttribute('aria-label','Digitar refeição')}
const scan=q('.nutrition-scan-btn',actions);
if(scan)scan.classList.add('v-off');
const bottle=$('hydrationBottle').closest('label')||$('hydrationBottle');
$('hydrationGoalForm').before(bottle);bottle.classList.add('v-bottle');
const waterToggle=$('hydrationGoalToggle');waterToggle.textContent='Ajustar';waterToggle.setAttribute('aria-label','Garrafa, meta e registros de água');
let macroMode=0;
const oldSummary=renderizarResumoNutricao;
renderizarResumoNutricao=function(entries){
 oldSummary(entries);
 const root=$('nutritionSummary'),head=q('.nutrition-kcal-head',root);
 if(!head)return;
 const totals=totaisNutricao(entries),goals=getMetasNutricao(_nutritionDate);
 const fields=['kcal','protein','carbs','fat'];
 const mode=el('div','v-tabs');
 const original=[q('.nutrition-kcal-value',head),...all('.nutrition-macro-value',root)];
 const contents=original.map(n=>n.innerHTML);
 function display(i){
  macroMode=i;
  [...mode.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
  q('.nutrition-note',head).textContent=['Consumido no dia','Falta para a meta','Meta atingida'][i];
  original.forEach((n,k)=>{
   const key=fields[k],v=totals[key],g=goals[key];
   if(!i)n.innerHTML=contents[k];
   else n.textContent=g>0?(i===1?formatarNutricao(Math.max(0,g-v),k?1:0)+(k?' g':' kcal'):Math.round(100*v/g)+'%'):'—';
  });
 }
 ['Consumo','Restante','% da meta'].forEach((t,i)=>mode.append(button(t,()=>display(i),'')));
 head.before(mode);display(macroMode);
};
// Atalhos do dia, com os cartões personalizáveis mantidos
const todayPanel=el('div','v-today');
$('homeSlotShortcuts').prepend(todayPanel);
let previousCalories19;
function renderToday(){
 $('homeSlotShortcuts').replaceChildren(todayPanel);
 const date=hoje(),health=painelSaudeWidget(getHist(),date),walk=resumoMovimentoWidget();
 const series19=Object.entries(getPesosParaTendencia()).filter(([d])=>d<=date).sort(([a],[b])=>a.localeCompare(b));
 const last=series19.at(-1);
 const water=TreinoHydration.summary(date);
 const total=totaisNutricao(getRegistrosNutricao(date));
 const quick=el('div','quick155 quick16');
 const goals=getMetasNutricao(date)||{};
 const summary=el('section','summary16');
 const metric=(label,value,target,unit,color,open)=>{
  const b=button('',open,'metric16');
  const progress=el('progress');progress.max=target||1;progress.value=value||0;progress.style.setProperty('--bar',color);
  progress.setAttribute('aria-label',label);
  b.append(el('span','',label),el('strong','',Math.round(value||0).toLocaleString('pt-BR')+(target?' / '+target.toLocaleString('pt-BR'):'')+' '+unit));
  if(unit==='kcal'){
   const count=b.querySelector('strong');
   const amount=Math.round(value||0),num=el('b','',amount.toLocaleString('pt-BR'));
   count.replaceChildren(num,' kcal');
   const old=previousCalories19;previousCalories19=amount;
   if(old!==undefined&&old!==amount&&_currentTab==='dashboard'&&!document.hidden&&!document.body.classList.contains('quiet-motion')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const start=performance.now(),format=new Intl.NumberFormat('pt-BR');
    const show=now=>{
     if(!num.isConnected)return;
     const t=Math.min(1,Math.max(0,(now-start)/380));
     num.textContent=format.format(Math.round(amount+(old-amount)*(1-t)**3));
     if(t<1)requestAnimationFrame(show)
    };
    requestAnimationFrame(show)
   }
   if(target>0){
    const ratio=Math.round(100*(value||0)/target),ring=el('div','dial19',ratio+'%');
    ring.style.setProperty('--full19',Math.min(100,ratio)+'%');ring.setAttribute('aria-hidden','true');
    count.append(el('small','','Meta de '+target.toLocaleString('pt-BR')+' kcal'));
    b.append(ring)
   }
  }
  if(target>0)b.append(progress);return b;
 };
 const diet=()=>abrirDiaAlimentacaoWidget();
 summary.append(metric('Alimentação',total.kcal,goals.kcal,'kcal','#89baff',diet));
 const macros=el('div','metrics16');
 for(const [key,title,color] of [['protein','Proteína','#92bbff'],['carbs','Carboidratos','#5ed9a4'],['fat','Gorduras','#ffbd75']])
  macros.append(metric(title,total[key],goals[key],'g',color,diet));
 summary.append(macros,metric('Água',water.totalMl,water.goalMl,'mL','#52c9da',()=>abrirAguaWidget()));
 quick.append(button('+ Refeição',()=>{diet();add.click()},''),button('+ '+water.bottleMl+' mL',()=>TreinoHydration.addToday(),''));
 summary.append(quick);
 const completed=health.workoutCount>0&&!treinoAtivoTemplate;
 const next=q('#homeSlotWorkout .home-workout');
 const plan=getWeeklyPlan();
 if(next&&!completed&&!treinoAtivoTemplate&&!getRascunhoValido()&&(Object.values(plan).some(Boolean)||window.cycle174?.(date))&&!getTreinoPlanejadoHoje()){
  q('.eyebrow',next).textContent='Dia sem treino planejado';
  q('h2',next).textContent='Recuperação';
  q('p',next).textContent=window.cycle174?.(date)?'Dia de descanso do ciclo.':'Consulte o sono e a carga recente ou escolha um treino.';
  const recovery=button('Ver recuperação',()=>overview('recovery'),'btn btn-outline btn-sm');
  q('button',next).textContent='Escolher treino';q('button',next).onclick=()=>irParaAba('treinar');next.append(recovery);
 }
 if(completed&&next&&!getRascunhoValido()){
  q('.eyebrow',next).textContent='Hoje · treino concluído';
  q('h2',next).textContent=(health.workoutMin?health.workoutMin+' min · ':'')+health.workoutCount+(health.workoutCount===1?' sessão':' sessões');
  q('p',next).textContent=health.workoutKcal?health.workoutKcal+' kcal em treinos sincronizados':'Consulte suas séries no histórico';
  q('.pulse-finished',next)?.remove();
  const btn=q('button',next);btn.textContent='Ver sessões';btn.onclick=()=>irParaAba('historico');
 }
 const indicators=grid([
  ['Passos',walk.steps?.toLocaleString('pt-BR')??'—',openSteps,'#52c9c5'],
  ['Sono',health.sleepMin?Math.floor(health.sleepMin/60)+'h '+String(health.sleepMin%60).padStart(2,'0'):'—',()=>overview('recovery'),'#c39fff'],
  ['Último peso',last?last[1].kg.toLocaleString('pt-BR')+' kg':'—',()=>abrirTelaPeso(),'#bf95ff'],
 ]);
 indicators.className='indicators16';
 const recent=series19.slice(-10).map(([d,r])=>[Date.parse(d),Number(r.kg)]).filter(pair=>pair.every(Number.isFinite));
 if(recent.length>=3){
  const ys=recent.map(([,v])=>v),min=Math.min(...ys),range=Math.max(...ys)-min;
  const points=recent.map(([d,v])=>[2+96*(d-recent[0][0])/(recent.at(-1)[0]-recent[0][0]),range?16-14*(v-min)/range:9].join(',')).join(' ');
  indicators.lastElementChild.insertAdjacentHTML('beforeend','<svg class="spark19" viewBox="0 0 100 18" aria-hidden="true"><polyline points="'+points+'" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="2"/></svg>')
 }
 todayPanel.replaceChildren(summary,indicators,button('Registros do dia',()=>window.timeline153()));
 if(new Date(date+'T12:00:00').getDay()===0){
  const start=dataOffsetNutricao(date,-6),week=getHist().filter(r=>r.data>=start&&r.data<=date);
  const summaryWeek=button('Resumo semanal · '+contarSessoes(week)+' treinos',()=>window.features18.week197());
  summaryWeek.style.display='grid';todayPanel.append(summaryWeek);window.features18?.sunday197(summaryWeek,date)
 }

}
const home=renderizarDashboard;
renderizarDashboard=function(){home.apply(this,arguments);if(_currentTab==='dashboard')renderToday()};
function bodyReset15(){document.body.classList.remove('v-detail')}
const navigate=irParaAba;
irParaAba=function(id){
 if(id==='nutricao')foodPage(_uxNavigatingBack?Number(nutrition.dataset.page)||0:0);
 if(id!==_currentTab)$('undo15')?.remove();
 if(id==='treinar'&&!treinoAtivoTemplate&&!_uxNavigatingBack)trainPage(0);
 const changed=id!==_currentTab;
 const result=navigate.apply(this,arguments);
 if(changed&&id===_currentTab&&!document.body.classList.contains('quiet-motion')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  $('aba-'+id)?.animate([{opacity:.82},{opacity:1}],{duration:130,easing:'ease-out'});
 }
 if(id==='treinar'&&!treinoAtivoTemplate)bodyReset15();
 if(id==='config')showSettings();
 if(id==='treinar'&&treinoAtivoTemplate)agendarTreinoUmaMao();
 return result;
};
q('[data-tab="historico"]').addEventListener('click',e=>{e.stopImmediatePropagation();overview('central')},true);
window.back15=()=>{
 if(_currentTab==='treinar'&&document.body.classList.contains('v-detail')){$('vReturnSet').click();return true}
 if(_currentTab==='config'&&settingsNav.hidden){returnToSettings();return true}
 if(_currentTab==='nutricao'&&nutrition.dataset.page!=='0'){foodPage(0);return true}
 if(_currentTab==='treinar'&&!treinoAtivoTemplate&&q('.v-tabs button',train)?.getAttribute('aria-pressed')==='false'){trainPage(0);return true}
 return false;
};
window.undo15=(message,undo)=>{
 $('undo15')?.remove();
 const b=button(message+' · Desfazer',()=>{b.remove();undo()},'btn btn-primary');b.id='undo15';
 $('toastContainer').append(b);setTimeout(()=>b.remove(),7000);
};
})();

/* O painel único só espelha a linha original. O salvamento continua no fluxo de treino. */
(()=>{
 const $=id=>document.getElementById(id),bar=$('oneHandWorkout'),body=document.body;
 const make=(label,run)=>{
  const b=document.createElement('button');b.type='button';b.textContent=label;b.className='btn btn-ghost btn-sm';b.onclick=run;return b;
 };
 const detail=make('Voltar à série',()=>{body.classList.remove('v-detail','workout-overview');agendarTreinoUmaMao();scrollTo(0,0)});
 detail.id='vReturnSet';
 $('workoutFocusNav').after(detail,bar);
 const controls=document.createElement('div');controls.id='vSetNav';
 const heading=bar.querySelector('.onehand-heading');
 const tools=heading.querySelector('button');tools.setAttribute('aria-label','Opções do treino');
 const label=document.createElement('span');
 const prev=make('‹',()=>navegarExercicioFoco(-1)),next=make('›',()=>navegarExercicioFoco(1));
 prev.setAttribute('aria-label','Exercício anterior');next.setAttribute('aria-label','Próximo exercício');
 controls.append(prev,label,next,tools);bar.prepend(controls);
 const sessionMenu=tools.cloneNode(true);
 sessionMenu.removeAttribute('onclick');sessionMenu.textContent='⋯';
 tools.replaceWith(sessionMenu);
 sessionMenu.onclick=()=>{
  const trigger=_oneHandState?.card?.querySelector('.flow-ex-menu');
  if(trigger)trigger.click();else tools.click();
 };
 const dots=document.createElement('div');dots.id='vSetDots';heading.after(dots);
 const effort=document.createElement('div');effort.id='vEffort';$('oneHandFields').after(effort);
 const list=document.querySelector('#modalWorkoutToolsUI .ui-tools-list');
 list.prepend(make('Finalizar treino',()=>{fecharModal('modalWorkoutToolsUI');abrirEncerramentoTreino()}));
 const more=make('Detalhes e correções',()=>{fecharModal('modalWorkoutToolsUI');body.classList.add('v-detail');scrollTo(0,0)});
 list.append(more);
 function syncEffort(row,kind){
  const field=row.querySelector('.ativo-'+kind);if(!field)return;
  const group=document.createElement('div');group.append(kind.toUpperCase());
  for(const opt of field.options){
   const b=make(opt.value===''?'—':opt.textContent.replace(/^RIR |^RPE /,''),()=>{
    if(_oneHandState?.row!==row||field.disabled||window._treinoPaused)return;
    field.value=opt.value;field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));agendarTreinoUmaMao();
   });
   b.setAttribute('aria-pressed',String(opt.selected));group.append(b);
  }
  effort.append(group);
 }
 let last='',session='',lastRow;
 window.syncPanel15=state=>{
  const {row,card,action,rest}=state;
  if(session!==state.sessionId){session=state.sessionId;body.classList.remove('v-detail')}
  const cards=getExerciseCards().filter(c=>!c.classList.contains('skipped')),idx=cards.indexOf(card);
  const pos=idx>=0?'Exercício '+(idx+1)+' de '+cards.length:'Fim do treino';
  if(label.textContent!==pos)label.textContent=pos;
  prev.disabled=idx<=0;next.disabled=idx>=cards.length-1;
  const resting=rest>0&&action==='start';

  bar.classList.toggle('v-rest',resting);
  const rows=[...card?.querySelectorAll('.serie-row')||[]];
  const stages=rows.map(r=>r.dataset.skipped==='1'?'skip':r.querySelector('.serie-check.checked')?'done':r===row?'now':'wait');
  const mode=getEffortMode();
  const key=[state.token,stages.join(),mode,row?.querySelector('.ativo-rir')?.value,row?.querySelector('.ativo-rpe')?.value,resting,action].join('/');
  if(last===key&&lastRow===row)return;
  lastRow=row;last=key;
  dots.replaceChildren();
  stages.forEach((status,i)=>{
   const dot=document.createElement('button');dot.type='button';dot.dataset.status=status;
   const n=String(i+1);
   const description={done:'concluída',skip:'pulada',now:'atual',wait:'pendente'}[status];
   dot.setAttribute('aria-label','Série '+n+', '+description);
   if(status==='now')dot.setAttribute('aria-current','step');
   dot.textContent=status==='done'?'✓ '+n:status==='skip'?'↷ '+n:n;dots.append(dot);
  });
  const current=dots.querySelector('[aria-current]');
  if(current&&stages.length>4&&dots.scrollWidth>dots.clientWidth){
   const offset=current.getBoundingClientRect().left-dots.getBoundingClientRect().left;
   if(offset<0||offset+current.offsetWidth>dots.clientWidth)dots.scrollLeft+=offset-(dots.clientWidth-current.offsetWidth)/2;
  }
  effort.replaceChildren();effort.hidden=!row||resting||action==='resume'||mode==='none';
  if(!effort.hidden)for(const kind of ['rir','rpe'])if(mode==='both'||mode===kind)syncEffort(row,kind);
 };
 window.exerciseMenu15=card=>{
  const menu=$('flowExerciseMain');
  const close=()=>fecharModal('modalExerciseActionsFlow');
  const options=document.createElement('div');options.className='v-menu';
  options.append(make('Adicionar exercício',()=>{close();abrirAddExSessao()}),
   make('Ordem dos exercícios',()=>{close();window.order16()}),
   make('Aparelho',()=>{close();window.machine16(card)}),
   make('Anilhas ou placas',()=>{close();card.querySelector('.flow-load-choice')?.click()}),
   make('Regulagens e notas',()=>{close();abrirPerfilExercicio(card.dataset.ex)}),
   make('Tipo de série e correções',()=>{close();body.classList.add('v-detail');focarExercicioCard(card,true)}));
  options.append(make('Finalizar treino',()=>{close();abrirEncerramentoTreino()}),
   make('Pausa e outras opções',()=>{close();tools.click()}),
   make('Cancelar treino',()=>{close();abrirCancelamentoTreinoUX()}));
  if(window.focus16){window.focus16.textContent=bar.classList.contains('focus152')?'Mostrar comparações':'Ocultar comparações';options.append(window.focus16)}
  menu.append(options);
 };
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-flow-set-detail],[data-flow-history],.flow-review-jump'))body.classList.add('v-detail');
  if(e.target.closest('[data-flow-view]'))body.classList.remove('v-detail');
 },true);
})();
