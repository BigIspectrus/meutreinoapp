/* TreinoApp 15.4 — o relatório recebe somente os campos autorizados. */
(()=>{
'use strict';
const fields={training:'Treinos e séries',effort:'RIR e RPE',rest:'Descanso e execução',hr:'Frequência cardíaca e recuperação',food:'Alimentos e macros',weight:'Peso',move:'Passos e cardio',sleep:'Sono, VFC e FC de repouso',water:'Água',notes:'Anotações e nomes dos treinos',name:'Nome do perfil'};
const num=v=>v==null||v===''||!Number.isFinite(+v)?null:+v;
const positive=v=>num(v)>0?+v:null;
function collect(options){
 const days=new Map(),at=date=>{if(!days.has(date))days.set(date,{date});return days.get(date)};
 const out={options,days:[],name:options.name?getPerfil().nome||'':''};
 if(options.weight)for(const [date,v] of Object.entries(getPesosParaTendencia()))if(positive(v.kg))at(date).kg=+v.kg;
 if(options.food)for(const f of getRegistrosNutricao()){
  const d=at(f.date);(d.foods??=[]).push({time:f.time,meal:NUTRITION_MEALS.find(m=>m.id===f.mealType)?.label||'Refeição',food:f.name,g:num(f.grams),kcal:num(f.kcal),protein:num(f.protein),carbs:num(f.carbs),fat:num(f.fat)})
 }
 if(options.move){
  const a=getAtividadeHealth();
  for(const x of a.daily){
   if(num(x.steps)!=null)at(x.date).steps=+x.steps;
   if(x.cardioKnown)at(x.date).cardio=0
  }
  for(const x of a.sessions){
   const d=at(x.date);(d.activities??=[]).push({kind:TreinoActivityData.kinds[x.kind]||x.kind,minutes:num(x.minutes),kcal:num(x.kcal)});
   d.cardio=(d.cardio||0)+1
  }
 }
 if(options.sleep)for(const s of parseJSONSeguro(localStorage.getItem('healthRecoveryCacheV12')||'{}',{})?.daily||[]){
  Object.assign(at(s.date),{sleep:positive(s.sleepMinutes),rhr:positive(s.restingHr),hrv:positive(s.hrvMs)})
 }
 if(options.water){
  const water=parseJSONSeguro(localStorage.getItem('hydrationV1219')||'{}',{});
  for(const date of Object.keys(water?.days||{})){
   const w=TreinoHydration.summary(date);if(w.entries.length)at(date).water=w.totalMl
  }
 }
 if(options.notes)for(const [date,note] of Object.entries(parseJSONSeguro(localStorage.getItem('ui152notes')||'{}',{})||{}))at(date).note=note;
 if(options.training){
  const links=options.hr?getHealthLinks():{};
  for(const [key,rows] of Object.entries(agruparSessoes(getHist()))){
   const first=rows[0],d=at(first.data),health=links[key]||{},samples=options.hr?normalizarAmostrasHealth(health):[];
   const recovery=new Map(samples.length?calcularRecuperacaoSeries(rows,samples).filter(x=>x.id).map(x=>[x.id,x]):[]);
   const session={minutes:positive(boundsSessao(rows).durationSec/60),sets:[]};
   if(options.notes)Object.assign(session,{title:first.templateNome,note:first.sessionNote});
   if(options.hr)Object.assign(session,{avg:positive(health.avgHr),peak:positive(health.maxHr)});
   (d.sessions??=[]).push(session);
   const counters=new Map();
   for(const r of rows){
    const type=normalizarSetType(r.setType),mode=tipoCargaRegistro(r),counter=JSON.stringify([r.exercicio,type,mode]);
    const ordinal=(counters.get(counter)||0)+1;counters.set(counter,ordinal);
    const set={exercise:r.exercicio,group:r.grupo||'Sem grupo',mode,type,kind:setTypeLabel(type),ordinal,n:r.numSerie||ordinal,load:num(r.carga),reps:num(r.reps),volume:volumeRegistro(r)||null};
    if(options.effort)Object.assign(set,{rir:num(r.rir),rpe:num(r.rpe)});
    if(options.rest&&r.timingQuality==='exact'&&r.setStartedAt>0)Object.assign(set,{rest:num(r.restBeforeSec),seconds:positive((r.completedAt-r.setStartedAt)/1000)});
    if(options.hr){
     const rec=recovery.get(r.id);
     if(rec&&r.completedAt>0&&r.timingQuality!=='legacy')Object.assign(set,{end:positive(rec.endHr),drop:num(rec.rec60)});
     if(r.setStartedAt>0&&r.completedAt>r.setStartedAt){
      const points=samples.filter(x=>x.timeMs>=r.setStartedAt&&x.timeMs<=r.completedAt);
      if(points.length){set.hr=points.reduce((a,x)=>a+x.bpm,0)/points.length;set.max=Math.max(...points.map(x=>x.bpm))}
     }
    }
    session.sets.push(set)
   }
  }
 }
 out.days=[...days.values()].filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d.date)&&d.date<=hoje()).sort((a,b)=>a.date.localeCompare(b.date));
 return out
}
// Função autocontida, usada também no HTML salvo sem acesso ao aplicativo.
function dashboard(root,data,initial,host){
 const $=(tag,text='',cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
 const button=(t,fn)=>{const b=$('button',t);b.type='button';b.onclick=fn;return b};
 const row=(...nodes)=>{const el=$('div','','bar');el.append(...nodes);return el};
 const fmt=(n,suffix='')=>Number.isFinite(n)?n.toLocaleString('pt-BR',{maximumFractionDigits:1})+suffix:'—';
 const br=date=>date.split('-').reverse().join('/');
 const offset=(date,n)=>new Date(Date.parse(date+'T12:00:00Z')+86400000*n).toISOString().slice(0,10);
 const valid=Number.isFinite,values=a=>a.filter(valid),sum=a=>values(a).length?values(a).reduce((x,y)=>x+y,0):null;
 const avg=a=>{const v=values(a);return v.length?sum(v)/v.length:null};
 const max=a=>values(a).length?values(a).reduce((x,y)=>Math.max(x,y)):null;
 const mean=(a,key)=>avg(a.map(x=>x[key]));
 const opts=data.options;
 const units={legacy:'kg (?)',total:'kg',discs:'kg anilhas',plates:'placas',dumbbell:'kg/halter',side:'kg/lado',body:'kg adicionais',weighted:'kg adicionais',assistance:'kg assistência'};
 const key=r=>JSON.stringify([r.exercise,r.mode,r.type]),label=r=>r.exercise+' · '+units[r.mode]+' · '+r.kind;
 const group=(list,by)=>{const m=new Map();for(const r of list){const k=by(r);if(!m.has(k))m.set(k,[]);m.get(k).push(r)}return m};
 const all=data.days.map(d=>{
  const sets=(d.sessions||[]).flatMap((s,i)=>s.sets.map(r=>({...r,date:d.date,session:i+1,kg:d.kg,estimate:r.load>0&&r.reps>=1&&r.reps<=10&&!['plates','assistance'].includes(r.mode)?r.load*(r.reps===1?1:1+r.reps/30):null})));
  const totals={};for(const k of ['kcal','protein','carbs','fat'])totals[k]=sum((d.foods||[]).map(f=>f[k]));
  return {...d,...totals,sets,volume:sum(sets.map(r=>r.volume)),count:d.sessions?.length,rest:mean(sets,'rest'),rir:mean(sets,'rir'),drop:mean(sets,'drop')}
 });
 // Índice dentro de cada exercício, tipo de série e modo, com referência fixa na janela.
 function index(days){
  const base=new Map();
  for(const d of days){
   const ratios=[];
   for(const [id,sets] of group(d.sets.filter(x=>x.type==='workset'&&x.estimate>0),key)){
    const best=max(sets.map(x=>x.estimate));
    if(base.has(id))ratios.push(100*best/base.get(id));else base.set(id,best)
   }
   d.strength=avg(ratios);d.relative=valid(d.strength)&&d.kg?d.strength/d.kg:null
  }
 }

 const theme=button('Tema',()=>{root.classList.toggle('light');if(!host)document.body.classList.toggle('light')});
 const heading=$('header');heading.append($('small','TREINOAPP   /   DESEMPENHO'),$('h1',data.name||'Minha evolução'));
 const nav=$('nav'),main=$('main'),start=$('input'),end=$('input'),period=$('select');
 for(const n of [7,14,30,60,90,180,0])period.add(new Option(n?n+' dias':'Personalizado',n));
 start.type=end.type='date';start.value=initial.start;end.value=initial.end;period.value=String([7,14,30,60,90,180].find(n=>offset(initial.end,1-n)===initial.start)||0);
 start.setAttribute('aria-label','Início');end.setAttribute('aria-label','Fim');period.setAttribute('aria-label','Período');
 let tab='Visão geral',current,exercise='',selectedGroup='',metric='',previous=[],rows=[],sets=[],summary=[],available=[];
 const filter=row(period,start,end);
 const rangeToggle=button('Datas',()=>{start.hidden=end.hidden=!start.hidden});
 filter.insertBefore(rangeToggle,start);start.hidden=end.hidden=period.value!=='0';
 if(host)heading.append(row(button('‹ Voltar',host.close),theme,button('Exportar',()=>host.export(current)),button('Dados',host.choose)));
 else heading.append(row(theme,button('Imprimir / PDF',()=>window.print()),button('CSV',()=>download())));
 root.append(heading,filter,nav,main);
 const caption=t=>main.append($('p',t));
 function table(title,heads,body,target=main){
  if(title)target.append($('h2',title));
  if(!body.length){target.append($('p','Sem registros suficientes no período.'));return}
  const wrap=$('div','','scroll'),t=$('table'),line=$('tr');
  heads.forEach(h=>line.append($('th',h)));t.append(line);
  for(const cells of body){const tr=$('tr');for(const c of cells)tr.append($('td',c??'—'));t.append(tr)}
  wrap.append(t);target.append(wrap)
 }
 function cards(pairs){
  const grid=$('div','','cards');
  for(const [title,value,hint] of pairs){const c=$('article');c.append($('small',title),$('strong',value),$('small',hint||''));grid.append(c)}
  main.append(grid)
 }
 const metrics={kg:'Peso (kg)',strength:'Força (índice)',volume:'Volume (kg)',kcal:'Consumo (kcal)',protein:'Proteína (g)',steps:'Passos',sleep:'Sono (min)',rest:'Intervalo (s)',drop:'Queda FC (bpm)',rir:'RIR',water:'Água (mL)'};
 function chart(list,names){
  const keys=Object.keys(names).filter(k=>list.some(x=>valid(x[k])));if(!keys.length)return;
  const pick=$('select');pick.setAttribute('aria-label','Métrica do gráfico');keys.forEach(k=>pick.add(new Option(names[k],k)));
  if(keys.includes(metric))pick.value=metric;
  const canvas=$('canvas'),tip=$('output');canvas.width=780;canvas.height=270;canvas.style.touchAction='pan-y';
  main.append(pick,canvas,tip);
  const draw=idx=>{
   const k=pick.value,pts=list.filter(x=>valid(x[k])),vs=pts.map(p=>p[k]),low=Math.min(...vs),high=max(vs);
   const ctx=canvas.getContext('2d');ctx.clearRect(0,0,780,270);ctx.font='21px sans-serif';ctx.fillStyle=getComputedStyle(root).color;
   const x=i=>100+i*650/Math.max(1,pts.length-1),y=v=>high===low?117:202-168*(v-low)/(high-low);
   for(const v of new Set([low,high])){ctx.fillText(fmt(v),1,y(v)+6);ctx.fillRect(98,y(v),660,1)}
   ctx.fillText(br(pts[0].date),100,253);if(pts.length>1)ctx.fillText(br(pts.at(-1).date),630,253);
   ctx.lineWidth=4;ctx.strokeStyle='#3299df';ctx.beginPath();pts.forEach((p,i)=>ctx.lineTo(x(i),y(p[k])));ctx.stroke();
   const j=idx==null?pts.length-1:Math.max(0,Math.min(pts.length-1,Math.round(idx*(pts.length-1))));
   pts.forEach((p,i)=>{ctx.beginPath();ctx.fillStyle=i===j?'#eb9346':'#3299df';ctx.arc(x(i),y(p[k]),i===j?9:4,0,Math.PI*2);ctx.fill()});
   tip.textContent=br(pts[j].date)+' · '+names[k]+' · '+fmt(pts[j][k])+' · '+pts.length+' registros'
  };
  pick.onchange=()=>{metric=pick.value;draw()};canvas.onpointerdown=canvas.onpointermove=e=>draw((e.offsetX*780/canvas.clientWidth-100)/650);draw()
 }

 function totals(ds){
  const s=ds.flatMap(d=>d.sets),n=ds.reduce((a,d)=>a+(d.count||0),0);
  return {Treinos:n||null,'Séries':s.length||null,'Volume (kg)':sum(s.map(r=>r.volume)),'Peso médio (kg)':mean(ds,'kg'),'Força (índice)':mean(ds,'strength'),'Descanso (s)':mean(s,'rest'),RIR:mean(s,'rir'),'Queda FC 60 s':mean(s,'drop'),'kcal / dia':mean(ds,'kcal'),'Proteína (g)':mean(ds,'protein'),'Passos / dia':mean(ds,'steps'),'Sono (min)':mean(ds,'sleep'),'Água (mL)':mean(ds,'water')}
 }
 function compare(){
  const a=totals(rows),b=totals(previous);
  summary=Object.keys(a).filter(k=>valid(a[k])||valid(b[k])).map(k=>[k,fmt(a[k]),fmt(b[k]),valid(a[k])&&valid(b[k])?fmt(a[k]-b[k]):'—']);
  return summary
 }
 function insights(){
  const pairs=[],d=mean(rows,'kg'),old=mean(previous,'kg');
  const then=group(previous.flatMap(x=>x.sets),key);
  for(const [id,arr] of group(sets,key)){
   const first=then.get(id);if(!first||arr[0].type!=='workset')continue;
   const a=max(first.map(x=>x.estimate)),b=max(arr.map(x=>x.estimate));
   if(a&&b)pairs.push([arr[0].exercise+' · '+units[arr[0].mode],a,b,100*(b/a-1)])
  }
  const lines=[];
  if(d&&old)lines.push('Peso médio '+fmt(old)+' → '+fmt(d)+' kg ('+fmt(d-old)+' kg).');
  if(pairs.length){
   const up=pairs.filter(x=>x[3]>1).length,down=pairs.filter(x=>x[3]<-1).length;
   lines.push('Melhor 1RM estimado por exercício e modo · '+up+' subiram, '+(pairs.length-up-down)+' estáveis (±1%) e '+down+' caíram.');
   if(d&&old)lines.push('Variação média da força relativa ao peso médio · '+fmt(avg(pairs.map(x=>100*(x[2]/d/(x[1]/old)-1))))+'%.')
  }
  return {lines,pairs}
 }
 function overview(){
  const items=compare(),{lines,pairs}=insights();
  items.sort((x,y)=>Number(['Peso médio (kg)','Força (índice)','Treinos'].includes(y[0]))-Number(['Peso médio (kg)','Força (índice)','Treinos'].includes(x[0])));
  cards(items.slice(0,6).map(([k,v,b])=>[k,v,'Anterior · '+b]));
  lines.forEach(caption);chart(rows,metrics);
  if(opts.weight&&opts.training&&rows.some(d=>d.kg)&&sets.length){
   const weeks=group(rows,d=>Math.floor((Date.parse(current.end)-Date.parse(d.date))/604800000));
   const snapshots=[...weeks].map(([i,ds])=>{
    const w=ds.filter(d=>d.kg),meals=ds.filter(d=>valid(d.kcal)),training=ds.filter(d=>d.count);
    const first=offset(current.end,-7*i-6);
    return [br(first<current.start?current.start:first),fmt(mean(w,'kg')),w.length,fmt(mean(training,'strength')),fmt(sum(training.map(x=>x.volume))),fmt(mean(meals,'kcal')),meals.length]
   });
   table('Peso e treino por semana',['A partir de','Peso kg','Pesagens¹','Força','Volume','kcal/dia','Dieta¹'],snapshots);
   caption('¹ Dias registrados. Blocos de até 7 dias, contados do fim do período. Semanas parciais e mudanças nos exercícios podem alterar as médias.')
  }
  table('Comparação entre períodos',['Indicador','Atual','Anterior','Dif.'],items);
  caption('Anterior · '+br(current.before)+' a '+br(offset(current.start,-1))+'. Médias apenas dos dias ou séries com dados. Ausências não contam como zero.');
  if(pairs.length)table('Força × peso',['Exercício','1RM antes','1RM atual','Δ'],pairs.map(([n,a,b,c])=>[n,fmt(a),fmt(b),fmt(c,'%')]));
  caption('1RM estimado pela fórmula de Epley em séries de trabalho de 1 a 10 repetições, sem placas nem assistência. Índice 100 = primeira marca de cada exercício nos dois períodos. A média depende dos exercícios repetidos no dia. Não mede composição corporal.');
  if(opts.notes)for(const d of rows)if(d.note)caption(br(d.date)+' · '+d.note)
 }
 function exercises(){
  const muscles=$('select'),pick=$('select');
  muscles.add(new Option('Todos os grupos',''));for(const g of new Set(sets.map(r=>r.group)))muscles.add(new Option(g,g));
  muscles.value=selectedGroup;if(muscles.selectedIndex<0)muscles.selectedIndex=0;
  const groups=group(sets.filter(r=>!muscles.value||r.group===muscles.value),key);
  for(const [id,s] of groups)pick.add(new Option(label(s[0]),id));
  if(groups.has(exercise))pick.value=exercise;
  muscles.onchange=()=>{selectedGroup=muscles.value;render()};pick.onchange=()=>{exercise=pick.value;render()};
  main.append(muscles,pick);
  const list=groups.get(pick.value);if(!list)return caption('Registre séries para acompanhar suas cargas.');
  const unit=units[list[0].mode],bySession=[];
  for(const s of group(list,x=>x.date+'#'+x.session).values()){
   const r=s[0],a=r.reps,b=s.at(-1).reps;
   bySession.push({date:r.date,load:max(s.map(x=>x.load)),volume:sum(s.map(x=>x.volume)),reps:sum(s.map(x=>x.reps)),estimate:max(s.map(x=>x.estimate)),rir:mean(s,'rir'),seconds:mean(s,'seconds'),rest:mean(s,'rest'),hr:mean(s,'hr'),peak:max(s.map(x=>x.max)),drop:mean(s,'drop'),relative:r.kg&&max(s.map(x=>x.estimate))?max(s.map(x=>x.estimate))/r.kg:null,change:s.length>1&&a>0&&b>0&&s.every(x=>x.load===r.load)?100*(b/a-1):null})
  }
  const top=max(bySession.map(x=>x.load));
  cards([['Sessões',bySession.length],['Maior carga',fmt(top,' '+unit)],['Melhor 1RM',fmt(max(list.map(x=>x.estimate)))],['RIR médio',fmt(mean(list,'rir'))]]);
  chart(bySession,{load:unit,reps:'Repetições',volume:'Volume (kg)',estimate:'1RM estimado',relative:'1RM / peso do dia',seconds:'Execução (s)',rest:'Intervalo (s)',rir:'RIR',hr:'FC média',peak:'FC máxima',drop:'Queda FC 60 s',change:'Variação de reps (%)'});
  const last=bySession.slice(-3);
  if(last.length===3&&last.every(x=>x.estimate>0)&&Math.max(...last.map(x=>x.estimate))/Math.min(...last.map(x=>x.estimate))<=1.02)caption('As últimas três estimativas de força variaram até 2%. Confira o esforço e as repetições antes de interpretar como estagnação.');
  let best=-Infinity;
  table('Sessões e marcas',['Dia',unit,'Reps','Δ reps','Volume','RIR','Exec. s','Desc. s','FC','Pico','Δ FC'],bySession.map(r=>{
   const pr=r.load>best&&r.load>0&&list[0].mode!=='assistance';if(pr)best=r.load;
   return [br(r.date),fmt(r.load)+(pr?' ★':''),fmt(r.reps),fmt(r.change,'%'),...[r.volume,r.rir,r.seconds,r.rest,r.hr,r.peak,r.drop].map(x=>fmt(x))]
  }));
  caption('★ Maior carga até a data no período. Δ reps compara a última série com a primeira quando todas têm a mesma carga. Volume em kg conforme o modo registrado. kg (?) indica registro antigo.');
  table('Volume por grupo',['Grupo','Séries','kg'],[...group(sets,x=>x.group)].map(([g,s])=>[g,s.length,fmt(sum(s.map(x=>x.volume)))]))
 }
 function recovery(){
  const candidates=sets.filter(s=>s.rest>=0&&valid(s.rest)&&s.ordinal>1&&s.load>0&&s.reps>0);
  const groups=[...group(candidates,x=>JSON.stringify([key(x),x.ordinal,x.load])).values()].filter(a=>new Set(a.map(x=>x.date)).size>=2).sort((a,b)=>b.length-a.length);
  caption('Intervalo antes da série e resultado seguinte. Comparações com mesmo exercício, tipo de série, modo, posição e carga. A queda da FC é medida após a série anterior.');
  if(groups.length){
   const pick=$('select'),box=$('div');
   groups.forEach(([x],i)=>pick.add(new Option(label(x)+' · série '+x.ordinal+' · '+x.load,i)));
   main.append(pick,box);
   pick.onchange=()=>{
    const g=groups[+pick.value];box.replaceChildren();
    const bands=group(g,x=>Math.floor(x.rest/30));
    table('Intervalos observados',['Segundos','N','Reps','RIR','Δ FC','N FC'],[...bands].sort(([a],[b])=>a-b).map(([k,a])=>{
     const drop=values(a.map(x=>{const i=sets.indexOf(x),prev=sets[i-1];return prev?.date===x.date&&prev.session===x.session&&key(prev)===key(x)&&prev.ordinal===x.ordinal-1?prev.drop:null}));
     return [k*30+'–'+(k*30+29),a.length,fmt(mean(a,'reps')),fmt(mean(a,'rir')),fmt(avg(drop)),drop.length]
    }),box)
   };pick.onchange()
  }else caption('Faltam séries equivalentes com intervalos medidos em pelo menos dois dias.');
  chart(rows,{rest:'Intervalo (s)',drop:'Queda FC 60 s',sleep:'Sono (min)',hrv:'VFC (ms)',rhr:'FC de repouso'});
  table('Recuperação e cobertura',['Data','Sono min','VFC','FC repouso','Δ FC','N FC / séries'],rows.filter(d=>d.sets.length||d.sleep||d.rhr||d.hrv).map(d=>[br(d.date),fmt(d.sleep),fmt(d.hrv),fmt(d.rhr),fmt(d.drop),values(d.sets.map(x=>x.drop)).length+' / '+d.sets.length]));
  caption('Δ FC = pico próximo ao fim da série menos FC próxima de 60 s, em bpm. Janelas sem amostras suficientes ou interrompidas ficam em branco. Dados após sincronização.')
 }
 function correlations(){
  const pairs=[['Sono × força','sleep','strength'],['Sono × RIR','sleep','rir'],['Sono × recuperação','sleep','drop'],['Calorias × força','kcal','strength'],['Carboidratos × força','carbs','strength'],['Proteína × força','protein','strength'],['Cardios × força','cardio','strength'],['Passos × variação de peso em 7 dias','steps','delta'],['FC de repouso × força','rhr','strength'],['Volume dos 7 dias anteriores × força','prior','strength'],['Descanso × RIR','rest','rir']];
  const lookup=new Map(rows.map(d=>[d.date,d]));
  for(const d of rows){
   const later=lookup.get(offset(d.date,7))?.kg;
   d.delta=later&&d.kg?later-d.kg:null;
   d.prior=offset(d.date,-7)>=current.start?sum(Array.from({length:7},(_,i)=>lookup.get(offset(d.date,-1-i))?.volume)):null
  }
  table('Relações observadas',['Indicadores','Dias','r','Amostra'],pairs.map(([n,x,y])=>{
   const p=rows.filter(d=>valid(d[x])&&valid(d[y])),a=mean(p,x),b=mean(p,y);
   let ab=0,aa=0,bb=0;for(const r of p){const dx=r[x]-a,dy=r[y]-b;ab+=dx*dy;aa+=dx*dx;bb+=dy*dy}
   const ok=p.length>=7&&aa*bb>0;
   return [n,p.length,ok?(ab/Math.sqrt(aa*bb)).toFixed(2).replace('.',','):'—',p.length<7?'Insuficiente':!ok?'Sem variação':p.length<20?'Pequena':'20+ dias']
  }));
  caption('Correlação de Pearson de −1 a +1. Valor positivo indica movimento na mesma direção. Mínimo de 7 pares com variação, sem preencher dados ausentes. O tamanho da amostra não garante confiabilidade. Dias incompletos, ordem do treino e mudanças de rotina podem influenciar o resultado. Associação não prova causa.')
 }
 function history(){
  const list=$('div');main.append(list);
  for(const d of [...rows].reverse()){
   for(const s of d.sessions||[]){
    const panel=$('details');panel.append($('summary',br(d.date)+' · '+(s.title||'Treino')+' · '+s.sets.length+' séries'));
    panel.ontoggle=()=>{
     if(!panel.open||panel.children.length>1)return;
     panel.append($('p',fmt(s.minutes,' min')+' · FC média '+fmt(s.avg)+' · máxima '+fmt(s.peak)));
     if(s.note)panel.append($('p',s.note));
     table('',['Exercício','Série','Carga','Reps','RIR','RPE','Exec. s','Desc. s','FC','Pico','Δ FC'],s.sets.map(r=>[r.exercise+' · '+r.kind,r.n,fmt(r.load)+' '+units[r.mode],...[r.reps,r.rir,r.rpe,r.seconds,r.rest,r.hr,r.max,r.drop].map(v=>fmt(v))]),panel)
    };list.append(panel)
   }
  }
 }
 function daily(){
  chart(rows,{kg:'Peso (kg)',steps:'Passos',kcal:'Consumo (kcal)',protein:'Proteína',carbs:'Carboidratos',fat:'Gordura',water:'Água (mL)',cardio:'Cardios'});
  table('Registros diários',['Dia','Peso','Passos','Cardios','kcal','Prot.','Carb.','Gord.','Água mL'],rows.map(d=>[br(d.date),...[d.kg,d.steps,d.cardio,d.kcal,d.protein,d.carbs,d.fat,d.water].map(v=>fmt(v))]));
  for(const d of [...rows].reverse()){
   if(!d.foods&&!d.activities)continue;
   const panel=$('details');panel.append($('summary',br(d.date)+' · refeições e movimento'));
   panel.ontoggle=()=>{if(!panel.open||panel.children.length>1)return;
    for(const f of d.foods||[])panel.append($('p',[f.time,f.meal,f.food,fmt(f.g,' g'),fmt(f.kcal,' kcal')].join(' · ')));
    for(const a of d.activities||[])panel.append($('p',[a.kind,fmt(a.minutes,' min'),fmt(a.kcal,' kcal')].join(' · ')))
   };main.append(panel)
  }
 }

 function csv(){
  const fields=['Data','Treino','Exercício','Grupo','Tipo','Série','Carga','Unidade','Reps','RIR','RPE','Volume kg','Execução s','Descanso s','FC média','FC máxima','Queda FC 60s','Peso kg','Sono min','Passos','Cardios','kcal','Proteína g','Carboidrato g','Gordura g','Água mL'];
  const lines=[fields];
  for(const d of rows){
   lines.push([d.date,'Resumo diário',...Array(15).fill(null),d.kg,d.sleep,d.steps,d.cardio,d.kcal,d.protein,d.carbs,d.fat,d.water]);
   for(const r of d.sets)lines.push([d.date,r.session,r.exercise,r.group,r.kind,r.n,r.load,units[r.mode],r.reps,r.rir,r.rpe,r.volume,r.seconds,r.rest,r.hr,r.max,r.drop,...Array(9).fill(null)])
  }
  return '\ufeff'+lines.map(l=>l.map(v=>{
   const raw=valid(v)?String(v).replace('.',','):String(v??'').replace(/^([\s]*[=+@-])/,"'$1");
   return '"'+raw.replaceAll('"','""')+'"'
  }).join(';')).join('\r\n')
 }
 function download(){
  const url=URL.createObjectURL(new Blob([csv()],{type:'text/csv;charset=utf-8'})),a=$('a');a.href=url;a.download='treino_'+end.value+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)
 }
 const sections={'Visão geral':overview,'Exercícios':exercises,'Recuperação':recovery,'Relações':correlations,'Diário':daily,'Treinos':history};
 function render(){
  main.replaceChildren();nav.replaceChildren();
  const a=start.value,b=end.value;
  current=null;
  if(!a||!b||a>b||a<initial.min||b>initial.max)return caption('Selecione datas entre '+br(initial.min)+' e '+br(initial.max)+'.');
  const before=offset(a,-1-Math.round((Date.parse(b)-Date.parse(a))/86400000));
  rows=all.filter(x=>x.date>=a&&x.date<=b);sets=rows.flatMap(d=>d.sets);
  previous=all.filter(x=>x.date>=before&&x.date<a);
  index([...previous,...rows]);
  current={start:a,end:b,before,rows,summary:compare(),insights:insights(),csv,sets};
  if(!rows.length)return caption('Não há dados selecionados neste intervalo. Experimente ampliar o período.');
  available=Object.keys(sections).filter(n=>!['Exercícios','Treinos'].includes(n)||sets.length);
  if(!available.includes(tab))tab='Visão geral';
  for(const name of available){
   const b=button(name,()=>{tab=name;render();nav.scrollIntoView({block:'nearest'})});b.setAttribute('aria-pressed',String(tab===name));nav.append(b)
  }
  sections[tab]();
  main.append($('footer','TreinoApp · '+br(a)+' – '+br(b)+' · '+rows.length+' dias com registros. Valores ausentes aparecem como —.'))
 }
 period.onchange=()=>{start.hidden=end.hidden=period.value!=='0';if(!+period.value)return;const from=offset(end.value||initial.end,1-period.value);start.value=from<initial.min?initial.min:from;render()};
 start.min=end.min=initial.min;start.max=end.max=initial.max;
 start.onchange=end.onchange=()=>{period.value='0';render()};
 theme.addEventListener('click',render);render();return ()=>current
}
const css=`
:host,body{--bg:#0b1220;--panel:#151f31;--fg:#f1f5ff;--muted:#abbdd7;--line:#2b3e57;--accent:#78e5ca;font:15px/1.5 system-ui,sans-serif;color:var(--fg);background:var(--bg);margin:0;color-scheme:dark}
*{box-sizing:border-box}body.light,.light{--bg:#f0f5fb;--panel:white;--fg:#142238;--muted:#415875;--line:#cad7e8;--accent:#087963;color-scheme:light}
.wrap{background:var(--bg);color:var(--fg);min-height:100%;padding:18px clamp(12px,3vw,40px) 44px;max-width:1320px;margin:auto;overflow-wrap:anywhere}
h1{margin:3px 0 16px;font-size:1.65rem}h2{font-size:1.08rem;margin:25px 0 10px}
small,output,footer,p{color:var(--muted);font-size:.87rem}header small{color:var(--accent);font-weight:750;letter-spacing:.12em}
footer{margin-top:24px}input,button,select,summary{font:inherit;font-weight:550;font-size:.9rem;background:var(--panel);color:var(--fg);border:1px solid var(--line);padding:10px;border-radius:12px;min-height:44px;min-width:0;max-width:100%;cursor:pointer}button:hover,summary:hover{border-color:var(--accent)}button[aria-pressed=true],button.action{background:var(--accent);color:var(--bg)}
.bar,nav{display:flex;gap:6px;margin:10px 0;flex-wrap:wrap}.bar>*{flex:1 1 auto}.bar input{flex:1 1 42%;width:42%}.bar select{flex:2}.bar button{padding:9px 7px}.bar input[hidden]{display:none}
nav{margin:18px 0}nav button{flex:auto}main{min-width:0}main>select{display:block;width:100%;margin-bottom:10px}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(135px,44%),1fr));gap:10px}article{padding:13px;background:linear-gradient(140deg,var(--panel),color-mix(in srgb,var(--panel) 94%,var(--accent)));border:1px solid var(--line);border-radius:16px}strong{font-size:1.42rem;display:block;font-variant-numeric:tabular-nums}article:first-child strong{color:var(--accent)}
.scroll{overflow:auto;border-radius:14px;border:1px solid var(--line)}table{border-collapse:collapse;width:100%;font-size:.88rem;background:var(--panel);font-variant-numeric:tabular-nums}td,th{padding:10px;text-align:right;border-bottom:1px solid var(--line);white-space:nowrap}th{color:var(--accent)}td:first-child,th:first-child{text-align:left;white-space:normal;min-width:100px;max-width:220px;position:sticky;left:0;background:var(--panel)}
canvas{width:100%;display:block;margin-top:14px}output{display:block;margin-bottom:12px}details{margin-top:8px}label{display:flex;align-items:center;gap:12px;padding:9px 0}input[type=checkbox]{min-height:22px;width:22px;accent-color:var(--accent)}
@media(min-width:840px){.wrap{display:grid;grid-template-columns:190px minmax(0,1fr);gap:12px 25px;align-content:start}header,.wrap>.bar{grid-column:1/-1}.bar select,.bar input{flex:1;width:auto}.wrap>nav{flex-direction:column;align-self:start;position:sticky;top:16px;margin:0}nav button{text-align:left}.options{grid-column:1/-1}.cards{grid-template-columns:repeat(3,1fr)}}
@media print{body,.wrap{--bg:white;--fg:black;--accent:#065854;--panel:white;--muted:#314560;display:block;padding:0}nav,.bar,button,select{display:none!important}.scroll{overflow:visible}td,th{white-space:normal;padding:4px;font-size:9pt}tr,article,canvas{break-inside:avoid}}
`;
function offline(data,dates){
 const json=obj=>JSON.stringify(obj).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026');
 return '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data: blob:"><title>TreinoApp · Desempenho</title><style>'+css+'</style><body><div class="wrap"></div><script>('+dashboard.toString()+')(document.querySelector(".wrap"),'+json(data)+','+json(dates)+')</script></body></html>'
}
function pdf(c){
 const doc=new window.jspdf.jsPDF(),left=16;
 let y=20;
 function line(text,size=10,bold=false){
  doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);
  for(const part of doc.splitTextToSize(String(text).replaceAll('→',' para ').replaceAll('Δ','Dif.'),176)){
   if(y>279){doc.addPage();y=18}
   doc.text(part,left,y);y+=size*.47
  }
  y+=2
 }
 line('TreinoApp / Desempenho',20,true);line(c.start+' a '+c.end+'   |   Anterior desde '+c.before);
 line('Indicadores   /   Atual   /   Anterior   /   Diferença',12,true);
 c.summary.forEach(r=>line(r.join('   /   ')));c.insights.lines.forEach(t=>line(t));
 line('Médias dos registros disponíveis. 1RM pela fórmula de Epley, séries de trabalho de 1 a 10 repetições. Associação não indica causa.');
 if(c.insights.pairs.length)line('Comparação de força estimada',13,true);
 for(const [n,a,b,p] of c.insights.pairs)line(n+'   '+a.toFixed(1)+' para '+b.toFixed(1)+' kg ('+p.toFixed(1)+'%)');
 if(c.sets.length)line('Séries registradas',13,true);
 for(const s of c.sets)line([s.date,s.exercise,s.kind,s.load+' '+s.mode+' x '+s.reps,s.rir!=null?'RIR '+s.rir:'',s.rest!=null?s.rest+' s':'',s.drop!=null?'Queda FC '+s.drop+' bpm':''].filter(Boolean).join('  /  '));
 return doc.output('datauristring')
}
function png(c){
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=270+Math.ceil(c.summary.length/2)*200;
 const ctx=canvas.getContext('2d'),bg=ctx.createLinearGradient(0,0,1080,canvas.height);bg.addColorStop(0,'#132340');bg.addColorStop(1,'#072e31');ctx.fillStyle=bg;ctx.fillRect(0,0,1080,canvas.height);
 const text=(v,x,y,size,color='#fff')=>{ctx.fillStyle=color;ctx.font='600 '+size+'px sans-serif';ctx.fillText(v,x,y,440)};
 text('TREINOAPP',50,75,30,'#78e5ca');text('Meu desempenho',50,145,49);text(c.start+' a '+c.end,565,145,32);
 c.summary.forEach(([name,value,prev],i)=>{const x=50+i%2*500,y=205+Math.floor(i/2)*200;ctx.fillStyle='#ffffff10';ctx.fillRect(x,y,470,180);text(name,x+25,y+43,28,'#b6cbe0');text(value,x+25,y+105,46);text('Anterior · '+prev,x+25,y+151,24,'#78e5ca')});
 return canvas.toDataURL('image/png')
}

