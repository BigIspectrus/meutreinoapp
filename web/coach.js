(()=>{
'use strict';
const $=id=>document.getElementById(id),fmt=n=>Number.isFinite(n)?n.toLocaleString('pt-BR',{maximumFractionDigits:1}):'—',avg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
const date=d=>d.split('-').reverse().join('/'),sessions=rows=>Object.values(agruparSessoes(rows)).sort((a,b)=>getSessionTimestamp(b)-getSessionTimestamp(a));
const sec=r=>r.setStartedAt&&r.completedAt>r.setStartedAt?(r.completedAt-r.setStartedAt)/1000:null;
const work=r=>normalizarSetType(r.setType)==='workset';
const history=(ex,mode)=>sessions(getHist().filter(r=>r.exercicio===ex&&(r.machine17||'')===(window.machineName17?.(ex)||'')&&tipoCargaRegistro(r)===mode&&work(r)&&r.data<=hoje()));
function advice(ex,mode,groups,templateId=groups[0]?.[0]?.templateId){
 const selected=groups.filter(g=>g[0]?.templateId===templateId);
 const rows=selected[0];
 if(!rows?.length)return 'Ainda sem série comparável nesta ficha';
 if(!templateId)return 'Sessão avulsa · confira os valores anteriores.';
 const template=getTreinosSalvos().find(t=>t.id===templateId);
 const range=String(template?.repRangeMap?.[ex]||'').split(/\s*[-–]\s*/).map(Number);
 const inc=mode==='plates'?1:Number(localStorage.getItem('pulseStep:'+ex)||template?.incrementMap?.[ex]);
 const load=Number(rows[0].carga),unit=' '+(EXERCISE_LOAD_MODES[mode]?.suffix||'kg');
 if(mode==='assistance'||mode==='legacy'||!(load>0))return 'Consulte as séries anteriores para comparar.';
 if(rows.some(r=>Number(r.carga)!==load))return 'Cargas variadas · confira série a série';
 const base='Referência · '+fmt(load)+unit;
 if(!(range[0]>0&&range[1]>=range[0]&&inc>0&&Number.isFinite(inc)))return base+' · defina faixa e incremento na ficha';
 const plan=Number(template.seriesMap?.[ex]||template.series)||rows.length;
 const enough=group=>group.length>=plan&&group.every(r=>r.cyclePhase!=='light'&&Number(r.carga)===load&&Number(r.reps)>=range[1]&&numeroOpcionalAnalise(r.rir)>=1);
 if(!enough(rows))return base+' · '+range.join('–')+' reps';
 const prior=selected[1];
 if(!prior||prior.length!==rows.length||!enough(prior))return base+' · repita o topo da faixa com RIR ≥ 1';
 return 'Sugestão · '+fmt(load+inc)+unit+' · 2 sessões no topo com RIR ≥ 1';
}
window.progression173=advice;

function compareSets(current,prior){
 const order=a=>[...a].sort((a,b)=>Number(a.numSerie)-Number(b.numSerie));
 const a=order(current),b=order(prior);
 if(!a.length||a.length!==b.length||a.some((r,i)=>+r.numSerie!==+b[i].numSerie||!(r.reps>0&&b[i].reps>0)))return null;
 const mode=tipoCargaRegistro(a[0]);
 if(mode==='legacy')return null;
 const load=a.map((r,i)=>+(+r.carga-b[i].carga).toFixed(3));
 const reps=a.map((r,i)=>+r.reps-b[i].reps);
 const signed=n=>(n>0?'+':'')+fmt(n);
 const effort=a.map((r,i)=>[numeroOpcionalAnalise(r.rir),numeroOpcionalAnalise(b[i].rir)]);
 const delta=effort.every(pair=>pair.every(Number.isFinite))?avg(effort.map(([x,y])=>x-y)):null;
 const detail=delta!=null?' · RIR médio '+(delta?signed(delta):'igual'):'';
 if(load.every(x=>x===0)){
  const n=reps.reduce((s,x)=>s+x,0);
  return {direction:Math.sign(n),label:n?signed(n)+' reps no total':'Mesmo total de reps',detail:'Mesmas cargas · '+a.length+' séries'+detail}
 }
 if(load.every(x=>x===load[0])&&reps.every(x=>x===0)){
  return {direction:Math.sign(load[0])*(mode==='assistance'?-1:1),label:signed(load[0])+' '+EXERCISE_LOAD_MODES[mode].suffix,detail:'Mesmas repetições'+detail}
 }
 return {direction:null,label:'Cargas e séries',detail:a.map((r,i)=>fmt(+b[i].carga)+' × '+b[i].reps+' → '+fmt(+r.carga)+' × '+r.reps).join(' · ')+detail}
}
function spark(values){
 if(values.length<2)return '';
 const min=Math.min(...values),max=Math.max(...values);
 const pts=values.map((v,i)=>[8+i*284/(values.length-1),max===min?36:65-57*(v-min)/(max-min)]);
 return '<svg viewBox="0 0 300 74" role="img" aria-label="Evolução das cargas" style="width:100%;color:var(--primary)"><polyline fill="none" stroke="currentColor" stroke-width="3" points="'+pts.map(p=>p.join(',')).join(' ')+'"/>'+pts.map(([x,y])=>'<circle fill="currentColor" cx="'+x+'" cy="'+y+'" r="4"/>').join('')+'</svg>';
}
function sheet(ex){
 const profile=getPerfilExercicio(ex),all=getHist().filter(r=>r.exercicio===ex&&work(r)),modes=[...new Set([tipoCargaExercicio(ex),...all.map(tipoCargaRegistro)])];
 $('coachExercise').innerHTML='<select aria-label="Tipo de carga" id="coachMode">'+modes.map(m=>'<option value="'+m+'">'+esc(EXERCISE_LOAD_MODES[m].label)+'</option>').join('')+'</select><div id="coachHistory"></div><p>'+esc([...(profile.setup||[]),profile.notes].filter(Boolean).join(' · '))+'</p><button class="btn btn-outline" id="coachSetup">Foto, regulagens e notas</button>';
 $('coachSetup').onclick=()=>abrirPerfilExercicio(ex);
 function draw(){
  const mode=$('coachMode').value,groups=history(ex,mode),peaks=groups.map(g=>Math.max(...g.map(r=>Number(r.carga)||0)));
  $('coachHistory').innerHTML='<p>'+esc(advice(ex,mode,groups))+'</p>'+(!groups.length?'Sem histórico neste padrão.':'<b>'+groups.length+' sessões · '+(mode==='assistance'?'Menor assistência '+fmt(Math.min(...groups.flat().map(r=>Number(r.carga)))):'Maior carga '+fmt(Math.max(...peaks)))+'</b>'+spark(peaks.slice(0,16).reverse())+'<p>Pico por sessão · até 16 treinos recentes</p><div class="coach-list">'+groups.map(g=>'<p>'+date(g[0].data)+' · '+g.map(r=>fmt(Number(r.carga))+' × '+Number(r.reps)).join(' / ')+'</p>').join('')+'</div>');
 }
 $('coachMode').onchange=draw;draw();
}
function sleepAndEffort(){
 const recent=getHist().filter(r=>r.data>=dataOffsetNutricao(hoje(),-89)&&r.data<=hoje()&&work(r));
 const sleep=new Map((parseJSONSeguro(localStorage.getItem('healthRecoveryCacheV12')||'{}',{})?.daily||[]).map(d=>[d.date,Number(d.sleepMinutes)]));
 const pairs=new Map();
 for(const g of sessions(recent)){
  const r=g[0],minutes=sleep.get(r.data);if(!r.templateId||!(minutes>0))continue;
  const key=JSON.stringify([r.templateId,[...new Set(g.map(x=>[x.exercicio,tipoCargaRegistro(x)].join('/')))].sort()]);
  if(!pairs.has(key))pairs.set(key,[]);
  pairs.get(key).push({minutes,name:r.templateNome||'Treino',volume:g.reduce((s,v)=>s+volumeRegistro(v),0),reps:avg(g.map(v=>Number(v.reps)))});
 }
 const findings=[];
 for(const group of pairs.values()){
  if(group.length<4)continue;
  group.sort((a,b)=>a.minutes-b.minutes);const n=Math.floor(group.length/2),a=group.slice(0,n),b=group.slice(-n);
  if(a.at(-1).minutes>=b[0].minutes)continue;
  findings.push('<b>'+esc(group[0].name)+' · '+2*n+' sessões</b>'+[a,b].map(x=>'<p>'+fmt(avg(x.map(v=>v.minutes))/60)+' h de sono · '+fmt(avg(x.map(v=>v.reps)))+' reps/série · '+fmt(avg(x.map(v=>v.volume)))+' kg de volume</p>').join(''));
 }
 const muscles=new Map();
 for(const r of recent.filter(r=>r.data>=dataOffsetNutricao(hoje(),-6))){
  for(const name of mapaMuscularRegistro(r).primary){
   if(!muscles.has(name))muscles.set(name,[]);
   muscles.get(name).push(r);
  }
 }
 const signals=[...muscles].map(([name,rows])=>{
  const rirs=rows.map(r=>numeroOpcionalAnalise(r.rir)).filter(Number.isFinite),days=new Set(rows.map(r=>r.data));
  const latest=[...days].sort().at(-1),comparisons=[];
  for(const ex of new Set(rows.map(r=>r.exercicio))){
   const last=rows.find(r=>r.exercicio===ex&&r.data===latest);if(!last)continue;
   const [a,b]=sessions(recent.filter(r=>r.exercicio===ex&&(r.machine17||'')===(window.machineName17?.(ex)||'')&&tipoCargaRegistro(r)===tipoCargaRegistro(last)&&Number(r.carga)===Number(last.carga)));
   if(a&&b&&a[0].data===latest)comparisons.push(avg(a.map(r=>+r.reps))-avg(b.map(r=>+r.reps)));
  }
  const delta=avg(comparisons),hard=rirs.filter(v=>v<=1).length;
  return '<p><b>'+esc(name)+' · '+rows.length+' séries em '+days.size+' dia(s)</b><br>Último estímulo '+date(latest)+' · '+hard+'/'+rirs.length+' com RIR ≤ 1<br>'+(delta==null?'Sem comparação de carga equivalente':fmt(delta)+' reps/série de diferença na mesma carga')+'<br>'+(delta!==null&&rirs.length>=rows.length*.7?'Cobertura maior':'Dados parciais')+(delta<0&&hard>=2?' · Queda com esforço alto. Confira o contexto antes de progredir.':'')+'</p>';
 });
 return '<h3>Sono e desempenho · 90 dias</h3>'+(findings.join('')||'<p>São necessárias quatro sessões do mesmo modelo com os mesmos exercícios e sono registrado em durações diferentes.</p>')+'<p>Compara as noites mais curtas e mais longas pela data do Health Connect. Associação não indica causa. Placas ficam fora do volume em kg.</p><h3>Recuperação · 7 dias</h3>'+(signals.join('')||'<p>Sem séries de trabalho com músculos principais associados.</p>')+'<p>Indícios de esforço, sem medição direta de recuperação. RIR ausente não entra na contagem.</p>';
}
qRecovery15();
function qRecovery15(){
 const target=document.createElement('section');
 target.className='card';$('sub-recovery').append(target);
 window.drawRecovery15=()=>{target.innerHTML=sleepAndEffort()};
 $('coachPanel').querySelector('summary').textContent='Ficha e histórico por exercício';
}
$('coachPanel').ontoggle=()=>{
 if(!$('coachPanel').open)return;
 const names=exerciciosConhecidosToolkit();
 $('coachContent').innerHTML='<select id="coachPick" aria-label="Exercício">'+names.map(ex=>'<option>'+esc(ex)+'</option>').join('')+'</select><div id="coachExercise"></div>';
 if(names.length){$('coachPick').onchange=()=>sheet($('coachPick').value);sheet(names[0])}
};
const renderWeight=renderizarTelaPeso;
renderizarTelaPeso=function(){
 renderWeight.apply(this,arguments);
 if(_currentTab!=='progresso'||_currentSubTab!=='peso')return;
 const values=getPesosParaTendencia(),week=n=>TreinoMovementData.dates(dataOffsetNutricao(hoje(),-n),7).map(d=>values[d]?.kg).filter(Number.isFinite);
 const a=week(0),b=week(7);
 $('weightPageSummary').insertAdjacentHTML('afterend','<p class="nutrition-note" id="coachWeight">'+(a.length?'Média de 7 dias · '+fmt(avg(a))+' kg ('+a.length+' pesagens)':'Sem pesagens na semana')+(a.length>=2&&b.length>=2?' · '+fmt(avg(a)-avg(b))+' kg em relação aos 7 dias anteriores':'')+'</p>');
 document.querySelectorAll('#coachWeight').forEach((e,i)=>{if(i)e.remove()});
};
const bar=$('oneHandWorkout'),line=document.createElement('div');line.id='coachLive';$('pulseTrack').after(line);
let token='',previous=[],suggestion='';
function live(){
 const state=_oneHandState,row=state?.row;
 if(!row||bar.hidden){line.hidden=true;return}
 const ex=state.card.dataset.ex,mode=capturarTipoCargaSerie(row).mode,key=[state.sessionId,state.token,mode].join('/');
 if(token!==key){token=key;const gs=history(ex,mode);previous=gs.find(g=>g[0]?.templateId===treinoAtivoTemplate?.id)||[];suggestion=treinoAtivoTemplate?.cycle174?.phase==='light'?'Semana de volume reduzido':advice(ex,mode,gs,treinoAtivoTemplate?.id)}
 const prev=previous.find(r=>+r.numSerie===numeroSerieSessao(row)),start=Number(row.dataset.setStartedAt);
 const weight=row.querySelector('.ativo-carga').value,reps=row.querySelector('.ativo-reps').value;
 let msg=previous.length?suggestion:'';
 if(prev&&weight&&reps&&work(prev)&&!suggestion.startsWith('Sugestão')){
  const dw=+weight-Number(prev.carga),dr=+reps-Number(prev.reps);
  msg=dw===0?(dr===0?'Igual à última sessão':(dr>0?'+':'')+dr+' reps na mesma carga'):(dw>0?'+':'')+fmt(dw)+(mode==='plates'?' placas':' kg')+' · '+(dr>0?'+':'')+dr+' reps';
 }
 if(start&&state.action==='complete')msg='Em execução · '+Math.max(0,Math.floor((Date.now()-start)/1000))+' s'+(msg?'  |  '+msg:'');
 line.hidden=!msg||state.action==='resume';if(line.textContent!==msg)line.textContent=msg;
}
setInterval(()=>{if(!document.hidden&&treinoAtivoTemplate&&_currentTab==='treinar')live()},500);
new MutationObserver(()=>{
 if(!$('modalResumoSessao').classList.contains('open'))return;
 const groups=sessions(getHist()),rows=groups.find(g=>g[0].sessionId===window._lastFinishedSessionId)||[];
 if(!rows.length){$('coachSummary').replaceChildren();const h=$('coachSummary').closest('details')?.querySelector('summary');if(h)h.textContent='Análise detalhada';return}
 const comparisons=[];
 const byExercise=new Map();
 for(const r of rows.filter(work)){
  const key=JSON.stringify([r.exercicio,r.machine17||'',tipoCargaRegistro(r)]);
  if(!byExercise.has(key))byExercise.set(key,[]);
  byExercise.get(key).push(r)
 }
 for(const [key,items] of byExercise){
  const [ex,machine,mode]=JSON.parse(key);
  const match=r=>r.exercicio===ex&&work(r)&&(r.machine17||'')===machine&&tipoCargaRegistro(r)===mode&&r.templateId===items[0].templateId;
  const previous=groups.find(g=>g!==rows&&getSessionTimestamp(g)<getSessionTimestamp(rows)&&g.some(match));
  const result=compareSets(items,previous?.filter(match)||[]);
  const times=items.map(sec).filter(Number.isFinite);
  comparisons.push({name:ex+(machine?' · '+machine:''),result,times})
 }
 const target=$('coachSummary'),details=target.closest('details'),headline=details?.querySelector('summary');
 const improved=comparisons.filter(x=>x.result?.direction>0).length;
 const total=comparisons.filter(x=>Number.isFinite(x.result?.direction)).length;
 if(headline)headline.textContent=total?'Desempenho · '+improved+' de '+total+' em alta':'Séries e tempos por exercício';
 if(details)details.open=false;
 target.replaceChildren();
 for(const {name,result,times} of comparisons){
  const card=document.createElement('article'),title=document.createElement('strong');
  title.textContent=result?.label||'Sem comparação equivalente';
  if(result?.direction>0)title.style.color='var(--success)';
  card.append(name,title,result?.detail||'Confira a ficha, a carga e a quantidade de séries.');
  if(times.length)card.append(document.createElement('br'),fmt(avg(times))+' s por série');
  target.append(card)
 }
 if(!comparisons.length)target.textContent='Nenhuma série de trabalho para comparar.';
}).observe($('modalResumoSessao'),{attributes:true,attributeFilter:['class']});

function weekly15(){
 const from=dataOffsetNutricao(_nutritionDate,-((new Date(_nutritionDate+'T12:00:00').getDay()+6)%7));
 const dates=Array.from({length:7},(_,i)=>dataOffsetNutricao(from,i)),entries=getRegistrosNutricao(),marks=getEstadoDiasNutricao();
 let balance=0,days=0;
 const log=dates.map(d=>{
  const rows=entries.filter(e=>e.date===d),goal=getMetasNutricao(d)?.kcal,complete=estadoDiaNutricao(d,rows,marks).state==='complete';
  const diff=totaisNutricao(rows).kcal-goal;
  if(complete&&goal){balance+=diff;days++}
  return '<span class="day-stat">'+date(d)+'<b>'+(complete&&goal?(diff>0?'+':'')+fmt(diff)+' kcal':!goal?'Sem meta':rows.length?'Parcial':'—')+'</b></span>';
 }).join('');
 return '<h3>Saldo da semana</h3><strong>'+(days?(balance>0?'+':'')+fmt(balance)+' kcal em '+days+' dia(s)':'Sem dias concluídos com meta')+'</strong><p>Consumo menos meta dos dias concluídos.</p>'+log;
}
window.weekBalance15=()=>{
 let box=$('balance15');
 if(!box){box=document.createElement('section');box.id='balance15';box.className='card';$('nutritionWeekly').before(box)}
 box.innerHTML=weekly15();
};
function foodTools(){
 if($('aba-nutricao').dataset.page==='3')window.weekBalance15();
 if(!$('coachFood').open)return;
 const foods=catalogoTextoRefeicao().sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')),options=foods.map((f,i)=>'<option value="'+i+'">'+esc(f.name+(f.brand?' · '+f.brand:''))+'</option>').join('');
 $('coachFoodBody').innerHTML='<h3>Compras para 7 dias</h3><label>Começar em<input id="shoppingDate" type="date" value="'+_nutritionDate+'"></label><div id="shoppingList"></div><h3>Substituir por equivalência</h3><label>Alimento original<select id="equivA">'+options+'</select></label><label>Quantidade em gramas<input type="number" min="0" step="any" value="100" id="equivGrams"></label><label>Igualar<select id="equivKey"><option value="kcal100">Calorias</option><option value="protein100">Proteína</option><option value="carbs100">Carboidratos</option><option value="fat100">Gorduras</option></select></label><label>Substituto<select id="equivB">'+options+'</select></label><p id="equivResult" role="status"></p>';
 function shop(){
  const start=$('shoppingDate').value;if(!start)return;
  const sums=new Map(),end=dataOffsetNutricao(start,6);
  for(const plan of getPlanosAlimentares().filter(p=>p.date>=start&&p.date<=end&&estadoConsumoPlano(p)==='pending')){
   for(const item of plan.items){
    const id=item.foodId||item.name,old=sums.get(id)||{name:item.name,grams:0};
    old.grams+=Number(item.grams);sums.set(id,old);
   }
  }
  $('shoppingList').innerHTML='<p>Até '+date(end)+' · planos pendentes, em peso de consumo. Receitas aparecem prontas, sem decompor ingredientes.</p>'+([...sums].map(([id,item],i)=>'<label class="day-stat"><input type="checkbox" data-index="'+i+'">'+esc(item.name)+' <b>'+fmt(item.grams)+' g</b></label>').join('')||'Nenhuma refeição planejada neste período.');
  const all=[...sums];
  $('shoppingList').querySelectorAll('input').forEach((el,i)=>{
   const key='basket14:'+JSON.stringify([start,all[i][0],all[i][1].grams]);el.checked=localStorage.getItem(key)==='1';el.onchange=()=>el.checked?localStorage.setItem(key,'1'):localStorage.removeItem(key);
  });
 }
 $('shoppingDate').onchange=shop;shop();
 $('equivB').selectedIndex=1;
 function equivalent(){
  const a=foods[$('equivA').value],b=foods[$('equivB').value],k=$('equivKey').value,g=Number($('equivGrams').value),result=g*a?.[k]/b?.[k];
  $('equivResult').textContent=Number.isFinite(result)&&result>0?fmt(g)+' g de '+a.name+' equivalem a '+fmt(result)+' g de '+b.name+' apenas em '+$('equivKey').selectedOptions[0].textContent.toLowerCase()+'.':'Confira a quantidade e se os dois alimentos possuem esse nutriente.';
 }
 for(const id of ['equivA','equivB','equivKey','equivGrams'])$(id).oninput=equivalent;
 equivalent();
}
$('coachFood').ontoggle=foodTools;
const oldFood=renderizarNutricao;
renderizarNutricao=function(){oldFood.apply(this,arguments);foodTools()};
})();
