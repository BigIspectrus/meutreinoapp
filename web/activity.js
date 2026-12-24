/* v12.8 — dados de atividade isolados, sem migrar histórico ou metas existentes. */
window.TreinoActivityData = (() => {
  const kinds = {walking:'Caminhada',running:'Corrida',treadmill:'Corrida na esteira',cycling:'Bicicleta',stationary:'Bicicleta ergométrica'};
  const value = v => v == null || !['number','string'].includes(typeof v) || String(v).trim()==='' || !Number.isFinite(Number(v)) || Number(v) < 0 ? null : Number(v);
  const dateValid = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d));
  const time = v => value(v)>0&&value(v)<=8640000000000000?Math.floor(Number(v)):null;
  const metrics=['steps','activeKcal','totalKcal','sessions','sessionKcal','sessionDistance'];
  const permission={steps:'readSteps',activeKcal:'readActiveCalories',totalKcal:'readCalories',sessions:'readExercise',sessionDistance:'readDistance'};
  const errorKey={steps:'steps',activeKcal:'calories',totalKcal:'calories',sessions:'sessions',sessionKcal:'sessionCalories',sessionDistance:'sessionDistance'};
  function info(raw){
    const v=raw&&typeof raw==='object'?raw:{};
    return {readAt:time(v.readAt),checkedAt:time(v.checkedAt),state:['fresh','cached','missing','unknown'].includes(v.state)?v.state:'unknown',
      reason:['error','partial','denied','unavailable','outside_range','legacy','no_data',''].includes(v.reason)?v.reason:'legacy'};
  }
  function status(raw,key,attempt){
    const explicit=raw.readStatus?.[key];
    if(raw.available!==true)return {state:explicit&&['error','partial','denied','unavailable'].includes(explicit.state)?explicit.state:'unavailable',readAt:null,checkedAt:time(explicit?.checkedAt)||attempt};
    if(explicit&&['ok','error','partial','denied','unavailable','no_data'].includes(explicit.state))return {
      state:explicit.state,readAt:time(explicit.readAt),checkedAt:time(explicit.checkedAt)||attempt
    };
    let state='ok';
    if(raw.available===false)state='unavailable';
    else if(raw.errors?.includes(errorKey[key]))state='error';
    else if(raw[permission[key]]===false||(key==='sessionDistance'&&raw.readDistance!==true)||(key==='sessionKcal'&&raw.readActiveCalories===false&&raw.readCalories===false))state='denied';
    else if(key==='sessions'&&!raw.sessionsComplete)state='partial';
    return {state,checkedAt:attempt,readAt:state==='ok'?attempt:null};
  }
  function legacyInfo(raw,row,key,present){
    if(row.readInfo?.[key])return info(row.readInfo[key]);
    if(key==='sessionDistance')return {readAt:time(row.distanceReadAt),checkedAt:time(row.distanceCheckedAt),state:present?'cached':'unknown',reason:'legacy'};
    const inRange=dateValid(raw.rangeStart)&&dateValid(raw.rangeEnd)&&row.date>=raw.rangeStart&&row.date<=raw.rangeEnd,
      verified=inRange&&raw.available===true&&time(raw.generatedAt)&&!raw.errors?.includes(errorKey[key])&&
        (key==='sessionKcal'?(raw.readActiveCalories===true||raw.readCalories===true):raw[permission[key]]===true)&&
        (key!=='sessions'||raw.sessionsComplete);
    // Só recuperar o horário global legado quando a consulta correspondente foi
    // bem-sucedida e cobriu esse dia. Nunca atribuir "agora" a dados antigos.
    return {readAt:verified?time(raw.generatedAt):null,checkedAt:verified?time(raw.generatedAt):null,
      state:present?'cached':'unknown',reason:'legacy'};
  }
  function currentInfo(read,present){return {
    readAt:time(read.readAt),checkedAt:time(read.checkedAt),state:present?'fresh':'missing',reason:present?'':'no_data'
  };}
  function savedInfo(before,present,read,reason=read.state){return {
    ...info(before),checkedAt:time(read.checkedAt)||info(before).checkedAt,state:present?'cached':'missing',reason
  };}
  function outsideInfo(before,present){return present?{...info(before),state:'cached',reason:'outside_range'}:info(before);}
  function dates(end, count) {
    const [y,m,d] = end.split('-').map(Number);
    return Array.from({length:count},(_,i) => {
      const day = new Date(y,m-1,d-count+1+i);
      return [day.getFullYear(),String(day.getMonth()+1).padStart(2,'0'),String(day.getDate()).padStart(2,'0')].join('-');
    });
  }
  function normalize(raw={}) {
    raw=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
    return {...raw,
      daily:(Array.isArray(raw.daily)?raw.daily:[]).filter(d=>d&&dateValid(d.date)).map(d=>({
        date:d.date,steps:value(d.steps),activeKcal:value(d.activeKcal),totalKcal:value(d.totalKcal),cardioKnown:!!d.cardioKnown,
        readInfo:Object.fromEntries(['steps','activeKcal','totalKcal','sessions'].map(key=>[key,legacyInfo(raw,d,key,key==='sessions'?!!d.cardioKnown:value(d[key])!=null)]))
      })),
      sessions:(Array.isArray(raw.sessions)?raw.sessions:[]).filter(s=>s&&s.id&&kinds[s.kind]&&dateValid(s.date)&&Number(s.endMs)>Number(s.startMs)&&Number(s.startMs)>0).map(s=>({
        ...s,id:String(s.id),sourcePackage:String(s.sourcePackage||''),source:String(s.source||'Health Connect'),title:String(s.title||''),
        startMs:Number(s.startMs),endMs:Number(s.endMs),minutes:(Number(s.endMs)-Number(s.startMs))/60000,kcal:value(s.kcal),
        calorieKind:['active','total'].includes(s.calorieKind)?s.calorieKind:null,
        avgHr:value(s.avgHr),distanceMeters:value(s.distanceMeters),distanceCoverage:value(s.distanceCoverage)<=1?value(s.distanceCoverage):null,
        distanceComplete:value(s.distanceMeters)!=null&&s.distanceComplete===true&&value(s.distanceCoverage)>=.95&&value(s.distanceCoverage)<=1,
        distanceReason:['','no_data','invalid_data','outside_interval','overlapping_records','ambiguous_interval','partial_coverage'].includes(s.distanceReason)?s.distanceReason:'no_data',
        readInfo:{sessions:legacyInfo(raw,s,'sessions',true),sessionKcal:legacyInfo(raw,s,'sessionKcal',value(s.kcal)!=null),sessionDistance:legacyInfo(raw,s,'sessionDistance',value(s.distanceMeters)!=null)}
      })).sort((a,b)=>b.startMs-a.startMs),errors:Array.isArray(raw.errors)?raw.errors:[]
    };
  }
  function merge(previous, incoming, now=Date.now()) {
    incoming=incoming&&typeof incoming==='object'&&!Array.isArray(incoming)&&typeof incoming.available==='boolean'?incoming:
      {available:false,readStatus:Object.fromEntries(metrics.map(key=>[key,{state:'error',checkedAt:now}]))};
    const fresh=normalize(incoming),old=normalize(previous);
    const attempt=time(incoming.generatedAt)||time(now),reads=Object.fromEntries(metrics.map(key=>[key,status(incoming,key,attempt)]));
    const readStatus=Object.fromEntries(metrics.map(key=>[key,{...reads[key],readAt:reads[key].state==='ok'?reads[key].readAt:time(old.readStatus?.[key]?.readAt)}]));
    if(!fresh.available)return {...old,available:false,lastAttemptAt:attempt,readStatus,readTrackingVersion:1,
      daily:old.daily.map(d=>({...d,readInfo:Object.fromEntries(['steps','activeKcal','totalKcal','sessions'].map(key=>[key,savedInfo(d.readInfo[key],key==='sessions'?d.cardioKnown:d[key]!=null,reads[key])]))})),
      sessions:old.sessions.map(s=>({...s,readInfo:{sessions:savedInfo(s.readInfo.sessions,true,reads.sessions),sessionKcal:savedInfo(s.readInfo.sessionKcal,s.kcal!=null,reads.sessionKcal),sessionDistance:savedInfo(s.readInfo.sessionDistance,s.distanceMeters!=null,reads.sessionDistance)}}))};
    const sameZone=!old.zoneId||old.zoneId===fresh.zoneId;
    const daily=new Map((sameZone?old.daily:[]).map(d=>[d.date,{...d,readInfo:Object.fromEntries(['steps','activeKcal','totalKcal','sessions'].map(key=>[key,outsideInfo(d.readInfo[key],key==='sessions'?d.cardioKnown:d[key]!=null)]))}]));
    fresh.daily.forEach(d=>{
      const before=daily.get(d.date)||{},row={date:d.date,readInfo:{}};
      for(const key of ['steps','activeKcal','totalKcal']){
        const ok=reads[key].state==='ok';row[key]=ok?d[key]:before[key]??null;
        row.readInfo[key]=ok?currentInfo(reads[key],row[key]!=null):savedInfo(before.readInfo?.[key],row[key]!=null,reads[key]);
      }
      const complete=fresh.sessionsComplete&&reads.sessions.state==='ok';
      row.cardioKnown=complete||!!before.cardioKnown;
      row.readInfo.sessions=complete?currentInfo(reads.sessions,true):savedInfo(before.readInfo?.sessions,row.cardioKnown,reads.sessions);
      daily.set(d.date,row);
    });
    const complete=fresh.sessionsComplete&&reads.sessions.state==='ok';
    const retained=(sameZone?old.sessions:[]).filter(s=>!complete||s.date<fresh.rangeStart||s.date>fresh.rangeEnd).map(s=>{
      const inRange=s.date>=fresh.rangeStart&&s.date<=fresh.rangeEnd;
      return {...s,readInfo:{sessions:inRange?savedInfo(s.readInfo.sessions,true,reads.sessions):outsideInfo(s.readInfo.sessions,true),
        sessionKcal:inRange?savedInfo(s.readInfo.sessionKcal,s.kcal!=null,reads.sessionKcal,reads.sessionKcal.state==='ok'?'partial':reads.sessionKcal.state):outsideInfo(s.readInfo.sessionKcal,s.kcal!=null),
        sessionDistance:inRange?savedInfo(s.readInfo.sessionDistance,s.distanceMeters!=null,reads.sessionDistance,reads.sessionDistance.state==='ok'?'partial':reads.sessionDistance.state):outsideInfo(s.readInfo.sessionDistance,s.distanceMeters!=null)}};
    });
    const sessions=new Map(retained.map(s=>[s.sourcePackage+':'+s.id,s]));
    fresh.sessions.forEach(s=>{
      const previousSession=sameZone?old.sessions.find(x=>x.id===s.id&&x.sourcePackage===s.sourcePackage&&x.startMs===s.startMs&&x.endMs===s.endMs):null,
        energyRead=['ok','error','denied'].includes(s.kcalReadState)?{state:s.kcalReadState,readAt:time(s.kcalReadAt),checkedAt:time(s.kcalCheckedAt)||attempt}:reads.sessionKcal,
        cachedEnergy=energyRead.state!=='ok'&&previousSession?.kcal!=null,
        distanceRead=['ok','error','denied'].includes(s.distanceReadState)?{state:s.distanceReadState,readAt:time(s.distanceReadAt),checkedAt:time(s.distanceCheckedAt)||attempt}:reads.sessionDistance,
        cachedDistance=distanceRead.state!=='ok'&&previousSession?.distanceMeters!=null,
        readInfo={sessions:currentInfo({readAt:time(s.sessionReadAt)||reads.sessions.readAt||attempt,checkedAt:reads.sessions.checkedAt},true),
          sessionKcal:energyRead.state==='ok'?currentInfo(energyRead,s.kcal!=null):savedInfo(previousSession?.readInfo.sessionKcal,cachedEnergy||s.kcal!=null,energyRead),
          sessionDistance:distanceRead.state==='ok'?currentInfo(distanceRead,s.distanceMeters!=null):savedInfo(previousSession?.readInfo.sessionDistance,cachedDistance||s.distanceMeters!=null,distanceRead)};
      sessions.set(s.sourcePackage+':'+s.id,{...s,...(cachedEnergy?{kcal:previousSession.kcal,calorieKind:previousSession.calorieKind}:{}),
        ...(cachedDistance?{distanceMeters:previousSession.distanceMeters,distanceComplete:previousSession.distanceComplete,distanceCoverage:previousSession.distanceCoverage,distanceReason:previousSession.distanceReason}:{}),readInfo});
    });
    const cutoff=fresh.rangeEnd?dates(fresh.rangeEnd,366)[0]:'';
    return {...fresh,lastAttemptAt:attempt,readStatus,readTrackingVersion:1,daily:[...daily.values()].filter(d=>d.date>=cutoff).sort((a,b)=>a.date.localeCompare(b.date)),
      sessions:[...sessions.values()].filter(s=>s.date>=cutoff).sort((a,b)=>b.startMs-a.startMs)};
  }
  function failure(previous, now=Date.now(), reason='error'){
    return merge(previous,{available:false,readStatus:Object.fromEntries(metrics.map(key=>[key,{state:reason,checkedAt:now}]))},now);
  }
  function quality(items,key){
    const entries=(items||[]).map(row=>info(row.readInfo?.[key])),times=entries.map(x=>x.readAt).filter(x=>x!=null),
      checks=entries.map(x=>x.checkedAt).filter(x=>x!=null);
    return {count:entries.length,cached:entries.filter(x=>x.state==='cached').length,missing:entries.filter(x=>x.state==='missing').length,
      unknown:entries.filter(x=>x.readAt==null&&x.state!=='missing').length,
      firstReadAt:times.length?Math.min(...times):null,lastReadAt:times.length?Math.max(...times):null,
      lastCheckedAt:checks.length?Math.max(...checks):null,reasons:[...new Set(entries.map(x=>x.reason).filter(Boolean))]};
  }
  function summarize(snapshot, range, today, kind='all') {
    const data=normalize(snapshot),set=new Set(range),daily=data.daily.filter(d=>set.has(d.date)),
      completed=daily.filter(d=>d.date<today&&d.steps!=null),
      sessions=data.sessions.filter(s=>set.has(s.date)&&(kind==='all'||s.kind===kind)),withKcal=sessions.filter(s=>s.kcal!=null);
    return {daily,sessions,todaySteps:daily.find(d=>d.date===today)?.steps??null,
      averageSteps:completed.length?completed.reduce((n,d)=>n+d.steps,0)/completed.length:null,stepDays:completed.length,
      cardioCount:sessions.length,minutes:sessions.reduce((n,s)=>n+s.minutes,0),
      kcal:withKcal.length?withKcal.reduce((n,s)=>n+s.kcal,0):null,kcalCount:withKcal.length,
      totalFallback:withKcal.some(s=>s.calorieKind==='total'),knownDays:daily.filter(d=>d.cardioKnown).length,
      distanceCount:sessions.filter(s=>s.distanceComplete).length,distanceKm:sessions.some(s=>s.distanceComplete)?sessions.filter(s=>s.distanceComplete).reduce((sum,s)=>sum+s.distanceMeters/1000,0):null};
  }
  function trends(snapshot, range, entries, weights, kind='all') {
    const data=normalize(snapshot),byDate=new Map(data.daily.map(d=>[d.date,d])),foods=new Map(),cardios=new Map();
    (entries||[]).forEach(e=>{
      if(!dateValid(e.date))return;
      const row=foods.get(e.date)||{kcal:0,protein:0,carbs:0,fat:0,count:0};
      ['kcal','protein','carbs','fat'].forEach(k=>row[k]+=value(e[k])??0);row.count++;foods.set(e.date,row);
    });
    data.sessions.filter(s=>kind==='all'||s.kind===kind).forEach(s=>{
      const row=cardios.get(s.date)||{count:0,minutes:0,kcal:0,kcalCount:0,distanceKm:0,distanceCount:0};
      row.count++;row.minutes+=s.minutes;if(s.kcal!=null){row.kcal+=s.kcal;row.kcalCount++;}if(s.distanceComplete){row.distanceKm+=s.distanceMeters/1000;row.distanceCount++;}cardios.set(s.date,row);
    });
    return range.map(date=>{
      const d=byDate.get(date),c=cardios.get(date),n=foods.get(date);
      return {date,steps:d?.steps??null,activeKcal:d?.activeKcal??null,totalKcal:d?.totalKcal??null,
        cardioCount:c?.count??(d?.cardioKnown?0:null),cardioMinutes:c?.minutes??(d?.cardioKnown?0:null),
        cardioKcal:c?.kcalCount?c.kcal:null,cardioDistance:c?.distanceCount?c.distanceKm:null,weight:value(weights?.[date]),
        kcal:n?.kcal??null,protein:n?.protein??null,carbs:n?.carbs??null,fat:n?.fat??null};
    });
  }
  function rates(session){const s=normalize({sessions:[session]}).sessions[0];if(!s?.distanceComplete||!(s.distanceMeters>0)||!(s.minutes>0))return {speedKmh:null,paceSeconds:null};const speedKmh=s.distanceMeters/1000/(s.minutes/60),paceSeconds=s.minutes*60/(s.distanceMeters/1000);return Number.isFinite(speedKmh)&&Number.isFinite(paceSeconds)&&speedKmh>0&&paceSeconds>0?{speedKmh,paceSeconds}:{speedKmh:null,paceSeconds:null};}
  return {kinds,value,time,metrics,dates,info,normalize,merge,failure,quality,summarize,trends,rates};
})();

