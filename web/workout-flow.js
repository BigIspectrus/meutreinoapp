/* v12.13.0 — ações locais, séries puladas/adicionais e tabela opcional sobre os mesmos registros. */
(() => {
  'use strict';
  let target=null,targetSession='',table=false,tableSession='',replacement='',reviewToken='',approvedReview='',contextDraft=null;
  const rows=card=>[...card?.querySelectorAll('.serie-row')||[]];
  const number=row=>Number(row?.querySelector('.ativo-carga')?.dataset.serie)||0;
  const done=row=>!!row?.querySelector('.serie-check.checked');
  const canEdit=()=>!!treinoAtivoTemplate&&!window._uxCancelling&&!window._uxSavingSession&&!window._treinoPaused;
  function tableMode(){if(tableSession!==window._treinoSessionId){tableSession=window._treinoSessionId;table=false;}document.body.classList.toggle('flow-table-mode',!!treinoAtivoTemplate&&table);return table;}
  function validTarget(){return !!target?.isConnected&&targetSession===String(window._treinoSessionId||'')&&!!treinoAtivoTemplate;}
  function surface(row){
    const skipped=row.dataset.skipped==='1',card=row.closest('.exercicio-card'),n=number(row);row.classList.toggle('flow-set-skipped',skipped);
    row.querySelectorAll('input,select,.serie-check,.inc-btn,.set-start-btn,.set-mini-btn').forEach(el=>{if(skipped||card?.classList.contains('skipped'))el.disabled=true;});
    const state=row.querySelector('.compact-state');if(skipped&&state)state.textContent='Pulada · não contabilizada';
    if(skipped)row.classList.remove('set-running','serie-current','serie-manual');
    let restore=row.querySelector('.flow-row-restore');if(!restore){restore=document.createElement('button');restore.type='button';restore.className='flow-row-restore';restore.textContent='Reativar';restore.onclick=()=>{if(canEdit())setSkipped(row,false);};row.appendChild(restore);}restore.hidden=!skipped;
    let start=row.querySelector('.flow-table-start');if(!start){start=document.createElement('button');start.type='button';start.className='flow-table-start';start.onclick=()=>{if(canEdit()&&seriePendenteSessao(row)){if(linhasValidasTreino().some(other=>other!==row&&seriePendenteSessao(other)&&Number(other.dataset.setStartedAt)>0))return toast('Conclua ou pule a série em andamento antes de iniciar outra.','info');rows(card).forEach(other=>other.classList.toggle('serie-manual',other===row));focarExercicioCard(card,false);atualizarFocoSeries(card);aplicarInicioSeriePrecisao(row,Date.now(),'phone');}};row.appendChild(start);}
    const running=serieEmAndamento(row),description=(running?'Em andamento · ':'Iniciar ')+tituloSerieSessao(row).toLowerCase();
    start.textContent=(running?'● ':'▶ ')+'S'+n;
    start.disabled=running||skipped||done(row)||!!card?.classList.contains('skipped');
    start.setAttribute('aria-label',description+' · '+(card?.dataset.ex||''));
    start.title=description;
    const heading=row.querySelector('.set-focus-heading>span');if(heading)heading.textContent='Série '+n+' de '+rows(card).length;
    for(const input of row.querySelectorAll('.ativo-carga,.ativo-reps')){input.enterKeyHint='next';input.setAttribute('aria-label',(input.classList.contains('ativo-carga')?EXERCISE_LOAD_MODES[capturarTipoCargaSerie(row).mode].field:'Repetições')+' · '+card?.dataset.ex+' · série '+n);}
  }
  function decorate(){
    tableMode();for(const card of getExerciseCards()){
      const actions=card.querySelector('.ex-header-actions');if(actions&&!actions.querySelector('.flow-ex-menu')){const button=document.createElement('button');button.type='button';button.className='flow-ex-menu';button.textContent='Ações';button.setAttribute('aria-label','Ações de '+card.dataset.ex);button.onclick=()=>openActions(card);actions.appendChild(button);}
      const body=card.querySelector('.ex-card-body');if(body&&!body.querySelector('.flow-table-head')){const head=document.createElement('div');head.className='flow-table-head';head.innerHTML='<span>Série</span><span>Carga¹</span><span>Reps</span><span>Esforço</span><span>✓</span>';body.insertBefore(head,body.querySelector('.serie-row'));const help=document.createElement('p');help.className='flow-table-help';help.textContent='▶ inicia a série · ✓ conclui · ¹ carga conforme seu padrão de registro. Detalhes e tipo de série em Ações.';body.insertBefore(help,head);}
      rows(card).forEach(surface);
      if(body){let choice=body.querySelector('.flow-load-choice');if(!choice){choice=document.createElement('button');choice.type='button';choice.className='btn btn-outline btn-sm flow-load-choice';choice.onclick=()=>abrirEscolhaCarga(card);body.insertBefore(choice,body.querySelector('.flow-table-help')||body.querySelector('.serie-row'));}choice.textContent='Carga: '+EXERCISE_LOAD_MODES[capturarTipoCargaSerie(rows(card)[0]).mode].label+' · alterar';choice.disabled=card.classList.contains('skipped');}
      const tableHelp=card.querySelector('.flow-table-help');if(tableHelp)tableHelp.textContent='▶ inicia · ✓ conclui · ¹ '+EXERCISE_LOAD_MODES[capturarTipoCargaSerie(rows(card)[0]).mode].label+'. Tipo de série e detalhes em Ações.';
      const badge=actions?.querySelector('.badge-primary');if(badge){const all=rows(card),skipped=all.filter(r=>r.dataset.skipped==='1').length;badge.textContent=(all.length-skipped)+' séries'+(skipped?' · '+skipped+' pulada(s)':'');}
    }
  }
  function changed(){
    if(_ultimaSerieConcluida?.isConnected&&_ultimaSerieConcluida.querySelector('.serie-check.checked'))prepararAcoesDescanso(_ultimaSerieConcluida);
    marcarDadosNaoSalvos();atualizarFocoSeries();getExerciseCards().forEach(atualizarEstadoCardExercicio);atualizarProgressoTreino();const saved=salvarRascunho();agendarUpdateNativo();agendarTreinoUmaMao();if(saved!==true)toast('Não foi possível guardar a última alteração. Mantenha o treino aberto e tente salvar novamente.','error');return saved===true;
  }
  function stopAffectedRest(card,row=null){if(_proximaSerieDescanso&&(row?_proximaSerieDescanso===row:_proximaSerieDescanso.closest('.exercicio-card')===card)){pararTimer();_proximaSerieDescanso=null;}}
  function setSkipped(row,skipped,{restore=false}={}){
    if(!row||done(row))return false;
    if(skipped){row.dataset.skipped='1';stopAffectedRest(row.closest('.exercicio-card'),row);}
    else{delete row.dataset.skipped;delete row.dataset.setStartedAt;delete row.dataset.restBeforeSec;delete row.dataset.timingQuality;row.querySelectorAll('input,select,.serie-check,.inc-btn,.set-start-btn,.set-mini-btn').forEach(el=>el.disabled=!!row.closest('.exercicio-card')?.classList.contains('skipped'));}
    surface(row);if(!restore){
      if(skipped)window.showSkipUndo?.(row,()=>{if(canEdit()&&row.isConnected&&!done(row)&&row.dataset.skipped==='1')setSkipped(row,false)});
      changed();if(validTarget()&&document.getElementById('modalExerciseActionsFlow').classList.contains('open'))renderActions();}return true;
  }
  function skipFromMenu(n){if(!validTarget()||!canEdit())return;const row=rows(target).find(r=>number(r)===Number(n));if(!row||done(row))return;const skip=row.dataset.skipped!=='1',run=()=>{if(validTarget()&&canEdit()&&row.isConnected)setSkipped(row,skip);};if(skip&&Number(row.dataset.setStartedAt)>0)return confirmarAcao('Pular série em andamento?','Ela não será marcada como concluída. Os valores preenchidos serão mantidos para conferência.',run);run();}
  function createSet(card,n,{restore=false}={}){
    const all=rows(card),last=all.filter(r=>r.dataset.skipped!=='1').at(-1)||all.at(-1),inc=Number(card.dataset.increment)||2.5,rest=Number(card.dataset.rest)||getDescansoPadrao();
    const row=document.createElement('div');row.className='serie-row';row.dataset.rest=String(rest);row.dataset.inc=String(inc);row.dataset.extraSet='1';
    row.innerHTML='<div class="serie-badge">S'+n+'</div><div class="prev-val">Extra nesta sessão</div><button type="button" class="inc-btn" aria-label="Diminuir carga">−</button><input type="number" class="ativo-carga" step="'+inc+'" inputmode="decimal" placeholder="kg"><button type="button" class="inc-btn" aria-label="Aumentar carga">+</button><input type="number" class="ativo-reps" inputmode="numeric" placeholder="reps"><select class="set-type-select ativo-tipo" aria-label="Tipo da série '+n+'" onchange="atualizarSetTypeVisual(this)">'+setTypeOptionsHtml('workset')+'</select><button type="button" class="serie-check" onclick="toggleSerieCheck(this)" aria-label="Concluir série '+n+'">✓</button>'+effortControlsHtml(n)+'<div class="set-quick-tools"><button type="button" class="set-mini-btn" onclick="copiarSerieAnterior(this)">Série anterior</button><button type="button" class="set-mini-btn" onclick="copiarCargaAnterior(this)">Carga anterior</button></div>'+serieFocusExtrasHtml(n,n);
    row.querySelectorAll('.ativo-carga,.ativo-reps').forEach(input=>{input.dataset.ex=card.dataset.ex;input.dataset.serie=String(n);if(!restore)input.value=last?.querySelector(input.classList.contains('ativo-carga')?'.ativo-carga':'.ativo-reps')?.value||'';});
    row.querySelectorAll('.inc-btn').forEach((button,index)=>button.onclick=()=>ajustarCarga(card.dataset.ex,n,(index?1:-1)*inc));
    card.querySelector('.ex-card-body').appendChild(row);atualizarTipoCargaSerie(row,last?capturarTipoCargaSerie(last).mode:tipoCargaExercicio(card.dataset.ex));return row;
  }
  function addSet(){if(!validTarget()||!canEdit()||target.classList.contains('skipped'))return;const all=rows(target);if(all.length>=30)return toast('Limite de 30 séries por exercício nesta sessão.','warn');createSet(target,Math.max(0,...all.map(number))+1);const saved=changed();renderActions();if(saved)toast('Série adicionada apenas a este treino.','success');}
  function restoreCounts(draft){
    tableSession=window._treinoSessionId;table=!!draft.tableMode;tableMode();
    for(const item of Array.isArray(draft.cardSeriesCounts)?draft.cardSeriesCounts:[]){const card=getExerciseCards().find(c=>c.dataset.ex===item.exercise),count=Number(item.count);if(!card||!Number.isInteger(count)||count<1||count>30)continue;while(rows(card).length<count)createSet(card,rows(card).length+1,{restore:true});}
  }
  function restoreSkipped(draft){for(const item of draft.valores||[]){if(!item.pulada)continue;const card=getExerciseCards().find(c=>c.dataset.ex===item.exercicio),row=rows(card).find(r=>number(r)===Number(item.serie));if(row&&!done(row))setSkipped(row,true,{restore:true});}decorate();}
  function openActions(card){if(!card?.isConnected||!treinoAtivoTemplate)return;target=card;targetSession=String(window._treinoSessionId||'');replacement='';document.getElementById('flowSwapApply').hidden=true;document.getElementById('flowExerciseSwap').hidden=true;document.getElementById('flowExerciseMain').hidden=false;renderActions();document.getElementById('modalExerciseActionsFlow').classList.add('open');}
  function renderActions(){
    if(!validTarget())return;document.getElementById('flowExerciseTitle').textContent=target.dataset.ex;const all=rows(target),skipped=target.classList.contains('skipped');
    document.getElementById('flowExerciseMain').innerHTML='<div class="flow-view-switch"><span>Exibição do treino</span><button type="button" data-flow-view="focus" aria-pressed="'+!tableMode()+'">Foco</button><button type="button" data-flow-view="table" aria-pressed="'+tableMode()+'">Tabela</button></div><button type="button" class="btn btn-primary" data-flow-swap-open'+(skipped||!all.some(seriePendenteSessao)?' disabled':'')+'>⇄ Substituir exercício</button><p class="nutrition-note">Substitui somente as séries pendentes. O que já foi concluído permanece no histórico.</p><div class="flow-set-list">'+all.map(row=>'<div><button type="button" class="flow-set-detail" data-flow-set-detail="'+number(row)+'">S'+number(row)+' · '+(done(row)?'Concluída':row.dataset.skipped==='1'?'Pulada':Number(row.dataset.setStartedAt)>0?'Em andamento':'Pendente')+'</button><button type="button" class="btn btn-ghost btn-sm" data-flow-skip="'+number(row)+'"'+(done(row)||skipped?' disabled':'')+'>'+(row.dataset.skipped==='1'?'Reativar':'Pular')+'</button></div>').join('')+'</div><button type="button" class="btn btn-outline" data-flow-add-set'+(skipped?' disabled':'')+'>＋ Adicionar série</button><div class="flow-ex-secondary"><button type="button" class="btn btn-ghost btn-sm" data-flow-history>Histórico</button><button type="button" class="btn btn-ghost btn-sm" data-flow-skip-ex>'+(skipped?'Reativar exercício':all.some(done)?'Pular séries restantes':'Pular exercício inteiro')+'</button></div>';
    window.exerciseMenu15?.(target);
  }
  function openSwap(){if(!validTarget())return;replacement='';document.getElementById('flowSwapApply').hidden=false;document.getElementById('flowExerciseMain').hidden=true;document.getElementById('flowExerciseSwap').hidden=false;document.getElementById('flowNewExerciseFields').hidden=true;document.getElementById('flowNewExerciseName').value='';document.getElementById('flowNewExerciseGroup').innerHTML=Object.keys(obterExerciciosSalvos()).map(group=>'<option value="'+esc(group)+'"'+(group===(target.dataset.group||grupoDoExercicio(target.dataset.ex))?' selected':'')+'>'+esc(group)+'</option>').join('');document.getElementById('flowSwapQuery').value='';renderSwap();document.getElementById('flowSwapQuery').focus();}
  function renderSwap(){
    if(!validTarget())return;const query=normalizarBuscaNutricao(document.getElementById('flowSwapQuery').value),group=target.dataset.group||grupoDoExercicio(target.dataset.ex),favorites=[...(treinoAtivoTemplate?.plan18?.[target.dataset.ex]?.alternatives||[]),...getPerfilExercicio(target.dataset.ex).alternatives],occupied=new Set(getExerciseCards().map(c=>chaveExercicioSessao(c.dataset.ex)));
    const foods=Object.entries(obterExerciciosSalvos()).flatMap(([g,list])=>(list||[]).map(ex=>({ex,group:g}))),seen=new Set();
    const matches=foods.filter(item=>{const key=chaveExercicioSessao(item.ex);if(seen.has(key)||occupied.has(key))return false;seen.add(key);return !query||normalizarBuscaNutricao(item.ex+' '+item.group).includes(query);}).sort((a,b)=>Number(favorites.includes(b.ex))-Number(favorites.includes(a.ex))||Number(b.group===group)-Number(a.group===group)||a.ex.localeCompare(b.ex,'pt-BR')).slice(0,35);
    document.getElementById('flowSwapResults').innerHTML=matches.map(item=>'<button type="button" class="flow-swap-result" data-flow-swap-choice="'+esc(item.ex)+'" aria-pressed="'+(replacement===item.ex)+'"><strong>'+esc(item.ex)+'</strong><small>'+esc(item.group)+(favorites.includes(item.ex)?' · favorito':'')+'</small></button>').join('')||'<p class="nutrition-note">Nenhuma opção encontrada. Você pode criar um exercício abaixo.</p>';
    const remaining=rows(target).filter(seriePendenteSessao).length,button=document.getElementById('flowSwapApply');button.disabled=!replacement||!remaining;button.textContent=replacement?'Usar '+replacement+' · '+remaining+' série(s)':'Escolha o substituto';
  }
  function applySwap(create=false){
    if(!validTarget())return;if(!canEdit())return toast('Retome o treino antes de substituir o exercício.','info');const current=target,session=targetSession,chosen=create?document.getElementById('flowNewExerciseName').value.replace(/\s+/g,' ').trim().slice(0,80):replacement,newGroup=create?document.getElementById('flowNewExerciseGroup').value:'',remaining=rows(current).filter(seriePendenteSessao);
    if(!chosen)return toast('Digite ou escolha o exercício substituto.','warn');
    if(create&&(!Object.hasOwn(obterExerciciosSalvos(),newGroup)||exerciciosConhecidosToolkit().some(ex=>chaveExercicioSessao(ex)===chaveExercicioSessao(chosen))))return toast('Escolha um grupo válido e um nome que ainda não esteja no catálogo.','warn');
    if(!remaining.length||getExerciseCards().some(c=>chaveExercicioSessao(c.dataset.ex)===chaveExercicioSessao(chosen)))return toast('O treino mudou. Escolha novamente o substituto.','warn');
    const run=()=>{
      if(!current.isConnected||session!==String(window._treinoSessionId||'')||!canEdit())return;
      const pending=rows(current).filter(seriePendenteSessao);if(!pending.length)return;
      if(getExerciseCards().some(c=>chaveExercicioSessao(c.dataset.ex)===chaveExercicioSessao(chosen)))return toast('Este exercício já foi adicionado à sessão.','warn');
      if(create&&!salvarExercicioNovoDaSessao(chosen,newGroup))return toast('Já existe um exercício com esse nome. Escolha-o na busca.','warn');
      const partial=rows(current).some(done),id=gerarId('session-change'),config={group:newGroup||grupoDoExercicio(chosen),rest:Number(current.dataset.rest)||getDescansoPadrao(),increment:Number(current.dataset.increment)||2.5,repRange:current.dataset.repRange||'livre',origin:'replacement',replacedEx:current.dataset.ex,changeId:id,insertAfter:current};
      const card=criarCardExercicioSessao(chosen,pending.length,false,config);if(!card)return;
      card.querySelectorAll('.serie-row').forEach((r,i)=>{
       const source=pending[i];if(source?.dataset.plan18)window.builder18?.attach(r,{block:current.dataset.block18?JSON.parse(current.dataset.block18):null},JSON.parse(source.dataset.plan18))
      });
      // O novo exercício usa seu próprio padrão de carga/histórico. Nunca copiar kg do aparelho substituído.
      const change={id,type:partial?'add':'replace',ex:chosen,replacedEx:current.dataset.ex,remainingReplacement:partial,skippedSeries:partial?pending.map(number):[],group:config.group,series:pending.length,rest:config.rest,increment:config.increment,repRange:config.repRange,createdAt:Date.now()};
      _sessionExerciseChanges.push(change);stopAffectedRest(current);
      if(partial)pending.forEach(row=>setSkipped(row,true,{restore:true}));else{current.dataset.replacedBy=chosen;definirExercicioPulado(current,true,{save:false});}
      atualizarBarraAlteracoesSessao();fecharModal('modalExerciseActionsFlow');const saved=changed();focarExercicioCard(card,true);if(saved)window.undo15?.('Exercício substituído',()=>{if(session===window._treinoSessionId&&canEdit()&&card.isConnected)desfazerAlteracaoExercicioSessao(id)});
    };
    if(remaining.some(r=>Number(r.dataset.setStartedAt)>0))return confirmarAcao('Substituir com série em andamento?','A série em andamento não será concluída automaticamente. As séries já concluídas serão preservadas.',run);run();
  }
  function rememberContext(){contextDraft={session:String(window._treinoSessionId||''),note:document.getElementById('sessionDayNote')?.value||'',rpe:document.querySelector('#sessionRpeGrid .active')?.dataset.rpe||'',tags:[...document.querySelectorAll('#sessionContextChips .active')].map(el=>el.dataset.context)};}
  function jump(card,row){document.body.classList.add('v-detail');if(!card||!row)return;if(document.getElementById('modalContextoSessao').classList.contains('open'))rememberContext();fecharModal('modalExerciseActionsFlow');fecharModal('modalContextoSessao');focarExercicioCard(card,false);rows(card).forEach(r=>r.classList.toggle('serie-manual',r===row));atualizarFocoSeries(card);row.scrollIntoView({behavior:'smooth',block:'center'});}
  function fingerprint(){return JSON.stringify([window._treinoSessionId,document.getElementById('dataTreinoAtivo')?.value,getExerciseCards().map(card=>[card.dataset.ex,card.classList.contains('skipped'),rows(card).map(row=>[number(row),row.dataset.skipped,done(row),row.dataset.setStartedAt,row.dataset.completedAt,capturarTipoCargaSerie(row).mode,row.querySelector('.ativo-carga')?.value,row.querySelector('.ativo-reps')?.value,row.querySelector('.ativo-rir')?.value,row.querySelector('.ativo-rpe')?.value,row.querySelector('.ativo-tipo')?.value])])]);}
  function inspect(){const valid=linhasValidasTreino(),completed=valid.filter(done),invalid=completed.filter(row=>!uxCamposSerieValidos(row)),pending=valid.filter(seriePendenteSessao);return {completed,invalid,pending};}
  function renderReview(){
    const panel=document.querySelector('#modalContextoSessao .modal');let host=document.getElementById('flowWorkoutReview');if(!host){host=document.createElement('section');host.id='flowWorkoutReview';panel.querySelector('.modal-title').after(host);}
    const result=inspect(),issues=[...result.invalid.map(row=>({row,label:'Carga ou repetições inválidas'})),...result.pending.map(row=>({row,label:Number(row.dataset.setStartedAt)>0?'Em andamento, não concluída':uxCamposSerieValidos(row)?'Preenchida, mas não concluída':'Série pendente'}))];
    host.innerHTML='<strong>'+result.completed.length+' série(s) concluída(s)</strong>'+(issues.length?'<p class="nutrition-note">Confira apenas o que precisa de atenção. Você pode voltar a cada série ou registrar somente as concluídas válidas.</p><div class="flow-review-issues">'+issues.map((issue,index)=>'<button type="button" data-flow-review="'+index+'"><strong>'+esc(issue.row.closest('.exercicio-card').dataset.ex)+' · S'+number(issue.row)+'</strong><small>'+issue.label+' ›</small></button>').join('')+'</div>':'<p class="nutrition-note">Todas as séries previstas foram concluídas ou puladas intencionalmente.</p>');
    host._issues=issues;const save=panel.querySelector('[onclick*="confirmarEncerramentoTreino"]');save.disabled=!result.completed.length||!!result.invalid.length;save.textContent=result.pending.length?'Registrar somente '+result.completed.length+' concluída(s)':'Registrar treino';reviewToken=fingerprint();
  }
  const originalOpenFinish=abrirEncerramentoTreino;abrirEncerramentoTreino=function(){const result=originalOpenFinish.apply(this,arguments);if(document.getElementById('modalContextoSessao').classList.contains('open')){if(contextDraft?.session===String(window._treinoSessionId||'')){document.getElementById('sessionDayNote').value=contextDraft.note;document.querySelectorAll('#sessionRpeGrid .session-rpe-btn').forEach(el=>el.classList.toggle('active',el.dataset.rpe===contextDraft.rpe));document.querySelectorAll('#sessionContextChips .context-chip').forEach(el=>el.classList.toggle('active',contextDraft.tags.includes(el.dataset.context)));}renderReview();}return result;};
  const originalConfirmFinish=confirmarEncerramentoTreino;confirmarEncerramentoTreino=function(){if(reviewToken!==fingerprint()){renderReview();return toast('O treino mudou. Confira a revisão atualizada antes de registrar.','info');}const report=inspect();if(!report.completed.length||report.invalid.length){renderReview();return;}rememberContext();approvedReview=reviewToken;try{return originalConfirmFinish.apply(this,arguments);}finally{approvedReview='';}};
  const originalSave=salvarTreinoAtivo;salvarTreinoAtivo=function(context,partialConfirmed=false){const session=window._treinoSessionId,skipped=getExerciseCards().filter(c=>!c.classList.contains('skipped')).reduce((sum,card)=>sum+rows(card).filter(r=>r.dataset.skipped==='1').length,0),result=originalSave.call(this,context,partialConfirmed||!!approvedReview&&approvedReview===fingerprint());if(skipped&&window._lastFinishedSessionId===session&&getHist().some(r=>String(r.sessionId)===String(session))){const host=document.getElementById('resumoSessaoContent');if(host&&!host.querySelector('.flow-skipped-summary')){const note=document.createElement('p');note.className='nutrition-note flow-skipped-summary';note.textContent=skipped+' série(s) pulada(s) intencionalmente, sem contar como concluídas.';host.appendChild(note);}}return result;};
  const originalPrepare=prepararModoAcademiaCards;prepararModoAcademiaCards=function(){const result=originalPrepare.apply(this,arguments);decorate();return result;};
  const originalProgress=atualizarProgressoTreino;atualizarProgressoTreino=function(){const result=originalProgress.apply(this,arguments);decorate();return result;};
  const originalTiming=atualizarEstadoTimingSerie;atualizarEstadoTimingSerie=function(row){const result=originalTiming.apply(this,arguments);if(row)surface(row);return result;};
  const originalCheck=toggleSerieCheck;toggleSerieCheck=function(button){if(window._treinoPaused)return toast('Retome o treino antes de concluir uma série.','info');return originalCheck.apply(this,arguments);};
  const originalQuick=showQuickInput;showQuickInput=function(){if(tableMode())return fecharQuickInput();return originalQuick.apply(this,arguments);};
  const originalSkipExercise=definirExercicioPulado;definirExercicioPulado=function(card,skipped){if(skipped&&card&&!card.querySelector('.serie-check.checked'))stopAffectedRest(card);return originalSkipExercise.apply(this,arguments);};
  const originalUndo=executarDesfazerAlteracaoSessao;executarDesfazerAlteracaoSessao=function(change,added){if(added){stopAffectedRest(added);if(_ultimaSerieConcluida?.closest('.exercicio-card')===added)limparConfirmacaoSerie();}if(change.remainingReplacement){const original=getExerciseCards().find(c=>c.dataset.ex===change.replacedEx);for(const row of rows(original))if(change.skippedSeries?.includes(number(row))&&!done(row))setSkipped(row,false,{restore:true});}const result=originalUndo.apply(this,arguments);changed();return result;};
  const originalProposal=capturarPropostaTemplateSessao;capturarPropostaTemplateSessao=function(){if(_sessionExerciseChanges.some(change=>change.remainingReplacement))return null;return originalProposal.apply(this,arguments);};
  function moreFree(){
    const card=estadoTreinoUmaMao()?.card;
    if(!canEdit()||!treinoAtivoTemplate.isBlank||!card?.isConnected||card.classList.contains('skipped'))return;
    const all=rows(card);
    if(all.some(seriePendenteSessao))return;
    if(all.length>=30)return toast('Limite de 30 séries neste exercício.','warn');
    const prev=all.filter(done).at(-1);
    const next=createSet(card,Math.max(0,...all.map(number))+1);
    const plan=prev?.dataset.plan18?JSON.parse(prev.dataset.plan18):null;
    const work=prev?.querySelector('.ativo-tipo').value==='workset';
    if(!work){
      next.querySelector('.ativo-carga').value=capturarTipoCargaSerie(next).mode==='body'?'0':'';
      next.querySelector('.ativo-reps').value='';
    }
    window.builder18.attach(next,{},{type:'workset',rir:work?plan?.rir??'':'',reps:plan?.reps||card.dataset.repRange||'livre',rest:work&&plan?plan.rest:Number(card.dataset.rest)});
    changed();focarExercicioCard(card,false)
  }
  function shortcut(card,kind){
    if(!card?.isConnected||!canEdit())return;
    if(kind==='set'){
     target=card;targetSession=String(window._treinoSessionId);addSet()
    }else if(kind==='swap'){
     openActions(card);document.querySelector('#flowExerciseMain [data-flow-swap-open]')?.click()
    }
  }
  window.TreinoQuickFlow={shortcut,moreFree,restoreRow:row=>setSkipped(row,false,{restore:true}),tableMode,restoreCounts,restoreSkipped};
  const holder=document.createElement('div');holder.innerHTML='<div class="modal-overlay" id="modalExerciseActionsFlow"><div class="modal flow-action-sheet"><div class="modal-title" id="flowExerciseTitle">Ações do exercício</div><div id="flowExerciseMain"></div><div id="flowExerciseSwap" hidden><label for="flowSwapQuery">Buscar substituto</label><input type="search" id="flowSwapQuery" placeholder="Nome ou grupo muscular…" autocomplete="off"><div id="flowSwapResults"></div><button type="button" class="btn btn-ghost" data-flow-new-exercise>＋ Criar exercício</button><button type="button" class="btn btn-primary" id="flowSwapApply" data-flow-swap-apply disabled>Escolha o substituto</button><button type="button" class="btn btn-ghost" data-flow-swap-back>Voltar às ações</button></div><div class="modal-footer"><button type="button" class="btn btn-ghost" onclick="fecharModal(\'modalExerciseActionsFlow\')">Fechar</button></div></div></div>';document.body.append(...holder.children);
  document.getElementById('flowSwapQuery').addEventListener('input',()=>{document.getElementById('flowNewExerciseFields').hidden=true;document.getElementById('flowSwapResults').hidden=false;document.getElementById('flowSwapApply').hidden=false;renderSwap();});
  document.getElementById('flowSwapApply').insertAdjacentHTML('beforebegin','<div id="flowNewExerciseFields" class="flow-new-exercise" hidden><label for="flowNewExerciseName">Nome do novo exercício</label><input id="flowNewExerciseName" type="text" maxlength="80" autocomplete="off"><label for="flowNewExerciseGroup">Grupo muscular</label><select id="flowNewExerciseGroup"></select><button type="button" class="btn btn-outline" data-flow-create-swap>Criar e substituir as pendentes</button></div>');
  const swapButton=document.querySelector('[data-flow-new-exercise]'),newFields=document.getElementById('flowNewExerciseFields'),applyButton=document.getElementById('flowSwapApply');document.getElementById('flowSwapQuery').after(swapButton);swapButton.after(newFields);document.querySelector('#modalExerciseActionsFlow .modal-footer').prepend(applyButton);applyButton.hidden=true;
  document.addEventListener('click',event=>{
    const action=event.target.closest('#modalExerciseActionsFlow button'),review=event.target.closest('[data-flow-review]');
    if(review){const issue=document.getElementById('flowWorkoutReview')._issues?.[Number(review.dataset.flowReview)];if(issue)jump(issue.row.closest('.exercicio-card'),issue.row);return;}
    if(!action||!validTarget())return;
    if(action.dataset.flowView){table=action.dataset.flowView==='table';tableSession=window._treinoSessionId;tableMode();fecharQuickInput();decorate();salvarRascunho();renderActions();}
    if(action.hasAttribute('data-flow-skip'))skipFromMenu(action.dataset.flowSkip);
    if(action.hasAttribute('data-flow-add-set'))addSet();
    if(action.hasAttribute('data-flow-swap-open')){document.getElementById('flowSwapResults').hidden=false;openSwap();}
    if(action.hasAttribute('data-flow-swap-choice')){document.getElementById('flowNewExerciseFields').hidden=true;document.getElementById('flowSwapApply').hidden=false;replacement=action.dataset.flowSwapChoice;renderSwap();}
    if(action.hasAttribute('data-flow-swap-apply'))applySwap();
    if(action.hasAttribute('data-flow-swap-back')){document.getElementById('flowSwapApply').hidden=true;document.getElementById('flowExerciseSwap').hidden=true;document.getElementById('flowExerciseMain').hidden=false;renderActions();}
    if(action.hasAttribute('data-flow-history')){fecharModal('modalExerciseActionsFlow');target.querySelector('[onclick*="toggleHistoricoExercicio"]')?.click();}
    if(action.hasAttribute('data-flow-set-detail')){const row=rows(target).find(r=>number(r)===Number(action.dataset.flowSetDetail));if(row){table=false;tableMode();jump(target,row);}}
    if(action.hasAttribute('data-flow-new-exercise')){replacement='';renderSwap();document.getElementById('flowSwapApply').hidden=true;document.getElementById('flowSwapResults').hidden=true;document.getElementById('flowNewExerciseFields').hidden=false;document.getElementById('flowNewExerciseName').focus();}
    if(action.hasAttribute('data-flow-create-swap'))applySwap(true);
    if(action.hasAttribute('data-flow-skip-ex')&&canEdit()){
      const card=target;if(rows(card).some(done)&&!card.classList.contains('skipped')){const run=()=>{if(!validTarget()||!canEdit())return;rows(card).filter(seriePendenteSessao).forEach(row=>setSkipped(row,true,{restore:true}));changed();renderActions();};confirmarAcao('Pular séries restantes?','Somente as séries ainda não concluídas serão puladas; as concluídas serão preservadas.',run);}
      else{stopAffectedRest(card);const button=card.querySelector('[onclick*="togglePularExercicio"]');if(button)button.click();changed();if(validTarget())renderActions();}
    }
  });
  document.addEventListener('keydown',event=>{if(!tableMode()||event.key!=='Enter'||!event.target.matches('#exerciciosAtivos .ativo-carga,#exerciciosAtivos .ativo-reps'))return;event.preventDefault();const fields=[...document.querySelectorAll('#exerciciosAtivos .ativo-carga,#exerciciosAtivos .ativo-reps')].filter(el=>!el.disabled&&el.getClientRects().length),index=fields.indexOf(event.target);if(fields[index+1]){fields[index+1].focus();fields[index+1].select();}else event.target.blur();});
})();
