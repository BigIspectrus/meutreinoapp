function obterTreinoEmDestaque(treinos=getTreinosSalvos()) {
  if(treinoAtivoTemplate)return {template:treinoAtivoTemplate,continuing:true};
  const draft=getRascunhoValido();
  const byId=new Map(treinos.map(template=>[String(template.id),template]));
  const saved=id=>byId.get(String(id));
  if(draft){
    const template=saved(draft.templateId)||draft.templateSnapshot;
    if(template)return {template,continuing:true,draft};
  }
  const planned=getTreinoPlanejadoHoje();
  if(planned)return {template:planned,planned:true};
  const history=getHist();
  // Sessões em branco só aparecem como sugestão quando viram um modelo.
  const latest=obterUltimaSessao(history.filter(row=>row.templateId&&saved(row.templateId)));
  return {template:saved(latest?.[1]?.[0]?.templateId)||treinos[0]};
}

function renderizarTreinoEmDestaque(treinos) {
  const {template,continuing,planned,draft}=obterTreinoEmDestaque(treinos);
  const title=document.getElementById('workoutLaunchTitle');
  const note=document.getElementById('workoutLaunchNote');
  const start=document.getElementById('workoutLaunchStart');
  const blank=document.getElementById('workoutLaunchBlank');
  const count=draft?.exerciseOrder?.length??template?.exercicios?.length??0;
  title.textContent=template?.nome||'Comece seu treino';
  note.textContent=continuing?'Sessão em andamento':planned?'Planejado para hoje':template?'Modelo sugerido':'Adicione exercícios conforme for treinando.';
  const cycle=window.cycle174?.(hoje());
  if(cycle&&!continuing)note.textContent=!cycle.id?'Descanso do ciclo · treino opcional':planned?'Semana '+cycle.week+'/'+cycle.count+({light:' · −1 série por exercício',plus:' · +1 série por exercício',base:' · normal'}[cycle.phase]||''):'Ficha do ciclo indisponível';
  if(count)note.textContent+=' · '+count+(count===1?' exercício':' exercícios');
  start.hidden=!template;
  start.textContent=continuing?'Continuar treino':'Iniciar treino';
  blank.className='btn '+(template?'btn-outline':'btn-primary');
  blank.textContent='+ Treino livre';
}

function iniciarTreinoEmBranco() {
  if(window._uxCancelling)return;
  if(treinoAtivoTemplate)return irParaAba('treinar');
  irParaAba('treinar');
  selecionarTreino({id:gerarId('treino'),nome:'Treino livre',icone:'',exercicios:[],series:3,isAdHoc:true,isBlank:true},null);
  if(treinoAtivoTemplate?.isBlank)abrirAddExSessao();
}

function atualizarTreinoVazio() {
  const empty=!!treinoAtivoTemplate?.isBlank&&!getExerciseCards().length;
  document.getElementById('workoutBlankState').hidden=!empty;
  document.querySelectorAll('#workoutFocusNav>button:not(:last-child)').forEach(btn=>btn.hidden=empty);
  document.querySelectorAll('[data-workout-has-exercise]').forEach(btn=>btn.hidden=empty);
  agendarTreinoUmaMao();
}

function capturarNovoModeloSessao() {
  if(!treinoAtivoTemplate?.isAdHoc)return null;
  const cards=[],configs=Object.create(null);
  for(const card of getExerciseCards()){
    if(card.classList.contains('skipped'))continue;
    const rows=[...card.querySelectorAll('.serie-row')].filter(r=>r.dataset.skipped!=='1'&&r.querySelector('.serie-check.checked'));
    if(!rows.length)continue;
    const name=card.dataset.ex,mode=capturarTipoCargaSerie(rows.at(-1)).mode;
    const sets=rows.map(row=>{
      const target=row.dataset.plan18?JSON.parse(row.dataset.plan18):null;
      return {type:normalizarSetType(row.querySelector('.ativo-tipo').value),
        reps:target?.reps||card.dataset.repRange||'livre',
        rest:Number(row.dataset.rest??card.dataset.rest),rir:target?.rir??''}
    });
    const increment=window.builder18.increment(mode,card.dataset.increment);
    cards.push(card);
    configs[name]={series:sets.length,rest:sets[0].rest,increment,repRange:card.dataset.repRange||'livre',
      plan:{name,mode:mode==='legacy'?'':mode,inc:increment,sets,note:card.dataset.note18||'',alternatives:[],block:card.dataset.block18?JSON.parse(card.dataset.block18):null}}
  }
  if(!cards.length)return null;
  window.builder18.normalizeGroups(Object.values(configs).map(c=>c.plan));
  return {id:treinoAtivoTemplate.id,exercicios:cards.map(card=>card.dataset.ex),configs};
}

let _novoModeloSessao=null;
function prepararNovoModeloSessao(proposta) {
  _novoModeloSessao=proposta;
  const offer=document.getElementById('workoutModelOffer');
  offer.hidden=!proposta;
  document.getElementById('workoutModelForm').hidden=true;
  document.getElementById('workoutModelChoose').hidden=false;
  document.getElementById('workoutModelName').value='';
  document.getElementById('workoutSummaryClose').textContent=proposta?'Agora não':'Fechar';
  if(proposta){
    const count=proposta.exercicios.length;
    document.getElementById('workoutModelPreview').textContent=count+(count===1?' exercício':' exercícios')+' · '+Object.values(proposta.configs).reduce((n,c)=>n+c.series,0)+' séries concluídas. Só o que foi feito entra na ficha.';
  }
}