window.TreinoActivityPreferences=(()=>{
  const defaults={days:30,kind:'all',activityMetric:'steps',routineMetric:'weight',exerciseMetric:'carga',exercise:'',exerciseGroup:''};
  const choices={kind:['all',...Object.keys(window.TreinoActivityData.kinds)],activityMetric:['steps','cardioMinutes','cardioCount','cardioKcal','cardioDistance'],
    routineMetric:['weight','steps','cardioMinutes','cardioKcal','kcal','macros'],exerciseMetric:['carga','volume','rm_estimado','tabela','peso'],exerciseGroup:['','Peito','Costas','Pernas','Ombros','Braços','Outros']};
  function normalize(raw){
    const v=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{},out={...defaults};
    out.days=[7,30,90].includes(Number(v.days))?Number(v.days):30;
    for(const key of Object.keys(choices))if(choices[key].includes(v[key]))out[key]=v[key];
    if(typeof v.exercise==='string'&&v.exercise.length<=160)out.exercise=v.exercise;
    return out;
  }
  function parse(raw){try{return normalize(JSON.parse(raw));}catch{return normalize(null);}}
  return {defaults,normalize,parse};
})();
const ACTIVITY_CACHE_KEY='healthActivityCacheV128';
const ACTIVITY_PREFERENCES_KEY='activityPreferencesV1283';
let _activityDays=30,_activityAllRows=false,_activityBusy=null,_activityError='',_activityChart=null,_routineChart=null;
function getPreferenciasAtividade(){return TreinoActivityPreferences.parse(localStorage.getItem(ACTIVITY_PREFERENCES_KEY));}
function carregarPreferenciasAtividade(){
  const prefs=getPreferenciasAtividade();_activityDays=prefs.days;
  const fields={kind:'activityKind',activityMetric:'activityChartMetric',routineMetric:'routineMetric',exerciseMetric:'tipoGrafico',exercise:'selectGraficoExercicio',exerciseGroup:'selectGrupoTabela'};
  for(const [key,id] of Object.entries(fields)){
    const field=document.getElementById(id);if(!field)continue;
    if(key==='exercise'&&!prefs.exercise)continue;
    if([...field.options].some(option=>option.value===prefs[key]))field.value=prefs[key];
  }
  // Apenas leitura de preferências. Não iniciar treino nem alterar dados/horários.
  return prefs;
}
function salvarPreferenciasAtividade(){
  const previous=getPreferenciasAtividade(),field=id=>document.getElementById(id)?.value,
    prefs=TreinoActivityPreferences.normalize({...previous,days:_activityDays,kind:field('activityKind')??previous.kind,
      activityMetric:field('activityChartMetric')??previous.activityMetric,routineMetric:field('routineMetric')??previous.routineMetric,
      exerciseMetric:field('tipoGrafico')??previous.exerciseMetric,exercise:field('selectGraficoExercicio')??previous.exercise,
      exerciseGroup:field('tipoGrafico')==='tabela'?(field('selectGrupoTabela')??previous.exerciseGroup):previous.exerciseGroup});
  localStorage.setItem(ACTIVITY_PREFERENCES_KEY,JSON.stringify(prefs));return prefs;
}
function alterarModalidadeAtividade(){_activityAllRows=false;salvarPreferenciasAtividade();renderizarAtividades();renderizarEvolucaoRotina();}
function alterarGraficoAtividade(){salvarPreferenciasAtividade();desenharGraficoAtividade();}
function alterarGraficoRotina(){salvarPreferenciasAtividade();renderizarEvolucaoRotina();}
function alterarGraficoTreino(){
  const prefs=getPreferenciasAtividade(),type=document.getElementById('tipoGrafico')?.value,group=document.getElementById('selectGrupoTabela');
  if(type==='tabela'&&prefs.exerciseMetric!=='tabela'&&group)group.value=prefs.exerciseGroup;
  salvarPreferenciasAtividade();atualizarGrafico();
}
function getAtividadeHealth(){return TreinoActivityData.normalize(parseJSONSeguro(localStorage.getItem(ACTIVITY_CACHE_KEY)||'{}',{},ACTIVITY_CACHE_KEY));}
function periodoAtividade(){return TreinoActivityData.dates(hoje(),_activityDays);}
function formatarAtividade(v,suffix='',decimals=0){return v==null?'—':Number(v).toLocaleString('pt-BR',{maximumFractionDigits:decimals})+suffix;}
function resumoAtividadeAtual(){return TreinoActivityData.summarize(getAtividadeHealth(),periodoAtividade(),hoje(),document.getElementById('activityKind')?.value||'all');}
function definirPeriodoAtividade(days){_activityDays=[7,30,90].includes(Number(days))?Number(days):30;_activityAllRows=false;salvarPreferenciasAtividade();renderizarAtividades();renderizarEvolucaoRotina();}
function abrirCardioPassos(){
  if(_currentTab==='progresso'){
    ativarSubTab('atividade');
    window.scrollTo({top:0,behavior:'instant'});
    return;
  }
  _currentSubTab='atividade';
  irParaAba('progresso');
}
function selecionarModalidadeCardio(kind){
  if(kind!=='all'&&!Object.hasOwn(TreinoActivityData.kinds,kind))return;
  document.getElementById('activityKind').value=kind;
  const metric=document.getElementById('activityChartMetric');
  if(kind==='stationary'&&metric.value==='cardioDistance')metric.value='cardioMinutes';
  alterarModalidadeAtividade();
  const title=document.getElementById('activityCardioTitle');
  title.focus({preventScroll:true});
  title.scrollIntoView({block:'start',behavior:'smooth'});
}
function abrirRefeicaoWidget(){
  // Um atalho do launcher sempre registra HOJE, não o dia antigo aberto no diário.
  _nutritionDate=hoje();irParaAba('nutricao');abrirRegistroNutricao(refeicaoSugeridaNutricao());
}
async function sincronizarAtividadesHealth(force=false){
  if(!isNativeAndroid()||!window.TreinoNativeBridge?.getActivitySnapshot){renderizarAtividades();return;}
  if(_activityBusy)return _activityBusy;
  const cache=getAtividadeHealth();
  const age=Date.now()-Number(cache.lastAttemptAt||cache.generatedAt||0);
  if(!force&&age>=0&&age<300000){renderizarAtividades();return;}
  _activityError='';
  _activityBusy=(async()=>{
    // Até uma exceção síncrona do bridge deve liberar o botão no finally.
    await Promise.resolve();
    try {
      const fresh=await window.TreinoNativeBridge.getActivitySnapshot({days:90});
      if(!fresh||Array.isArray(fresh)||typeof fresh.available!=='boolean')throw new Error('Resposta de atividade do Health Connect inválida');
      localStorage.setItem(ACTIVITY_CACHE_KEY,JSON.stringify(TreinoActivityData.merge(cache,fresh)));
      if(!fresh.available)_activityError='Health Connect indisponível neste aparelho. Os últimos dados salvos continuam visíveis.';
      if(force&&fresh.available)toast(fresh.errors?.length?'Atualização parcial: alguns dados não puderam ser lidos.':'Cardio e passos atualizados.',fresh.errors?.length?'warn':'success');
    } catch(e){console.warn('Atividade Health',e);localStorage.setItem(ACTIVITY_CACHE_KEY,JSON.stringify(TreinoActivityData.failure(cache)));_activityError='Não foi possível atualizar. Os últimos dados salvos foram mantidos; tente novamente.';if(force)toast(_activityError,'warn');}
    finally {_activityBusy=null;renderizarAtividades();renderizarEvolucaoRotina();renderizarAtividadeDashboard();atualizarWidgetNativo();}
  })();
  renderizarAtividades();return _activityBusy;
}
function horaLeituraAtividade(value){
  const time=TreinoActivityData.time(value);if(!time)return '';
  const date=new Date(time);return date.toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',...(date.getFullYear()!==new Date().getFullYear()?{year:'numeric'}:{})});
}
function textoQualidadeAtividade(q,partial=false){
  if(!q.count||q.missing===q.count){
    const reason=q.reasons.includes('denied')?'Sem permissão':q.reasons.includes('unavailable')?'Health indisponível':q.reasons.includes('error')?'Leitura falhou':'Sem dados';
    const check=horaLeituraAtividade(q.lastCheckedAt),label=q.reasons.includes('error')?'tentativa':q.reasons.includes('denied')||q.reasons.includes('unavailable')?'verificação':'consulta';
    return reason+(check?' · '+label+' '+check:'');
  }
    const first=horaLeituraAtividade(q.firstReadAt),last=horaLeituraAtividade(q.lastReadAt),
    stamp=first&&last&&first!==last?'leituras '+first+' a '+last:last?'lido '+last:'sem horário registrado',
    prefix=partial?'Consulta parcial · ':q.cached?(q.cached===q.count?'Salvo · ':'Inclui dados salvos · '):'';
  return prefix+stamp;
}
function htmlQualidadeAtividade(q,partial=false){return '<small class="activity-read-quality'+(q.cached||q.unknown||partial?' saved':'')+'">'+esc(textoQualidadeAtividade(q,partial))+'</small>';}
function htmlEstatisticaAtividade(value,label,note='',quality=null,partial=false){return '<div class="activity-stat"><strong>'+value+'</strong><span>'+label+'</span>'+(note?'<small>'+note+'</small>':'')+(quality?htmlQualidadeAtividade(quality,partial):'')+'</div>';}
function renderizarStatusLeiturasAtividade(data){
  const el=document.getElementById('activityReadStatus');if(!el)return;
  const labels={steps:'Passos',activeKcal:'Kcal ativas do dia',totalKcal:'Kcal totais do dia',sessions:'Lista de cardios',sessionKcal:'Kcal dos cardios',sessionDistance:'Distância dos cardios'},
    names={ok:'Consulta concluída',error:'Falhou · dados salvos mantidos',partial:'Consulta parcial',denied:'Sem permissão · sem nova leitura',unavailable:'Health indisponível',no_data:'Sem cardios para consultar'};
  el.innerHTML=TreinoActivityData.metrics.map(key=>{
    const s=data.readStatus?.[key],
      last=horaLeituraAtividade(s?.readAt),checked=horaLeituraAtividade(s?.checkedAt);
    return '<div class="activity-read-row"><strong>'+labels[key]+'</strong><span>'+(names[s?.state]||'Dados anteriores · atualize para registrar o horário')+'</span><small>Última consulta completa: '+(last||'horário não registrado')+(checked?' · verificação '+checked:'')+'</small></div>';
  }).join('');
}
function estadoAtividadeHealth(data){
  const notes=[];
  if(!isNativeAndroid())notes.push('A sincronização está disponível no APK Android.');
  else if(!data.generatedAt&&!data.lastAttemptAt)notes.push('Conecte o Health Connect para importar suas atividades.');
  else {
    if(!data.readSteps)notes.push('Passos: autorize a leitura no Health Connect.');
    if(!data.readDistance)notes.push('Distância: leitura opcional no Health Connect; outras métricas continuam funcionando.');
    if(!data.readExercise)notes.push('Cardios: autorize a leitura de exercícios.');
    if(!data.readActiveCalories&&!data.readCalories)notes.push('Kcal: autorize a leitura de calorias.');
    if(!data.historyGranted)notes.push('Sem acesso ao histórico antigo, a leitura nova cobre até 28 dias; dias já salvos são mantidos.');
    if(data.errors.length||Object.values(data.readStatus||{}).some(s=>['error','partial','unavailable'].includes(s.state)))notes.push('Leitura incompleta. Confira os horários e os dados identificados como salvos.');
  }
  if(_activityError)notes.push(_activityError);
  if(data.lastAttemptAt||data.generatedAt)notes.push('Última tentativa: '+horaLeituraAtividade(data.lastAttemptAt||data.generatedAt)+'.');
  return notes.join(' ');
}
function renderizarModalidadesCardio(summary,selected){
  const host=document.getElementById('activityKindCards');
  const icons={walking:'walk',running:'activity',treadmill:'activity',cycling:'bike',stationary:'bike'};
  if(!host.childElementCount){
    for(const [kind,label] of Object.entries(TreinoActivityData.kinds)){
      const button=document.createElement('button');
      button.type='button';
      button.className='cardio-kind';
      button.dataset.activityKind=kind;
      button.innerHTML=iconeUI(icons[kind])+'<strong>'+esc(label)+'</strong><small></small>';
      button.onclick=()=>selecionarModalidadeCardio(kind);
      host.appendChild(button);
    }
  }
  for(const button of document.querySelectorAll('[data-activity-kind]')){
    const kind=button.dataset.activityKind;
    button.setAttribute('aria-pressed',String(kind===selected));
    if(kind==='all')continue;
    const sessions=summary.sessions.filter(row=>row.kind===kind);
    const elapsed=sessions.reduce((sum,row)=>sum+row.minutes,0);
    button.querySelector('small').textContent=sessions.length?sessions.length+(sessions.length===1?' sessão':' sessões')+' · '+formatarAtividade(elapsed,' min',1):'Sem registro';
  }
}
function htmlSessaoCardio(row,expanded){
  const quality=TreinoActivityData.quality;
  const label=TreinoActivityData.kinds[row.kind],date=row.date.split('-').reverse().join('/');
  const hour=new Date(row.startMs).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
  const energy=formatarAtividade(row.kcal,' kcal');
  const energyDetail=row.kcal==null?'Kcal não informadas':energy+(row.calorieKind==='active'?' ativas':' no intervalo');
  return '<details class="cardio-session" data-kind="'+esc(row.kind)+'" data-cardio-session="'+esc(row.id)+'"'+(expanded?' open':'')+'><summary><span><strong>'+esc(label)+'</strong><small>'+date+' · '+hour+'</small></span><span class="cardio-session-duration">'+formatarAtividade(row.minutes,' min',1)+(row.kcal==null?'':'<small>'+energy+'</small>')+'</span></summary><div class="cardio-session-details"><div><strong>'+esc(row.source)+'</strong>'+(row.title?'<small>'+esc(row.title)+'</small>':'')+htmlQualidadeAtividade(quality([row],'sessions'))+'</div><div><strong>'+energyDetail+'</strong>'+htmlQualidadeAtividade(quality([row],'sessionKcal'))+'</div>'+(row.avgHr>0?'<div><strong>'+formatarAtividade(row.avgHr,' bpm')+'</strong> · FC média</div>':'')+htmlDistanciaCardio(row)+'</div></details>';
}
function renderizarAtividades(){
  if(typeof _currentTab!=='undefined'&&(_currentTab!=='progresso'||_currentSubTab!=='atividade'))return;
  if(typeof renderizarMetasMovimento==='function')renderizarMetasMovimento();
  const el=document.getElementById('activityStats');if(!el)return;
  const data=getAtividadeHealth(),range=periodoAtividade(),today=hoje(),kind=document.getElementById('activityKind').value||'all';
  const overall=TreinoActivityData.summarize(data,range,today);
  const s=kind==='all'?overall:TreinoActivityData.summarize(data,range,today,kind);
  const compare=document.getElementById('cardioCompare15');
  if(compare){
    const end=new Date(range[0]+'T12:00:00');end.setDate(end.getDate()-1);
    const priorEnd=[end.getFullYear(),String(end.getMonth()+1).padStart(2,'0'),String(end.getDate()).padStart(2,'0')].join('-');
    const previous=TreinoActivityData.summarize(data,TreinoActivityData.dates(priorEnd,range.length),today,kind);
    const mins=group=>group.sessions.reduce((sum,x)=>sum+x.minutes,0);
    const diff=Math.round(mins(s)-mins(previous));
    compare.textContent=s.sessions.length&&previous.sessions.length?
      (diff>0?'+':'')+diff+' min em relação aos '+range.length+' dias anteriores · sessões registradas':'Sem sessões nos dois períodos para comparar.';
  }
  const last=data.daily.find(d=>d.date===hoje()),quality=TreinoActivityData.quality,
    stepsToday=quality(last?[last]:[],'steps'),stepsAverage=quality(s.daily.filter(d=>d.date<hoje()&&d.steps!=null),'steps'),
    cardio=quality([...s.daily.filter(d=>d.cardioKnown),...s.sessions],'sessions'),energy=quality(s.sessions.filter(x=>x.kcal!=null),'sessionKcal'),
    partialSessions=data.readStatus?.sessions?.state==='partial';
  document.querySelectorAll('[data-activity-days]').forEach(b=>{const on=Number(b.dataset.activityDays)===_activityDays;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});
  const known=overall.knownDays||overall.cardioCount;
  document.getElementById('activityOverviewStats').innerHTML=
    htmlEstatisticaAtividade(known?String(overall.cardioCount):'—','sessões')+
    htmlEstatisticaAtividade(known?formatarAtividade(overall.minutes,' min',1):'—','tempo de cardio')+
    htmlEstatisticaAtividade(formatarAtividade(overall.kcal),'kcal do cardio',overall.cardioCount?overall.kcalCount+'/'+overall.cardioCount+' com kcal':'');
  renderizarModalidadesCardio(overall,kind);
  document.getElementById('activityCardioTitle').textContent=kind==='all'?'Todos os cardios':TreinoActivityData.kinds[kind];
  const cardioKnown=s.knownDays||s.cardioCount;
  el.innerHTML=htmlEstatisticaAtividade(cardioKnown?String(s.cardioCount):'—','sessões',formatarAtividade(cardioKnown?s.minutes:null,' min',1),cardio,partialSessions)+
    (s.distanceCount?htmlEstatisticaAtividade(formatarAtividade(s.distanceKm,' km',2),'distância',s.distanceCount+'/'+s.cardioCount+' sessões com distância completa',quality(s.sessions.filter(x=>x.distanceComplete),'sessionDistance')):'')+
    htmlEstatisticaAtividade(formatarAtividade(s.kcal),'kcal registradas',s.cardioCount?s.kcalCount+'/'+s.cardioCount+' sessões com kcal'+(s.totalFallback?' · inclui gasto total no intervalo':''):'',energy,data.readStatus?.sessionKcal?.state==='partial');
  document.getElementById('activityStepsStats').innerHTML=
    htmlEstatisticaAtividade(formatarAtividade(s.todaySteps),'passos hoje','Dia em andamento',stepsToday)+
    htmlEstatisticaAtividade(formatarAtividade(s.averageSteps),'média de passos/dia',s.stepDays+' dias completos com dados',stepsAverage);
  document.getElementById('activityEnergy').innerHTML=['activeKcal','totalKcal'].map(key=>'<div><strong>'+formatarAtividade(last?.[key],' kcal')+'</strong><span>'+(key==='activeKcal'?'ativas hoje':'totais hoje')+'</span>'+htmlQualidadeAtividade(quality(last?[last]:[],key))+'</div>').join('');
  document.getElementById('activityStatus').textContent=(_activityBusy?'Atualizando Health Connect… ':'' )+estadoAtividadeHealth(data);
  const lastRead=data.readStatus?.sessions?.readAt;
  const syncSummary=document.getElementById('activitySyncSummary');
  syncSummary.textContent=_activityBusy?'Atualizando Health Connect…':lastRead?'Cardio lido em '+horaLeituraAtividade(lastRead):known?'Exibindo cardios salvos':'Aguardando dados do Health Connect';
  document.getElementById('activitySyncButton').disabled=!!_activityBusy;
  renderizarStatusLeiturasAtividade(data);
  const filtered=s.sessions,shown=_activityAllRows?filtered:filtered.slice(0,10),list=document.getElementById('activitySessions');
  const expanded=new Set([...list.querySelectorAll('details[open][data-cardio-session]')].map(item=>item.dataset.cardioSession));
  list.innerHTML=shown.length?shown.map(row=>htmlSessaoCardio(row,expanded.has(row.id))).join(''):
    '<div class="activity-empty"><strong>Nenhuma sessão registrada neste período</strong><p>Os cardios aparecem após finalizar no relógio e os dados chegarem ao Health Connect pelo Samsung Health.</p></div>';
  document.getElementById('activityShowAll').hidden=filtered.length<=10||_activityAllRows;
  document.getElementById('activityShowAll').textContent='Ver todos os '+filtered.length+' cardios';
  desenharGraficoAtividade();
  desenharGraficoPassos(overall.daily);
}
function mostrarTodosCardios(){_activityAllRows=true;renderizarAtividades();}
function formatarRitmoCardio(seconds){if(!Number.isFinite(seconds)||seconds<=0)return '—';const whole=Math.round(seconds);return Math.floor(whole/60)+':'+String(whole%60).padStart(2,'0')+' min/km';}
function htmlDistanciaCardio(row){
  const quality=TreinoActivityData.quality([row],'sessionDistance');
  if(row.distanceMeters==null){const reason={outside_interval:'registro ultrapassa o intervalo do treino',overlapping_records:'registros de distância sobrepostos',ambiguous_interval:'intervalo de treino ambíguo',invalid_data:'dados inválidos'}[row.distanceReason];return '<small class="activity-distance-empty">Distância: '+(reason|| (quality.reasons.includes('denied')?'leitura não autorizada':'não informada pela fonte'))+'</small>';}
  const rates=TreinoActivityData.rates(row),pace=['walking','running','treadmill'].includes(row.kind),
    label=formatarAtividade(row.distanceMeters/1000,' km',2)+(row.distanceComplete?'':' · parcial');
  return '<div class="activity-distance-values"><span>'+label+'</span>'+(rates.speedKmh!=null?'<span>'+formatarAtividade(rates.speedKmh,' km/h',1)+'</span>':'')+(pace&&rates.paceSeconds!=null?'<span>'+formatarRitmoCardio(rates.paceSeconds)+'</span>':'')+'</div>'+htmlQualidadeAtividade(quality)+
    '<details class="activity-distance-note"><summary>Sobre distância e ritmo</summary><p>Cobertura de '+formatarAtividade((row.distanceCoverage||0)*100,'%',0)+' do intervalo. '+(row.distanceComplete?'Velocidade/ritmo derivados da distância registrada e do tempo total, incluindo pausas.':'Distância parcial: velocidade e ritmo não são calculados.')+(row.kind==='stationary'?' Na ergométrica, a distância pode ser virtual e depende da fonte.':'')+'</p></details>';
}
function dadosRotinaAtividade(){
  const weights={};
  const recovery=parseJSONSeguro(localStorage.getItem('healthRecoveryCacheV12')||'{}',{},'healthRecoveryCacheV12');
  (recovery.daily||[]).forEach(d=>{if(Number(d.weightKg)>0)weights[d.date]=Number(d.weightKg);});
  Object.assign(weights,getPeso());
  const entries=getRegistrosNutricao(),marks=getEstadoDiasNutricao(),rows=TreinoActivityData.trends(getAtividadeHealth(),periodoAtividade(),entries,weights,document.getElementById('activityKind')?.value||'all');
  const trend=typeof getPesosParaTendencia==='function'?window.TreinoMovementData.weightRows(periodoAtividade(),getPesosParaTendencia()):[];
  return rows.map((d,i)=>({...d,...(trend[i]||{}),nutritionStatus:estadoDiaNutricao(d.date,entries,marks).state}));
}
function construirGraficoRotina(id,rows,series,type='line'){
  const canvas=document.getElementById(id);if(!canvas||typeof Chart==='undefined')return null;
  const muted=getComputedStyle(document.body).getPropertyValue('--text-muted').trim(),grid=getComputedStyle(document.body).getPropertyValue('--border').trim(),
    background=getComputedStyle(document.body).getPropertyValue('--surface').trim(),nutrition=series.some(s=>['kcal','protein','carbs','fat'].includes(s.key));
  return new Chart(canvas,{type,data:{labels:rows.map(d=>d.date.slice(8)+'/'+d.date.slice(5,7)),datasets:series.map(s=>({
    label:s.label,data:rows.map(d=>d[s.key]),borderColor:s.color,backgroundColor:s.color+'35',borderWidth:2,borderDash:s.dash||[],
    tension:.2,spanGaps:!!s.connect,pointRadius:s.points??(nutrition?3:rows.length>30?0:2),pointHoverRadius:5,fill:false,
    pointBackgroundColor:nutrition?rows.map(d=>d.nutritionStatus==='complete'?s.color:background):s.color
  }))},options:{responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:'index',intersect:false},
    plugins:{legend:{display:series.length>1,labels:{color:muted,boxWidth:12}},tooltip:{callbacks:{title:items=>rows[items[0]?.dataIndex]?.date.split('-').reverse().join('/')||'',
      afterTitle:items=>nutrition?(rows[items[0]?.dataIndex]?.nutritionStatus==='complete'?'Dia alimentar completo':'Parcial / não confirmado'):'',
      afterLabel:item=>series[item.datasetIndex]?.key==='weightTrend'?(rows[item.dataIndex]?.weightTrendCount||0)+' medidas nos últimos 7 dias':''}}},
    scales:{x:{grid:{display:false},ticks:{color:muted,maxTicksLimit:6,maxRotation:0}},y:{beginAtZero:!series.some(s=>s.key==='weight'),grid:{color:grid},ticks:{color:muted,maxTicksLimit:5}}}}});
}
function desenharGraficoAtividade(){
  if(_activityChart){_activityChart.destroy();_activityChart=null;}
  if(!document.getElementById('sub-atividade')?.classList.contains('active'))return;
  const metric=document.getElementById('activityChartMetric');
  if(metric.value==='steps')metric.value='cardioMinutes';
  const rows=dadosRotinaAtividade(),key=metric.value||'cardioMinutes',
    config={steps:['Passos','#75aaff','passos'],cardioMinutes:['Minutos de cardio','#65d8b0','minutos'],cardioCount:['Cardios','#c6a3ff','sessões'],cardioKcal:['Kcal dos cardios','#f1bc6b','kcal'],cardioDistance:['Distância dos cardios','#65d8b0','km']},c=config[key]||config.steps;
  const any=rows.some(d=>d[key]!=null);document.getElementById('activityChartEmpty').hidden=any;
  document.getElementById('activityChartEmpty').textContent=key==='cardioDistance'?'Sem distância com cobertura suficiente para este gráfico. Registros parciais continuam na lista.':'Sem dados para este gráfico no período.';
  document.getElementById('activityChartWrap').hidden=!any;
  const s=resumoAtividadeAtual(),q=TreinoActivityData.quality(key==='cardioDistance'?s.sessions.filter(x=>x.distanceComplete):key==='cardioKcal'?s.sessions.filter(x=>x.kcal!=null):key==='steps'?s.daily.filter(x=>x.steps!=null):[...s.daily.filter(x=>x.cardioKnown),...s.sessions],key==='steps'?'steps':key==='cardioKcal'?'sessionKcal':key==='cardioDistance'?'sessionDistance':'sessions');
  document.getElementById('activityChartUnit').textContent=c[2]+' por dia · '+(key==='cardioDistance'?'somente sessões com cobertura suficiente':'lacunas = sem dados')+'. '+textoQualidadeAtividade(q);
  if(any)_activityChart=construirGraficoRotina('activityChart',rows,[{key,label:c[0],color:c[1]}],'bar');
}
function renderizarEvolucaoRotina(){
  if(_routineChart){_routineChart.destroy();_routineChart=null;}
  if(!document.getElementById('sub-evolucao')?.classList.contains('active'))return;
  const rows=dadosRotinaAtividade(),mode=document.getElementById('routineMetric')?.value||'weight',goals=getMetasNutricao(),
    configs={weight:[{key:'weight',label:'Peso medido (kg)',color:'#f1bc6b'},{key:'weightTrend',label:'Tendência 7 dias (kg)',color:'#75aaff',dash:[6,4]}],steps:[{key:'steps',label:'Passos',color:'#75aaff'}],
      cardioMinutes:[{key:'cardioMinutes',label:'Cardio (min)',color:'#65d8b0'}],cardioKcal:[{key:'cardioKcal',label:'Cardio (kcal)',color:'#f1bc6b'}],
      kcal:[{key:'kcal',label:'Kcal registradas',color:'#c6a3ff'}],macros:[{key:'protein',label:'Proteína (g)',color:'#75aaff'},{key:'carbs',label:'Carboidratos (g)',color:'#f1bc6b'},{key:'fat',label:'Gorduras (g)',color:'#ef97ae'}]},series=configs[mode],key=series[0].key,
    vals=rows.filter(d=>d[key]!=null),nutrition=mode==='kcal'||mode==='macros',past=vals.filter(d=>nutrition?d.nutritionStatus==='complete':d.date<hoje()),avg=past.length?past.reduce((n,d)=>n+d[key],0)/past.length:null;
  const note=document.getElementById('routineSummary');
  if(typeof renderizarTendenciaPeso==='function')renderizarTendenciaPeso();
  if(mode==='weight')note.textContent=vals.length>1?'Variação no período: '+(vals.at(-1).weight-vals[0].weight).toLocaleString('pt-BR',{maximumFractionDigits:2})+' kg · '+vals.length+' medidas.':vals.length+' medida(s) no período. Seu gráfico de peso original continua disponível abaixo.';
  else note.textContent='Média: '+formatarAtividade(avg,mode==='macros'?' g de proteína':mode==='cardioMinutes'?' min':mode==='kcal'||mode==='cardioKcal'?' kcal':' passos',mode==='steps'?0:1)+' · '+past.length+(nutrition?(past.length===1?' dia alimentar concluído.':' dias alimentares concluídos.'):' dias completos com registros.')+(mode==='kcal'&&goals?' Meta manual atual: '+formatarAtividade(goals.kcal,' kcal')+'.':'');
  if(nutrition)note.textContent+=' Gráfico: ● completo · ○ parcial / não confirmado. Todos os registros aparecem; parciais ficam fora da média.';
  const kind=document.getElementById('activityKind')?.value||'all';if(mode.startsWith('cardio')&&kind!=='all')note.textContent+=' Modalidade: '+TreinoActivityData.kinds[kind]+'.';
  if(mode==='steps'||mode.startsWith('cardio')){
    const s=resumoAtividadeAtual(),items=mode==='steps'?s.daily.filter(x=>x.steps!=null):mode==='cardioKcal'?s.sessions.filter(x=>x.kcal!=null):[...s.daily.filter(x=>x.cardioKnown),...s.sessions];
    note.textContent+=' '+textoQualidadeAtividade(TreinoActivityData.quality(items,mode==='steps'?'steps':mode==='cardioKcal'?'sessionKcal':'sessions'))+'.';
  }
  const any=!!vals.length||mode==='weight'&&rows.some(d=>d.weightTrend!=null);
  document.getElementById('routineChartEmpty').hidden=any;document.getElementById('routineChartWrap').hidden=!any;
  if(any)_routineChart=construirGraficoRotina('routineChart',rows,series);
  document.querySelectorAll('[data-activity-days]').forEach(b=>{const on=Number(b.dataset.activityDays)===_activityDays;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});
}
function renderizarAtividadeDashboard(){
  const el=document.getElementById('activityDashboard');if(!el)return;
  const data=getAtividadeHealth(),s=TreinoActivityData.summarize(data,TreinoActivityData.dates(hoje(),7),hoje());
  const today=data.daily.find(d=>d.date===hoje()),q=TreinoActivityData.quality(today?[today]:[],'steps');
  el.innerHTML='<div><span class="eyebrow">Movimento do dia</span><strong>'+formatarAtividade(s.todaySteps)+' <small>passos hoje</small></strong><span>'+(s.knownDays||s.cardioCount?s.cardioCount+' cardios nos últimos 7 dias · '+formatarAtividade(s.minutes,' min'):'Conecte o Health para acompanhar seus cardios')+'</span>'+htmlQualidadeAtividade(q)+'</div><span class="activity-dashboard-arrow" aria-hidden="true">↗</span>';
}
let _stepsChart=null;
function desenharGraficoPassos(daily){
  _stepsChart?.destroy();
  _stepsChart=null;
  if(!document.getElementById('sub-atividade').classList.contains('active')||!document.getElementById('activityStepsDisclosure').open)return;
  const days=new Map((daily||getAtividadeHealth().daily).map(row=>[row.date,row.steps]));
  const rows=periodoAtividade().map(date=>({date,steps:days.get(date)??null}));
  const hasData=rows.some(row=>row.steps!=null);
  document.getElementById('activityStepsChartWrap').hidden=!hasData;
  document.getElementById('activityStepsChartEmpty').hidden=hasData;
  if(hasData)_stepsChart=construirGraficoRotina('activityStepsChart',rows,[{key:'steps',label:'Passos',color:'#75aaff'}],'bar');
}
window.addEventListener('load',()=>{carregarPreferenciasAtividade();renderizarAtividadeDashboard();if(isNativeAndroid())setTimeout(()=>sincronizarAtividadesHealth(false),2200);});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){renderizarAtividadeDashboard();if(isNativeAndroid()){sincronizarAtividadesHealth(false);atualizarWidgetNativo();}}});