let active;
function launch(mode='view'){
 if(active?.open)return;
 const dialog=document.createElement('dialog');active=dialog;
 dialog.style.cssText='margin:0;padding:0;border:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:#0b1220;overscroll-behavior:contain;padding-top:max(var(--app-safe-top,0px),var(--safe-area-inset-top,0px),env(safe-area-inset-top));padding-bottom:max(var(--app-safe-bottom,0px),var(--safe-area-inset-bottom,0px),env(safe-area-inset-bottom))';
 const container=document.createElement('div');dialog.append(container);
 const shadow=container.attachShadow({mode:'open'}),style=document.createElement('style'),root=document.createElement('div');
 style.textContent=css;root.className='wrap';shadow.append(style,root);document.body.append(dialog);
 const overflow=document.body.style.overflow;document.body.style.overflow='hidden';
 dialog.onclose=()=>{document.body.style.overflow=overflow;dialog.remove();active=null};
 dialog.showModal();
 const now=hoje(),options=Object.fromEntries(Object.keys(fields).map(k=>[k,!['name','notes'].includes(k)]));
 let start=dataOffsetNutricao(now,1-(window.statsDays16||30)),end=now,read;
 const el=(tag,t)=>{const n=document.createElement(tag);n.textContent=t||'';return n};
 function show(){
  root.replaceChildren();dialog.scrollTop=0;
  const data=collect({...options});
  read=dashboard(root,data,{start,end,min:'1900-01-01',max:now},{close:()=>dialog.close(),export:c=>choose(c,true),choose:()=>choose(read(),false)})
 }
 function choose(c,exporting){
  if(c){start=c.start;end=c.end}
  root.replaceChildren();dialog.scrollTop=0;
  const box=el('section');box.className='options';root.append(box);
  const back=el('button',mode==='view'?'‹ Voltar':'Fechar');back.onclick=()=>mode==='view'?show():dialog.close();
  box.append(back,el('h1',exporting?'Relatório para personal':'Dados da central'));
  const inputs={};
  if(exporting){
   const preset=el('select');preset.setAttribute('aria-label','Perfil do relatório');
   for(const name of ['Escolher campos','Treinador','Nutricionista','Resumo de atividades'])preset.add(new Option(name,name));
   const profiles=[[],['training','effort','rest','hr','move','sleep'],['food','water','weight','move'],['training','move']];
   preset.onchange=()=>{if(!preset.selectedIndex)return;for(const k of Object.keys(fields))inputs[k].checked=profiles[preset.selectedIndex].includes(k);adapt()};
   box.append(preset);
  }
  for(const [label,v] of [['De',start],['Até',end]]){
   const l=el('label',label),input=el('input');input.type='date';input.value=v;input.max=now;input.min='1900-01-01';l.append(input);box.append(l);inputs[label]=input
  }
  for(const [k,t] of Object.entries(fields)){
   const l=el('label',t),input=el('input');input.type='checkbox';input.checked=options[k];l.prepend(input);box.append(l);inputs[k]=input
  }
  const adapt=()=>{for(const k of ['effort','rest','hr'])inputs[k].disabled=!inputs.training.checked};
  inputs.training.onchange=adapt;adapt();
  const formats=el('select');formats.setAttribute('aria-label','Formato');
  const status=el('p'),run=el('button',exporting?'Salvar arquivo':'Aplicar'),share=el('button','Compartilhar HTML');
  run.className='action';status.setAttribute('role','status');
  const compare=el('input');compare.type='checkbox';compare.checked=true;
  const message=el('label');message.prepend(compare);
  function describe(){
   const a=inputs.De.value,b=inputs['Até'].value;
   if(!a||!b||a>b)return;
   const before=dataOffsetNutricao(a,-Math.round((Date.parse(b)-Date.parse(a))/86400000)-1);
   message.replaceChildren(compare,'Incluir período anterior desde '+before.split('-').reverse().join('/')+' para comparação');
   message.hidden=formats.value==='csv';share.hidden=formats.value!=='html'
  }
  if(exporting){
   for(const [id,label] of Object.entries({html:'HTML interativo offline',pdf:'PDF · resumo e séries',csv:'CSV · dias e séries',json:'JSON · dados selecionados',png:'PNG · resumo visual'}))formats.add(new Option(label,id));
   formats.onchange=inputs.De.onchange=inputs['Até'].onchange=describe;describe();
   box.append(formats,message,el('p','O arquivo não tem senha. Confira os campos antes de enviar. O HTML e o JSON incluem os registros selecionados. PDF e PNG são resumos. O CSV contém totais diários e séries do período atual.'))
  }
  box.append(status,run);if(exporting)box.append(share);
  async function submit(sending){
   if(run.disabled)return;
   const a=inputs.De.value,b=inputs['Até'].value;
   if(!a||!b||a>b||b>now||a<'1900-01-01'){status.textContent='Confira as datas.';return}
   for(const k of Object.keys(fields))options[k]=inputs[k].checked&&!inputs[k].disabled;
   start=a;end=b;
   if(!exporting){show();return}
   const type=formats.value,include=compare.checked&&type!=='csv';
   run.disabled=share.disabled=true;status.textContent='Preparando arquivo…';
   try{
    const data=collect({...options}),min=include?dataOffsetNutricao(a,-Math.round((Date.parse(b)-Date.parse(a))/86400000)-1):a;
    data.days=data.days.filter(x=>x.date>=min&&x.date<=b);
    if(!data.days.some(x=>x.date>=a)){status.textContent='Não há registros selecionados neste período.';return}
    const dates={start:a,end:b,min,max:b},fileName='TreinoApp_'+a+'_'+b+'.'+type;
    const mimeType={html:'text/html',csv:'text/csv',pdf:'application/pdf',json:'application/json',png:'image/png'}[type];
    let content,dataUrl;
    if(type==='html')content=offline(data,dates);
    else if(type==='json')content=JSON.stringify({version:1,dates,...data},null,2);
    else{
     const view=dashboard(el('div'),data,dates,{close(){},export(){},choose(){}})();
     if(type==='csv')content=view.csv();else dataUrl=type==='pdf'?pdf(view):png(view)
    }
    if(isNativeAndroid()){
     const bridge=window.TreinoNativeBridge;
     if(sending)await bridge.shareTextFile({fileName,mimeType,content,title:'Relatório de desempenho'});
     else if(dataUrl)await bridge.saveBase64File({fileName,mimeType,dataUrl});
     else await bridge.saveTextFile({fileName,mimeType,content})
    }else{
     const blob=dataUrl?await (await fetch(dataUrl)).blob():new Blob([content],{type:mimeType});
     const file=new File([blob],fileName,{type:mimeType});
     if(sending&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file]})}
     else{const url=URL.createObjectURL(blob),link=el('a');link.href=url;link.download=fileName;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);sending=false}
    }
    status.textContent=sending?'Compartilhamento aberto.':'Arquivo gerado · '+fileName
   }catch(error){status.textContent=error.name==='AbortError'?'Compartilhamento cancelado.':'Não foi possível gerar o relatório. '+error.message}
   finally{run.disabled=share.disabled=false}
  }
  run.onclick=()=>submit(false);share.onclick=()=>submit(true);
  if(mode==='share')share.className='action'
 }
 if(mode==='view')show();else choose(null,true)
}
window.openPerformance154=launch;
const back=window.back15;window.back15=()=>{if(active?.open){active.close();return true}return back()};
})();