function nomearNovoModeloSessao() {
  if(!_novoModeloSessao)return;
  document.getElementById('workoutModelChoose').hidden=true;
  document.getElementById('workoutModelForm').hidden=false;
  document.getElementById('workoutModelName').focus();
}

function salvarNovoModeloSessao(event) {
  event.preventDefault();
  const proposal=_novoModeloSessao;
  if(!proposal)return;
  const name=document.getElementById('workoutModelName').value.trim();
  if(!name)return toast('Digite um nome para o modelo.','warn');
  const templates=getTreinosSalvos();
  if(templates.some(t=>chaveExercicioSessao(t.nome)===chaveExercicioSessao(name)))return toast('Já existe um modelo com esse nome. Escolha outro.','warn');
  const map=(key,fallback)=>Object.fromEntries(proposal.exercicios.map(ex=>[ex,proposal.configs[ex][key]??fallback]));
  const template={
    id:proposal.id,nome:name,icone:'💪',exercicios:proposal.exercicios,series:3,
    plan18:map('plan',null),seriesMap:map('series',3),restMap:map('rest',getDescansoPadrao()),
    incrementMap:map('increment',2.5),repRangeMap:map('repRange','livre')
  };
  if(templates.some(t=>String(t.id)===String(template.id)))return toast('Já existe um modelo vinculado a esta sessão.','info');
  try{setTreinosSalvos([...templates,template]);}catch(error){toast('Não foi possível salvar o modelo. Seu treino já está no histórico.','error');return;}
  prepararNovoModeloSessao(null);
  renderizarTreinoSelector();
  renderizarListaTreinosSalvos();
  renderizarDashboard();
  toast('Modelo salvo em Meus modelos.','success');
}

function renderizarBuscaExercicioSessao() {
  const field=document.getElementById('addSessaoQuery');
  const query=chaveExercicioSessao(field.value);
  const group=document.getElementById('addSessaoGrupo').value;
  const selected=document.getElementById('addSessaoEx').value;
  const occupied=new Set(getExerciseCards().map(card=>chaveExercicioSessao(card.dataset.ex)));
  const lastUsed=new Map(),lastSets=new Map();
  const free=!!treinoAtivoTemplate?.isBlank;
  const fav=new Set(JSON.parse(localStorage.getItem('favorites18')||'[]'));
  for(const row of getHist()){
    const key=chaveExercicioSessao(row.exercicio);
    const stamp=String(row.data||'')+'T'+String(row.hora||'');
    if(stamp>=(lastUsed.get(key)||'')){
      lastUsed.set(key,stamp);lastSets.set(key,row)
    }
  }
  const found=Object.entries(obterExerciciosSalvos()).flatMap(([label,exercises])=>
    (exercises||[]).map(ex=>({ex,label,key:chaveExercicioSessao(ex)})));
  const results=found.filter(item=>!occupied.has(item.key)&&(!group||item.label===group)&&
    chaveExercicioSessao(item.ex+' '+item.label).includes(query));
  const suggestions=free&&!query&&!group?field.quickSuggestions182:null;
  results.sort((a,b)=>((suggestions?.get(b.key)?.rank||0)-(suggestions?.get(a.key)?.rank||0))||(free?Number(fav.has(b.ex))-Number(fav.has(a.ex)):0)||(lastUsed.get(b.key)||'').localeCompare(lastUsed.get(a.key)||'')||a.ex.localeCompare(b.ex,'pt-BR'));
  const host=document.getElementById('addSessaoSearchResults');
  host.replaceChildren();
  const heading=document.getElementById('addSessaoSearchHeading');
  heading.textContent=results.length?query||group?'Exercícios encontrados':free&&fav.has(results[0].ex)?'Favoritos e recentes':lastUsed.has(results[0].key)?'Usados recentemente':'Exercícios do catálogo':'Nenhum exercício encontrado';
  if(results.some(item=>suggestions?.has(item.key)))heading.textContent='Sugestões para este treino';
  for(const item of results.slice(0,query||group?24:8)){
    const button=document.createElement('button');
    button.type='button';
    button.className='flow-swap-result';
    button.setAttribute('aria-pressed',String(selected===item.ex));
    button.innerHTML='<strong>'+esc(item.ex)+'</strong><small>'+esc(item.label)+'</small>';
    const prev=lastSets.get(item.key);
    if(free){
      if(fav.has(item.ex))button.querySelector('strong').prepend('★ ');
      if(prev)button.querySelector('small').textContent='Última · '+textoCargaCurta(prev)+' × '+prev.reps;
      const match=suggestions?.get(item.key);
      if(match)button.querySelector('small').textContent=match.reason+(prev?' · '+textoCargaCurta(prev)+' × '+prev.reps:'');
    }
    button.onclick=()=>{
      document.getElementById('addSessaoEx').value=item.ex;
      document.getElementById('addSessaoSelectedGroup').value=item.label;
      if(free)document.getElementById('addSessaoIncrement').value=tipoCargaExercicio(item.ex)==='plates'?'1':'2.5';
      renderizarBuscaExercicioSessao();
      host.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    };
    host.appendChild(button);
  }
}

function limparEscolhaExercicioSessao() {
  document.getElementById('addSessaoEx').value='';
  document.getElementById('addSessaoSelectedGroup').value='';
  renderizarBuscaExercicioSessao();
}
