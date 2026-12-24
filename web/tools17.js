/* Recursos locais. Os registros originais continuam sendo a fonte dos cálculos. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),now=()=>hoje(),offset=(date,n)=>dataOffsetNutricao(date,n);
const key='personal17';let cache=null,raw;
function read(){
 const next=localStorage.getItem(key);
 if(cache&&raw===next)return cache;
 try{cache=JSON.parse(next||'{}')||{};raw=next;return cache}catch{return {}}
}
function save(patch){
 try{localStorage.setItem(key,JSON.stringify({...read(),...patch}));return true}
 catch{toast('Sem espaço para salvar. Exporte um backup.','error');return false}
}
const el=(tag,value='',cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=value;return n};
const btn=(label,run)=>{const n=el('button',label,'v-row');n.type='button';n.onclick=run;return n};
const dialog=el('dialog','','panel152 lab17'),head=el('header'),title=el('strong'),body=el('div');
let stack=[];
const back=()=>{if(stack.length)stack.pop()();else dialog.close()};
head.append(title,btn('Voltar',back));dialog.append(head,body);document.body.append(dialog);
dialog.oncancel=e=>{e.preventDefault();back()};
const earlier=window.back15;window.back15=()=>{if(dialog.open){back();return true}return earlier?.()};
function page(name){
 title.textContent=name;body.replaceChildren();if(!dialog.open){stack=[];dialog.showModal()}body.scrollTop=0;
}
const go=fn=>()=>{dialog.close();fn()};
function link(name,run,parent=body){
 parent.append(btn(name,()=>{const nodes=[...body.childNodes],t=title.textContent,y=body.scrollTop;
 stack.push(()=>{page(t);body.append(...nodes);body.scrollTop=y});run()}))
}
const note=(str,p=body)=>p.append(el('p',str)),section=(str,p=body)=>p.append(el('h3',str));
function field(label,type,value='',p=body){
 const l=el('label',label),n=el('input');n.type=type;n.value=value;
 if(type==='number'){n.step='any';n.inputMode='decimal';n.min='0'}
 l.append(n);p.append(l);return n
}
function select(label,list,p=body){
 const l=el('label',label),n=el('select');list.forEach(([v,t])=>n.add(new Option(t,v)));l.append(n);p.append(l);return n
}
const fmt=(n,d=1)=>Number.isFinite(n)?n.toLocaleString('pt-BR',{maximumFractionDigits:d}):'—';
const sum=a=>a.reduce((x,y)=>x+y,0),avg=a=>a.length?sum(a)/a.length:null,group=(a,k)=>{const m=new Map();for(const v of a){const x=k(v);if(!m.has(x))m.set(x,[]);m.get(x).push(v)}return m};
const day=d=>d.split('-').reverse().join('/');
const dates=(end,n)=>Array.from({length:n},(_,i)=>offset(end,i-n+1));
function recordError(code){
 try{const a=JSON.parse(sessionStorage.errors17||'[]');a.push([new Date().toLocaleString('pt-BR'),code]);sessionStorage.errors17=JSON.stringify(a.slice(-15))}catch{}
}
window.addEventListener('error',e=>recordError((e.error?.name||'Erro')+' · linha '+(e.lineno||0)));
window.addEventListener('unhandledrejection',()=>recordError('Operação interrompida'));
const weightRows20=values=>Object.entries(values).map(([id,value])=>({id,value,name:'Peso · '+day(id)}));
window.history17=(name,previous,next)=>{
 if(!previous||previous===next)return;
 try{
  let old=JSON.parse(previous),fresh=JSON.parse(next);
  if(name==='pesoCorporal'){old=weightRows20(old);fresh=weightRows20(fresh)}
  if(!Array.isArray(old)||!Array.isArray(fresh))return;
  const byId=new Map(fresh.map(r=>[r.id,r]));
  const changed=old.filter(x=>x.id&&byId.has(x.id)&&JSON.stringify(x)!==JSON.stringify(byId.get(x.id)));
  if(!changed.length)return;
  const changes=(read().changes||[]).filter(x=>Date.now()-x.time<2592e6);
  for(const row of changed.slice(-25))changes.push({name,time:Date.now(),row,after:byId.get(row.id)});
  while(changes.length&&JSON.stringify(changes).length>140000)changes.shift();
  save({changes:changes.slice(-60)})
 }catch{recordError('Histórico de edição indisponível')}
};
function changes(){
 page('Versões anteriores');
 note('Até 60 alterações recentes de treinos, peso, metas, alimentos, planos e receitas durante 30 dias. Exclusões ficam na lixeira.');
 body.append(btn('Lixeira',go(abrirLixeira)),btn('Cópias locais',go(abrirSnapshots)));
 for(const item of [...(read().changes||[])].reverse()){
  const {row,name,time,after}=item;if(Date.now()-time>=2592e6)continue;
  const keys=Object.keys({...row,...after}).filter(k=>JSON.stringify(row[k])!==JSON.stringify(after[k]));
  const details=el('details');details.append(el('summary','O que mudou · '+(row.nome||row.name||row.exercicio||'Registro')));
  for(const k of keys)note(k+' · '+JSON.stringify(row[k]??'—').slice(0,200)+' → '+JSON.stringify(after[k]??'—').slice(0,200),details);
  if(name==='treinosTemplates')details.append(btn('Recuperar ficha como cópia',()=>{
    if(!confirm('Criar uma ficha separada mantendo a atual?'))return;
    setTreinosSalvos([...getTreinosSalvos(),{...row,id:gerarId('template'),nome:row.nome+' (cópia)'}]);location.reload()
  }));
  body.append(details);

  body.append(btn(new Date(time).toLocaleString('pt-BR')+' · '+(row.nome||row.name||row.exercicio||row.date||row.title||name)+(row.grams?' · '+row.grams+' g':''),async()=>{
   if(treinoAtivoTemplate||getRascunhoValido())return toast('Finalize o treino antes de restaurar.','info');
   if(!['pesoCorporal','historicoTreinoV3','treinosTemplates','nutritionEntriesV125','nutritionFoodsV125','nutritionRecipesV1251','nutritionMealTemplatesV1251','nutritionPlansV1290','treinoMetas'].includes(name))return;
   const current=localStorage.getItem(name),raw=JSON.parse(current||'[]'),a=name==='pesoCorporal'?weightRows20(raw):raw,idx=a.findIndex(x=>x.id===row.id);
   if(idx<0||JSON.stringify(a[idx])!==JSON.stringify(after))return toast('O registro já mudou. Revise a versão mais recente.','info');
   if(!confirm('Restaurar a versão anterior deste registro?'))return;
   if(!await salvarSnapshotSeguro('antes_de_desfazer')||localStorage.getItem(name)!==current)return toast('Não foi possível restaurar com segurança.','error');
   a[idx]=row;if(name==='treinosTemplates')setTreinosSalvos(a);else if(name==='pesoCorporal')localStorage.setItem(name,JSON.stringify({...raw,[row.id]:row.value}));
   else if(name!=='nutritionEntriesV125')localStorage.setItem(name,JSON.stringify(a));
   else salvarRegistrosNutricaoLocal(a);
   location.reload()
  }))
 }
}
async function audit(){
 page('Cópias e restauração');body.append(btn('Backup automático em pasta',go(()=>abrirDadosBackupExterno())));link('Desempenho do aplicativo',speed20);link('Diagnóstico de sincronização',diagnostic197);link('Conferir inconsistências',integrity19);
 if(window.storage18)link('Cópias incrementais',copies);
 link('Edições e lixeira',changes);
 body.append(btn('Exportar backup',go(exportarBackup)),btn('Importar, configurar e compartilhar',go(()=>{irParaAba('config');abrirCategoriaConfig('dados')})));
 const file=field('Conferir backup sem importar','file');file.accept='.json,application/json';
 const feedback=el('p');body.append(feedback);
 file.onchange=async()=>{try{feedback.textContent='Estrutura reconhecida · '+check17(JSON.parse(await file.files[0].text()))}catch{feedback.textContent='Arquivo inválido ou incompatível.'}};
 body.append(btn('Gerar cópia local',async()=>{const snap=await salvarSnapshotSeguro('manual');feedback.textContent=snap?'Cópia salva · '+check17(snap.data):'Não foi possível salvar'}));
 section('Diagnóstico desta sessão');note(JSON.parse(sessionStorage.errors17||'[]').map(a=>a.join(' · ')).join('\n')||'Nenhum erro detectado.');
 section('Dados recebidos');
 const activity=getAtividadeHealth();
 for(const [label,rows] of [['Passos',(activity.daily||[]).filter(r=>r.steps!=null&&r.stepsKnown!==false)],['Cardio',activity.sessions||[]],['Sono',(JSON.parse(localStorage.getItem('healthRecoveryCacheV12')||'{}')?.daily||[]).filter(r=>r.sleepMinutes>0)]]){
  const d=rows.map(r=>r.date).filter(Boolean).sort().at(-1);
  note(label+' · '+(d?'último registro em '+day(d):'sem registros'))
 }
 }
function updates(){
 page('Atualizações');
 const status=el('p','Verificando…'),choices=el('div');
 status.setAttribute('role','status');
 note('Instalado · v'+APP_VERSION);
 body.append(status,choices);
 const check=btn('Verificar novamente',lookup);
 body.append(check);
 const device=isNativeAndroid()&&window.Capacitor?.Plugins?.Device18;
 if(device&&_nativeChannel==='stable'){status.textContent='Este canal não recebe atualizações beta.';return}
 const message=el('p');message.setAttribute('role','status');
 let active=false;
 async function install(asset){
  if(active)return;
  if(treinoAtivoTemplate||getRascunhoValido()||rascunhoRefeicaoPendente()){
   message.textContent='Conclua ou descarte o rascunho de treino ou refeição antes de atualizar.';return
  }
  active=true;check.disabled=true;
  try{
   message.textContent='Guardando cópia de segurança…';
   await verify197();await window.storage18?.verify();
   if(asset){
    message.textContent='Baixando e conferindo o APK do celular…';
    await device.downloadUpdate(asset)
   }else{
    message.textContent='Escolha o ZIP ou APK do celular.';
    await device.chooseUpdate()
   }
   message.textContent='Confirme a atualização no instalador do Android.'
  }catch(e){message.textContent=e.message||'Não foi possível instalar. Tente novamente.'}
  finally{check.disabled=active=false}
 }
 if(device)body.append(btn('Instalar ZIP ou APK baixado',()=>install(null)),message);
 function external(label,url){
  const b=btn(label,async()=>{
   if(!isNativeAndroid()){window.open(url,'_blank','noopener');return}
   try{await window.TreinoNativeBridge.openUrl(url)}catch{status.textContent='Não foi possível abrir o navegador.'}
  });choices.append(b)
 }
 async function lookup(){
  if(active||check.disabled)return;
  check.disabled=true;choices.replaceChildren();message.textContent='';status.textContent='Verificando…';
  try{
   const base='https://api.github.com/repos/'+GITHUB_REPO;
   const get=async path=>{
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
    try{
     const r=await fetch(base+path,{cache:'no-store',signal:controller.signal});
     if(!r.ok)throw Error();return await r.json()
    }finally{clearTimeout(timeout)}
   };
   const [actions,releases]=await Promise.all([
    get('/actions/workflows/android-beta.yml/runs?branch=beta&status=success&per_page=8').catch(()=>null),
    get('/releases?per_page=20').catch(()=>null)
   ]);
   const versions=[];
   for(const run of actions?.workflow_runs||[]){
    const version=run.display_title?.match(/^(\d+\.\d+\.\d+)\b/)?.[1];
    if(version&&Number.isSafeInteger(run.id))versions.push({version,run})
   }
   for(const release of releases||[]){
    if(release.draft)continue;
    const version=release.tag_name.match(/^v?(\d+\.\d+\.\d+)(?:-beta)?$/)?.[1];if(!version)continue;
    const name='TreinoApp-v'+version+'-beta.apk';
    const file=release.assets.find(a=>a.name===name&&a.state==='uploaded');
    if(file&&/^sha256:[a-f0-9]{64}$/.test(file.digest))versions.push({version,asset:{tag:release.tag_name,digest:file.digest}})
   }
   versions.sort((a,b)=>compararVersoes(b.version,a.version)||Number(!!b.asset)-Number(!!a.asset));
   const best=versions[0];if(!best)throw Error();
   if(compararVersoes(best.version,APP_VERSION)<=0){
    status.textContent=actions?'Você já está na versão mais recente disponível.':'Não encontrei uma publicação mais nova. A consulta de compilações falhou.';return
   }
   status.textContent='Atualização disponível · v'+best.version;
   if(best.asset&&device){
    const main=btn('Baixar e instalar',()=>install(best.asset));
    main.className='btn btn-primary';choices.append(main);
    external('Ver publicação no GitHub','https://github.com/'+GITHUB_REPO+'/releases/tag/'+best.asset.tag);
    note('O Android pedirá sua confirmação.',choices);return
   }
   if(!best.run){
    external('Ver versão no GitHub','https://github.com/'+GITHUB_REPO+'/releases/tag/'+best.asset.tag);return
   }
   const path='/actions/runs/'+best.run.id,url='https://github.com/'+GITHUB_REPO+path;
   const files=await get(path+'/artifacts').catch(()=>null);
   const artifact=files?.artifacts?.find(x=>!x.expired&&x.name==='TreinoApp-Beta-'+best.run.head_sha);
   const direct=Number.isSafeInteger(artifact?.id);
   external(direct?'Baixar ZIP do celular':'Ver arquivos no GitHub',direct?url+'/artifacts/'+artifact.id:url);
   note('Entre no GitHub pelo navegador. Após o download, volte aqui e selecione o ZIP do celular.',choices);
   if(artifact?.digest?.startsWith('sha256:')&&crypto.subtle){
    const details=el('details');details.append(el('summary','Conferir ZIP antes de instalar'));choices.append(details);
    const zip=field('Arquivo baixado','file','',details),verified=el('p');zip.accept='.zip';details.append(verified);
    zip.onchange=async()=>{
     const selected=zip.files[0];if(!selected)return;
     if(selected.size!==artifact.size_in_bytes){verified.textContent='Tamanho diferente do original.';return}
     verified.textContent='Conferindo…';
     try{
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await selected.arrayBuffer()))).map(x=>x.toString(16).padStart(2,'0')).join('');
      verified.textContent=artifact.digest==='sha256:'+hash?'ZIP conferido com o GitHub.':'O arquivo difere do original. Não instale.'
     }catch{verified.textContent='Não foi possível conferir o arquivo.'}
    }
   }
  }catch{status.textContent='Não consegui consultar o GitHub. Confira a conexão e tente novamente.'}
  finally{check.disabled=false}
 }
 lookup()
}
window.learn17=(q,id)=>{const a=new Map(read().choices||[]);a.delete(q);if(id)a.set(q,id);save({choices:[...a].slice(-180)})};
window.choice17=q=>new Map(read().choices||[]).get(q);

window.openUsual17=()=>{
 if(rascunhoRefeicaoPendente())return abrirRefeicaoTextoWidget();
 const value=read().usual;
 if(!value)return nutrition();
 abrirRefeicaoTextoWidget();const f=$('mealTextInput');
 if(f&&!f.value.trim()){f.value=value;f.dispatchEvent(new Event('input',{bubbles:true}))}
};
// Planejamento local. O diário só muda depois da revisão de cada lançamento.
function mealTargets(){
 page('Metas por refeição');
 const goals=getMetasNutricao(_nutritionDate),m=read().mealGoals19||{};
 note('Valores opcionais em kcal e gramas. Deixe em branco para não acompanhar. Suas metas diárias continuam manuais.');
 const out=el('p');body.append(out);
 const controls=NUTRITION_MEALS.map(meal=>{
  const block=el('details','','plan19');block.append(el('summary',meal.label));body.append(block);
  const grid=el('div','','grid19');block.append(grid);
  return nutrients.map((k,i)=>{
   const n=field(['Energia (kcal)','Proteína (g)','Carboidratos (g)','Gorduras (g)'][i],'number',m[meal.id]?.[k]??'',grid);
   n.min=0;n.step='any';n.oninput=refresh;return n
  })
 });
 function refresh(){
  const sums=nutrients.map((_,i)=>sum(controls.map(row=>+row[i].value||0)));
  out.textContent='Distribuído · '+macros(sums)+(goals?'\nSaldo diário · '+macros(nutrients.map((k,i)=>goals[k]-sums[i])):'')
 }
 refresh();body.append(btn('Salvar distribuição',()=>{
  if(controls.flat().some(n=>!n.validity.valid))return toast('Confira os valores. Use números positivos.','warn');
  const settings=Object.fromEntries(NUTRITION_MEALS.map((meal,j)=>[meal.id,Object.fromEntries(nutrients.flatMap((k,i)=>controls[j][i].value===''?[]:[[k,+controls[j][i].value]]))]));
  if(save({mealGoals19:settings})){renderizarNutricao();back()}
 }))
}
window.mealTarget19=(id,total)=>{
 const plan=read().mealGoals19?.[id];if(!plan)return '';
 const parts=nutrients.flatMap((k,i)=>Number.isFinite(plan[k])?[fmt(total[k],i?1:0)+' / '+fmt(plan[k])+' '+['kcal','P','C','G'][i]]:[]);
 return parts.length?'<p class="goal19">Metas · '+esc(parts.join(' · '))+'</p>':''
};
window.diary19=(entries)=>{
 const root=$('nutritionSummary'),g=getMetasNutricao(_nutritionDate);
 if(!root||!g)return;
 const tot=totaisNutricao(entries),head=root.querySelector('.nutrition-kcal-head');
 if(!head||!(g.kcal>0))return;
 const percent=Math.round(100*tot.kcal/g.kcal);
 const ring=el('span',percent+'%','ring19');ring.style.setProperty('--p',Math.min(100,percent)+'%');
 head.prepend(ring);head.closest('.card').classList.add('day19');
 const bar=head.nextElementSibling;if(bar?.tagName==='DIV'&&!bar.classList.contains('nutrition-macros'))bar.hidden=true
};
function portions19(){
 page('Quanto cabe hoje?');
 const goals=getMetasNutricao(now());
 if(!goals)return note('Defina primeiro suas metas diárias de alimentação.');
 const consumed=totaisNutricao(getRegistrosNutricao().filter(r=>r.date===now()));
 const left=nutrients.map(k=>goals[k]>0?goals[k]-consumed[k]:null);
 note('Saldo de hoje · '+macros(left));
 const pick=chooseFood('Pesquisar alimento',catalogoTextoRefeicao()),out=el('div');
 body.append(btn('Calcular porção',()=>{
  out.replaceChildren();const f=pick();if(!f)return note('Selecione um alimento.',out);
  const limits=vector(f,100).map((v,i)=>v>0&&left[i]!=null?Math.max(0,left[i])*100/v:Infinity);
  const all=Math.floor(Math.min(...limits));
  if(!Number.isFinite(all))return note('Faltam metas ou informações do alimento.',out);
  section(f.name,out);
  if(Number.isFinite(limits[0]))note('Considerando só calorias · '+fmt(Math.floor(limits[0]))+' g',out);
  note('Respeitando todos os limites definidos · '+fmt(all)+' g\nLimite atingido primeiro · '+units[limits.indexOf(Math.min(...limits))],out);
  if(all){note(macros(vector(f,all)),out);out.append(btn('Revisar para hoje',()=>sendFood([{name:f.name,grams:all}])))}
 }),out)
}
// Least-squares fit in relative units. Clamp to the user's bounds after each step.
function fit19(items,targets){
 const terms=targets.flatMap((v,k)=>v>0?[items.map(r=>vector(r.f,1)[k]/v)]:[]);
 const grams=items.map(r=>Math.min(r.limit,100)),rate=1/Math.max(1e-10,sum(terms.flat().map(v=>v*v)));
 for(let step=0;step<1800;step++){
  const diff=terms.map(row=>sum(row.map((v,i)=>v*grams[i]))-1);
  let delta=0;
  items.forEach((r,i)=>{
   const n=Math.min(r.limit,Math.max(0,grams[i]-rate*sum(terms.map((row,k)=>row[i]*diff[k]))));
   delta+=Math.abs(n-grams[i]);grams[i]=n
  });
  if(delta<.001)break
 }
 return grams.map(Math.floor)
}
function compose19(){
 page('Montar por metas');
 const target=el('div','','grid19');body.append(target);
 const goals=['Kcal','Proteína (g)','Carboidratos (g)','Gorduras (g)'].map(t=>field(t,'number','',target));
 note('Preencha as metas desejadas. Ajuste o máximo em gramas de cada ingrediente. A combinação é aproximada.');
 const pick=chooseFood('Buscar alimento',catalogoTextoRefeicao()),list=el('div'),out=el('div'),items=[];
 const reset=()=>out.replaceChildren();goals.forEach(n=>n.oninput=reset);
 body.append(btn('+ Incluir ingrediente',()=>{
  const f=pick();if(!f||items.some(x=>x.f.id===f.id)||items.length>=10)return toast('Escolha até dez alimentos distintos.','info');
  const line=el('div','','row19');list.append(line);
  const limit=field(f.name+' · máx. (g)','number',250,line);limit.oninput=reset;
  const obj={f,limit};items.push(obj);line.append(btn('Remover',()=>{items.splice(items.indexOf(obj),1);line.remove();reset()}));reset()
 }),list,btn('Calcular combinação',()=>{
  reset();const values=goals.map(n=>+n.value),rows=items.map(r=>({f:r.f,limit:+r.limit.value}));
  if(!rows.length||!values.some(v=>v>0)||values.some(v=>v<0)||rows.some(r=>!(r.limit>=1&&r.limit<=5000)))return note('Inclua alimentos, uma meta positiva e limites de 1 a 5.000 g.',out);
  const grams=fit19(rows,values),chosen=rows.map(({f},i)=>({name:f.name,f,grams:grams[i]})).filter(r=>r.grams);
  if(!chosen.length)return note('Não foi possível combinar os alimentos. Ajuste as metas.',out);
  chosen.forEach(r=>note(fmt(r.grams)+' g · '+r.name,out));
  const total=nutrients.map((_,k)=>sum(chosen.map(r=>vector(r.f,r.grams)[k])));
  section('Total estimado',out);note(macros(total),out);
  note('Diferença para a meta · '+values.flatMap((v,k)=>v>0?[fmt(total[k]-v)+' '+units[k]]:[]).join(' · '),out);
  out.append(btn('Revisar para hoje',()=>sendFood(chosen)))
 }),out)
}
function aliases19(){
 page('Nomes aprendidos');
 const foods=catalogoTextoRefeicao(),map=new Map(read().choices||[]);
 const name=field('Como você escreve ou fala','text'),pick=chooseFood('Associar ao alimento',foods),list=el('div');
 function refresh(){
  list.replaceChildren();for(const [alias,id] of [...map].reverse()){
   const f=foods.find(f=>f.id===id);
   list.append(btn(alias+' → '+(f?.name||'Indisponível')+' · Esquecer',()=>{map.delete(alias);if(save({choices:[...map]}))refresh()}))
  }
 }
 body.append(btn('Guardar associação',()=>{const f=pick(),q=mealTextNorm(name.value);if(!q||!f)return;
  map.set(q,f.id);if(save({choices:[...map]})){name.value='';refresh()}
 }),list);refresh()
}
function mealFlags(entries,existing){
 const flags=new Set(),seen=new Set();
 for(const r of entries){
  const id=[r.date,r.mealType,r.foodId,r.grams].join('/');
  if(seen.has(id)||existing.some(x=>x.id!==r.id&&x.date===r.date&&x.mealType===r.mealType&&x.foodId===r.foodId&&x.grams===r.grams))flags.add(r.name+' · porção repetida na refeição');
  seen.add(id);
  const samples=existing.filter(x=>x.foodId===r.foodId&&x.grams>0).slice(-25).map(x=>+x.grams).sort((a,b)=>a-b);
  const median=samples[Math.floor(samples.length/2)];
  if(samples.length>=4&&(r.grams>median*4||r.grams<median/5))flags.add(r.name+' · porção habitual perto de '+fmt(median)+' g');
  if(r.grams>1500||r.grams<1)flags.add(r.name+' · confira a unidade e a quantidade em gramas');
  const delta=Math.abs(4*r.protein+4*r.carbs+9*r.fat-r.kcal);
  if(delta>Math.max(50,.27*r.kcal))flags.add(r.name+' · calorias e macros divergem na estimativa 4/4/9')
 }
 return [...flags]
}
window.reviewMeals19=entries=>{
 const flags=mealFlags(entries,getRegistrosNutricao());
 return !flags.length||confirm('Confira antes de registrar\n\n'+flags.slice(0,6).join('\n')+'\n\nSalvar mesmo assim?')
};
function nutrition(){
 page('Planejar alimentação');
 section('Refeições e metas');
 link('Cardápio e compras',menu20);link('Repetir itens de outra refeição',repeatFood);
 link('Metas por refeição',mealTargets);link('Completar macros',closeMacros20);
 link('Montar refeição por metas',compose19);link('Quanto cabe hoje?',portions19);
 link('Simular o dia e calcular porções',()=>simulate(false));
 section('Alimentos e preparo');
 body.append(btn('Ler rótulo pela câmera',go(()=>abrirLeitorRotulo())));
 link('Balança, tara e peso cru',scale20);link('Rendimento de receitas',()=>simulate(true));
 link('Comparar dois alimentos',compareFoods);link('Conferir a biblioteca',foodAudit);
 section('Atalhos e preferências');
 link('Abreviações de alimentos',aliases19);
 link('Refeição habitual do widget',()=>{
  page('Refeição habitual');
  note('No widget combinado, escolha Refeição habitual como botão principal. O atalho abre a prévia para revisão.');
  const txt=el('textarea');txt.value=read().usual||'';txt.maxLength=1200;txt.rows=5;txt.placeholder='Café da manhã - 40 g de aveia, 200 ml de leite';txt.style.width='100%';
  body.append(txt,btn('Guardar atalho',()=>{if(save({usual:txt.value.trim()}))back()}));
  if(txt.value)body.append(btn('Revisar para hoje',go(openUsual17)))
 });
 link('Salvo para digitação',()=>{
  page('Preferências por texto');const foods=catalogoTextoRefeicao();
  note('Suas escolhas manuais são priorizadas na próxima prévia. Toque para esquecer.');
  for(const [word,id] of read().choices||[]){
   const f=foods.find(x=>x.id===id);
   const b=btn(word+' → '+(f?.name||'Indisponível'),()=>{learn17(word,null);b.remove()});body.append(b)
  }
 });
 section('Acompanhamento');
 link('Consumo e porções do mês',()=>report202('food'));
 const week=dates(now(),7),marks=getEstadoDiasNutricao();
 let balance=0,count=0;
 for(const d of week){const g=getMetasNutricao(d),rows=getRegistrosNutricao(d);
  if(g&&estadoDiaNutricao(d,rows,marks).state==='complete'){balance+=totaisNutricao(rows).kcal-g.kcal;count++}}
 link('Histórico das metas',()=>{
  page('Metas por vigência');const versions=storedNutritionGoals().versions17||[];
  if(!versions.length)note('O histórico começa na próxima alteração das metas.');
  for(const v of [...versions].reverse()){
   section(v.date==='0001-01-01'?'Meta anterior · início desconhecido':day(v.date));
   note(macros(nutrients.map(k=>v[k])));
   for(const [k,profile] of Object.entries(v.profiles||{}))if(profile?.kcal)note((k==='training'?'Treino':'Descanso')+' · '+macros(nutrients.map(n=>profile[n])))
  }
 });
 section('Últimos 7 dias');
 note(count?count+' dias concluídos com meta · '+fmt(Math.abs(balance),0)+' kcal '+(balance>0?'acima':'abaixo')+' do total planejado.':'Sem dias concluídos com meta.');
 const freq=group(dates(now(),30).flatMap(d=>getRegistrosNutricao(d)),r=>r.name);
 const common=[...freq].sort((a,b)=>b[1].length-a[1].length).slice(0,6);
 if(common.length){section('Mais usados em 30 dias');for(const [name,a] of common)body.append(btn(name+' · '+a.length+' vezes',()=>sendFood([a.at(-1)])))}
}
function sendFood(rows){
 if(!rows.length)return toast('Escolha pelo menos um item.','info');
 if(window.TreinoMealBuilder?.active()||rascunhoRefeicaoPendente())return toast('Retome a montagem atual antes de copiar.','info');
 dialog.close();abrirRefeicaoTextoWidget();
 const f=$('mealTextInput');if(!f||f.value.trim())return toast('Confira o texto pendente.','info');
 f.value=rows.map(r=>fmt(+r.grams,2).replace(/\./g,'')+' g de '+r.name).join('\n');
 f.dispatchEvent(new Event('input',{bubbles:true}))
}
function repeatFood(){
 page('Copiar para hoje');const d=field('Data de origem','date',offset(now(),-1)),list=el('div');body.append(list);
 const draw=()=>{list.replaceChildren();const rows=getRegistrosNutricao().filter(x=>x.date===d.value);
 if(!rows.length)note('Sem refeições nesta data.',list);
 const checks=rows.map(r=>[field((NUTRITION_MEALS.find(m=>m.id===r.mealType)?.label||'')+' · '+r.name+' · '+fmt(+r.grams)+' g','checkbox','',list),r]);
 if(checks.length)list.append(btn('Revisar por texto',()=>sendFood(checks.filter(([c])=>c.checked).map(([,r])=>r))))};
 d.onchange=draw;draw()
}
function chooseFood(label,foods){
 const names=foods.map(f=>normalizarBuscaNutricao(f.name+' '+(f.brand||'')));
 const search=field(label,'search'),choice=select('Alimento',[]);
 function update(){
 const tokens=normalizarBuscaNutricao(search.value).split(' ');
 const list=[];for(let i=0;i<foods.length&&list.length<70;i++)if(tokens.every(t=>names[i].includes(t)))list.push(foods[i]);
 choice.replaceChildren(...list.map(f=>new Option(f.name+(f.brand?' · '+f.brand:'')+' · '+fmt(+f.kcal100)+' kcal/100 g',f.id)));
 choice.dispatchEvent(new Event('change'))
 }
 search.oninput=update;update();return ()=>foods.find(f=>String(f.id)===choice.value)
}
const nutrients=['kcal','protein','carbs','fat'],units=['kcal','g de proteína','g de carboidratos','g de gordura'];
const macros=(a,m=1)=>a.map((x,i)=>fmt(x==null?null:x*m)+' '+units[i]).join(' · ');
const vector=(f,g)=>nutrients.map(k=>(+f[k+'100']||0)*g/100);
function compareFoods(){
 page('Comparar alimentos');const foods=catalogoTextoRefeicao(),one=chooseFood('Primeiro alimento',foods),two=chooseFood('Segundo alimento',foods),g=field('Porção em gramas','number',100),out=el('div');
 body.append(btn('Comparar',()=>{out.replaceChildren();for(const f of [one(),two()]){
 if(!f||!(+g.value>0))return note('Confira a seleção e a quantidade.',out);
 section(f.name,out);note(fonteAlimentoNutricao(f.source)+' · '+macros(vector(f,+g.value)),out)
 }}),out)
}
function simulate(recipe){
 page(recipe?'Rendimento após preparo':'Simulador de hoje');
 note(recipe?'Adicione os ingredientes crus com seus pesos. Informe o peso final escorrido. O cálculo assume nutrientes conservados.':'A simulação fica separada do diário até você revisar e salvar.');
 const foods=catalogoTextoRefeicao(),pick=chooseFood('Buscar ingrediente',foods),amount=field('Gramas','number',100);
 const chosen=select('Calcular gramas a partir de',units.map((u,i)=>[i,u])),goal=field('Quantidade desejada','number');
 body.append(btn('Calcular porção',()=>{
 const f=pick(),v=f&&+f[nutrients[chosen.value]+'100'];if(!(v>0&&goal.value>0))return toast('Confira a meta e o nutriente.','info');
 amount.value=(+goal.value*100/v).toFixed(2)
 }));
 const rows=[],list=el('div'),out=el('div');
 body.append(btn('Adicionar à simulação',()=>{const f=pick();if(!f||!(+amount.value>0))return;rows.push({f,name:f.name,grams:+amount.value});draw()}),list);
 const yieldG=recipe&&field('Peso final preparado em g','number'),serving=recipe&&field('Porção preparada em g','number',100);
 body.append(out);const today=totaisNutricao(getRegistrosNutricao().filter(x=>x.date===now())),goals=getMetasNutricao(now());
 function draw(){
 list.replaceChildren();out.replaceChildren();
 rows.forEach((r,i)=>list.append(btn(r.name+' · '+fmt(r.grams)+' g ×',()=>{rows.splice(i,1);draw()})));
 const total=nutrients.map((_,i)=>sum(rows.map(r=>vector(r.f,r.grams)[i])));
 note('Itens · '+macros(total),out);
 if(recipe){
 const raw=sum(rows.map(r=>r.grams));
 if(raw>0&&+yieldG.value>0){
  note('100 g crus → '+fmt(+yieldG.value*100/raw)+' g preparados',out);
  const before=field('Converter porção crua (g)','number','',out),answer=el('p');out.append(answer);
  before.oninput=()=>answer.textContent=+before.value>0?fmt(+before.value*yieldG.value/raw)+' g após preparo':'';
 }
 const ratio=+serving.value/+yieldG.value;
 if(+yieldG.value>0&&ratio>0&&ratio<=1){note('Porção · '+macros(total,ratio),out);note('Equivale a '+fmt(sum(rows.map(r=>r.grams))*ratio)+' g antes do preparo.',out)}
 }else{
 const combined=total.map((v,i)=>v+today[nutrients[i]]);
 note('Dia simulado · '+macros(combined),out);
 if(goals)note('Saldo até a meta · '+macros(combined.map((v,i)=>goals[nutrients[i]]-v)),out);
 if(rows.length)out.append(btn('Levar à prévia por texto',()=>sendFood(rows)))
 }}
 if(recipe)yieldG.oninput=serving.oninput=draw;draw()
}
function foodAudit(){
 page('Conferência nutricional');note('Triagem por 100 g. Fibras, polióis e arredondamentos podem explicar diferenças. Nenhum cadastro é alterado.');
 const foods=getAlimentosNutricao(),alerts=foods.filter(f=>{
 const [,p,c,g]=vector(f,100);return p+c+g>105||Math.abs(p*4+c*4+g*9-f.kcal100)>Math.max(35,f.kcal100*.25)
 });
 note(alerts.length+' de '+foods.length+' alimentos para conferir.');
 for(const f of alerts.slice(0,40))note(f.name+' · '+fonteAlimentoNutricao(f.source)+' · '+macros(vector(f,100)));
 body.append(btn('Gerenciar alimentos',go(abrirGerenciadorAlimentosNutricao)))
}

function periodData(){
 const days=new Map(),get=date=>{if(!days.has(date))days.set(date,{date});return days.get(date)};
 for(const [d,v] of Object.entries(getPesosParaTendencia()))if(v.kg>0)get(d).kg=+v.kg;
 const marks=getEstadoDiasNutricao();
 for(const [d,list] of group(getRegistrosNutricao(),r=>r.date)){
  if(estadoDiaNutricao(d,list,marks).state==='complete'){
   const {kcal,protein}=totaisNutricao(list);Object.assign(get(d),{kcal,protein})
  }
 }
 const a=getAtividadeHealth();
 for(const x of a.daily||[])if(x.stepsKnown!==false&&x.steps!=null)get(x.date).steps=+x.steps;
 for(const x of a.sessions||[]){const d=get(x.date);d.cardio=(d.cardio||0)+(+x.minutes||0)}
 for(const x of JSON.parse(localStorage.getItem('healthRecoveryCacheV12')||'{}')?.daily||[]){
  const d=get(x.date);
  if(x.sleepMinutes>0)d.sleep=x.sleepMinutes/60;
  if(x.hrvMs>0)d.hrv=+x.hrvMs;
  if(x.restingHr>0)d.rhr=+x.restingHr
 }
 for(const r of getHist())if(normalizarSetType(r.setType)==='workset'){
  const d=get(r.data);d.sets=(d.sets||0)+1;
  if(r.rir!=null&&r.rir!==''){(d.efforts??=[]).push(+r.rir);d.rir=avg(d.efforts)}
 }
 return days
}
const metrics={kg:'Peso (kg)',kcal:'Consumo (kcal)',steps:'Passos',sets:'Séries de trabalho',cardio:'Cardio (min)',sleep:'Sono (h)',hrv:'HRV (ms)',rhr:'FC de repouso',rir:'RIR'};
function values(rows,k){return rows.map(r=>r?.[k]).filter(Number.isFinite)}
function reports(){
 page('Comparar períodos');link('Comparar datas livres',customDates20);
 const data=periodData(),end=field('Fim do período principal','date',now()),prior=field('Fim da comparação','date',offset(now(),-30));
 const range=select('Duração',[[30,'30 dias'],[7,'7 dias'],[90,'90 dias'],[365,'365 dias'],[0,'Personalizada']]);
 const custom=field('Dias por período','number',28);custom.parentNode.hidden=true;
 const a=select('Linha azul',Object.entries(metrics)),b=select('Linha laranja',Object.entries(metrics));b.value='kcal';
 const out=el('div');
 const calendar=select('Resumo rápido',[['rolling','Períodos móveis'],['month','Mês anterior'],['year','Ano anterior']]);
 calendar.onchange=()=>{
  const d=new Date(now()+'T12:00:00'),year=d.getFullYear();
  if(calendar.value==='rolling'){range.value='30';end.value=now();range.onchange();return}
  end.value=offset(calendar.value==='year'?year+'-01-01':now().slice(0,8)+'01',-1);
  range.value='0';custom.value=calendar.value==='month'?Number(end.value.slice(-2)):Math.round((Date.parse(year+'-01-01')-Date.parse((year-1)+'-01-01'))/86400000);
  range.onchange()
 };
 body.append(out);
 function draw(){
  out.replaceChildren();custom.parentNode.hidden=range.value!=='0';
  const n=+range.value||+custom.value;
  if(!end.value||!prior.value||!Number.isInteger(n)||n<2||n>730)return note('Escolha as datas e entre 2 e 730 dias.',out);
  const rows=d=>dates(d,n).map(x=>data.get(x)||{date:x}),first=rows(end.value),second=rows(prior.value);
  section(day(first[0].date)+' a '+day(end.value),out);
  const chart=el('canvas');chart.width=680;chart.height=300;chart.style.width='100%';out.append(chart);
  const ctx=chart.getContext('2d');
  for(const [i,k] of [a.value,b.value].entries()){
   const list=values(first,k);if(!list.length)continue;
   const lo=Math.min(...list),hi=Math.max(...list),color=i?'#f19b48':'#5b9cff';
   ctx.strokeStyle=ctx.fillStyle=color;ctx.lineWidth=4;let previous=null;
   first.forEach((r,j)=>{
    const v=r[k];if(!Number.isFinite(v)){previous=null;return}
    const x=8+j*664/(n-1),y=hi===lo?150:284-(v-lo)*268/(hi-lo);
    if(previous){ctx.beginPath();ctx.moveTo(...previous);ctx.lineTo(x,y);ctx.stroke()}
    ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fill();previous=[x,y]
   });
   note((i?'Laranja':'Azul')+' · '+metrics[k]+' · '+fmt(lo)+' a '+fmt(hi),out)
  }
  const milestones=(read().milestones||[]).filter(m=>m.date>=first[0].date&&m.date<=end.value);
  ctx.fillStyle='#9298a8';ctx.font='20px sans-serif';
  milestones.forEach((m,i)=>{const j=first.findIndex(r=>r.date===m.date);if(j>=0){const x=8+j*664/(n-1);ctx.fillRect(x,26,2,260);ctx.fillText(String(i+1),Math.min(x,650),20)}});
  note('Escalas independentes. Lacunas indicam dias sem dados. Só entram dias alimentares concluídos.',out);
  const diffs=[];
  for(const [k,label] of Object.entries(metrics)){
   const u=values(first,k),v=values(second,k);if(!u.length&&!v.length)continue;
   const diff=u.length&&v.length?avg(u)-avg(v):null;
   section(label,out);note(fmt(avg(u))+' ('+u.length+' dias) × '+fmt(avg(v))+' ('+v.length+' dias)'+(diff==null?'':' · Δ '+(diff>0?'+':'')+fmt(diff)),out);
   if(u.length>=5&&v.length>=5&&avg(v)>0)diffs.push([label,diff/avg(v)*100])
  }
  if(diffs.length){const [label,delta]=diffs.sort((x,y)=>Math.abs(y[1])-Math.abs(x[1]))[0];out.prepend(el('p','Maior variação nas médias · '+label+' '+(delta>0?'+':'')+fmt(delta)+'%'))}
  milestones.forEach((m,i)=>note((i+1)+' · '+day(m.date)+' · '+m.text,out))
 }
 for(const x of [a,b,end,prior,custom,range])x.onchange=()=>{if(x===range||x===end||x===custom){const n=+range.value||+custom.value;if(end.value&&n>0&&n<=730)prior.value=offset(end.value,-n)}draw()};
 draw();body.append(btn('Relatório e exportação',go(()=>openPerformance154('export'))))
}
function variation19(){
 page('Oscilações de peso');
 const data=periodData(),foods=group(getRegistrosNutricao(),r=>r.date);
 const records=[...data.values()].filter(r=>r.kg&&data.get(offset(r.date,-1))?.kg).sort((a,b)=>b.date.localeCompare(a.date));
 note('Pesagens consecutivas e contexto do dia anterior. O sono é o registrado na data da pesagem. Coincidência não indica causa.');
 if(!records.length)return note('Registre o peso em dois dias seguidos.');
 for(const r of records.slice(0,14)){
  const d=data.get(offset(r.date,-1)),list=foods.get(d.date)||[],delta=r.kg-d.kg;
  section(day(r.date)+' · '+r.kg+' kg · '+(delta>0?'+':'')+fmt(delta,2)+' kg');
  const items=[];
  if(d.kcal!=null)items.push(fmt(sum(list.map(x=>+x.carbs||0)))+' g de carboidratos');
  if(list.some(x=>x.sodium>0))items.push(fmt(sum(list.map(x=>+x.sodium||0)),0)+' mg de sódio informado');
  if(d.steps!=null)items.push(fmt(d.steps)+' passos');
  if(d.sets)items.push(d.sets+' séries');
  if(r.sleep)items.push(fmt(r.sleep)+' h de sono');
  note(items.join(' · ')||'Sem dados de contexto.')
 }
}
function map19(){
 page('Mapa de medidas');
 const wrap=el('div'),out=el('div');body.append(wrap,out);
 wrap.className='bodyMap202';
 wrap.innerHTML='<svg viewBox="0 0 150 300" width="100%" height="100%" fill="#79a6db" aria-hidden="true"><circle cx="75" cy="24" r="21"/><path d="M62 41L60 50 28 60 17 92 3 165 17 168 40 93 49 127 38 156 50 282 39 295 66 295 75 173 84 295 111 295 100 282 112 156 101 127 110 93 133 168 147 165 133 92 122 60 90 50 88 41Z"/></svg>';
 const controls=el('div'),marker=document.createElementNS('http://www.w3.org/2000/svg','circle');
 marker.setAttribute('r','10');marker.setAttribute('stroke','#133752');marker.setAttribute('stroke-width','3');marker.setAttribute('fill','#70f4ca');
 wrap.querySelector('svg').append(marker);wrap.append(controls);
 const picks=[];
 for(const [kind,y] of [['Peito',76],['Braço',103],['Cintura',119],['Abdômen',136],['Quadril',158],['Coxa',196]]){
  const b=btn(kind,()=>{
   picks.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
   marker.setAttribute('cx',kind==='Braço'?126:kind==='Coxa'?94:75);marker.setAttribute('cy',y);
   out.replaceChildren();section(kind,out);
   const records=(read().milestones||[]).filter(x=>x.kind===kind).sort((a,b)=>b.date.localeCompare(a.date));
   for(const r of records.slice(0,6))note(day(r.date)+' · '+r.text+(/^\d+([.,]\d+)?$/.test(r.text)?' cm':''),out);
   if(!records.length)note('Sem medidas registradas.',out);
   const date=field('Data','date',now(),out),cm=field('Medida em cm','number','',out);
   out.append(btn('Registrar medida',()=>{
    if(!(cm.valueAsNumber>0)||!date.value)return toast('Confira a medida e a data','warn');
    if(save({milestones:[...(read().milestones||[]),{id:gerarId('marco'),kind,date:date.value,text:cm.value}]}))b.click()
   }))
  });
  controls.append(b);picks.push(b)
 }
 picks[2].click();link('Todos os registros',log)
}
function phases19(){
 page('Fases corporais');
 const data=periodData(),phases=read().phases19||[],hist=getHist();
 for(const x of phases){
  const rows=[...data.values()].filter(r=>r.date>=x.start&&r.date<=x.end).sort((a,b)=>a.date.localeCompare(b.date)),w=values(rows,'kg'),k=values(rows,'kcal');
  section(x.name+' · '+day(x.start)+' a '+day(x.end));
  note((w.length>=2?fmt(w[0])+' → '+fmt(w.at(-1))+' kg':'Menos de duas pesagens')+' · '+contarSessoes(hist.filter(r=>r.data>=x.start&&r.data<=x.end))+' treinos'+(k.length?' · '+fmt(avg(k),0)+' kcal/dia em '+k.length+' dias completos':''));
  const ms=(read().milestones||[]).filter(m=>m.date>=x.start&&m.date<=x.end&&['Peito','Braço','Cintura','Abdômen','Quadril','Coxa'].includes(m.kind)).sort((a,b)=>a.date.localeCompare(b.date));
  for(const [key,a] of group(ms,m=>m.kind))note(key+' · '+a[0].text+(a.length>1?' → '+a.at(-1).text:''));
  body.append(btn('Excluir fase',()=>{if(confirm('Excluir só esta fase e manter os registros?')&&save({phases19:phases.filter(y=>x!==y)}))phases19()}))
 }
 section('Nova fase');
 const name=field('Nome da fase','text',''),start=field('Início','date',offset(now(),-27)),end=field('Fim','date',now());name.placeholder='Cutting, manutenção, retorno…';
 body.append(btn('Salvar fase',()=>{
  if(!name.value.trim()||!start.value||end.value<start.value)return toast('Confira o nome e o período','warn');
  if(save({phases19:[{name:name.value.trim(),start:start.value,end:end.value},...phases]}))phases19()
 }))
}
function scenario19(n,estimate,weight,se){
 page('Simular consumo · '+n+' dias de base');
 note('Modelo linear de curto prazo com gasto fixo. A margem considera apenas o erro da tendência. Simulação sem alterar suas metas.');
 const inputs=['A','B','C'].map(k=>field('Cenário '+k+' · kcal/dia','number','')),out=el('div');body.append(out);
 function draw(){
  out.replaceChildren();
  for(const [i,input] of inputs.entries()){
   const v=input.valueAsNumber;if(!(v>0))continue;
   section('ABC'[i]+' · '+fmt(v,0)+' kcal/dia',out);
   for(const t of [7,14,30])note(t+' dias · '+fmt(weight+t*(v-estimate)/7700)+' kg ± '+fmt(2*se*t,2),out)
  }
 }
 inputs.forEach(i=>i.oninput=draw)
}
function energy(){
 page('Peso e gasto estimado');link('Conferir previsões e pesagens',()=>report202('food'));
 const data=periodData(),end=offset(now(),-1);let shown=0;
 for(const n of [28,56,84]){
  const rows=dates(end,n).map(d=>data.get(d)),weights=rows.flatMap((r,i)=>r?.kg?[{i,w:r.kg}]:[]),food=values(rows,'kcal');
  if(weights.length<8||weights.at(-1).i-weights[0].i<n*.75||food.length<n*.85)continue;
  shown++;section(n+' dias até ontem');note(weights.length+' pesagens · '+food.length+' dias de alimentação completos');
  const x=avg(weights.map(r=>r.i)),y=avg(weights.map(r=>r.w)),ss=sum(weights.map(r=>(r.i-x)**2));
  const slope=sum(weights.map(r=>(r.i-x)*(r.w-y)))/ss,se=Math.sqrt(sum(weights.map(r=>(r.w-y-slope*(r.i-x))**2))/(weights.length-2)/ss);
  const estimate=avg(food)-7700*slope;
  note(fmt(slope*7,2)+' kg/semana · '+(Math.abs(slope)<=2*se?'tendência incerta ou estável':slope>0?'ganho':'perda'));
  if(estimate>0){
   note('Gasto estimado · '+fmt(estimate,0)+' kcal/dia · margem da tendência ± '+fmt(15400*se,0)+' kcal/dia');
   link('Simular consumo com base em '+n+' dias',()=>scenario19(n,estimate,y+slope*(n-x),se))
  }
  note('Em 30 dias, mantendo o ritmo · '+fmt(y+slope*(n+29-x))+' kg. Variação pelo erro da inclinação ± '+fmt(se*60,2)+' kg.')
 }
 if(!shown)return note('Para estimar o gasto em 28 dias, registre pelo menos 8 pesagens distribuídas em três semanas e 24 dias completos de alimentação.');
 note('Modelo exploratório. Média consumida menos a tendência diária de peso × 7.700 kcal/kg. Água, composição corporal e registros incompletos podem distorcer o resultado. A margem cobre apenas a inclinação. Nenhuma meta é ajustada.')
}
function recovery(){
 page('Recuperação e desempenho');link('Resumo mensal integrado',()=>report202('all'));link('Regularidade do sono',sleep20);link('Linha do tempo da sessão',session20);link('Estímulo por músculo',stimulus20);link('Desempenho por exercício',coach19);link('Cobertura dos registros',quality19);
 const data=periodData(),recent=dates(now(),7).map(d=>data.get(d)),base=dates(offset(now(),-7),28).map(d=>data.get(d));
 for(const k of ['sleep','hrv','rhr','rir','sets']){
  const x=values(recent,k),y=values(base,k);
  section(metrics[k]);note('7 dias · '+fmt(avg(x))+' ('+x.length+') / 28 anteriores · '+fmt(avg(y))+' ('+y.length+')')
 }
 const signals=[];
 for(const [k,name,direction] of [['rhr','FC de repouso acima da referência',1],['hrv','HRV abaixo da referência',-1],['sleep','Sono abaixo da referência',-1]]){
  const u=values(recent,k),v=values(base,k);if(u.length<4||v.length<14)continue;
  const sd=Math.sqrt(avg(v.map(x=>(x-avg(v))**2)));
  if(sd>0&&(avg(u)-avg(v))*direction>sd)signals.push(name);
 }
 if(signals.length){
  section('Mudanças na recuperação');note(signals.join(' · '));
  note('A média semanal mudou mais de um desvio padrão frente aos 28 dias anteriores. Esses sinais sozinhos não comprovam fadiga.')
 }
 const sets=getHist().filter(r=>r.data>=offset(now(),-89)&&r.data<=now()&&r.reps>0&&normalizarSetType(r.setType)==='workset');
 const pairs=[];
 for(const rows of group(sets,r=>JSON.stringify([r.exercicio,tipoCargaRegistro(r),r.carga,r.numSerie,r.machine17])).values()){
  if(new Set(rows.map(r=>r.data)).size<4)continue;
  const mean=avg(rows.map(r=>+r.reps));
  for(const r of rows){
   const d=data.get(r.data),prev=data.get(offset(r.data,-1));
   pairs.push({date:r.data,score:(r.reps/mean-1)*100,sleep:d?.sleep,kcal:prev?.kcal,cardio:prev?.cardio,rest:r.timingQuality==='exact'&&r.restBeforeSec>0?+r.restBeforeSec:null})
  }
 }
 section('Relações em 90 dias');
 note('Repetições em relação à média da mesma série, exercício e carga. Compare valores abaixo e a partir da mediana. Associações não demonstram causa.');
 for(const [k,label] of [['sleep','Sono (h)'],['kcal','Alimentação anterior (kcal)'],['cardio','Cardio anterior (min)'],['rest','Descanso (s)']]){
  const rows=pairs.filter(r=>Number.isFinite(r[k])),vals=values(rows,k).sort((a,b)=>a-b),mid=vals[Math.floor(vals.length/2)];
  const groups=[rows.filter(r=>r[k]<mid),rows.filter(r=>r[k]>=mid)];
  note(label+' · '+(groups.every(g=>new Set(g.map(r=>r.date)).size>=3)?'corte '+fmt(mid)+' · '+groups.map(g=>fmt(avg(values(g,'score')))+'% ('+g.length+' séries)').join(' × '):'amostra insuficiente'))
 }
 body.append(btn('FC e recuperação por sessão',go(()=>openPerformance154())))
}
function routes(){
 page('Comparar percursos');
 const sessions=(getAtividadeHealth().sessions||[]).filter(s=>s.id&&s.minutes>0).sort((a,b)=>b.date.localeCompare(a.date));
 if(!sessions.length)return note('Sincronize as caminhadas, corridas ou pedaladas pelo Health Connect para começar.');
 note('Dê o mesmo nome às atividades do mesmo trajeto. A comparação usa modalidade e percurso, sem salvar localização.');
 const kinds=[...new Set(sessions.map(s=>s.kind))],kind=select('Modalidade',kinds.map(k=>[k,TreinoActivityData.kinds[k]||k]));
 const activity=select('Atividade',[]),name=field('Nome do percurso','text'),suggestions=el('datalist'),results=el('div');
 suggestions.id='routes18';name.setAttribute('list',suggestions.id);name.maxLength=70;
 const label=s=>day(s.date)+' · '+(s.title||'')+' '+fmt(s.minutes)+' min · '+(s.distanceComplete?fmt(s.distanceMeters/1000,2)+' km':'sem distância completa')+(s.avgHr?' · '+fmt(s.avgHr)+' bpm':'');
 const speed=s=>s.distanceComplete&&s.distanceMeters>0?s.distanceMeters*.06/s.minutes:null;
 function pick(){name.value=read().routes?.[activity.value]||''}
 function draw(){
 const map=read().routes||{},items=sessions.filter(s=>s.kind===kind.value),current=activity.value;
 activity.replaceChildren(...items.map((s,i)=>new Option((i+1)+'. '+label(s)+(map[s.id]?' · '+map[s.id]:''),s.id)));
 if(items.some(s=>String(s.id)===current))activity.value=current;
 pick();results.replaceChildren();suggestions.replaceChildren();
 const groups=group(items.filter(s=>typeof map[s.id]==='string'&&map[s.id]),s=>normalizarBuscaNutricao(map[s.id]));
 for(const list of groups.values()){
  const title=map[list[0].id];suggestions.append(new Option(title,title));
  section(title+' · '+list.length,results);
  if(list.length<2){note('Marque outra atividade neste percurso.',results);continue}
  const [last,before]=list;
  const compare=(a,b,unit)=>a>0&&b>0?(a>b?'+':'')+fmt(a-b,2)+' '+unit:'—';
  note('Última × anterior · '+compare(last.minutes,before.minutes,'min')+' · '+compare(speed(last),speed(before),'km/h')+' · '+compare(last.avgHr,before.avgHr,'bpm'),results);
  const valid=list.filter(s=>speed(s)>0);
  if(valid.length){const best=valid.reduce((a,b)=>speed(a)>speed(b)?a:b);note('Mais rápida · '+fmt(speed(best),2)+' km/h em '+day(best.date),results)}
  const details=el('details');details.append(el('summary','Ver atividades'));for(const r of list)note(label(r),details);results.append(details)
 }
 }
 kind.onchange=draw;activity.onchange=pick;
 body.append(suggestions,btn('Salvar percurso',()=>{
 const routes={...read().routes},text=name.value.trim();if(!activity.value||!text)return toast('Informe o nome do percurso.','info');
 routes[activity.value]=text;if(save({routes}))draw()
 }),btn('Desvincular atividade',()=>{const routes={...read().routes};delete routes[activity.value];if(save({routes}))draw()}),results);draw()
}
async function copies(){
 page('Cópias incrementais');
 note('Até 12 versões locais. Cada cópia reutiliza os dados que não mudaram. As fotos ficam separadas. Exporte uma cópia antes de trocar de aparelho.');
 const out=el('div');body.append(btn('Exportar backup',go(exportarBackup)),out);
 try{
 const {items,failed}=await storage18.list();
 const state=storage18.status();
 if(state.mounted)note(state.pending?'Salvando alterações no banco local…':'SQLite · revisão '+state.revision+' · alterações salvas',out);
 if(failed)note('A cópia mais recente falhou. Verifique o espaço disponível.',out);
 if(!items.length)note('Nenhuma versão anterior disponível.',out);
 for(const v of items){
 const b=btn('Versão '+v.id+' · '+new Date(v.stamp).toLocaleString('pt-BR'),async()=>{
 b.disabled=true;
 try{await storage18.restore(v.id)}catch(e){note(e.message||'Falha ao restaurar.',out)}finally{b.disabled=false}
 });out.append(b)
 }
 }catch{note('Histórico local indisponível.',out)}
}
function cardio(){
 page('Eficiência por modalidade');link('Comparar percursos',routes);const a=getAtividadeHealth();
 const date=now(),info=painelSaudeWidget(getHist(),date),activities=(a.sessions||[]).filter(x=>x.date===date);
 const calories=values(activities,'kcal');
 section('Gastos de hoje');note('Treino sincronizado · '+fmt(info.workoutKnown?info.workoutKcal:null,0)+' kcal · Cardio · '+fmt(calories.length?sum(calories):null,0)+' kcal');
 note('Valores separados para evitar somar atividades sobrepostas.');
 for(const [kind,rows] of group(a.sessions||[],r=>r.kind)){
  section(TreinoActivityData.kinds[kind]||kind);
  const valid=rows.filter(r=>r.distanceComplete&&r.distanceMeters>0&&r.minutes>0).sort((a,b)=>b.date.localeCompare(a.date));
  const cardioHr=valid.filter(r=>r.avgHr>0),first=cardioHr[0],speed=r=>r.distanceMeters*.06/r.minutes;
  if(first){
   const peers=cardioHr.filter(r=>r.date<first.date&&r.source===first.source&&Math.abs(r.minutes/first.minutes-1)<=.2);
   const pace=peers.filter(r=>Math.abs(speed(r)/speed(first)-1)<=.05).slice(0,5);
   const intensity=peers.filter(r=>Math.abs(r.avgHr-first.avgHr)<=5).slice(0,5);
   const detail=el('details');detail.append(el('summary','Comparar intensidade · '+day(first.date)));body.append(detail);
   note(fmt(first.minutes)+' min · '+fmt(speed(first))+' km/h · '+fmt(first.avgHr,0)+' bpm',detail);
   if(pace.length)note('Velocidade semelhante (±5%) · FC média anterior '+fmt(avg(pace.map(r=>r.avgHr)))+' bpm em '+pace.length+' atividades.',detail);
   if(intensity.length)note('FC semelhante (±5 bpm) · velocidade média anterior '+fmt(avg(intensity.map(speed)))+' km/h em '+intensity.length+' atividades.',detail);
   if(!pace.length&&!intensity.length)note('Ainda sem atividades comparáveis.',detail);
   note('Mesma fonte, modalidade e duração próxima (±20%). Terreno e inclinação podem variar.',detail)
  }
  note(rows.length+' atividades · '+fmt(sum(rows.map(r=>+r.minutes||0)))+' min · '+valid.length+' com distância completa');
  for(const [m,items] of group(valid,r=>Math.round(r.distanceMeters/250)*250)){
   if(!m)continue;
   const speed=r=>r.distanceMeters*.06/r.minutes;
   const best=items.reduce((a,b)=>speed(a)>speed(b)?a:b);
   note('≈ '+fmt(m/1000,2)+' km · melhor velocidade '+fmt(speed(best))+' km/h em '+day(best.date)+' · última '+fmt(speed(items[0]))+' km/h · FC '+fmt(items[0].avgHr))
  }
 }
 section('Intensidade nos últimos 7 dias');
 const max=Number(localStorage.getItem('healthHrMax'));
 if(max>0){
  const buckets=[0,0,0,0,0,0];
  for(const item of a.sessions||[])if(item.date>=offset(now(),-6)&&item.date<=now()&&item.avgHr>0&&item.minutes>0){
   buckets[[.5,.6,.7,.8,.9].filter(t=>item.avgHr>=t*max).length]+=item.minutes
  }
  note('Sessões classificadas pela FC média em relação à máxima cadastrada. A duração de cada sessão entra em uma única faixa.');
  if(!sum(buckets))note('Sem sessões com FC.');
  buckets.forEach((v,i)=>{if(v)note(['< 50%','50–59%','60–69%','70–79%','80–89%','≥ 90%'][i]+' · '+fmt(v)+' min')});
 }else note('Cadastre a FC máxima para classificar as sessões.');
 section('Passos por dia da semana · 90 dias');
 const days=(a.daily||[]).filter(x=>x.date>=offset(now(),-89)&&x.date<=now()&&x.stepsKnown!==false&&x.steps!=null);
 for(const [i,s] of ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].entries()){
  const rows=days.filter(x=>new Date(x.date+'T12:00:00').getDay()===i);note(s+' · '+fmt(avg(values(rows,'steps')),0)+' passos · '+rows.length+' dias')
 }
}

window.machineName17=ex=>read().machines?.[ex]||'';
function switch201(){
 const card=_oneHandState?.card,name=card?.dataset.ex;
 if(!name)return toast('Escolha um exercício primeiro.','info');
 page('Aparelho · '+name);
 const prev=machineName17(name),input=field('Nome ou identificação','text',prev);
 const devices=new Set(getHist().filter(r=>r.exercicio===name&&r.machine17).map(r=>r.machine17));
 for(const k of Object.keys(read().machineNotes20||{})){const [ex,d]=JSON.parse(k);if(ex===name&&d)devices.add(d)}
 const memo=d=>read().machineNotes20?.[JSON.stringify([name,d])]||'';
 const adjust=field('Regulagem','text',memo(prev));input.maxLength=60;adjust.maxLength=250;
 input.oninput=()=>adjust.value=memo(input.value.trim());
 for(const d of devices)body.append(btn(d,()=>{input.value=d;input.oninput()}));
 note('A mudança vale para as próximas séries. Confira a carga e o tipo de equipamento antes de iniciar.');
 body.append(btn('Usar aparelho',()=>{
  const next=input.value.trim();if(!next)return toast('Digite um nome para o aparelho.','info');
  if(!card.isConnected||_oneHandState?.card!==card)return dialog.close();
  const rows=getExerciseCards().filter(c=>c.dataset.ex===name).flatMap(c=>[...c.querySelectorAll('.serie-row')]);
  if(rows.some(r=>r.dataset.setStartedAt&&!r.querySelector('.serie-check.checked')&&r.dataset.skipped!=='1'))return toast('Conclua a série em andamento antes da troca.','info');
  if(!save({machines:{...read().machines,[name]:next},machineNotes20:{...read().machineNotes20,[JSON.stringify([name,next])]:adjust.value.trim()}}))return;
  for(const r of rows)if(r.querySelector('.serie-check.checked'))r.dataset.machine201??=prev;else delete r.dataset.machine201;
  salvarRascunho();dialog.close();toast('Aparelho · '+next,'success')
 }))
}
function plates201(plates,target){
 const out=$('inventory201'),saved=read().pairs201||{};
 if(out.dataset.list!==plates.join()){
  out.dataset.list=plates.join();out.replaceChildren();
  for(const w of plates){
   const input=field(String(w).replace('.',',')+' kg','number',saved[w]??'',out);input.max=100;input.step=1;input.placeholder='Livre';
   input.onchange=()=>{const n=input.value===''?'':Math.min(100,Math.max(0,Math.floor(+input.value)));input.value=n;
    if(save({pairs201:{...read().pairs201,[w]:n}}))calcularAnilhas()}
  }
 }
 if(!Number.isFinite(target)||target<0||target>2000)return null;
 const cap=Math.floor(target*4+1e-7),dp=Array(cap+1).fill(null);dp[0]={n:0};
 for(const w of plates){
  const units=Math.round(w*4);if(units<=0)continue;
  let count=Math.min(Math.floor(cap/units),saved[w]==null||saved[w]===''?Infinity:+saved[w]);
  for(let power=1;count>0;power*=2){
   const n=Math.min(count,power);count-=n;
   for(let i=cap;i>=units*n;i--){
    const prev=dp[i-units*n];if(prev&&(!dp[i]||prev.n+n<dp[i].n))dp[i]={prev,n:prev.n+n,w,num:n}
   }
  }
 }
 let i=cap;while(!dp[i])i--;
 const counts=new Map();for(let v=dp[i];v.prev;v=v.prev)counts.set(v.w,(counts.get(v.w)||0)+v.num);
 return {used:[...counts].reverse(),rest:target-i/4}
}

// Only compare the same exercise, machine, load convention and set type.
const work19=r=>normalizarSetType(r.setType)==='workset'&&+r.reps>0;
const seriesKey19=r=>JSON.stringify([r.exercicio,r.machine17||'',tipoCargaRegistro(r),normalizarSetType(r.setType)]);
const ordered19=rows=>Object.values(agruparSessoes(rows)).sort((a,b)=>getSessionTimestamp(a)-getSessionTimestamp(b));
const unit19=r=>EXERCISE_LOAD_MODES[tipoCargaRegistro(r)]?.suffix||'';
const close19=(a,b)=>Math.abs(a-b)<=Math.max(20,Math.min(a,b)*.25);
function suggestion19(s){
 if(!s?.row||!s.card||!treinoAtivoTemplate?.id||treinoAtivoTemplate?.cycle174?.phase==='light')return;
 const r=s.row,name=s.card.dataset.ex,n=numeroSerieSessao(r),mode=capturarTipoCargaSerie(r).mode;
 if((mode==='plates'&&!machineName17(name))||['body','legacy'].includes(mode)||r.querySelector('.ativo-tipo')?.value!=='workset')return;
 const plan=JSON.parse(r.dataset.plan18||'{}'),top=Number(String(plan.reps||s.card.dataset.repRange).replace('–','-').split('-').at(-1));
 if(!(top>0))return;
 const match=ordered19(getHist().filter(v=>!v.parts205&&v.templateId===treinoAtivoTemplate?.id&&v.exercicio===name&&tipoCargaRegistro(v)===mode&&(v.machine17||'')===(machineName17(name)||'')&&work19(v)&&+v.numSerie===n&&v.cyclePhase!=='light')).slice(-2).map(g=>g[0]);
 const [a,b]=match,rir=plan.rir!==''&&plan.rir!=null?+plan.rir:1;
 if(!b||!(+a.carga>0)||+a.carga!==+b.carga||!match.every(x=>x.reps>=top&&x.rir!=null&&+x.rir>=Math.max(1,rir)))return;
 if(a.restBeforeSec>0&&b.restBeforeSec>0&&!close19(a.restBeforeSec,b.restBeforeSec))return;
 const step=mode==='plates'?1:Number(s.card.dataset.increment);
 if(!(step>0)||mode==='plates'&&!Number.isInteger(step))return;
 if(mode==='assistance'&&(!machineName17(name)||b.carga<=step))return;
 return {value:+(+b.carga+(mode==='assistance'?-step:step)).toFixed(2),base:+b.carga,unit:unit19(b),reason:'Série '+n+' · atingiu '+top+' reps com RIR ≥ '+Math.max(1,rir)+' em duas sessões. '+(a.restBeforeSec>0&&b.restBeforeSec>0?'Pausas semelhantes.':'Sem duas pausas para comparar.')}
}
window.suggestion19=suggestion19;
window.fatigue19=prev=>{
 if(!prev?.isConnected||prev.querySelector('.ativo-tipo').value!=='workset')return '';
 const mode=capturarTipoCargaSerie(prev).mode;
 if(mode==='legacy')return '';
 const field=(r,k)=>+r.querySelector('.ativo-'+k).value;
 const previous=[...prev.closest('.exercicio-card').querySelectorAll('.serie-row')].filter(r=>r!==prev&&r.querySelector('.serie-check.checked')&&+r.dataset.completedAt<+prev.dataset.completedAt&&r.querySelector('.ativo-tipo').value==='workset'&&capturarTipoCargaSerie(r).mode===mode&&field(r,'carga')===field(prev,'carga')).sort((a,b)=>b.dataset.completedAt-a.dataset.completedAt)[0];
 if(!previous)return '';
 const drop=1-field(prev,'reps')/field(previous,'reps');
 if(drop<.199||field(previous,'reps')-field(prev,'reps')<2)return '';
 const gap=Number(prev.dataset.restBeforeSec);
 return 'Mesma carga · −'+Math.round(drop*100)+'% de reps'+(gap>0?' · pausa '+fmt(gap,0)+' s':'')
};
function coach19(initial){
 page('Desempenho por exercício');
 const all=getHist(),linkMap=getHealthLinks(),days=periodData(),groups=group(all.filter(work19),seriesKey19);
 if(!groups.size)return note('Conclua séries de trabalho para começar.');
 const options=[...groups].map(([k,rows])=>[k,[rows[0].exercicio,rows[0].machine17,unit19(rows[0])].filter(Boolean).join(' · ')]);
 const choice=select('Exercício e aparelho',options),out=el('div');body.append(out);
 if(initial)choice.value=options.find(([k])=>groups.get(k)[0].exercicio===initial)?.[0]||choice.value;
 function draw(){
  out.replaceChildren();
  const rows=groups.get(choice.value),sessions=ordered19(rows).slice(-16),last=sessions.at(-1),ex=last[0].exercicio;
  const mode=tipoCargaRegistro(last[0]);
  link('Progressão e ordem dos exercícios',()=>{page('Progressão · '+ex);order197(rows,sessions,body)},out);
  section('Últimas sessões',out);
  const peaks=sessions.map(g=>g.reduce((a,b)=>+b.carga>+a.carga||(+b.carga===+a.carga&&+b.reps>+a.reps)?b:a));
  for(const r of peaks.slice(-4))note(day(r.data)+' · '+textoCargaRegistro(r)+' × '+r.reps+' · RIR '+(r.rir??'—'),out);
  const recent=peaks.slice(-4);
  if(recent.length===4&&!['legacy','assistance'].includes(mode)&&recent.every(r=>r.rir!=null&&+r.carga===+recent[0].carga&&r.numSerie===recent[0].numSerie&&Math.abs(r.rir-recent[0].rir)<=1)&&recent.slice(1).every(r=>+r.reps<=+recent[0].reps))
   note('Possível estagnação · sem aumento de carga ou repetições em quatro sessões com esforço semelhante.',out);
  note(window.advice183?.(ex,mode)||'',out);
  const bySession=agruparSessoes(all),drops=[[],[],[]],pauses=[],sleep=[];
  for(const g of sessions){
   const key=getSessionKey(g[0]),samples=normalizarAmostrasHealth(linkMap[key]),every=bySession[key].slice().sort((a,b)=>a.completedAt-b.completedAt);
   for(const r of g){
    const i=every.indexOf(r),next=every[i+1],prev=every[i-1];
    if(r.setStartedAt>0&&r.completedAt>r.setStartedAt&&samples.length){
     const base=amostraMaisProxima(samples,r.completedAt,8000);
     if(base)[30,60,90].forEach((sec,j)=>{
      const end=+r.completedAt+sec*1000;
      if(next&&!(next.setStartedAt>end))return;
      const sample=amostraMaisProxima(samples,end,8000);
      if(sample&&(!next||sample.timeMs<next.setStartedAt))drops[j].push(base.bpm-sample.bpm)
     })
    }
    if(prev&&seriesKey19(prev)===seriesKey19(r)&&+prev.carga===+r.carga&&+prev.reps>0&&r.restBeforeSec>0&&r.restBeforeSec<=600&&r.rir!=null&&prev.rir!=null&&Math.abs(r.rir-prev.rir)<=1)pauses.push({sec:+r.restBeforeSec,ratio:r.reps/prev.reps,key});
   }
   const hours=days.get(g[0].data)?.sleep;
   if(hours>0)sleep.push({r:g[0],hours})
  }
  section('Queda da FC após a série',out);
  for(const [i,list] of drops.entries())note([30,60,90][i]+' s · '+(list.length?fmt(avg(list))+' bpm · '+list.length+' séries':'sem amostras válidas'),out);
  note('Média após sincronização. Tolerância de 8 s em cada leitura. Intervalos interrompidos por outra série ficam fora.',out);
  section('Descanso e repetições',out);
  const bands=[...group(pauses,r=>Math.max(30,Math.round(r.sec/30)*30))].filter(([,a])=>a.length>=3&&new Set(a.map(r=>r.key)).size>=2).sort((a,b)=>avg(b[1].map(x=>x.ratio))-avg(a[1].map(x=>x.ratio)));
  for(const [sec,a] of bands)note('≈ '+sec+' s · '+fmt(avg(a.map(x=>x.ratio))*100,0)+'% das reps anteriores · '+a.length+' pares',out);
  if(bands.length>1&&mode!=='legacy')note('Pausa para testar · '+bands[0][0]+' s. Maior proporção de reps mantida em séries seguidas com a mesma carga e RIR próximo.',out);
  else note('Para comparar pausas, registre ao menos 3 pares por faixa em 2 sessões, com carga igual e RIR próximo.',out);
  section('Sono e primeira série de trabalho',out);
  const anchor=sleep.at(-1)?.r,matched=sleep.filter(({r})=>mode!=='legacy'&&r.rir!=null&&anchor.rir!=null&&Math.abs(r.rir-anchor.rir)<=1&&r.carga===anchor.carga&&r.templateId===anchor.templateId&&r.numSerie===anchor.numSerie);
  const split=avg(matched.map(x=>x.hours)),below=matched.filter(x=>x.hours<split),above=matched.filter(x=>x.hours>=split);
  if(below.length>=2&&above.length>=2){
   note('Mesma ficha e carga · '+textoCargaRegistro(anchor),out);
   for(const part of [below,above])note(fmt(avg(part.map(x=>x.hours)))+' h · '+fmt(avg(part.map(x=>+x.r.reps)))+' reps em '+part.length+' sessões',out)
  }else note('Faltam noites com sessões comparáveis acima e abaixo da sua média de sono.',out);
  note('Associações descritivas das últimas '+sessions.length+' sessões. Não identificam causas.',out)
 }
 choice.onchange=draw;draw()
}
function swaps19(){
 page('Substituições frequentes');
 const groups=group(getHist().filter(r=>r.replaced19&&r.templateId),r=>JSON.stringify([r.templateId,r.replaced19,r.exercicio]));
 let count=0;
 for(const rows of groups.values()){
  const r=rows.at(-1),n=contarSessoes(rows),t=getTreinosSalvos().find(t=>t.id===r.templateId);
  if(n<2||!t?.exercicios.includes(r.replaced19))continue;
  count++;section(t.nome);note(r.replaced19+' → '+r.exercicio+' · '+n+' treinos. Considere alterar a ficha ou guardar como alternativa.');
  body.append(btn('Revisar ficha',go(()=>abrirModalTreino(t.id))))
 }
 if(!count)note('Ao repetir uma troca em dois treinos desta versão, ela aparecerá aqui para revisão.')
}
function compare19(){
 page('Comparar fichas');
 const choices=[...group(getHist().filter(r=>r.templateId),r=>String(r.templateId))];
 if(choices.length<2)return note('Registre sessões de duas fichas.');
 const opts=choices.map(([id,a])=>[id,a.at(-1).templateNome||a[0].data]);
 const left=select('Primeira ficha',opts),right=select('Segunda ficha',opts),out=el('div');
 right.selectedIndex=1;body.append(out);
 function draw(){
  out.replaceChildren();if(left.value===right.value)return note('Escolha duas fichas diferentes.',out);
  const selected=[left,right].map(f=>ordered19(choices.find(([id])=>id===f.value)[1]));
  const n=Math.min(8,...selected.map(a=>a.length));
  const maps=selected.map(a=>{
   const part=a.slice(-n),rows=part.flat().filter(work19);
   section(part.at(-1)[0].templateNome||'Treino',out);
   note(day(part[0][0].data)+' a '+day(part.at(-1)[0].data)+' · '+n+' sessões\n'+fmt(rows.length/n)+' séries de trabalho por treino · '+fmt(avg(part.map(g=>boundsSessao(g).durationSec/60).filter(x=>x>0)))+' min',out);
   return group(rows,r=>JSON.stringify([seriesKey19(r),r.carga,r.numSerie]))
  });
  section('Mesma carga, aparelho e série',out);let count=0;
  for(const [key,a] of maps[0]){
   const b=maps[1].get(key);
   if(!b||a.length<2||b.length<2||tipoCargaRegistro(a[0])==='legacy')continue;
   const reps=g=>fmt(avg(g.map(r=>+r.reps)));
   count++;note(a[0].exercicio+' · S'+a[0].numSerie+' · '+textoCargaRegistro(a[0])+'\n'+reps(a)+' × '+reps(b)+' reps em média',out)
  }
  if(!count)note('Sem séries em comum com duas observações por ficha.',out)
 }
 left.onchange=right.onchange=draw;draw()
}

function training(){
 page('Planejar treino');
 section('Fichas e duração');
 link('Duração habitual das fichas',sessionsByTime20);
 link('Adaptar treino ao tempo disponível',shortSession);
 link('Planejar ciclos',cycles);link('Versões das fichas',changes);
 section('Exercícios e aparelhos');
 body.append(btn('Calculadora de anilhas',go(()=>abrirModalAnilhas())));
 link('Evolução por aparelho',exercise);link('Trocas frequentes',swaps19);
 link('Desempenho por exercício',coach19);link('Histórico por lado',bilateral20);
 section('Volume e recuperação');
 body.append(btn('Metas de séries por músculo',go(abrirMetasSeriesMusculares)));
 link('Estímulo por músculo',stimulus20);link('Intervalo entre estímulos',muscles);
 link('Linha do tempo da sessão',session20);link('Análise das séries',()=>report202('train'));
 const pending=plans174().filter(m=>m.start>now()).sort((a,b)=>a.start.localeCompare(b.start));
 const current=cycle174(now());if(current)note(current.name+' · semana '+current.week+' de '+current.count+' · '+phases174[current.phase]);else if(pending.length)note('Próximo ciclo · '+day(pending[0].start)+' · '+pending[0].name)
}
function exercise(){
 page('Exercício e aparelho');
 const hist=getHist(),names=[...new Set([...getTreinosSalvos().flatMap(t=>t.exercicios),...hist.map(r=>r.exercicio),...Object.values(obterExerciciosSalvos()).flat()])].filter(Boolean).sort();
 if(!names.length)return note('Adicione um exercício primeiro.');
 const ex=select('Exercício',names.map(n=>[n,n])),machine=field('Aparelho atual ou academia','text'),out=el('div');
 body.append(btn('Usar nos próximos registros',()=>{
  if(treinoAtivoTemplate)return toast('Altere o aparelho antes de iniciar a sessão.','info');
  if(save({machines:{...read().machines,[ex.value]:machine.value.trim().slice(0,60)}}))draw()
 }),btn('Perfil e regulagens',go(()=>abrirPerfilExercicio(ex.value))),out);
 function draw(){
 out.replaceChildren();const name=ex.value;machine.value=machineName17(name);
 const key=JSON.stringify([name,machine.value]);
 const devices=new Set(hist.filter(r=>r.exercicio===name&&r.machine17).map(r=>r.machine17));
 for(const d of devices)if(d!==machine.value)out.append(btn('Usar '+d,()=>{
  if(treinoAtivoTemplate)return toast('Troque antes de iniciar a sessão.','info');
  if(save({machines:{...read().machines,[name]:d}}))draw()
 }));
 if(machine.value){
 const input=field('Regulagem · '+machine.value,'text',read().machineNotes20?.[key]||'',out);
 out.append(btn('Salvar regulagem',()=>{if(save({machineNotes20:{...read().machineNotes20,[key]:input.value.trim().slice(0,250)}}))toast('Regulagem salva','success')}))
 }
 note('O nome identifica as próximas séries. Deixe vazio para usar o histórico sem identificação.',out);
 const rows=hist.filter(r=>r.exercicio===name&&normalizarSetType(r.setType)==='workset'&&r.reps>0);
 for(const [label,items] of group(rows,r=>(r.machine17||'Sem identificação')+' · '+EXERCISE_LOAD_MODES[tipoCargaRegistro(r)].label)){
 section(label,out);
 const sessions=Object.values(agruparSessoes(items)).sort((a,b)=>getSessionTimestamp(b)-getSessionTimestamp(a));
 const latest=sessions[0][0],same=sessions.filter(a=>a[0].carga===latest.carga),reps=same.slice(0,4).map(a=>+a[0].reps);
 note('Primeira série · '+fmt(+latest.carga)+' × '+latest.reps+' · RIR '+(latest.rir??'—'),out);
 if(reps.length>=4)note('Últimas 4 com a mesma carga · '+reps.reverse().join(' → ')+(new Set(reps).size===1?' · repetições estáveis':''),out);
 const kg=getPesosParaTendencia()[latest.data]?.kg;
 const mode=tipoCargaRegistro(latest);
 note(window.progression173(name,mode,sessions),out);
 if(kg>0&&!['plates','assistance','legacy'].includes(tipoCargaRegistro(latest)))note('Carga / peso no dia · '+fmt(latest.carga/kg,2)+'×',out);
 if(latest.carga>0&&!['legacy','assistance','plates'].includes(tipoCargaRegistro(latest)))note('Referências de aquecimento · 40%, 60% e 80% da última carga · '+[.4,.6,.8].map(p=>fmt(latest.carga*p)).join(' / ')+' kg',out)
 }
 const primary=getPerfilExercicio(name).primary;
 const alternatives=names.filter(x=>x!==name&&getPerfilExercicio(x).primary.some(g=>primary.includes(g)));
 const count=group(hist,r=>r.exercicio);
 if(alternatives.length)note('Mesmo grupo muscular · '+alternatives.sort((a,b)=>(count.get(b)?.length||0)-(count.get(a)?.length||0)).slice(0,4).join(', '),out);
 link('Foto e notas deste aparelho',()=>photos('Aparelho · '+name+' · '+machineName17(name)),out);
 link('Anotar desconforto',()=>log('Desconforto',name+' · '),out);
 for(const m of read().milestones||[])if(m.kind==='Desconforto'&&m.text.startsWith(name+' · '))note(day(m.date)+' · '+m.text,out)
 }
 ex.onchange=draw;draw()
}
function muscles(){
 page('Último estímulo · 7 dias');const counts=new Map();
 for(const r of getHist().filter(r=>r.data<=now()&&r.data>=offset(now(),-6)&&normalizarSetType(r.setType)==='workset')){
 const profile=r.muscleSnapshot||getPerfilExercicio(r.exercicio);
 for(const role of ['primary','secondary'])for(const m of profile[role]||[]){
  const c=counts.get(m)||{primary:0,secondary:0,last:''};c[role]++;if(r.data>c.last)c.last=r.data;counts.set(m,c)
 }}
 note('Contagem de séries diretas e indiretas. O intervalo não mede a recuperação fisiológica.');
 for(const [m,c] of counts){section(m);note(c.primary+' diretas · '+c.secondary+' indiretas · último estímulo '+day(c.last))}
 if(!counts.size)note('Sem séries com músculos identificados.')
}
function shortSession(){
 page('Ajustar à duração');const list=getTreinosSalvos();if(!list.length)return note('Crie uma ficha primeiro.');
 const sel=select('Ficha',list.map((t,i)=>[i,t.nome])),time=field('Minutos disponíveis','number',30),out=el('div');
 body.append(out);const hist=group(getHist().filter(r=>r.timingQuality==='exact'&&r.completedAt>r.setStartedAt&&r.setStartedAt>0),r=>r.exercicio);
 function draw(){
 out.replaceChildren();const t=list[sel.value],chosen=[];let seconds=0;
 for(const ex of t.exercicios){
 const previous=(hist.get(ex)||[]).slice(-12),duration=avg(previous.map(r=>(r.completedAt-r.setStartedAt)/1000).filter(s=>s>0&&s<600))||45;
 const rest=+t.restMap?.[ex]||avg(previous.map(r=>+r.restBeforeSec).filter(s=>s>0&&s<600))||90;
 const cost=(+t.seriesMap?.[ex]||+t.series||3)*(duration+rest)+45;
 if(seconds+cost<=time.value*60){chosen.push(ex);seconds+=cost}
 }
 note('Estimativa com execução e descanso recentes ou 45 s + 90 s por série. Inclui 45 s por troca.',out);
 if(!chosen.length)return note('Aumente o tempo para incluir um exercício.',out);
 note(chosen.join(' · ')+' · cerca de '+Math.ceil(seconds/60)+' min',out);
 out.append(btn('Iniciar sem alterar a ficha',()=>{
 if(treinoAtivoTemplate||getRascunhoValido())return toast('Já existe uma sessão em andamento.','info');
 dialog.close();irParaAba('treinar');selecionarTreino({...t,id:gerarId('curto'),nome:t.nome+' · curto',exercicios:chosen},null)
 }))
 }
 sel.onchange=time.oninput=draw;draw()
}
const weekday174=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const phases174={base:'Normal',plus:'Mais uma série',light:'Uma série a menos'};
function plans174(){
 return (Array.isArray(read().cycles)?read().cycles:[]).filter(p=>p&&Array.isArray(p.weeks)&&p.weeks.length&&p.schedule&&/^\d{4}-\d{2}-\d{2}$/.test(p.start))
}
const end174=p=>offset(p.start,7*p.weeks.length-1);
function cycle174(date){
 const p=plans174().find(p=>p.start<=date&&end174(p)>=date);if(!p)return null;
 const index=Math.floor((Date.parse(date)-Date.parse(p.start))/604800000);
 const id=p.schedule[new Date(date+'T12:00:00').getDay()];
 return {id,week:index+1,count:p.weeks.length,phase:p.weeks[index],name:p.name,key:p.id}
}
window.cycle174=cycle174;
window.cycleTemplate174=(template,draft)=>{
 if(draft)return draft.templateSnapshot?.cycle174?draft.templateSnapshot:template;
 if(template.isAdHoc||template.cycle174)return template;
 const c=cycle174(now());
 if(!c?.id||String(c.id)!==String(template.id))return template;
 const delta=c.phase==='light'?-1:c.phase==='plus'?1:0;
 const seriesMap={...template.seriesMap};
 for(const ex of template.exercicios){
  const n=Number(seriesMap[ex]||template.series)||3;
  seriesMap[ex]=Math.max(1,n+delta)
 }
 return {...template,seriesMap,cycle174:c}
};
function cycleEditor(p){
 const templates=getTreinosSalvos();page(p?'Editar ciclo':'Novo ciclo');
 if(!templates.length)return note('Crie uma ficha na aba Treino antes de planejar.');
 body.append(btn('‹ Voltar aos ciclos',cycles));
 const title=field('Nome','text',p?.name||'Meu ciclo');title.maxLength=48;
 const start=field('Início','date',p?.start||now());
 const duration=field('Semanas (1 a 16)','number',p?.weeks.length||4);duration.min=1;duration.max=16;duration.step=1;
 const range=el('p');body.append(range);
 section('Ficha de cada dia');
 const defaults=p?.schedule||getWeeklyPlan();
 const schedule=weekday174.map((label,i)=>{
  const sel=select(label,[['','Descanso'],...templates.map(t=>[t.id,t.nome])]);
  sel.value=String(defaults[i]||'');if(sel.selectedIndex<0)sel.value='';return sel
 });
 section('Séries por exercício');
 note('A mudança vale para cada exercício da sessão planejada, com mínimo de uma série. A ficha original fica intacta.');
 const weeks=el('div','', 'cycleWeeks174'),feedback=el('p');body.append(weeks,feedback);
 const slots=Array.from({length:16},(_,i)=>{
  const n=select('Semana '+(i+1),Object.entries(phases174),weeks);n.value=p?.weeks[i]||'base';return n
 });
 function draw(){
  const n=Number(duration.value),valid=start.value&&duration.validity.valid&&n>=1&&n<=16;
  range.textContent=valid?'Até '+day(offset(start.value,n*7-1)):'Informe uma data e a duração.';
  slots.forEach((s,i)=>{s.parentNode.hidden=!valid||i>=n;if(valid&&i<n)s.parentNode.firstChild.textContent='S'+(i+1)+' · '+day(offset(start.value,7*i)).slice(0,5)})
 }
 start.oninput=duration.oninput=draw;draw();
 const submit=btn('Salvar ciclo',()=>{
  if(!title.value.trim()||!start.value||!duration.value||!duration.validity.valid){feedback.textContent='Confira nome, início e quantidade de semanas.';return}
  const next={id:p?.id||gerarId('ciclo'),name:title.value.trim(),start:start.value,weeks:slots.slice(0,+duration.value).map(s=>s.value),schedule:Object.fromEntries(schedule.map((s,i)=>[i,s.value]))};
  if(!Object.values(next.schedule).some(Boolean)){feedback.textContent='Selecione uma ficha em pelo menos um dia.';return}
  const remaining=plans174().filter(x=>x.id!==next.id);
  const conflict=remaining.find(x=>x.start<=end174(next)&&end174(x)>=next.start);
  if(conflict){feedback.textContent='O período coincide com '+conflict.name+' ('+day(conflict.start)+' até '+day(end174(conflict))+').';return}
  if(save({cycles:[...remaining,next]}))refreshCycle174()
 });submit.className='btn btn-primary';body.append(submit)
}
function refreshCycle174(){
 if(!treinoAtivoTemplate)renderizarTreinoSelector();
 if(_currentTab==='dashboard')renderizarDashboard();
 if(_currentTab==='progresso'&&_currentSubTab==='agenda')renderizarAgendaMensal();
 if(isNativeAndroid())atualizarWidgetNativo();
 cycles()
}
function calendar174(p){
 const templates=getTreinosSalvos(),done=new Set(getHist().map(r=>r.data+'|'+r.templateId));
 let planned=0,completed=0;
 const details=el('details'),summary=el('summary');details.append(summary);
 p.weeks.forEach((phase,w)=>{
  const list=el('details'),name=el('summary','Semana '+(w+1)+' · '+phases174[phase]);list.append(name);
  for(let i=0;i<7;i++){
   const date=offset(p.start,7*w+i),id=p.schedule[new Date(date+'T12:00:00').getDay()];
   if(!id)continue;
   const template=templates.find(t=>String(t.id)===String(id)),found=done.has(date+'|'+id);
   if(date<=now()){planned++;if(found)completed++}
   const text=day(date).slice(0,5)+' · '+(template?.nome||'Ficha removida')+(found?' · registrado':date===now()?' · hoje':'');
   note(text,list)
  }
  details.append(list)
 });
 summary.textContent='Ver agenda · '+completed+' de '+planned+' treinos até hoje';
 body.append(details)
}
function cycles(){
 page('Ciclos de treino');
 body.append(btn('Novo ciclo',()=>cycleEditor(null)));
 const plans=plans174().sort((a,b)=>a.start.localeCompare(b.start));
 if(!plans.length)note('Organize as fichas por dia da semana e ajuste o volume de cada semana. Fora do ciclo, vale o plano semanal habitual.');
 for(const p of plans){
  const current=cycle174(now());
  section(p.name);note(day(p.start)+' a '+day(end174(p)));
  if(current?.key===p.id)note('Semana '+current.week+' de '+current.count+' · '+phases174[current.phase]);
  calendar174(p);
  const buttons=el('div','','extras18');
  for(const [label,run] of [['Editar',()=>cycleEditor(p)],['Excluir',()=>{
   if(confirm('Excluir este planejamento? As fichas e os treinos registrados serão mantidos.')&&save({cycles:plans174().filter(x=>x.id!==p.id)}))refreshCycle174()
  }]]){
   const b=btn(label,run);b.className='action18';buttons.append(b)
  }
  body.append(buttons)
 }
 link('Comparar fichas',compareTemplates174);
 for(const m of read().milestones||[])if(m.kind==='Ciclo')note(day(m.date)+' · '+m.text)
}
function compareTemplates174(){compare19()}
function log(kind='Marco',initial=''){
 page('Marcos e medidas');const date=field('Data','date',now()),type=select('Registro',['Marco','Desconforto','Dieta','Cintura','Peito','Braço','Coxa','Quadril','Abdômen'].map(k=>[k,k]));
 type.value=kind;const value=field('Descrição ou medida em cm','text',initial),list=el('div');
 body.append(btn('Salvar registro',()=>{
  const text=value.value.trim();if(!text||!date.value)return;
  const a=[...(read().milestones||[])];a.push({id:gerarId('marco'),date:date.value,text:text.slice(0,300),kind:type.value});
  if(save({milestones:a})){value.value=initial;draw()}
 }),list);
 function draw(){
 list.replaceChildren();const sorted=[...(read().milestones||[])].sort((a,b)=>b.date.localeCompare(a.date));
 for(const m of sorted)list.append(btn(day(m.date)+' · '+m.kind+' · '+m.text,()=>{
 if(confirm('Excluir este registro?')&&save({milestones:sorted.filter(x=>x.id!==m.id)}))draw()
 }))
 }
 draw()
}
// Keep image bytes outside the searchable index. Migrate one old record per transaction.
let photoConnection;
function openPhotos(){
 if(photoConnection)return photoConnection;
 return photoConnection=new Promise((resolve,reject)=>{
  const req=indexedDB.open('TreinoPhotos17',2);
  req.onupgradeneeded=()=>{
   const db=req.result;
   if(!db.objectStoreNames.contains('photos'))db.createObjectStore('photos',{keyPath:'id'});
   req.transaction.objectStore('photos').createIndex('album','album');
   db.createObjectStore('photoIndex',{keyPath:'id'}).createIndex('album','album');
   db.createObjectStore('images');db.createObjectStore('thumbs')
  };
  req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();photoConnection=null};resolve(db)};
  req.onerror=()=>{photoConnection=null;reject(req.error)}
 })
}
function photoRead(req){
 return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})
}
function photoWrite(db,stores,run){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(stores,'readwrite');
  tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
  try{run(name=>tx.objectStore(name))}catch(e){tx.abort();reject(e)}
 })
}
async function savePicture(db,meta,file,legacy=false){
 const bitmap=await createImageBitmap(file);
 async function resize(size){
  const canvas=el('canvas'),scale=Math.min(1,size/Math.max(bitmap.width,bitmap.height));
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
  return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error()),'image/jpeg',.87))
 }
 try{
  const thumb=await resize(300),image=legacy?file:await resize(1800);
  await photoWrite(db,['photos','images','thumbs','photoIndex'],s=>{
   s('images').add(image,meta.id);s('thumbs').put(thumb,meta.id);s('photoIndex').put(meta);
   if(legacy)s('photos').delete(meta.id)
  })
 }finally{bitmap.close()}
}
async function photos(album='Evolução',wanted205=null){
 const progress=album==='Evolução';
 page(progress?'Fotos de evolução':album);
 const root=el('div','','photos175');body.append(root);
 let db,rows=[],pose='',observer,epoch=0,scroll=0;
 const urls=new Set(),alive=()=>dialog.open&&root.isConnected;
 function clean(){
  epoch++;observer?.disconnect();urls.forEach(url=>URL.revokeObjectURL(url));urls.clear()
 }
 function dispose(){clean();watch.disconnect();dialog.removeEventListener('close',dispose)}
 const watch=new MutationObserver(()=>{if(!alive())dispose()});
 watch.observe(body,{childList:true});dialog.addEventListener('close',dispose);
 function reset(){
  clean();root.replaceChildren();body.scrollTop=0
 }
 const error=()=>{if(alive())root.prepend(el('p','Não foi possível concluir. Confira o arquivo e o espaço disponível.'))};
 const act=(label,run)=>{const b=btn(label,()=>Promise.resolve().then(run).catch(error));b.className='btn-secondary';return b};
 const bar=(...nodes)=>{const n=el('div','','photoBar175');n.append(...nodes);root.append(n);return n};
 function photo(row,small=false,thumb=false){
  const img=el('img');img.alt=day(row.date);img.decoding='async';
  img.classList.add('pending19');img.onload=img.onerror=()=>img.classList.remove('pending19');
  const token=epoch;
  async function load(){
   const store=small||thumb?'thumbs':'images';
   const blob=await photoRead(db.transaction(store).objectStore(store).get(row.id));
   if(token!==epoch||!alive()||!blob)return;
   img.src=URL.createObjectURL(blob);urls.add(img.src)
  }
  if(small){img.loadPhoto=load;observer.observe(img)}else load().catch(error);
  return img
 }
 const kg=r=>{const n=Number(weights[r.date]?.kg);return n>0?n:null};
 const caption=r=>day(r.date)+(kg(r)?' · '+fmt(kg(r))+' kg':'');
 const weights=progress?getPesosParaTendencia():{};
 const poses=['Frente','Costas','Lateral direita','Lateral esquerda','Duplo bíceps','Frente contraído','Costas contraído','Duplo bíceps de costas','Expansão dorsal de frente','Expansão dorsal de costas','Peitoral direito','Peitoral esquerdo','Abdômen e coxa'];
 const poseNames=()=>[...new Set([...poses,...rows.map(r=>r.pose).filter(Boolean)])];
 function choose(parent,value,all=false){
  const n=select(all?'Filtrar por pose':'Pose obrigatória',[['',all?'Todas as poses':'Escolha a pose'],...poseNames().filter(x=>!all||rows.some(r=>r.pose===x)).map(x=>[x,x])],parent);
  n.value=value||'';return n
 }
 function enter(run){
  scroll=body.scrollTop;stack.push(()=>{draw()});run()
 }
 function draw(){
  if(!alive())return;
  reset();
  observer=new IntersectionObserver(entries=>entries.forEach(e=>{
   if(e.isIntersecting){observer.unobserve(e.target);e.target.loadPhoto().catch(error)}
  }),{root:body,rootMargin:'150px'});
  const visible=rows.filter(r=>!pose||pose===r.pose);
  const add=act('+ Adicionar',()=>enter(addPage));add.className='btn-primary';
  bar(add,act('Comparar',()=>enter(()=>pickPair())));
  if(progress&&(pose||rows.some(r=>r.pose)))choose(root,pose,true).onchange=e=>{pose=e.target.value;scroll=0;draw()};
  if(progress&&rows.some(r=>r.pose)&&visible.length>1)bar(act('Linha do tempo',()=>enter(()=>timeline(pose))));
  if(!visible.length)note('Adicione uma foto para começar.',root);
  let month,grid;
  for(const row of visible){
   if(month!==row.date.slice(0,7)){
    month=row.date.slice(0,7);section(new Date(month+'-01T12:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'}),root);
    grid=el('div','','photoGrid175');root.append(grid)
   }
   const b=act('',()=>enter(()=>viewer(row)));
   b.replaceChildren(photo(row,true),el('span',caption(row)),el('small',row.pose||(progress?'Definir pose':'')));grid.append(b)
  }
  note('Somente neste aparelho. Fotos fora do backup geral.',root);
  body.scrollTop=scroll
 }
 function details(meta){
  const date=field('Data','date',meta.date,root);date.max=now();
  const position=progress?choose(root,meta.pose||pose):null;
  let custom;
  if(position){
   position.add(new Option('+ Criar pose','__new177'));
   custom=field('Nome da pose','text','',root);custom.maxLength=40;custom.parentElement.hidden=true;
   position.onchange=()=>{custom.parentElement.hidden=position.value!=='__new177';if(!custom.parentElement.hidden)custom.focus()};
   custom.oninput=()=>custom.setCustomValidity('')
  }
  const memo=field('Nota opcional','text',meta.memo||'',root);memo.maxLength=300;
  if(position)position.required=true;
  return ()=>{if(position&&!position.reportValidity())return;
   if(!date.value||date.value>now()){date.required=true;date.reportValidity();return}
   let name=position?.value||'';
   if(name==='__new177'){
    name=custom.value.trim().replace(/\s+/g,' ');
    if(!name||name==='__new177'){custom.setCustomValidity('Informe um nome para a pose.');custom.reportValidity();return}
    name=poseNames().find(x=>x.localeCompare(name,'pt-BR',{sensitivity:'base'})===0)||name
   }
   return {...meta,date:date.value,pose:name,memo:memo.value.trim()}}
 }
 function sort(){rows.sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id)}
 function addPage(){
  reset();const values=details({album,date:now()});
  function pick(camera){
   const input=el('input');input.type='file';input.accept='image/*';
   if(camera)input.setAttribute('capture','environment');else input.multiple=true;
   input.onchange=async()=>{
    const files=Array.from(input.files);if(!files.length||!alive()||!input.isConnected)return;
    const meta=values();if(!meta)return;
    reset();const status=el('p');root.append(status);let failed=0;
    for(const [i,file] of files.entries()){
     if(!alive())return;
     status.textContent='Salvando '+(i+1)+' de '+files.length;
     const row={...meta,id:Date.now()+Math.random()};
     try{await savePicture(db,row,file);rows.push(row)}catch{failed++}
    }
    if(alive()){pose=meta.pose;scroll=0;sort();back();if(failed)note(failed+' foto(s) não salvas. Verifique os arquivos e o espaço livre.',root)}
   };
   input.hidden=true;root.append(input);
   return act(camera?'Tirar foto':'Escolher da galeria',()=>{if(values())input.click()})
  }
  note('A data e a pose serão aplicadas a todas as fotos selecionadas.',root);
  bar(pick(true),pick(false))
 }
 function viewer(row){
  reset();
  const same=rows.filter(r=>r.pose===row.pose),i=same.indexOf(row);
  const frame=el('div','','photoFrame175'),img=photo(row);frame.append(img);root.append(frame);
  img.onclick=()=>frame.classList.toggle('zoom175');
  note([caption(row),row.pose,row.memo].filter(Boolean).join(' · '),root);
  if(same.length>1){
   const prev=act('Anterior',()=>viewer(same[i+1])),next=act('Próxima',()=>viewer(same[i-1]));
   prev.disabled=!same[i+1];next.disabled=!i;bar(prev,next);
  }
  if(!progress||row.pose)bar(act('Comparar por data',()=>{stack.push(()=>viewer(row));pickPair(row)}));
  const edit=el('details');edit.append(el('summary',progress&&!row.pose?'Definir pose ou excluir':'Editar ou excluir'));root.append(edit);
  const marker=root.lastChild,values=details(row);
  while(marker.nextSibling)edit.append(marker.nextSibling);
  edit.append(act('Salvar alterações',async()=>{
   const updated=values();if(!updated)return;
   await photoWrite(db,['photoIndex'],s=>s('photoIndex').put(updated));Object.assign(row,updated);sort();pose='';if(alive())viewer(row)
  }),act('Excluir foto',async()=>{
   if(!confirm('Excluir definitivamente a foto de '+day(row.date)+' deste aparelho?'))return;
   const names=['images','thumbs','photoIndex'];
   await photoWrite(db,names,s=>names.forEach(n=>s(n).delete(row.id)));
   rows=rows.filter(r=>r!==row);if(alive())back()
  }))
 }
 function timeline(name,index=0){
  reset();
  const names=[...new Set(rows.map(r=>r.pose).filter(Boolean))];
  const filter=select('Linha do tempo por pose',names.map(n=>[n,n]),root);
  filter.value=name||names[0];filter.onchange=()=>timeline(filter.value);
  const list=rows.filter(r=>r.pose===filter.value).reverse();
  const frame=el('div','','timeline177'),status=el('strong'),range=el('input');
  range.type='range';range.min=0;range.max=list.length-1;range.setAttribute('aria-label','Foto na linha do tempo');
  range.hidden=list.length<2;root.append(frame,status,range);
  const prev=act('Anterior',()=>show(index-1)),next=act('Próxima',()=>show(index+1));
  bar(prev,next);
  const compare=act('Comparar por data',()=>{stack.push(()=>timeline(filter.value,index));pickPair(list[index])});
  if(list[0].date!==list.at(-1).date)bar(compare);
  function show(i,preview=false){
   index=Math.min(list.length-1,Math.max(0,i));clean();
   const row=list[index];range.value=index;
   prev.disabled=index===0;next.disabled=index===list.length-1;
   status.textContent=caption(row)+' · '+(index+1)+' de '+list.length;
   const img=photo(row,false,preview),f=row.frame176;
   if(f)img.style.transform='translate('+f.x+'%,'+f.y+'%) rotate('+f.angle+'deg) scale('+f.z+')';
   frame.replaceChildren(img)
  }
  range.oninput=()=>show(+range.value,true);range.onchange=()=>show(+range.value);
  show(index)
 }
 function pickPair(initial){
  reset();
  const groups=new Map();
  for(const r of rows){
   if(progress&&!r.pose)continue;
   const key=r.pose||'';
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(r)
  }
  const options=[...groups].filter(([,list])=>list[0].date!==list.at(-1).date);
  const wanted=initial?.pose||pose;
  if(!options.length||(wanted&&!options.some(([k])=>k===wanted))){
   if(wanted) section(wanted,root);
   note(progress?'Para comparar, use a mesma pose em duas datas. Abra uma foto antiga e toque em “Definir pose ou excluir”.':'Adicione fotos de duas datas diferentes.',root);
   bar(act('+ Adicionar',()=>{pose=wanted||'';addPage()}));return
  }
  const filter=progress?select('Pose para comparar',options.map(([k])=>[k,k]),root):null;
  if(filter&&options.some(([k])=>k===(initial?.pose||pose)))filter.value=initial?.pose||pose;
  const controls=bar(),preview=bar();
  preview.classList.add('preview176');
  const start=act('Ver lado a lado',()=>{
   const [a,b]=selected;
   if(a.pose!==b.pose||a.date>=b.date)return;
   stack.push(()=>pickPair(b));comparePage(a,b)
  });
  start.className='btn-primary';root.append(start);
  note('Só aparecem poses com fotos em pelo menos duas datas.',root);
  let selected=[];
  function refresh(){
   clean();controls.replaceChildren();preview.replaceChildren();
   const list=groups.get(filter?.value||'');
   const labels=new Map(),counts=new Map();
   for(const r of list){
    const n=(counts.get(r.date)||0)+1;counts.set(r.date,n);labels.set(r,day(r.date)+' · '+n)
   }
   function dropdown(name,items,r){
    const input=select(name,items.map(x=>[String(x.id),counts.get(x.date)>1?labels.get(x):day(x.date)]),controls);
    input.value=String(r.id);return input
   }
   const a=dropdown('Antes',list.filter(x=>x.date<list[0].date),selected[0]);
   const b=dropdown('Depois',list.filter(x=>x.date>selected[0].date),selected[1]);
   a.onchange=()=>{
    selected[0]=list.find(x=>String(x.id)===a.value);
    if(selected[1].date<=selected[0].date)selected[1]=list[0];
    refresh()
   };
   b.onchange=()=>{selected[1]=list.find(x=>String(x.id)===b.value);refresh()};
   preview.append(...selected.map(x=>photo(x,false,true)))
  }
  function init(){
   const list=groups.get(filter?.value||'');
   selected=[list.at(-1),list[0]];
   if(list.includes(initial))selected[initial.date===list.at(-1).date?0:1]=initial;
   refresh()
  }
  if(filter)filter.onchange=init;init()
 }
 function periodPanel(a,b){
  const panel=el('details','','period177');panel.append(el('summary','Evolução do período'));root.append(panel);
  panel.ontoggle=()=>{
   if(!panel.open||panel.childElementCount>1)return;
   const content=el('div');
   const metric=(name,value)=>{
    const line=el('div');line.append(el('span',name),el('strong',value));content.append(line)
   };
   const marks=read().milestones||[];
   section('Medidas corporais',content);
   const weights=getPesosParaTendencia(),records=health20();
   for(const [label,fn,unit] of [['Peso',date=>weights[date]?.kg,' kg'],['Gordura',date=>records.find(r=>r.date===date)?.fatPct,'%']]){
    const x=fn(a.date),y=fn(b.date);if(x!=null&&y!=null)metric(label,fmt(x)+unit+' → '+fmt(y)+unit)
   }
   let found=0;
   for(const kind of ['Cintura','Abdômen','Peito','Braço','Coxa','Quadril']){
    const measurements=marks.filter(m=>m.kind===kind).map(m=>{
     const match=String(m.text).trim().match(/^(\d+(?:[.,]\d+)?)\s*(?:cm)?$/i);
     return {date:m.date,value:match?Number(match[1].replace(',','.')):0}
    }).filter(m=>m.value>0).reverse();
    const near=date=>measurements.map(m=>({...m,gap:Math.abs(Date.parse(date)-Date.parse(m.date))/86400000}))
     .filter(m=>m.gap<=7).sort((x,y)=>x.gap-y.gap)[0];
    const x=near(a.date),y=near(b.date);
    if(!x||!y||x.date>=y.date)continue;
    found++;
    const d=y.value-x.value;
    metric(kind,fmt(x.value)+' → '+fmt(y.value)+' cm · '+(d>0?'+':'')+fmt(d)+' cm');
    if(x.gap||y.gap)content.append(el('small',day(x.date)+' → '+day(y.date)))
   }
   note(found?'Medida mais próxima de cada foto em até 7 dias. Datas diferentes das fotos aparecem abaixo de cada medida.':'Em Medidas e marcos, registre o valor em cm próximo de cada foto (até 7 dias). São necessárias duas datas distintas.',content);
   section('Rotina entre as fotos',content);
   note(day(a.date)+' a '+day(b.date)+' · inclui as duas datas. Médias apenas dos dias registrados.',content);
   const inside=d=>d>=a.date&&d<=b.date;
   const daily=[...periodData().values()].filter(r=>inside(r.date));
   const hist=getHist().filter(r=>inside(r.data)&&normalizarSetType(r.setType)==='workset');
   let count=0;
   if(hist.length){metric('Treinos',contarSessoes(hist)+' · '+hist.length+' séries de trabalho');count++}
   const minutes=values(daily,'cardio');
   if(minutes.length){metric('Cardio total',fmt(sum(minutes),0)+' min');count++}
   for(const [key,label,unit] of [['steps','Passos',''],['kcal','Dieta completa',' kcal'],['protein','Proteína',' g'],['sleep','Sono',' h'],['rhr','FC em repouso',' bpm'],['hrv','VFC',' ms']]){
    const nums=values(daily,key);if(!nums.length)continue;
    count++;metric(label,fmt(avg(nums),key==='steps'||key==='kcal'?0:1)+unit+' · '+nums.length+(nums.length===1?' dia':' dias'))
   }
   if(!count)note('Sem dados de rotina nessas datas.',content);
   else note('Alimentação considera só dias concluídos. Dados ausentes não entram como zero.',content);
   panel.append(content)
  };
  return panel
 }
 function comparePage(a,b){
  reset();
  const days=Math.round((Date.parse(b.date)-Date.parse(a.date))/86400000);
  const diff=kg(a)&&kg(b)?kg(b)-kg(a):null;
  const summary=[a.pose,days+(days===1?' dia':' dias'),diff===null?'':(diff>0?'+':'')+fmt(diff)+' kg'].filter(Boolean).join(' · ');
  const card=el('div','','compare176'),labels=el('div','','labels176'),pair=el('div','','pair176');
  root.append(card);card.append(el('strong',summary),pair,labels);
  const rows2=[a,b],frames=rows2.map(r=>({...defaults(),...r.frame176}));
  function defaults(){return {z:1,x:0,y:0,angle:0}}
  const panes=rows2.map((r,i)=>{
   const pane=el('div','','pane176'),img=photo(r);img.draggable=false;
   pane.append(img);pair.append(pane);
   const label=el('div',i?'DEPOIS':'ANTES');label.append(el('strong',caption(r)));labels.append(label);
   return pane
  });
  const slider=el('input');slider.type='range';slider.value=50;slider.setAttribute('aria-label','Posição ou opacidade da comparação');root.append(slider);
  const tools=bar(),adjust=act('Ajustar fotos',()=>setEdit(!editing)),full=act('Tela limpa',showClean);
  tools.append(adjust,full);
  const hint=el('small','Na tela limpa, toque na foto para voltar.');root.append(hint);
  const mode=select('Visualização',[['side','Lado a lado'],['split','Antes e depois'],['fade','Sobreposição']],root);
  const editor=el('div','','editor176');root.append(editor);
  const period=progress?periodPanel(a,b):null;
  const linked=field('Sincronizar zoom e posição','checkbox','',editor);
  const tabs=el('div','','photoBar175');editor.append(tabs);
  let active=0,editing=false;
  const buttons=['Antes','Depois'].map((name,i)=>act(name,()=>focus(i)));tabs.append(...buttons);
  const zoom=field('Zoom','range','',editor),angle=field('Inclinação','range','',editor);
  Object.assign(zoom,{min:.65,max:4,step:.01});Object.assign(angle,{min:-25,max:25,step:.5});
  const actions=el('div','','photoBar175');editor.append(actions);
  const saveFrame=act('Salvar ajustes',async()=>{
   const updates=rows2.map((r,i)=>({...r,frame176:{...frames[i]}}));
   await photoWrite(db,['photoIndex'],s=>updates.forEach(r=>s('photoIndex').put(r)));
   updates.forEach((r,i)=>Object.assign(rows2[i],r));
   setEdit(false)
  });
  actions.append(act('Redefinir foto',()=>{frames[active]=defaults();focus(active)}),saveFrame);
  note('Arraste ou use dois dedos em cada foto. Os ajustes ficam só na comparação. A imagem original é preservada.',editor);
  function render(i){
   const f=frames[i];
   panes[i].firstChild.style.transform='translate('+f.x+'%,'+f.y+'%) rotate('+f.angle+'deg) scale('+f.z+')';
   if(i===active){zoom.value=f.z;angle.value=f.angle;
    zoom.parentNode.firstChild.nodeValue='Zoom · '+Math.round(f.z*100)+'%';
    angle.parentNode.firstChild.nodeValue='Inclinação · '+fmt(f.angle)+'°'}
  }
  function focus(i){
   active=i;buttons.forEach((n,j)=>n.setAttribute('aria-pressed',String(i===j)));render(i)
  }
  // Apply a common transform in viewport coordinates, retaining each photo's alignment.
  function move(i,target,dx=0,dy=0,cx=0,cy=0){
   const indices=linked.checked?[0,1]:[i];
   let scale=target/frames[i].z;
   for(const j of indices)scale=Math.min(4/frames[j].z,Math.max(.65/frames[j].z,scale));
   const shift=(v,c,d)=>Math.max(-90,Math.min(90,c+(v-c)*scale+d));
   for(const j of indices){
    const f=frames[j];f.x=shift(f.x,cx,dx);f.y=shift(f.y,cy,dy);f.z*=scale;render(j)
   }
  }
  zoom.oninput=()=>move(active,+zoom.value);
  angle.oninput=()=>{frames[active].angle=+angle.value;render(active)};
  function update(){
   pair.classList.toggle('over176',mode.value!=='side');slider.hidden=mode.value==='side';
   panes[1].style.clipPath=mode.value==='split'?'inset(0 0 0 '+slider.value+'%)':'';
   panes[1].style.opacity=mode.value==='fade'?slider.value/100:1
  }
  function setEdit(on){
   editing=on;if(period)period.hidden=on;hint.hidden=on;editor.hidden=!on;mode.parentElement.hidden=on;pair.classList.toggle('editing176',on);
   if(on)mode.value='side';
   adjust.textContent=on?'Concluir':'Ajustar fotos';update();body.scrollTop=0
  }
  function showClean(){
   const previous=mode.value;mode.value='side';update();
   const cleanView=el('div','','clean176');root.append(cleanView);cleanView.append(card);
   cleanView.setAttribute('aria-label','Toque para voltar');cleanView.onclick=back;
   stack.push(()=>{root.prepend(card);cleanView.remove();mode.value=previous;update()})
  }
  panes.forEach((pane,i)=>{
   const pointers=new Map();
   function measure(){
    const [p,q=p]=pointers.values();
    return {x:(p.clientX+q.clientX)/2,y:(p.clientY+q.clientY)/2,d:Math.hypot(p.clientX-q.clientX,p.clientY-q.clientY)}
   }
   pane.onpointerdown=e=>{
    if(!editing||pointers.size>=2)return;
    focus(i);pane.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)
   };
   pane.onpointermove=e=>{
    if(!pointers.has(e.pointerId)||!editing)return;
    const prev=measure();pointers.set(e.pointerId,e);
    const next=measure(),rect=pane.getBoundingClientRect(),f=frames[i];
    const z=Math.max(.65,Math.min(4,f.z*(prev.d>3?next.d/prev.d:1)));
    move(i,z,100*(next.x-prev.x)/rect.width,100*(next.y-prev.y)/rect.height,
     100*(prev.x-rect.left)/rect.width-50,100*(prev.y-rect.top)/rect.height-50)
   };
   pane.onpointerup=pane.onpointercancel=pane.onlostpointercapture=e=>pointers.delete(e.pointerId);
   render(i)
  });
  slider.oninput=mode.onchange=update;focus(0);setEdit(false)
 }
 try{
  db=await openPhotos();
  const status=el('p','Abrindo fotos…');root.append(status);
  let failed=0;
  const legacyIds=await photoRead(db.transaction('photos').objectStore('photos').index('album').getAllKeys(album));
  for(const id of legacyIds){
   if(!alive())return;
   const old=await photoRead(db.transaction('photos').objectStore('photos').get(id));
   if(!old)continue;
   status.textContent='Preparando miniaturas…';
   try{
    const bytes=Uint8Array.from(atob(old.src.split(',')[1]),c=>c.charCodeAt(0));
    await savePicture(db,{album,id:old.id,date:old.date},new Blob([bytes],{type:'image/jpeg'}),true)
   }catch{failed++}
  }
  rows=await photoRead(db.transaction('photoIndex').objectStore('photoIndex').index('album').getAll(album));
  sort();draw();
  if(wanted205&&alive()){
   const [first,last,gap]=wanted205;
   const near=(d,f)=>Math.abs(Date.parse(d)-Date.parse(f))/864e5;
   const options=[];
   for(const [pose,list] of group(rows.filter(r=>r.pose),r=>r.pose)){
    const best=d=>list.filter(r=>near(r.date,d)<=gap).sort((x,y)=>near(x.date,d)-near(y.date,d))[0];
    const a=best(first),b=best(last);if(a&&b&&a.date<b.date)options.push(act(pose+' · '+day(a.date)+' → '+day(b.date),()=>enter(()=>comparePage(a,b))))
   }
   if(options.length){const choices=el('div');choices.append(el('h3','Mesma pose nas datas mais próximas'),...options);root.prepend(choices)}
   else root.prepend(el('p','Não há fotos da mesma pose próximas às duas datas.'))
  }
  if(failed)root.prepend(el('p',failed+' foto(s) antigas preservadas, mas indisponíveis. Tente abrir novamente.'))
 }catch{error()}
}

function daily(){
 page('Resumo pessoal');const d=now(),y=offset(d,-1),data=periodData(),today=data.get(d)||{},prev=data.get(y)||{};
 note('Ontem · '+fmt(prev.kg)+' kg · '+fmt(prev.steps,0)+' passos · '+fmt(prev.kcal,0)+' kcal confirmadas');
 body.append(btn('Revisar alimentação de ontem',go(()=>{irParaAba('nutricao');selecionarDataNutricao(y)})));
 if(treinoAtivoTemplate)body.append(btn('Continuar treino',go(()=>irParaAba('treinar'))));
 else if(!today.kg&&new Date().getHours()<12)body.append(btn('Registrar peso',go(abrirTelaPeso)));
 else if(!today.sets&&getTreinoPlanejadoHoje())body.append(btn('Treino planejado',go(()=>irParaAba('treinar'))));
 else if(today.kcal==null)body.append(btn('Conferir alimentação de hoje',go(abrirDiaAlimentacaoWidget)));
 const week=dates(d,7).map(x=>data.get(x));section('Últimos sete dias');
 note(sum(values(week,'sets'))+' séries · '+fmt(sum(values(week,'cardio')))+' min de cardio · '+fmt(avg(values(week,'steps')),0)+' passos/dia registrados');
 body.append(btn('Linha do tempo',go(()=>timeline153())));
 link('Comparar com outras semanas',reports)
}
function controls(){
 page('Privacidade e gestos');
 const pref=read(),options={motion:'Reduzir movimentos',swipeOff:'Desativar troca de dia ao deslizar',feedback:'Vibrar ao registrar',quick:'Atalho de resumo pessoal no Início'};
 for(const [k,label] of Object.entries(options)){
  const c=field(label,'checkbox');c.checked=!!pref[k];
  c.onchange=()=>{if(save({[k]:c.checked}))apply()}
 }
 const gate=window.Capacitor?.Plugins?.Privacy17;
 if(isNativeAndroid()&&gate){
 const watch=el('p','Consultando relógio…');body.append(watch);
 gate.watchStatus().then(x=>{watch.textContent=(x.nodes==null?'Wear OS indisponível':x.nodes?'Wear OS conectado':'Wear OS desconectado')+(x.seen?' · última confirmação do monitor em '+new Date(x.seen).toLocaleString('pt-BR'):' · sem confirmação do monitor')}).catch(()=>watch.textContent='Relógio indisponível');
 const lock=field('Bloquear ao sair do aplicativo','checkbox');lock.disabled=true;
 note('Use a biometria ou o bloqueio do Android. Fotos e registros locais continuam armazenados no aparelho. Widgets e relógio permanecem visíveis.');
 gate.status().then(x=>{lock.checked=x.enabled;lock.disabled=false}).catch(()=>lock.parentNode.hidden=true);
 lock.onchange=async()=>{try{await gate.setLock({enabled:lock.checked})}catch{lock.checked=!lock.checked;toast('Configure um bloqueio de tela no Android.','info')}}
 }

}
function hub(){
 page('Ferramentas pessoais');
 for(const [label,fn] of [['Hoje e esta semana',daily],['Treino e aparelhos',training],['Planejar alimentação',nutrition],['Peso e gasto estimado',energy],['Medidas e marcos',log],['Fotos de evolução',()=>photos()],['Recuperação e desempenho',recovery],['Cardio por modalidade',cardio],['Comparar períodos',reports],['Preferências e segurança',controls]])link(label,fn)
}
window.tools17=hub;
const nav=document.querySelector('.v-settings');
const legacyBackup=[...nav.children].find(n=>n.textContent==='Relatórios e backup');
if(legacyBackup)legacyBackup.textContent='Relatórios e arquivos';
const search=nav.querySelector('input[type=search]');
const shortcuts=[['Privacidade e gestos',controls,'biometria bloqueio vibração movimento relógio'],['Cópias e restauração',audit,'backup restaurar importar lixeira versões'],['Atualizações',updates,'instalar apk github versão']];
for(const [label,fn,tags] of shortcuts){
 const b=btn(label,fn);
 if(fn===controls)document.getElementById('appearance155').after(b);
 else if(fn===audit)document.getElementById('diagnostic155').before(b);
 else nav.append(b);
 search?.addEventListener('input',()=>{const term=normalizarBuscaNutricao(search.value);b.hidden=!!term&&!normalizarBuscaNutricao(label+' '+tags).includes(term)})
}
// Uma observação por série e sessão. Evita misturar aparelhos, modos e ordens.
let cache202;
function pairs197(){
 const records=getHist(),fingerprint=localStorage.getItem('historicoTreinoV3');
 if(cache202?.records===records&&cache202.fingerprint===fingerprint&&cache202.length===records.length)return cache202.out;
 const out=makePairs202();
 cache202={records,fingerprint,length:records.length,out};return out
}
function makePairs202(){
 const prev=new Map(),out=[],rank=new Map();
 for(const session of ordered19(getHist().filter(work19))){
  session.sort((a,b)=>(+a.completedAt||0)-(+b.completedAt||0));
  const order=[...new Set(session.map(r=>r.exercicio))];
  for(const r of session){
   if(r.parts205||!r.data||r.rir==null||r.rir===''||['legacy','assistance'].includes(tipoCargaRegistro(r))||r.cyclePhase==='light')continue;
   const key=JSON.stringify([seriesKey19(r),r.templateId,r.numSerie]),a=prev.get(key);
   const index=order.indexOf(r.exercicio);
   rank.set(r,{index,before:order[index-1]||'Primeiro'});
   if(a&&getSessionKey(a)!==getSessionKey(r)){
    const rest=+r.restBeforeSec,old=+a.restBeforeSec;
    const comparable=rest>0&&old>0?close19(rest,old):!index&&!rank.get(a).index&&+r.numSerie===1;
    const effort=+r.rir-Number(a.rir),reps=+r.reps-Number(a.reps),load=+r.carga-Number(a.carga);
    const trade=load>0&&(reps<0||effort<0);
    const sign=load>=0&&reps>=0&&effort>=0&&(load||reps||effort)?1:load<=0&&reps<=0&&effort<=0&&(load||reps||effort)?-1:0;
    out.push({a,r,comparable,sign,trade,load,index,before:rank.get(r).before,oldIndex:rank.get(a).index,oldBefore:rank.get(a).before})
   }
   prev.set(key,r)
  }
 }
 return out
}
function trend197(list){
 const valid=list.filter(p=>p.comparable),up=valid.filter(p=>p.sign>0).length,down=valid.filter(p=>p.sign<0).length;
 return valid.length?up+' melhores · '+down+' piores · '+(valid.length-up-down)+' estáveis ou mistas ('+valid.length+' pares)':'Sem séries comparáveis com RIR e pausa.'
}
function order197(rows,sessions,out){
 const pairs=pairs197().filter(x=>seriesKey19(x.r)===seriesKey19(rows[0])).slice(-60);
 section('Progressão e sequência',out);note(trend197(pairs),out);
 const trade=pairs.filter(p=>p.trade).at(-1);
 if(trade)note(day(trade.r.data)+' · mais carga com menos repetições ou menos reserva. '+[trade.a,trade.r].map(r=>textoCargaRegistro(r)+' × '+r.reps+' · RIR '+r.rir+' · '+(r.restBeforeSec||'—')+' s').join(' → '),out);
 const declines=new Set(pairs.filter(p=>p.comparable&&p.sign<0).map(p=>getSessionKey(p.r)));
 if(sessions.length>=3&&sessions.slice(-3).every(g=>declines.has(getSessionKey(g[0]))))note('Queda recorrente em pelo menos uma série nas últimas três sessões.',out);
 const spread=[];
 for(const g of sessions.slice(-6)){
  const ordered=g.slice().sort((a,b)=>a.numSerie-b.numSerie),a=ordered[0],b=ordered.at(-1);
  if(a!==b&&+a.carga===+b.carga&&tipoCargaRegistro(a)!=='legacy')spread.push(day(a.data)+' · '+a.reps+' → '+b.reps+' reps · RIR '+(a.rir??'—')+' → '+(b.rir??'—'))
 }
 if(spread.length){section('Primeira e última série · mesma carga',out);note(spread.join('\n'),out)}
 const shifted=pairs.filter(p=>p.index!==p.oldIndex&&p.comparable&&!p.load&&Math.abs(p.r.rir-p.a.rir)<=1);
 if(shifted.length>=2)note('Mais tarde na ficha · '+fmt(avg(shifted.map(p=>(p.r.reps-p.a.reps)*Math.sign(p.index-p.oldIndex))))+' reps de diferença média em '+shifted.length+' mudanças de posição.',out);
 const changes=pairs.filter(p=>!p.load&&Math.abs(p.a.rir-p.r.rir)<=1&&p.comparable&&p.oldBefore!==p.before);
 let n=0;
 for(const [key,g] of group(changes,p=>p.before)){
  if(new Set(g.map(x=>getSessionKey(x.r))).size<2)continue;
  const diff=avg(g.map(x=>x.r.reps-x.a.reps));
  note((key==='Primeiro'?'Em primeiro lugar':'Após '+key)+' · '+(diff>0?'+':'')+fmt(diff)+' reps em média ao mudar a sequência ('+g.length+' pares).',out);n++
 }
 if(!n)note('Para comparar a ordem, são necessárias duas sessões com mudança do exercício anterior, mesma carga, pausas próximas e RIR semelhante.',out);
 note('Comparação com a sessão anterior na mesma ficha, série e aparelho. Resultados mistos incluem trocas entre carga, reps e reserva. A ordem não prova a causa.',out)
}
function sunday197(node,date){
 const generate=()=>{
  if(!node.isConnected||document.hidden||_currentTab!=='dashboard'||date!==now())return;
  const data=periodData(),rows=dates(date,7).map(d=>data.get(d)),w=values(rows,'kg'),steps=values(rows,'steps'),kcal=values(rows,'kcal');
  const summary=[];
  if(w.length>1)summary.push(fmt(w.at(-1)-w[0],2)+' kg');
  if(steps.length)summary.push(fmt(avg(steps),0)+' passos/dia');
  if(kcal.length)summary.push(fmt(avg(kcal),0)+' kcal/dia completo');
  if(summary.length)node.append(el('small',summary.join(' · ')))
 };
 if(window.requestIdleCallback)requestIdleCallback(generate,{timeout:3000});else setTimeout(generate,500)
}
function week197(){
 page('Resumo semanal');
 const today=now(),elapsed=new Date(today+'T12:00:00').getDay()||7;
 const pick=select('Semana',Array.from({length:13},(_,i)=>{
  const d=i?offset(today,-elapsed-7*(i-1)):today;
  return [d,(i?'':'Atual · ')+day(offset(d,1-(i?7:elapsed)))+' a '+day(d)]
 }));
 const data=periodData(),pairs=pairs197(),out=el('div');body.append(out);
 function draw(){
  out.replaceChildren();const d=pick.value,n=d===today?elapsed:7;
  const weeks=[d,offset(d,-7)].map(e=>dates(e,n).map(x=>data.get(x)||{date:x}));
  const rows=weeks[0],w=values(rows,'kg'),sessions=getHist().filter(r=>r.data>=rows[0].date&&r.data<=d);
  section(contarSessoes(sessions)+' treinos · '+sum(values(rows,'sets'))+' séries de trabalho',out);
  note(w.length>=2?'Peso · '+fmt(w[0])+' → '+fmt(w.at(-1))+' kg':'Peso · menos de duas pesagens',out);
  const target=rows.filter(r=>r.protein!=null&&getMetasNutricao(r.date)?.protein>0);
  const tabs=el('div','','trendTabs198'),chart=el('div','','chart198'),caption=el('p'),detail=el('div');
  out.append(tabs,chart,caption,detail);
  const keys={kcal:'Kcal',protein:'Proteína',steps:'Passos',sleep:'Sono',cardio:'Cardio',kg:'Peso',sets:'Séries'};
  function show(k){
   for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.key===k));
   chart.replaceChildren();detail.replaceChildren();
   const [a,b]=weeks.map(g=>values(g,k)),total=k==='cardio'||k==='sets',stat=total?sum:avg;
   const max=Math.max(1,...a,...b);
   const unit={steps:' passos',sleep:' h',protein:' g',kg:' kg',kcal:' kcal',cardio:' min',sets:' séries'}[k];
   const val=x=>Number.isFinite(x)?fmt(x,k==='kg'?2:1)+unit:'sem registro';
   caption.textContent=(a.length?(total?'Total ':'Média ')+val(stat(a))+' · '+a.length+'/'+n+' dias':'Sem registros')+'\nSemana anterior até o mesmo dia · '+(b.length?val(stat(b))+' ('+b.length+'/'+n+')':'sem registros');
   for(const [i,r] of rows.entries()){
    const prior=weeks[1][i],item=el('button'),bars=el('span');
    item.type='button';item.setAttribute('aria-label',day(r.date)+' · '+val(r[k])+', semana anterior '+val(prior[k]));
    for(const row of [prior,r]){
     const bar=el('i');
     if(Number.isFinite(row[k]))bar.style.height=Math.max(2,100*row[k]/max)+'%';
     else bar.className='missing198';
     bars.append(bar)
    }
    item.append(bars,el('small',['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'][i]));
    item.onclick=()=>{
     for(const other of chart.children)other.setAttribute('aria-pressed',String(other===item));
     detail.replaceChildren();
     note(day(r.date)+' · '+val(r[k])+'\n'+day(prior.date)+' · '+val(prior[k]),detail);
     detail.append(btn('Ver registros de '+day(r.date),go(()=>window.timeline153(r.date))))
    };
    chart.append(item)
   }
   chart.lastElementChild.click()
  }
  for(const [k,label] of Object.entries(keys)){
   const b=btn(label,()=>show(k));b.dataset.key=k;tabs.append(b)
  }
  show(Object.keys(keys).find(k=>values(rows,k).length)||'kcal');
  note('Barras claras indicam a semana selecionada. As cinzas mostram os mesmos dias da anterior. Toque em um dia para ver os valores.',out);
  if(target.length)note('Proteína · '+fmt(100*avg(target.map(r=>r.protein/getMetasNutricao(r.date).protein)),0)+'% da meta nos dias completos.',out);
  const list=pairs.filter(x=>x.r.data>=rows[0].date&&x.r.data<=d);
  section('Desempenho',out);note(trend197(list),out);
  for(const [name,g] of [...group(list.filter(x=>x.comparable&&x.sign),p=>p.r.exercicio)].slice(0,5))note(name+' · '+trend197(g),out);
  note('Consumo apenas em dias completos. A semana atual inclui dados até a consulta. Ausências não contam como zero.',out);
  link('Analisar exercícios',coach19,out);link('Peso e desempenho',weight197,out)
 }
 pick.onchange=draw;draw()
}
function weight197(){
 page('Peso e desempenho');
 const data=periodData(),pairs=pairs197(),all=dates(now(),112).map(date=>data.get(date)||{date});
 function predict(rows){
  const pts=rows.flatMap((r,i)=>r.kg>0?[{i,v:r.kg}]:[]);
  if(pts.length<8||pts.at(-1).i-pts[0].i<19)return null;
  const x=avg(pts.map(p=>p.i)),y=avg(pts.map(p=>p.v)),s=sum(pts.map(p=>(p.i-x)*(p.v-y)))/sum(pts.map(p=>(p.i-x)**2));
  return {s,next:y+s*(rows.length+3-x)}
 }
 const errors=[];
 section('Previsões de 7 dias · retrospectiva');
 for(let i=28;i<=105;i+=7){
  const model=predict(all.slice(i-28,i)),w=values(all.slice(i,i+7),'kg');
  if(!model||w.length<3)continue;
  const actual=avg(w);errors.push({date:all[i+6].date,p:model.next,actual,d:actual-model.next})
 }
 for(const e of errors.slice(-4))note(day(e.date)+' · previsto '+fmt(e.p,2)+' kg · média real '+fmt(e.actual,2)+' kg · erro '+fmt(e.d,2)+' kg');
 const model=predict(all.slice(-28));
 if(errors.length)note('Erro absoluto médio · '+fmt(avg(errors.map(e=>Math.abs(e.d))),2)+' kg em '+errors.length+' semanas.');
 if(model){
  const correction=errors.length>=4?avg(errors.slice(-6).map(e=>e.d))*.5:0;
  note('Média estimada na próxima semana · '+fmt(model.next+correction,2)+' kg. Ajuste de '+fmt(correction,2)+' kg pela metade do erro médio das últimas semanas válidas (mínimo 4).');
  if(Math.abs(model.s*7)<.1)note('Possível estabilidade · variação inferior a 100 g por semana na tendência de 28 dias.')
 }else note('A previsão requer 8 pesagens nos últimos 28 dias, cobrindo pelo menos 20 dias.');
 note('Simulação histórica com os 28 dias anteriores a cada semana. A comparação exige 3 pesagens na semana avaliada.');
 for(const group of [all.slice(-56,-28),all.slice(-28)]){
  section(day(group[0].date)+' a '+day(group.at(-1).date));
  const w=values(group,'kg'),p=pairs.filter(x=>x.r.data>=group[0].date&&x.r.data<=group.at(-1).date);
  note((w.length>1?fmt(w.at(-1)-w[0],2)+' kg':'Poucas pesagens')+' · '+fmt(avg(values(group,'kcal')),0)+' kcal/dia completo · '+fmt(avg(values(group,'steps')),0)+' passos/dia · '+(values(group,'cardio').length?fmt(sum(values(group,'cardio')),0):'—')+' min de cardio');
  note(trend197(p));
  const comparable=p.filter(x=>x.comparable);
  if(w.length>=4&&w.at(-1)<w[0]&&comparable.length>=5){
   const preserved=comparable.filter(x=>x.sign>=0&&!x.trade&&x.load>=0&&x.r.reps>=x.a.reps&&x.r.rir>=x.a.rir);
   note('Durante a queda de peso, '+preserved.length+' de '+comparable.length+' pares mantiveram ou aumentaram carga, repetições e reserva.')
  }
 }
 if(!model)return;
 section('Cenário de atividade');
 const delta=field('Mudança no gasto de atividade (kcal/dia, use − para reduzir)','number',0);delta.removeAttribute('min');delta.inputMode='text';
 const out=el('p');body.append(out);
 delta.oninput=()=>out.textContent=Number.isFinite(delta.valueAsNumber)?'Com consumo constante, ritmo teórico de '+fmt(7*(model.s-delta.valueAsNumber/7700),2)+' kg/semana. Modelo linear aproximado, sem alterar metas.':'';
 delta.oninput()
}
function compareFood197(){
 page('Comparar e trocar alimentos');
 const foods=catalogoTextoRefeicao(),left=chooseFood('Alimento original',foods),g=field('Quantidade original (g)','number',100),right=chooseFood('Alternativa',foods),q=field('Quantidade alternativa (g)','number',100),out=el('div');
 const criterion=select('Igualar porção por',[['manual','Porções informadas'],['all','Calorias e macros'],...units.map((u,i)=>[String(i),u])]);
 function draw(){
  out.replaceChildren();
  const a=left(),b=right();
  if(!a||!b||a.id===b.id||!(g.valueAsNumber>0))return note('Escolha dois alimentos diferentes e uma porção positiva.',out);
  const target=vector(a,g.valueAsNumber),unit=vector(b,1);
  let amount=q.valueAsNumber;
  if(criterion.value==='all'){
   const scales=[100,10,15,5].map((v,i)=>Math.max(v,target[i]));
   amount=sum(unit.map((v,i)=>v*target[i]/scales[i]**2))/sum(unit.map((v,i)=>(v/scales[i])**2))
  }else if(criterion.value!=='manual')amount=target[+criterion.value]/unit[+criterion.value];
  if(!Number.isFinite(amount)||amount<.1||amount>5000)return note('Sem porção equivalente de 0,1 a 5.000 g. Tente outro critério.',out);
  amount=Math.round(amount*10)/10;
  if(criterion.value!=='manual')q.value=amount;
  const result=vector(b,amount);
  section(a.name+' · '+fmt(+g.value)+' g',out);note(macros(target),out);
  section(b.name+' · '+fmt(amount)+' g',out);note(macros(result),out);
  note('Diferença · '+macros(result.map((v,i)=>v-target[i])),out);
  note('Equivalência aproximada. Revise a porção antes de consumir. O histórico não será substituído.',out);
  out.append(btn('Revisar alternativa para hoje',()=>sendFood([{name:b.name,grams:amount}])))
 }
 for(const input of body.querySelectorAll('input,select'))input.addEventListener('input',()=>out.replaceChildren());
 criterion.onchange=()=>{q.disabled=criterion.value!=='manual';draw()};
 body.append(btn('Comparar porções',draw),out)
}
async function verify197(){
 const before=gerarObjetoBackup();
 if(!window.restoreKeys17.some(k=>before[k]!=null)&&!before.personal17)return 'Sem dados para copiar';
 const summary=check17(before);
 const snapshot=await salvarSnapshotSeguro('antes_atualizacao');
 if(!snapshot)throw Error('Não foi possível salvar a cópia de segurança.');
 const stored=(await listarSnapshotsSeguro()).find(s=>s.id===snapshot.id);
 if(!stored||check17(stored.data)!==summary||JSON.stringify(stored.data)!==JSON.stringify(snapshot.data))throw Error('Não foi possível conferir a cópia. Tente novamente antes de instalar.');
 return summary
}
function diagnostic197(){
 page('Diagnóstico de sincronização');
 const links=getHealthLinks(),pending=getHealthPending(),ids=new Set(),dups=[];
 for(const [k,r] of Object.entries(links)){
  if(!r?.recordId)continue;
  if(ids.has(r.recordId))dups.push(k);ids.add(r.recordId)
 }
 note('Health Connect automático · '+(getHealthAuto()?'ativado':'desativado'));
 note(Object.keys(links).length+' treinos vinculados · '+Object.keys(pending).length+' pendentes · '+dups.length+' vínculos repetidos.');
 const last=Math.max(0,...Object.values(links).map(r=>+r?.linkedAt||0));
 note(last?'Último vínculo · '+new Date(last).toLocaleString('pt-BR'):'Sem vínculos datados.');
 for(const r of Object.values(pending).slice(-5))note('Treino de '+new Date(r.startMs).toLocaleDateString('pt-BR')+' · '+(r.lastCheckAt?'verificado em '+new Date(r.lastCheckAt).toLocaleString('pt-BR'):'aguardando leitura'));
 if(isNativeAndroid())body.append(btn('Conferir permissões e leituras',go(()=>{irParaAba('config');diagnosticarHealthConnect()})),btn('Tentar novamente',()=>reconciliarHealthPendentes(true)));
 const feedback=el('p');
 body.append(btn('Testar cópia e leitura local',async()=>{try{feedback.textContent='Cópia conferida · '+await verify197()}catch(e){feedback.textContent=e.message}}),feedback);
 link('Revisar dados locais',integrity19)
}
function tools205(){
 const row=_oneHandState?.row,card=_oneHandState?.card;
 if(!row||!card)return toast('Selecione uma série.','info');
 page(card.dataset.ex);link('Execução das repetições',()=>execution205(row));
 link('Aquecimento progressivo',()=>warm205(row));
 link('Carga e troca de anilhas',()=>load205(row));
 link('Aparelhos ocupados',()=>queue205(card))
}
function execution205(row){
 page('Execução da série');
 const reps=row.querySelector('.ativo-reps'),old=JSON.parse(row.dataset.parts205||'{}');
 note('Repetições registradas · '+(reps.value||0)+'. As parciais e assistidas estão incluídas nesse total. Conte cada repetição em apenas uma categoria.');
 const partial=field('Parciais','number',old.partial||0),assisted=field('Assistidas','number',old.assisted||0),summary=el('p');
 const update=()=>{const n=+reps.value-partial.valueAsNumber-assisted.valueAsNumber;summary.textContent=n>=0?'Completas sem ajuda · '+n:'Revise as quantidades.'};partial.oninput=assisted.oninput=update;body.append(summary);update();
 body.append(btn('Aplicar à série',()=>{
  const a=partial.valueAsNumber,b=assisted.valueAsNumber;
  if(!row.isConnected||![a,b].every(n=>Number.isInteger(n)&&n>=0)||a+b>+reps.value)return toast('Confira o número de repetições.','warn');
  if(a+b)row.dataset.parts205=JSON.stringify({partial:a,assisted:b});else delete row.dataset.parts205;
  salvarRascunho();dialog.close();toast('Execução atualizada','success')
 }))
}
function warm205(row){
 page('Aquecimento progressivo');
 const plates=capturarTipoCargaSerie(row).mode==='plates';
 const load=field('Carga de trabalho · '+(plates?'placas':'kg'),'number',row.querySelector('.ativo-carga').value);
 const n=select('Séries',[2,3,4,5].map(x=>[x,x+' séries'])),duration=field('Duração total em minutos','number',read().warm205||6),out=el('div');
 n.value='3';body.append(out);
 function draw(){
  out.replaceChildren();
  if(!(load.valueAsNumber>0&&duration.valueAsNumber>0&&duration.valueAsNumber<=60))return note('Preencha a carga e uma duração de até 60 min.',out);
  const plan=gerarSeriesAquecimento(+load.value,+n.value,8,0).filter(s=>s.tipo==='aquec');
  const sec=Math.round(duration.value*60/plan.length);
  for(const [i,s] of plan.entries()){
   const v=+load.value*s.pct/100;
   note(formatarDuracaoTreino(i*sec)+' · '+s.pct+'% · '+(plates?Math.max(1,Math.floor(v)):fmt(v,2))+(plates?' placas':' kg')+' × '+s.reps,out)
  }
  note('Cada bloco inclui execução e descanso. Ajuste a carga ao equipamento.',out);
  out.append(btn('Iniciar aquecimento',()=>{
   save({warm205:+duration.value});const until=Date.now()+sec*plan.length*1000;
   const counter=el('h3');out.replaceChildren(counter);
   const tick=()=>{
    if(!counter.isConnected||!dialog.open)return;
    const t=Math.ceil((until-Date.now())/1000),i=Math.max(0,plan.length-Math.ceil(t/sec));
    if(t<=0){counter.textContent='Aquecimento concluído';return}
    counter.textContent='Bloco '+(i+1)+' · '+plan[i].pct+'% × '+plan[i].reps+' · '+formatarDuracaoTreino(t-(plan.length-i-1)*sec);
    setTimeout(tick,500)
   };tick()
  }))
 }
 load.oninput=n.onchange=duration.oninput=draw;draw()
}
function load205(row){
 page('Troca de anilhas');
 const mode=capturarTipoCargaSerie(row).mode,side=mode==='side',disc=mode==='discs';
 const value=row.querySelector('.ativo-carga'),set=Array.from(row.closest('.exercicio-card').querySelectorAll('.serie-row')),last=set.slice(0,set.indexOf(row)).reverse().find(x=>x.querySelector('.serie-check.checked')&&capturarTipoCargaSerie(x).mode===mode);
 const bar=field('Peso da barra ou máquina vazia (kg)','number',side||disc?0:localStorage.getItem('plateBarWeight')||20);
 const old=field('Anilhas atuais por lado (kg)','number',''),target=field('Anilhas desejadas por lado (kg)','number',''),result=el('div');
 const per=v=>Math.max(0,side?v:(v-(disc?0:+bar.value))/2);
 old.value=last?per(+last.querySelector('.ativo-carga').value):0;
 target.value=value.value?per(+value.value):0;
 body.append(result);
 function draw(){
  result.replaceChildren();if(![bar,old,target].every(n=>n.valueAsNumber>=0))return;
  const plates=(localStorage.getItem('platePreset')||'20,15,10,5,2.5,1.25').split(',').map(Number).filter(v=>v>0).sort((a,b)=>b-a);
  const a=plates201(plates,+old.value),b=plates201(plates,+target.value),total=2*target.value+Number(bar.value);
  section('Total · '+fmt(total,2)+' kg',result);note('Anilhas · '+fmt(2*target.value,2)+' kg nos dois lados.',result);
  if(!a||!b||a.rest>.001||b.rest>.001)return note('Confira a combinação e os pares disponíveis na calculadora.',result);
  const from=new Map(a.used),to=new Map(b.used),diff=w=>(to.get(w)||0)-(from.get(w)||0);
  note('Por lado, considerando a montagem atual de '+(a.used.map(([w,n])=>n+' × '+w+' kg').join(' + ')||'barra vazia'),result);
  for(const sign of [-1,1])note((sign<0?'Retirar':'Colocar')+' · '+(plates.filter(w=>diff(w)*sign>0).map(w=>Math.abs(diff(w))+' × '+fmt(w,2)+' kg').join(' + ')||'nada'),result);
  if(['side','total','discs'].includes(mode))result.append(btn('Aplicar à série · '+fmt(side?+target.value:disc?2*target.value:total,2)+' kg',()=>{
   if(!row.isConnected||row.querySelector('.serie-check.checked'))return;
   value.value=side?target.value:disc?2*target.value:total;value.dispatchEvent(new Event('input',{bubbles:true}));salvarRascunho();dialog.close()
  }));else note('Para aplicar, escolha o tipo de carga total, anilhas ou por lado.',result)
 }
 bar.oninput=old.oninput=target.oninput=draw;draw();
 body.append(btn('Configurar pares disponíveis',go(()=>abrirModalAnilhas())))
}
function queued205(){
 return getExerciseCards().filter(c=>c.dataset.wait205==='1'&&!c.classList.contains('skipped')&&[...c.querySelectorAll('.serie-row')].some(r=>r.dataset.skipped!=='1'&&!r.querySelector('.serie-check.checked')))
}
function queue205(card){
 page('Aparelhos ocupados');
 if(card&&card.dataset.wait205!=='1')body.append(btn('Deixar '+card.dataset.ex+' para depois',()=>{
  if([...card.querySelectorAll('.serie-row')].some(r=>serieEmAndamento(r)))return toast('Conclua a série em andamento.','info');
  const next=getExerciseCards().find(c=>c!==card&&c.dataset.wait205!=='1'&&!c.classList.contains('skipped')&&[...c.querySelectorAll('.serie-row')].some(r=>r.dataset.skipped!=='1'&&!r.querySelector('.serie-check.checked')));
  card.dataset.wait205='1';card.parentNode.append(card);_sessionOrderChanged=true;salvarRascunho();dialog.close();if(next)focarExercicioCard(next,false);
  toast('Na fila · '+card.dataset.ex,'info')
 }));
 const queue=queued205();
 if(!queue.length)note('Nenhum aparelho na fila.');
 for(const c of queue)body.append(btn('Retomar '+c.dataset.ex,()=>{delete c.dataset.wait205;salvarRascunho();dialog.close();focarExercicioCard(c,false)}))
}
function beforeEnd205(){
 const list=queued205();if(!list.length)return true;
 page('Ainda na fila');note(list.map(c=>c.dataset.ex).join(' · '));
 body.append(btn('Voltar aos aparelhos',()=>queue205()),btn('Encerrar sem essas séries',()=>{dialog.close();abrirEncerramentoTreino(true)}));return false
}

function evolution205(){
 page('Peso, medidas e força');
 const weights=Object.entries(getPesosParaTendencia()).filter(([d,x])=>x.kg>0&&d<=now()).sort(([a],[b])=>a.localeCompare(b));
 if(weights.length<2)return note('Registre pelo menos duas pesagens.');
 const map=new Map(weights.map(([d,r])=>[d,+r.kg])),options=[...map].reverse().map(([d,w])=>[d,day(d)+' · '+fmt(w,2)+' kg']);
 const end=select('Depois',options),start=select('Antes',options.slice(1)),out=el('div');
 const history=getHist().filter(r=>work19(r)&&r.reps>0&&r.carga>0&&!r.parts205&&!['legacy','body','assistance','plates'].includes(tipoCargaRegistro(r)));
 const marks=(read().milestones||[]).filter(m=>['Cintura','Abdômen','Peito','Braço','Coxa','Quadril'].includes(m.kind)).map(m=>({...m,cm:parseFloat(String(m.text).replace(',','.'))})).filter(m=>m.cm>0);
 const dist=(d,f)=>Math.abs(Date.parse(d)-Date.parse(f))/864e5;
 function match(){
  const d=end.value,older=options.filter(([a])=>a<d);
  if(!older.length)return;
  const near=older.filter(([a])=>dist(a,d)>=14&&Math.abs(map.get(a)-map.get(d))<=.5);
  start.value=(near.sort(([a],[b])=>Math.abs(map.get(a)-map.get(d))-Math.abs(map.get(b)-map.get(d)))[0]||older.find(([a])=>dist(d,a)>=28)||older.at(-1))[0];draw()
 }
 body.append(btn('Buscar peso semelhante · ±0,5 kg',()=>{match();if(Math.abs(map.get(start.value)-map.get(end.value))>.5||dist(start.value,end.value)<14)toast('Sem par semelhante com duas semanas de intervalo. Mostrando período de referência.','info')}),out);
 function draw(){
  const a=start.value,b=end.value;out.replaceChildren();if(!a||a>=b)return note('Escolha uma data anterior para o início.',out);
  const loss=map.get(a)-map.get(b),gap=Math.min(7,Math.floor((dist(a,b)-1)/2));
  section((Math.abs(loss)<=.5?'Peso semelhante · ':'')+fmt(map.get(a),2)+' → '+fmt(map.get(b),2)+' kg',out);
  note(dist(a,b)+' dias · '+(loss>0?'perda ':loss<0?'ganho ':'variação ')+fmt(Math.abs(loss),2)+' kg',out);
  const closest=(rows,d)=>rows.filter(x=>dist(x.date,d)<=gap).sort((x,y)=>dist(x.date,d)-dist(y.date,d))[0];
  for(const [kind,rows] of group(marks,x=>x.kind)){
   const first=closest(rows,a),last=closest(rows,b);if(!first||!last)continue;
   const change=last.cm-first.cm;
   note(kind+' · '+fmt(first.cm)+' → '+fmt(last.cm)+' cm · '+day(first.date)+' e '+day(last.date)+(loss>=.5?' · '+fmt(change/loss,2)+' cm por kg perdido':''),out)
  }
  const near=history.filter(r=>dist(r.data,a)<=gap||dist(r.data,b)<=gap),comparisons=[];
  for(const [,sets] of group(near,r=>seriesKey19(r))){
   const pair=[];
   for(const g of group(sets,r=>r.reps+'|'+(r.rir??'')).values()){
    const best=d=>g.filter(r=>dist(r.data,d)<=gap).sort((x,y)=>y.carga-x.carga)[0];
    const left=best(a),right=best(b);if(left&&right)pair.push([left,right])
   }
   if(pair.length)comparisons.push(pair.sort((x,y)=>y[0].carga-x[0].carga)[0])
  }
  section('Força relativa',out);
  note('Melhor carga em séries com as mesmas repetições, aparelho, modo de carga e RIR informado ou ausente nos dois dias. Janela de até '+gap+' dias por pesagem.',out);
  for(const [x,y] of comparisons){
   const ratio=(r,d)=>fmt(r.carga/map.get(d),2)+'×';
   note([x.exercicio,x.machine17,x.reps+' reps',x.rir==null?'RIR ausente':'RIR '+x.rir].filter(Boolean).join(' · ')+'\n'+day(x.data)+' · '+fmt(x.carga)+' → '+day(y.data)+' · '+fmt(y.carga)+' '+unit19(y)+' · '+ratio(x,a)+' → '+ratio(y,b)+' o peso corporal',out)
  }
  if(!comparisons.length)note('Sem séries equivalentes. Consulte o histórico individual abaixo.',out);
  const valid=comparisons.filter(([r])=>r.rir!=null),stable=valid.filter(([x,y])=>y.carga>=x.carga).length;
  if(valid.length>=2){
   section('Indicadores de manutenção',out);
   note(stable+' de '+valid.length+' exercícios mantiveram ou aumentaram a carga com esforço comparável. Medidas e força são indicadores indiretos. Não quantificam massa muscular.',out)
  }
  const open=btn('Comparar fotos próximas destas datas',()=>photos('Evolução',[a,b,gap]));out.append(open);
  const recent=history.filter(r=>r.data>=a&&r.data<=b);
  if(recent.length){
   const groups=[...group(recent,r=>seriesKey19(r))];
   const choose=select('Histórico de força relativa',groups.map(([,list],i)=>[i,[list[0].exercicio,list[0].machine17,unit19(list[0])].filter(Boolean).join(' · ')]),out),plot=el('div');out.append(plot);
   const redraw=()=>{
    plot.replaceChildren();const timeline=[];
    for(const [date,rows] of group(groups[choose.value][1],r=>r.data)){
     const w=weights.filter(([d])=>d<=date&&dist(d,date)<=7).at(-1);if(!w)continue;
     const r=rows.slice().sort((x,y)=>y.carga-x.carga)[0];
     timeline.push({date,text:day(date)+' · '+fmt(r.carga)+' × '+r.reps+' · '+fmt(r.carga/w[1].kg,2)+'× ('+fmt(w[1].kg)+' kg em '+day(w[0])+')'})
    }
    note('Maior carga do dia dividida pela última pesagem de até 7 dias antes.',plot);
    for(const x of timeline.sort((x,y)=>y.date.localeCompare(x.date)).slice(0,20))note(x.text,plot)
   };choose.onchange=redraw;redraw()
  }
 }
 end.onchange=match;start.onchange=draw;match()
}
function timeline205(){
 page('Linha do tempo corporal');
 const span=select('Período',[[90,'90 dias'],[180,'6 meses'],[365,'1 ano'],[0,'Todo o histórico']]),measure=select('Medida',['Cintura','Abdômen','Braço','Peito','Coxa','Quadril'].map(m=>[m,m])),out=el('div');body.append(out);
 const data=periodData(),marks=read().milestones||[],changes=[];
 let previous='';
 for(const rows of ordered19(getHist())){
  const r=rows[0],name=r.templateNome;if(name&&name!==previous){changes.push({date:r.data,text:'Treino · '+name});previous=name}
 }
 for(const v of storedNutritionGoals()?.versions17||[])if(v.date>'0001-01-01')changes.push({date:v.date,text:'Meta · '+v.kcal+' kcal'});
 for(const m of marks)if(['Marco','Dieta'].includes(m.kind))changes.push({date:m.date,text:m.kind+' · '+m.text});
 function draw(){
  out.replaceChildren();const start=+span.value?offset(now(),1-span.value):'0001-01-01',within=d=>d>=start&&d<=now();
  const points=[...data.values()].filter(r=>within(r.date)),events=changes.filter(r=>within(r.date)).sort((a,b)=>a.date.localeCompare(b.date));
  const series=[['Peso · kg','#729ee9',points.map(d=>[d.date,d.kg])],[measure.value+' · cm','#28b699',marks.filter(m=>m.kind===measure.value&&within(m.date)).map(m=>[m.date,parseFloat(String(m.text).replace(',','.'))])],['Consumo · kcal','#d89838',points.map(d=>[d.date,d.kcal])]];
  const dates=new Set(events.map(e=>e.date));
  for(const s of series){s[2]=s[2].filter(([d,v])=>v>0&&Number.isFinite(Date.parse(d))).sort(([a],[b])=>a.localeCompare(b));s[2].forEach(([d])=>dates.add(d))}
  const list=[...dates].sort();if(!list.length)return note('Sem registros no período.',out);
  const canvas=el('canvas');canvas.width=800;canvas.height=480;canvas.style.cssText='width:100%;touch-action:pan-y';out.append(canvas);
  note('Escalas independentes. Consumo apenas de dias completos. As linhas verticais marcam mudanças de treino e dieta.',out);
  const slider=field('Consultar data','range',list.length-1,out);slider.min=0;slider.max=list.length-1;slider.value=list.length-1;
  const box=el('div');out.append(box);
  const ctx=canvas.getContext('2d'),first=Date.parse(list[0]),x=d=>16+768*(Date.parse(d)-first)/Math.max(1,Date.parse(list.at(-1))-first);
  const move=()=>{
   const date=list[slider.value];box.replaceChildren();section(day(date),box);ctx.clearRect(0,0,800,480);
   for(const d of new Set([...events.map(e=>e.date),date])){ctx.fillStyle=d===date?'#8497b7':'#8497b732';ctx.fillRect(x(d),5,d===date?4:2,470)}
   for(const [i,[label,color,values]] of series.entries()){
    if(!values.length)continue;
    const nums=values.map(v=>v[1]),lo=Math.min(...nums),hi=Math.max(...nums);
    ctx.strokeStyle=ctx.fillStyle=color;ctx.font='23px sans-serif';ctx.fillText(label+' · '+fmt(lo)+' – '+fmt(hi),16,i*160+26);
    let prev;for(const [d,v] of values){
     const y=i*160+142-100*(v-lo)/(hi-lo||1);
     if(prev&&Date.parse(d)-Date.parse(prev.d)<=(i===2?1:35)*864e5){ctx.beginPath();ctx.lineWidth=3;ctx.moveTo(x(prev.d),prev.y);ctx.lineTo(x(d),y);ctx.stroke()}
     ctx.beginPath();ctx.arc(x(d),y,4,0,7);ctx.fill();prev={d,y};
     if(d===date)note(label+' · '+fmt(v),box)
    }
   }
   for(const e of events.filter(r=>r.date===date))note(e.text,box)
  };
  slider.oninput=move;canvas.onclick=e=>{const n=e.offsetX*800/canvas.clientWidth;slider.value=list.indexOf(list.reduce((a,b)=>Math.abs(x(a)-n)<Math.abs(x(b)-n)?a:b));move()};move();
  const detail=el('details','','review202');detail.append(el('summary','Mudanças no período · '+events.length));out.append(detail);
  for(const e of events.reverse())detail.append(btn(day(e.date)+' · '+e.text,()=>{slider.value=list.indexOf(e.date);move();box.scrollIntoView()}))
 }
 span.onchange=measure.onchange=draw;draw()
}

function edit205(key){
 if(treinoAtivoTemplate)return toast('Encerre o treino atual antes de editar o histórico.','info');
 const before=localStorage.getItem('historicoTreinoV3'),source=JSON.parse(before||'[]'),rows=source.filter(x=>getSessionKey(x)===key);
 if(!rows.length)return;
 page('Corrigir sessão · '+day(rows[0].data));
 note('Os horários e a FC das séries gravadas são preservados. Séries acrescentadas ficam sem horário medido.');
 const name=field('Nome da sessão','text',rows[0].templateNome||''),list=el('div'),draft=[];
 const options=el('datalist');options.id='ex205';
 for(const ex of exerciciosConhecidosToolkit()){const opt=el('option');opt.value=ex;options.append(opt)}
 body.append(options,list);
 function add(r){
  const box=el('details','','review202'),summary=el('summary',r?r.exercicio+' · '+r.carga+' × '+r.reps:'Nova série');
  box.append(summary);list.append(box);
  const ex=field('Exercício','text',r?.exercicio||' ',box),mode=select('Tipo de carga',Object.entries(EXERCISE_LOAD_MODES).map(([k,v])=>[k,v.label]),box);
  ex.setAttribute('list','ex205');mode.value=r?tipoCargaRegistro(r):'total';
  const weight=field('Carga','number',r?.carga??'',box),reps=field('Repetições','number',r?.reps??'',box),rir=field('RIR','number',r?.rir??'',box);
  const type=select('Tipo de série',['workset','warmup','feeder','backoff',r?.setType].filter((v,i,a)=>v&&a.indexOf(v)===i&&normalizarSetType(v)===v).map(v=>[v,setTypeLabel(v)]),box);type.value=normalizarSetType(r?.setType);
  const partial=field('Parciais','number',r?.parts205?.partial||0,box),assist=field('Assistidas','number',r?.parts205?.assisted||0,box);
  const item={box,r,ex,mode,weight,reps,rir,type,partial,assist};draft.push(item);
  box.append(btn('Retirar da sessão',()=>{box.remove();draft.splice(draft.indexOf(item),1)}));
  box.oninput=()=>summary.textContent=ex.value+' · '+weight.value+' × '+reps.value;
  if(!r){ex.value='';box.open=true;ex.focus()}
 }
 rows.forEach(add);
 body.append(btn('Adicionar exercício ou série',()=>add(null)),btn('Salvar sessão',async()=>{
  if(!draft.length)return toast('Mantenha pelo menos uma série.','warn');
  const corrected=[],count=new Map();
  for(const d of draft){
   const r=d.r,ex=d.ex.value.trim(),w=d.weight.valueAsNumber,n=d.reps.valueAsNumber,rir=d.rir.value===''?null:d.rir.valueAsNumber,p=d.partial.valueAsNumber,a=d.assist.valueAsNumber;
   if(!ex||!(w>=0)||!(n>0)||![p,a,n].every(x=>Number.isInteger(x)&&x>=0)||p+a>n||rir!=null&&(!Number.isInteger(rir)||rir<0||rir>10)||d.mode.value==='plates'&&!Number.isInteger(w)||d.mode.value==='body'&&w!==0){
    d.box.open=true;d.box.scrollIntoView();return toast('Confira exercício, carga, repetições e RIR.','warn')
   }
   const prev=count.get(ex)||0,num=r?.exercicio===ex&&Number(r.numSerie)>0?Number(r.numSerie):Math.max(prev,...rows.filter(x=>x.exercicio===ex).map(x=>Number(x.numSerie)||0))+1;count.set(ex,Math.max(prev,num));
   const base=rows[0],newRow={id:gerarId('serie'),sessionId:key,data:base.data,templateId:base.templateId,startedAt:base.startedAt,finishedAt:base.finishedAt,durationSec:base.durationSec,timingQuality:'manual',hora:base.hora};
   const result={...(r||newRow),templateNome:name.value.trim(),exercicio:ex,carga:w,reps:n,rir,setType:d.type.value||'workset',numSerie:num,parts205:p+a?{partial:p,assisted:a}:undefined};
   if(!r||tipoCargaRegistro(r)!==d.mode.value)result.loadSnapshot={mode:d.mode.value,version:1};
   if(!r||ex!==r.exercicio){result.grupo=grupoDoExercicio(ex);result.muscleSnapshot=capturarMapaMuscularSerie(ex);result.machine17=''}
   if(r?.sides20&&(ex!==r.exercicio||n!==r.reps||w!==r.carga||tipoCargaRegistro(r)!==d.mode.value))return toast('Para manter o registro dos dois lados, preserve a execução unilateral.','info');
   corrected.push(result)
  }
  const first=source.indexOf(rows[0]),next=source.filter(r=>getSessionKey(r)!==key);next.splice(first,0,...corrected);
  if(!confirm('Salvar '+corrected.length+' séries? '+(rows.length-draft.filter(d=>d.r).length)+' serão removidas. Uma cópia anterior será guardada.'))return;
  if(!await salvarSnapshotSeguro('editar_sessao')||before!==localStorage.getItem('historicoTreinoV3'))return toast('O histórico mudou ou não foi possível criar a cópia.','warn');
  localStorage.setItem('historicoTreinoV3',JSON.stringify(next));localStorage.removeItem('_nativeDbSyncedSchema');invalidarCache();dialog.close();renderizarHistorico();abrirDetalhesTreino(key);
  window.storage18?.save().catch(()=>toast('Edição pendente de gravação no banco.','warn'))
 }))
}
function curve205(r,link){
 page('FC · '+r.exercicio+' · S'+r.numSerie);
 const samples=normalizarAmostrasHealth(link).filter(s=>s.timeMs>=r.setStartedAt&&s.timeMs<=r.completedAt).sort((a,b)=>a.timeMs-b.timeMs);
 if(!r.setStartedAt||!(r.completedAt>r.setStartedAt)||!samples.length)return note('Sem amostras sincronizadas dentro desta série.');
 const v=samples.map(s=>s.bpm);
 note(samples.length+' leituras · média '+fmt(avg(v),0)+' bpm · pico '+Math.max(...v)+' bpm');
 note('Primeira '+v[0]+' · última '+v.at(-1)+' bpm');
 const c=el('canvas');c.width=680;c.height=260;c.style.width='100%';body.append(c);
 const ctx=c.getContext('2d'),min=Math.min(...v)-4,max=Math.max(...v)+4;
 ctx.strokeStyle=ctx.fillStyle='#55bba0';ctx.lineWidth=4;
 let prior;
 for(const s of samples){
  const x=8+664*(s.timeMs-r.setStartedAt)/(r.completedAt-r.setStartedAt),y=240-220*(s.bpm-min)/(max-min);
  ctx.beginPath();ctx.arc(x,y,5,0,2*Math.PI);ctx.fill();
  if(prior&&s.timeMs-prior.t<=15000){ctx.beginPath();ctx.moveTo(prior.x,prior.y);ctx.lineTo(x,y);ctx.stroke()}
  prior={x,y,t:s.timeMs}
 }
 note('0 s → '+fmt((r.completedAt-r.setStartedAt)/1000)+' s · Sem interpolar pausas acima de 15 s.');
 for(const s of samples)note('+'+fmt((s.timeMs-r.setStartedAt)/1000)+' s · '+s.bpm+' bpm')
}
function sessionActions205(key,regs){
 const host=$('detalhesSessaoContent'),wrap=el('div'),linked=getHealthLinks()[key];
 const watch=isNativeAndroid()?window.TreinoNativeBridge?.historyStore?.({action:'pulse205',sessionId:key}).catch(()=>null):null;
 wrap.append(btn('Corrigir sessão',()=>{fecharModal('modalDetalhesSessao');edit205(key)}));
 const box=el('details','','review202');box.append(el('summary','Execução e FC por série'));
 for(const r of regs){
  const p=r.parts205?.partial||0,a=r.parts205?.assisted||0;
  note(r.exercicio+' · S'+r.numSerie+' · '+(r.reps-p-a)+' completas'+(p?' · '+p+' parciais':'')+(a?' · '+a+' assistidas':'')+(tipoCargaRegistro(r)==='side'?' · '+fmt(r.carga*2,2)+' kg nos dois lados':''),box);
  if((watch||linked)&&r.setStartedAt&&r.completedAt>r.setStartedAt)box.append(btn('FC · '+r.exercicio+' S'+r.numSerie,async()=>{
   const fromWatch=await watch;
   if(!wrap.isConnected)return;
   const direct=fromWatch?.heartRateSamples?.some(s=>s.timeMs>=r.setStartedAt&&s.timeMs<=r.completedAt);
   curve205(r,direct?fromWatch:linked);
   if(direct)note('Fonte · Galaxy Watch. Leituras locais dos últimos 90 dias.');
   else if(linked)note('Fonte · Health Connect')
  }))
 }
 wrap.append(box);host.prepend(wrap)
}
async function retro205(food,priorFoods){
 const date=$('retroDate205').value;
 if(!$('retroCheck205').checked)return true;
 if(!date||date>now()){toast('Confira a data inicial.','warn');return false}
 const rows=getRegistrosNutricao(),matches=rows.filter(r=>r.foodId===food.id&&r.date>=date&&r.date<=now()&&r.grams>0);
 if(!matches.length)return true;
 const updates=matches.map(r=>calcularPorGramasNutricao(food,r.grams)),delta=sum(updates.map((x,i)=>x.kcal-matches[i].kcal));
 if(!confirm('Recalcular '+matches.length+' registros de '+food.name+' desde '+day(date)+'? Diferença total '+fmt(delta)+' kcal. As quantidades serão mantidas.'))return false;
 const previous=localStorage.getItem('nutritionEntriesV125');
 if(!await salvarSnapshotSeguro('antes_de_recalcular')||previous!==localStorage.getItem('nutritionEntriesV125')||priorFoods!==localStorage.getItem(NUTRITION_FOODS_KEY)){toast('Não foi possível proteger o diário.','warn');return false}
 matches.forEach((r,i)=>Object.assign(r,updates[i],{updatedAt:Date.now()}));
 salvarRegistrosNutricaoLocal(rows);return true
}

function report202(tab='all'){
 page('Resumo mensal');
 const month=field('Mês','month',now().slice(0,7)),out=el('div');
 month.max=now().slice(0,7);body.append(out);
 function draw(){
  out.replaceChildren();
  if(!month.value||month.value>month.max)return;
  const start=month.value+'-01',end=month.value===month.max?now():offset(new Date(Date.UTC(+start.slice(0,4),+start.slice(5,7),1)).toISOString().slice(0,10),-1);
  const within=d=>d>=start&&d<=end;
  const history=getHist().filter(r=>r.data<=end&&r.data>=offset(start,-90)&&work19(r)),sessions=ordered19(history),current=sessions.filter(s=>within(s[0].data));
  const data=periodData(),days=[...data.values()].filter(r=>within(r.date)).sort((a,b)=>a.date.localeCompare(b.date));
  const stats=days.filter(d=>Number.isFinite(d.kcal)),weights=days.filter(d=>d.kg>0);
  const food=dates(end,Number(end.slice(-2))).flatMap(d=>getRegistrosNutricao(d));
  const summary=[current.length?current.length+' treinos · '+sum(current.map(g=>g.length))+' séries de trabalho':'',stats.length?stats.length+' dias completos · '+fmt(avg(stats.map(x=>x.kcal)),0)+' kcal/dia':'',weights.length>1?fmt(weights[0].kg)+' → '+fmt(weights.at(-1).kg)+' kg':''].filter(Boolean);
  if(summary.length)note(summary.join(' · '),out);
  const panels=new Map();
  function line(title,text){
   if(!panels.has(title)){
    const box=el('details','','review202');box.append(el('summary',title));out.append(box);panels.set(title,box)
   }
   note(text,panels.get(title))
  }
  if(tab!=='train'){
   const buckets=group(food,r=>r.foodId||r.name);
   for(const key of ['protein','carbs','fat']){
    const rank=[...buckets.values()].map(g=>({name:g[0].name,n:sum(g.map(x=>x[key]))})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n);
    if(!rank.length)continue;
    const total=sum(rank.map(x=>x.n));
    line('Principais fontes de macros',({protein:'Proteínas',carbs:'Carboidratos',fat:'Gorduras'})[key]+' · '+rank.slice(0,4).map(x=>x.name+' '+fmt(x.n,0)+' g ('+fmt(x.n*100/total,0)+'%)').join(' · '))
   }
   for(const rows of buckets.values()){
    const sizes=rows.map(r=>r.grams).filter(x=>x>0).sort((a,b)=>a-b),median=sizes[Math.floor(sizes.length/2)],seen=new Set();
    for(const r of rows){
     const k=[r.date,r.time,r.mealType,r.grams].join('/');
     const reason=seen.has(k)&&r.time?'possível duplicata':sizes.length>=5&&r.grams>median*4?'porção acima de 4× a habitual':null;
     if(reason)line('Conferir no diário',day(r.date)+' · '+r.name+' · '+fmt(r.grams)+' g · '+reason);
     seen.add(k)
    }
   }
   const changes=[[],[]];
   for(let i=1;i<weights.length;i++){
    const x=weights[i],prev=weights[i-1];if(offset(prev.date,1)!==x.date)continue;
    changes[+[0,6].includes(new Date(prev.date+'T12:00:00').getDay())].push(x.kg-prev.kg)
   }
   if(changes.every(x=>x.length>=3))line('Peso e rotina','Variação média até a manhã seguinte · dias úteis '+fmt(avg(changes[0]),2)+' kg · fim de semana '+fmt(avg(changes[1]),2)+' kg. Inclui oscilações de líquidos.');
   const hist=getPesosParaTendencia(),stored=read().predictions202||[];
   for(const v of stored.filter(v=>within(v.target)&&hist[v.target]?.kg).slice(-6)){
    line('Previsões anteriores',day(v.date)+' → '+day(v.target)+' · previsto '+fmt(v.kg,2)+' kg · medido '+fmt(hist[v.target].kg,2)+' kg · erro absoluto '+fmt(Math.abs(hist[v.target].kg-v.kg),2)+' kg')
   }
   if(weights.length>=4){
    const target=weights.at(-1).date,past=offset(target,-7);
    const fit=TreinoWeightProjection.model(Object.fromEntries(Object.entries(hist).filter(([d])=>d<=past)),past,30);
    if(fit.ready){
     const estimate=TreinoWeightProjection.estimate(fit,target,past);
     if(estimate.ready)line('Precisão da tendência','Simulação retrospectiva sem os últimos 7 dias · '+fmt(estimate.kg,2)+' kg previstos em '+day(target)+' · real '+fmt(hist[target].kg,2)+' kg.')
    }
    const gaps=weights.slice(1).map((d,i)=>(Date.parse(d.date)-Date.parse(weights[i].date))/864e5);
    const maxGap=Math.max(...gaps,(Date.parse(weights[0].date)-Date.parse(start))/864e5,(Date.parse(end)-Date.parse(weights.at(-1).date))/864e5);
    const poor=weights.length<8||maxGap>5;
    line('Cobertura das estimativas',weights.length+' pesagens · maior intervalo '+maxGap+' dias. '+(poor?'Projeção sensível às lacunas.':'Pesagens distribuídas no período observado.')+' Alimentação completa em '+stats.length+' de '+Number(end.slice(-2))+' dias. Dias incompletos ficam fora do gasto estimado.')
   }
   if(stats.length>=20)link('Gasto estimado e projeção atual',energy,out)
  }
  if(tab!=='food'){
   const cardio=group(getAtividadeHealth().sessions||[],x=>x.date),points=[],carbs=new Map(),pairList=pairs197().filter(p=>within(p.r.data)&&p.comparable);
   for(const g of sessions){
    const order=[...new Set(g.map(r=>r.exercicio))],startMs=boundsSessao(g).startMs;
    const workoutDate=g[0].data,priorDay=offset(workoutDate,-1);
    const movement=[...(cardio.get(priorDay)||[]),...(cardio.get(workoutDate)||[])].filter(a=>a.minutes>=5&&a.endMs<=startMs&&startMs-a.endMs<=7200000);
    const before=movement.length>0;
    for(const r of g){
     if(r.rir==null||r.rir===''||['legacy','assistance'].includes(tipoCargaRegistro(r))||r.cyclePhase==='light')continue;
     const index=order.indexOf(r.exercicio),id=getSessionKey(r),key=seriesKey19(r),prev=offset(r.data,-1);
     if(!carbs.has(prev)&&Number.isFinite(data.get(prev)?.kcal))carbs.set(prev,totaisNutricao(getRegistrosNutricao(prev)).carbs);

     points.push({r,index,id,key,eff:+r.reps+Number(r.rir),sleep:data.get(r.data)?.sleep,carbs:carbs.get(prev),cardio:before?1:!startMs?null:0})
    }
   }
   for(const groupRows of group(points,p=>p.key).values()){
    const last=groupRows.at(-1);if(!within(last.r.data))continue;
    const label=[last.r.exercicio,last.r.machine17].filter(Boolean).join(' · ');
    const bySession=[...group(groupRows,p=>p.id).values()];
    for(const g of bySession){
     const first=g[0],tail=g.at(-1);
     if(within(first.r.data)&&g.length>=2&&first.r.carga===tail.r.carga&&tail.eff<=first.eff*.7&&first.eff-tail.eff>=3)line('Queda dentro da sessão',label+' · '+day(first.r.data)+' · '+first.r.reps+' → '+tail.r.reps+' reps, RIR '+first.r.rir+' → '+tail.r.rir+' com a mesma carga.')
    }
    const recent=bySession.slice(-4).map(g=>g[0]);
    if(recent.length===4&&recent.every(x=>x.r.templateId===last.r.templateId&&x.r.carga===last.r.carga&&x.r.numSerie===recent[0].r.numSerie)&&Math.max(...recent.map(x=>x.eff))<=recent[0].eff)
      line('Sem avanço em quatro sessões',label+' · mesma carga, sem aumento de repetições somadas ao RIR na primeira série de trabalho.');
    const groups=[...group(groupRows,p=>JSON.stringify([p.r.carga,p.r.numSerie])).values()].filter(g=>g.some(x=>within(x.r.data))).sort((a,b)=>b.length-a.length);
    const base=groups[0];if(!base||base.length<4)continue;
    const compare=(title,rows,category,min=2)=>{
     const sets=[...group(rows,category)].filter(([k,g])=>k!=null&&new Set(g.map(x=>x.id)).size>=min).map(([k,g])=>({k,n:g.length,v:avg(g.map(x=>x.eff))})).sort((a,b)=>b.v-a.v);
     if(sets.length<2)return;
     line(title,label+' · S'+base[0].r.numSerie+' · '+base[0].r.carga+' '+unit19(base[0].r)+' · '+sets.slice(0,4).map(x=>x.k+' '+fmt(x.v)+' ('+x.n+'×)').join(' · '))
    };
    compare('Mesma carga em fichas diferentes',base,x=>x.r.templateNome||null);
    const same=[...group(base,x=>x.r.templateId)].filter(([,g])=>g.some(x=>within(x.r.data))).sort((a,b)=>b[1].length-a[1].length)[0][1];
    compare('Posição no treino',same,x=>x.index<2?'Início':'A partir do 3º');
    compare('Intervalos por desempenho',same,x=>x.r.restBeforeSec>0?Math.floor(x.r.restBeforeSec/30)*30+'–'+(Math.floor(x.r.restBeforeSec/30)*30+29)+' s':null);
    compare('Cardio nas duas horas anteriores',same,x=>x.cardio==null?null:x.cardio?'Com cardio':'Sem cardio registrado',3);
    for(const k of ['sleep','carbs']){
     const rows=same.filter(x=>Number.isFinite(x[k])),mid=avg(rows.map(x=>x[k]));if(rows.length<6)continue;
     const pivot=fmt(mid)+(k==='sleep'?' h':' g');
     compare(k==='sleep'?'Sono e rendimento':'Carboidratos do dia anterior',rows,x=>x[k]>=mid?'A partir de '+pivot:'Abaixo de '+pivot,3)
    }
   }
   for(const p of pairList.filter(p=>p.trade&&(p.r.reps<=p.a.reps*.75||p.a.rir-p.r.rir>=2)).slice(-12))
    line('Aumento de carga a revisar',p.r.exercicio+' · '+day(p.r.data)+' · '+p.a.carga+' → '+p.r.carga+' '+unit19(p.r)+' · '+p.a.reps+' → '+p.r.reps+' reps · RIR '+p.a.rir+' → '+p.r.rir);
   if(weights.length>=6&&pairList.length>=3){
    const change=avg(weights.slice(-3).map(d=>d.kg))-avg(weights.slice(0,3).map(d=>d.kg));
    line('Peso e desempenho','Variação entre as três primeiras e últimas pesagens · '+fmt(change,2)+' kg · '+trend197(pairList));
    if(change<0){
     const early=weights.slice(0,3),late=weights.slice(-3);
     const lossDays=(avg(late.map(x=>Date.parse(x.date)))-avg(early.map(x=>Date.parse(x.date))))/864e5;
     const coverage=stats.length/Number(end.slice(-2));
     const reliable=coverage>=.85&&lossDays>=14&&weights.length>=8;
     if(reliable)line('Balanço energético estimado','Perda média entre pesagens compatível com déficit de cerca de '+fmt(-change*7700/lossDays,0)+' kcal/dia. A variação de água pode alterar a estimativa.');
     const muscle=new Map();
     for(const p of pairList)for(const m of (p.r.muscleSnapshot||getPerfilExercicio(p.r.exercicio)).primary||[]){
      if(!muscle.has(m))muscle.set(m,[]);muscle.get(m).push(p)
     }
     for(const [m,list] of muscle)if(list.length>=3)line(reliable?'Músculos em possível déficit':'Músculos durante a perda de peso',m+' · '+trend197(list))
    }
   }
   if(panels.size)note('Comparações por exercício · média de reps + RIR com a mesma carga e número de série. Inclui até 90 dias anteriores como referência. Associações não provam causa nem confirmam déficit calórico.',out);
   link('Detalhar um exercício',coach19,out)
  }
  if(!panels.size)note('Os detalhes aparecem quando houver registros suficientes para comparar.',out)
 }
 month.onchange=draw;draw()
}
window.prediction202=(date,target,kg)=>{
 if(!(target>date&&kg>0))return;
 const list=read().predictions202||[];
 if(list.some(r=>r.date===date&&r.target===target))return;
 save({predictions202:[...list,{date,target,kg}].slice(-100)})
};
function query201(q){
 const range=q.match(/([0-9]{1,3}) (dias?|semanas?)/),month=q.includes('mes'),week=q.includes('semana');
 if(!range&&!week&&!month)return [];
 const end=now(),n=range?Number(range[1])*(range[2].startsWith('semana')?7:1):month?30:7;
 if(n<1||n>365)return [];
 const data=periodData(),answers=[];
 const keys=[['kg',/peso|pesava/],['kcal',/caloria|kcal|comi/],['protein',/proteina/],['steps',/passos/],['cardio',/cardio/],['sets',/series/],['sleep',/sono|dormi/],['rir',/rir/],['hrv',/hrv/],['rhr',/repouso/]];
 for(const [key,re] of keys){
  if(!re.test(q))continue;
  const period=d=>{const values=dates(d,n).map(day=>data.get(day)?.[key]).filter(Number.isFinite);
   if(!values.length)return 'sem dados';
   const total=/total|soma/.test(q)&&!['kg','sleep','rir','hrv','rhr'].includes(key);
   return (total?'soma ':'média ')+fmt(total?sum(values):avg(values))+' ('+values.length+'/'+n+' dias)'};
  answers.push((metrics[key]||'Proteína (g)')+(['kcal','protein'].includes(key)?' · dias completos':'')+' · '+period(end)+' · anteriores '+period(offset(end,-n)))
 }
 return answers
}
function closeMacros20(){
 page('Completar metas de hoje');
 const goals=getMetasNutricao(now()),eaten=totaisNutricao(getRegistrosNutricao(now()));
 if(!goals)return note('Defina suas metas diárias primeiro.');
 const left=nutrients.map(k=>goals[k]>0?Math.max(0,goals[k]-eaten[k]):0);
 note('Restante · '+macros(left));
 if(!left.some(Boolean)||goals.kcal&&left[0]===0)return note('Meta alcançada. Nenhuma sugestão automática.');
 const catalog=catalogoTextoRefeicao(),byId=new Map(catalog.map(f=>[f.id,f]));
 const freq=[...group(getRegistrosNutricao().filter(x=>x.date>=offset(now(),-89)&&x.date<=now()&&x.grams>0&&byId.has(x.foodId)),r=>r.foodId)].sort((a,b)=>b[1].length-a[1].length);
 const pool=freq.slice(0,18).map(([id,a])=>({f:byId.get(id),limit:Math.min(450,2*a.map(x=>x.grams).sort((a,b)=>a-b)[Math.floor(a.length/2)])}));
 if(pool.length<2){note('Registre dois alimentos distintos para gerar combinações habituais.');link('Escolher ingredientes',compose19);return}
 const combos=[],floor=[80,8,8,4],enabled=nutrients.map(k=>goals[k]>0);
 const scale=left.map((n,i)=>Math.max(n,floor[i])),goal=left.map((v,i)=>v/scale[i]);
 const choices=pool.map(r=>({...r,v:vector(r.f,1).map((v,i)=>enabled[i]?v/scale[i]:0)}));
 function fit(rows){
  const grams=rows.map(()=>0),delta=goal.slice();
  for(let pass=0;pass<22;pass++){
   let change=0;
   for(let i=0;i<rows.length;i++){
    const {v,limit}=rows[i];let top=0,bottom=0;
    for(let k=0;k<4;k++){top+=v[k]*delta[k];bottom+=v[k]*v[k]}
    if(!bottom)continue;
    const dx=Math.min(limit,Math.max(0,grams[i]+top/bottom))-grams[i];
    grams[i]+=dx;change+=Math.abs(dx);for(let k=0;k<4;k++)delta[k]-=dx*v[k]
   }
   if(change<.05)break
  }
  const list=rows.map(({f},j)=>({name:f.name,f,grams:Math.floor(grams[j])})).filter(r=>r.grams>0);
  if(!list.length)return;
  const total=nutrients.map((_,j)=>sum(list.map(r=>vector(r.f,r.grams)[j])));
  const score=sum(left.map((n,j)=>enabled[j]?((total[j]-n)/scale[j])**2*(total[j]>n?1.3:1):0));
  if(Number.isFinite(score))combos.push({list,total,score})
 }
 for(let i=0;i<choices.length;i++)for(let j=i+1;j<choices.length;j++){
  fit([choices[i],choices[j]]);
  for(let k=j+1;k<choices.length;k++)fit([choices[i],choices[j],choices[k]])
 }
 const seen=new Set();
 for(const c of combos.sort((a,b)=>a.score-b.score)){
  const key=c.list.map(x=>x.f.id).sort().join('|');if(seen.has(key))continue;
  seen.add(key);section('Opção '+seen.size);note(c.list.map(r=>fmt(r.grams)+' g · '+r.name).join('\n'));note(macros(c.total));
  note('Saldo estimado · '+left.map((n,i)=>enabled[i]?fmt(n-c.total[i])+' '+units[i]:null).filter(Boolean).join(' · ')+'. Negativo indica excedente.');
  note('Diferença para o saldo · '+macros(c.total.map((v,j)=>v-left[j])));
  body.append(btn('Revisar antes de registrar',()=>sendFood(c.list)));if(seen.size===3)break
 }
 note('Estimativas com porções habituais dos últimos 90 dias. Confira as diferenças, inclusive quando um macro já atingiu a meta.');
 link('Ajustar ingredientes e limites',compose19)
}
function scale20(){
 page('Balança e preparo');
 const mode=select('Cálculo',[['tare','Peso com recipiente'],['diff','Consumo pela diferença'],['yield','Rendimento cru e preparado']]),out=el('div');body.append(out);
 function draw(){
  out.replaceChildren();const yieldMode=mode.value==='yield',tare=mode.value==='tare',items=read().weights20||[];
  const pick=select(tare?'Recipiente':yieldMode?'Preparo':'Embalagem',[['','Novo'],...items.flatMap((x,i)=>x.mode===mode.value?[[i,x.name]]:[])],out);
  const a=field(tare?'Peso total (g)':yieldMode?'Peso cru (g)':'Antes (g)','number','',out);
  const b=field(tare?'Recipiente vazio (g)':yieldMode?'Peso preparado (g)':'Depois (g)','number','',out);
  const portion=yieldMode?field('Porção preparada (g)','number','',out):null;
  const result=el('h3');out.append(result);
  const calc=()=>{const grams=yieldMode?+a.value*portion.value/b.value:a.value-b.value;
   const ok=a.value&&b.value&&+b.value>=0&&grams>0&&Number.isFinite(grams)&&(!yieldMode||+portion.value<=+b.value);
   result.textContent=ok?fmt(grams,2)+(yieldMode?' g equivalentes antes do preparo':' g líquidos'):'Confira os pesos';
   return ok?grams:0};
  pick.onchange=()=>{const row=items[pick.value];if(row){b.value=row.b;if(yieldMode)a.value=row.a;calc()}};
  for(const n of [a,b,portion])if(n)n.oninput=calc;
  if(tare||yieldMode)out.append(btn('Guardar para reutilizar',()=>{
   if(!(b.valueAsNumber>=0)||yieldMode&&!(a.valueAsNumber>0&&b.valueAsNumber>0))return toast('Confira os pesos','warn');
   const name=prompt('Nome para reutilizar')?.trim();if(!name)return;
   if(save({weights20:[{name,mode:mode.value,a:a.value,b:b.value},...items.filter(x=>x.mode!==mode.value||x.name!==name)].slice(0,80)}))draw()
  }));
  if(yieldMode)note('Selecione abaixo o alimento cru. A equivalência supõe preparo homogêneo.',out);
  out.append(btn('Escolher alimento',()=>{
   const grams=calc();if(!grams)return;
   const pick=chooseFood('Alimento · '+fmt(grams)+' g',catalogoTextoRefeicao());
   body.append(btn('Revisar porção de '+fmt(grams)+' g',()=>{const f=pick();if(f)sendFood([{name:f.name,grams}])}))
  }))
 }
 mode.onchange=draw;draw()
}
function menu20(){
 page('Cardápio e compras');
 const start=field('Semana a partir de','date',now()),out=el('div');body.append(out);
 function draw(){
  if(!start.value)return;
  out.replaceChildren();const all=getPlanosAlimentares(),week=dates(offset(start.value,6),7),basket=new Map();
  for(const date of week){
   const list=all.filter(x=>x.date===date),items=list.flatMap(x=>x.items);
   const box=el('details','','plan19');out.append(box);box.append(el('summary',day(date)+' · '+list.length+' refeições · '+fmt(sum(items.map(x=>+x.kcal)),0)+' kcal'));
   if(items.length)note(macros(nutrients.map(k=>sum(items.map(x=>+x[k]||0)))),box);
   for(const plan of list){
    const pending=estadoConsumoPlano(plan)==='pending';
    if(pending)for(const f of plan.items){const key=f.foodId||f.name;const prev=basket.get(key)||{name:f.name,grams:0};prev.grams+=+f.grams;basket.set(key,prev)}
    const title=nomeRefeicaoNutricao(plan.mealType)+' · '+plan.time;
    note(title+'\n'+plan.items.map(f=>f.name+' '+fmt(f.grams)+' g').join(' · '),box);
    if(pending)box.append(btn('Editar ou substituir',go(()=>editarPlanoAlimentar(plan.id))));
    const to=field('Copiar para','date',offset(date,1),box);
    box.append(btn('Copiar '+title,()=>{
     if(!to.value||to.value===date)return toast('Selecione outra data.','warn');
     const fresh=getPlanosAlimentares();
     if(fresh.some(p=>p.date===to.value&&p.mealType===plan.mealType&&JSON.stringify(p.items)===JSON.stringify(plan.items)))return toast('Essa refeição já existe no dia.','info');
     const copy={id:gerarId('plan'),date:to.value,time:plan.time,mealType:plan.mealType,items:plan.items,status:'pending',createdAt:Date.now(),updatedAt:Date.now()};
     if(NWF.save(NWF.keys.plans,fresh.concat(copy))){toast('Planejamento copiado','success');draw()}
    }))
   }
   box.append(btn('Planejar refeição',go(()=>{_nutritionPlanningDate=date;abrirPlanejamentoAlimentar()})))
  }
  section('Compras · planos pendentes',out);
  note('Pesos como planejados. Receitas aparecem pelo nome, sem decompor ingredientes.',out);
  const key=start.value,checks=read().shopping20?.[key]||{};
  for(const [id,item] of basket){
   const c=field(item.name+' · '+fmt(item.grams)+' g','checkbox','',out);c.checked=checks[id]===item.grams;
   c.onchange=()=>{if(c.checked)checks[id]=item.grams;else delete checks[id];save({shopping20:{...read().shopping20,[key]:checks}})}
  }
 }
 start.onchange=draw;draw()
}
function sides20(){
 const r=_oneHandState?.row;if(!r)return toast('Selecione a próxima série','info');
 page('Série unilateral');
 const d=JSON.parse(r.dataset.sides20||'{}'),inputs=[];
 note('As duas execuções ficam detalhadas no histórico. O registro principal e o volume usam o lado selecionado, sem duplicar a série.');
 for(const side of ['Esquerdo','Direito']){
  section(side);inputs.push([field('Carga na unidade do exercício','number',d[side]?.load??r.querySelector('.ativo-carga').value),field('Repetições','number',d[side]?.reps??r.querySelector('.ativo-reps').value)])
 }
 const use=select('Usar na série principal',[['0','Esquerdo'],['1','Direito']]);
 body.append(btn('Aplicar na série',()=>{
  if(!r.isConnected||_oneHandState?.row!==r||r.querySelector('.serie-check.checked'))return toast('A série mudou','warn');
  const values=inputs.map(([a,b])=>({load:a.valueAsNumber,reps:b.valueAsNumber}));
  if(values.some(x=>!(x.load>=0&&x.reps>0&&Number.isInteger(x.reps))||capturarTipoCargaSerie(r).mode==='plates'&&!Number.isInteger(x.load)))return toast('Confira os valores dos dois lados.','warn');
  r.dataset.sides20=JSON.stringify({Esquerdo:values[0],Direito:values[1]});
  for(const [key,val] of [['carga',values[use.value].load],['reps',values[use.value].reps]]){
   const n=r.querySelector('.ativo-'+key);n.value=val;n.dispatchEvent(new Event('input',{bubbles:true}))
  }
  salvarRascunho();dialog.close()
 }))
}
function progress20(){
 page('Propostas por série');const changes=[];
 for(const card of document.querySelectorAll('#exerciciosAtivos .exercicio-card')){
  for(const row of card.querySelectorAll('.serie-row')){
   if(row.dataset.skipped==='1'||row.dataset.setStartedAt||row.dataset.editedweight||row.querySelector('.serie-check.checked'))continue;
   const input=row.querySelector('.ativo-carga'),offer=suggestion19({row,card});
   if(!offer||input.value&&+input.value!==offer.base)continue;
   const label=card.dataset.ex+' · '+offer.base+' → '+offer.value+' '+offer.unit;
   const check=field(label,'checkbox','');check.checked=true;note(offer.reason);changes.push({check,input,row,card,offer})
  }
 }
 if(!changes.length)return note('Nenhuma progressão disponível. São necessárias duas sessões no topo da faixa com RIR suficiente, no mesmo aparelho e tipo de carga. Séries iniciadas ou editadas são preservadas.');
 body.append(btn('Aplicar selecionadas',()=>{
  const list=changes.filter(c=>c.check.checked);
  if(!list.length||!confirm('Aplicar a '+list.length+' séries pendentes?'))return;
  for(const {row,input,card,offer} of list){
   if(!row.isConnected||row.dataset.setStartedAt||row.querySelector('.serie-check.checked')||suggestion19({row,card})?.value!==offer.value)continue;
   input.value=offer.value;row.dataset.editedweight='1';input.dispatchEvent(new Event('input',{bubbles:true}))
  }
  salvarRascunho();dialog.close()
 }))
}

function session20(){
 page('Mapa da sessão');
 const groups=ordered19(getHist()).reverse();if(!groups.length)return note('Conclua um treino primeiro.');
 const pick=select('Treino',groups.map((g,i)=>[i,day(g[0].data)+' · '+(g[0].templateNome||g[0].exercicio)])),out=el('div');body.append(out);
 const links=getHealthLinks();
 function draw(){
  out.replaceChildren();const rows=groups[pick.value].slice().sort((a,b)=>a.completedAt-b.completedAt),{startMs:start,endMs:end,durationSec}=boundsSessao(rows);
  const samples=normalizarAmostrasHealth(links[getSessionKey(rows[0])]).filter(s=>s.timeMs>=start&&s.timeMs<=end).sort((a,b)=>a.timeMs-b.timeMs);
  const exact=rows.filter(r=>r.setStartedAt>=start&&r.completedAt>r.setStartedAt&&r.completedAt<=end);
  const total=(end-start)/1000;
  const similar=groups.filter(g=>g!==groups[pick.value]&&g[0].templateId&&g[0].templateId===rows[0].templateId&&Math.abs(g.length-rows.length)<=2&&getSessionTimestamp(g)<getSessionTimestamp(rows)).slice(0,8).map(g=>boundsSessao(g).durationSec).filter(t=>t>0);
  if(similar.length)note('Duração habitual desta ficha · '+formatarDuracaoTreino(avg(similar))+' em '+similar.length+' treinos semelhantes.',out);
  if(!start||!(end>start))return note('Sem horários suficientes para reconstruir esta sessão.',out);
  section('Tempo total · '+formatarDuracaoTreino(total),out);
  const pause=Math.min(total,+rows[0].pause20||0),active=Math.min(total-pause,sum(exact.map(r=>(r.completedAt-r.setStartedAt)/1000)));
  const gaps=exact.slice(1).map((r,i)=>({rest:Math.max(0,(r.setStartedAt-exact[i].completedAt)/1000),same:r.exercicio===exact[i].exercicio}));
  const rest=Math.min(total-pause-active,sum(gaps.filter(g=>g.same).map(g=>g.rest))),other=Math.max(0,total-pause-active-rest);
  const bar=el('div','','split20');out.append(bar);
  for(const [name,v,color] of [['Execução',active,'#91baff'],['Entre séries',rest,'#5ce2b1'],['Trocas e tempo não classificado',other,'#f7bf83'],['Pausas',pause,'#b8a2ff']]){
   const part=el('i');part.style.cssText='width:'+100*v/total+'%;background:'+color;bar.append(part);
   const line=el('p',name+' · '+(name==='Pausas'&&rows[0].pause20==null?'sem registro':formatarDuracaoTreino(v)));line.style.borderLeft='4px solid '+color;line.style.paddingLeft='10px';out.append(line)
  }
  note('Estimativa pelos horários de '+exact.length+'/'+rows.length+' séries. Intervalos entre exercícios incluem descanso. Pausas antigas podem aparecer nesses intervalos.',out);
  section('FC e séries',out);
  if(!samples.length)note('Sem FC sincronizada neste intervalo. As faixas azuis indicam as séries cronometradas.',out);
  const c=el('canvas');c.width=800;c.height=320;c.style.cssText='width:100%;background:#0c1626;border-radius:15px;touch-action:pan-y';c.setAttribute('aria-label','Frequência cardíaca ao longo do treino');out.append(c);
  const slider=field('Percorrer sessão','range','',out),info=el('p');slider.min=0;slider.max=Math.round(total);slider.value=0;out.append(info);
  const ctx=c.getContext('2d'),x=t=>(t-start)*800/(end-start),peak=Math.max(150,...samples.map(s=>s.bpm));
  function move(){
   const t=start+1000*slider.value,at=exact.find(r=>r.setStartedAt<=t&&r.completedAt>=t),s=amostraMaisProxima(samples,t,8000);
   ctx.clearRect(0,0,800,320);ctx.fillStyle='#234672';
   for(const r of exact)ctx.fillRect(x(r.setStartedAt),0,x(r.completedAt)-x(r.setStartedAt),320);
   ctx.strokeStyle='#5aded1';ctx.lineWidth=4;ctx.beginPath();
   samples.forEach((v,i)=>ctx[i&&v.timeMs-samples[i-1].timeMs<30000?'lineTo':'moveTo'](x(v.timeMs),300-v.bpm*270/peak));ctx.stroke();
   ctx.fillStyle='#fff';ctx.fillRect(x(t)-2,0,4,320);
   info.textContent=formatarDuracaoTreino(+slider.value)+' · '+(s?s.bpm+' bpm':'sem FC próxima')+'\n'+(at?at.exercicio+' · série '+at.numSerie+' · '+textoCargaRegistro(at)+' × '+at.reps+' · RIR '+(at.rir??'—'):'Fora de série cronometrada')
  }
  c.onpointerdown=e=>{slider.value=(e.clientX-c.getBoundingClientRect().left)/c.clientWidth*total;move()};slider.oninput=move;move();
  for(const r of exact)out.append(btn(r.exercicio+' · S'+r.numSerie,()=>{slider.value=(r.setStartedAt-start)/1000+.5;move();c.scrollIntoView({block:'center'})}))
 }
 pick.onchange=draw;draw()
}
function stimulus20(){
 page('Séries e intervalo muscular');
 const last=new Map(),stats=new Map(),pairs=pairs197(),bySession=group(pairs.filter(p=>p.comparable),p=>getSessionKey(p.r));
 for(const g of ordered19(getHist().filter(r=>r.data>=offset(now(),-89)))){
  const muscles=new Set(),ts=getSessionTimestamp(g);
  for(const r of g)for(const m of (r.muscleSnapshot||getPerfilExercicio(r.exercicio)).primary||[]){
   if(!stats.has(m))stats.set(m,{types:{},rir:[0,0,0,0],bands:[[],[],[]]});
   const v=stats.get(m),type=normalizarSetType(r.setType);v.types[type]=(v.types[type]||0)+1;
   if(!work19(r))continue;
   v.rir[r.rir==null||r.rir===''?3:r.rir<=1?0:r.rir<=3?1:2]++;muscles.add(m);
   if(last.has(m)&&ts>last.get(m)){
    const hours=(ts-last.get(m))/36e5,pair=bySession.get(getSessionKey(r))?.find(p=>p.r===r);
    if(pair)v.bands[hours<=60?0:hours<=84?1:2].push(pair.sign)
   }
  }
  for(const m of muscles)last.set(m,ts)
 }
 note('90 dias · músculos principais. RIR descreve esforço, sem garantir estímulo. O intervalo usa o fim de cada treino.');
 if(!stats.size)note('Sem séries com grupamento definido.');
 for(const [m,v] of stats){
  section(m);note(Object.entries(v.types).map(([k,n])=>({workset:'Trabalho',warmup:'Aquecimento',feeder:'Feeder'}[k]||k)+' '+n).join(' · '));
  note(['RIR 0–1','RIR 2–3','RIR 4+','Sem RIR'].map((k,i)=>k+' · '+v.rir[i]).join('  /  '));
  v.bands.forEach((b,i)=>{if(b.length)note(['Até 60 h','60–84 h','Mais de 84 h'][i]+' · '+b.filter(s=>s>0).length+' melhorias em '+b.length+' pares de séries')})
 }
}
function bilateral20(){
 page('Histórico unilateral');
 const rows=getHist().filter(r=>r.sides20);if(!rows.length)return note('No treino, abra Opções → Série unilateral antes de concluir.');
 const groups=[...group(rows.filter(r=>r.sides20.Esquerdo&&r.sides20.Direito),r=>JSON.stringify([r.exercicio,r.machine17||'',tipoCargaRegistro(r),r.setType||'workset',r.numSerie]))];
 if(!groups.length)return;
 const pick=select('Exercício e série',groups.map(([k,a],i)=>[i,[a[0].exercicio,a[0].machine17,unit19(a[0]),a[0].setType,'S'+a[0].numSerie].filter(Boolean).join(' · ')]));
 const metric=select('Comparar',[['reps','Repetições'],['load','Carga']]),out=el('div');body.append(out);
 function draw(){
  out.replaceChildren();const list=groups[pick.value][1].slice().sort((a,b)=>b.data.localeCompare(a.data)||b.completedAt-a.completedAt).slice(0,30);
  const max=Math.max(1,...list.flatMap(r=>Object.values(r.sides20).map(v=>+v[metric.value])));
  const equal=list.filter(r=>{const {Esquerdo:l,Direito:d}=r.sides20;return metric.value==='reps'?l.load===d.load:l.reps===d.reps}).slice(0,5);
  const diff=equal.map(r=>r.sides20.Direito[metric.value]-r.sides20.Esquerdo[metric.value]);
  if(diff.length>=3&&[1,-1].some(sign=>diff.every(v=>v*sign>0)))note('Diferença persistente · lado '+(diff[0]>0?'direito':'esquerdo')+' acima nos últimos '+diff.length+' registros comparáveis.',out);
  for(const r of list){
   section(day(r.data),out);
   for(const [side,v] of Object.entries(r.sides20)){
    note(side+' · '+v.load+' × '+v.reps,out);
    const bar=el('div');bar.style.cssText='height:7px;border-radius:8px;background:'+(side==='Direito'?'#63c5a0':'#849ee7')+';width:'+100*v[metric.value]/max+'%';out.append(bar)
   }
   const {Esquerdo:l,Direito:d}=r.sides20;
   if(l.load===d.load)note('Diferença · '+Math.abs(l.reps-d.reps)+' reps',out)
  }
 }
 pick.onchange=metric.onchange=draw;draw()
}
function customDates20(){
 page('Comparar intervalos');
 const a=field('Início A','date',offset(now(),-13)),b=field('Fim A','date',offset(now(),-7)),c=field('Início B','date',offset(now(),-6)),d=field('Fim B','date',now()),out=el('div');
 const data=periodData();
 function draw(){
  out.replaceChildren();if([a,b,c,d].some(n=>!n.value)||a.value>b.value||c.value>d.value)return note('Confira as datas.',out);
  const groups=[[a,b],[c,d]].map(([start,end])=>[...data.values()].filter(r=>r.date>=start.value&&r.date<=end.value));
  for(const [k,title] of Object.entries({...metrics,protein:'Proteína (g)'})){
   const [x,y]=groups.map(g=>values(g,k)),total=['sets','cardio'].includes(k);
   if(!x.length&&!y.length)continue;
   const fn=arr=>arr.length?(total?sum(arr):avg(arr)):null;
   section(title+(total?' · total':' · média'),out);note(fmt(fn(x))+' → '+fmt(fn(y))+' · '+x.length+' / '+y.length+' dias registrados'+(x.length&&y.length?' · diferença '+fmt(fn(y)-fn(x)):''),out)
  }
  if(!out.childElementCount)note('Sem registros nos intervalos.',out)
 }
 body.append(btn('Comparar datas',draw),out);draw()
}

const health20=()=>JSON.parse(localStorage.getItem('healthRecoveryCacheV12')||'{}')?.daily||[];
function cut20(){
 page('Fase e desempenho');
 const data=periodData(),hist=getHist(),pairs=pairs197(),phases=read().phases19||[];
 const pick=select('Período',[['','Últimos 28 dias'],...phases.map((x,i)=>[i,x.name])]),goal=field('Peso desejado em kg','number',read().goal20||''),out=el('div');
 body.append(btn('Atualizar meta e referências',()=>{if(save({goal20:goal.value}))draw()}),out);link('Editar fases',phases19);
 function draw(){
  out.replaceChildren();const phase=phases[pick.value],start=phase?.start||offset(now(),-27),end=phase&&phase.end<now()?phase.end:now(),within=d=>d>=start&&d<=end;
  const rows=[...data.values()].filter(r=>within(r.date)).sort((a,b)=>a.date.localeCompare(b.date)),w=rows.filter(r=>r.kg>0);
  section(day(start)+' a '+day(end),out);
  if(w.length>=2){
   const a=w[0],b=w.at(-1),days=(Date.parse(b.date)-Date.parse(a.date))/86400000,speed=(b.kg-a.kg)/days;
   note(fmt(a.kg)+' → '+fmt(b.kg)+' kg · '+fmt(b.kg-a.kg,2)+' kg em '+days+' dias',out);
   if(days>=14&&w.length>=5){
    const remaining=(+goal.value-b.kg)/speed;
    note(fmt(speed*7,2)+' kg/semana entre as pesagens'+(goal.value>0&&remaining>0&&remaining<730?' · meta estimada em '+day(offset(b.date,Math.ceil(remaining))):''),out)
   }else note('Para estimar o ritmo, registre cinco pesagens ao longo de pelo menos 14 dias.',out)
  }else note('São necessárias duas pesagens.',out);
  note('Média · '+fmt(avg(values(rows,'kcal')),0)+' kcal em dias completos · '+fmt(avg(values(rows,'steps')),0)+' passos/dia · '+(values(rows,'cardio').length?fmt(sum(values(rows,'cardio')),0)+' min de cardio':'sem cardio registrado'),out);
  const refs=new Set(read().refs20||[]),box=el('details','','plan19');box.append(el('summary','Escolher exercícios de referência'));out.append(box);
  const summary=el('div');out.append(summary);
  function refresh(){
   summary.replaceChildren();const list=pairs.filter(p=>within(p.r.data)&&within(p.a.data)&&(!refs.size||refs.has(p.r.exercicio)));
   note(trend197(list),summary);
   for(const name of refs)note(name+' · '+trend197(list.filter(p=>p.r.exercicio===name)),summary);
   note('Sem seleção, entram todos os exercícios. Rendimento não mede composição corporal.',summary)
  }
  for(const name of [...new Set(hist.map(r=>r.exercicio))].sort()){
   const c=field(name,'checkbox','',box);c.checked=refs.has(name);
   c.onchange=()=>{if(c.checked)refs.add(name);else refs.delete(name);save({refs20:[...refs]});refresh()}
  }
  refresh()
 }
 pick.onchange=draw;draw()
}
function composition20(){
 page('Composição corporal');
 const data=health20().filter(r=>r.fatPct!=null||r.leanKg!=null||r.waterKg!=null).sort((a,b)=>b.date.localeCompare(a.date)),weights=getPesosParaTendencia();
 if(!data.length)note('Aguardando medições do Health Connect. Confira as permissões e a sincronização do Samsung Health.');
 if(isNativeAndroid())body.append(btn('Atualizar Health Connect',async()=>{
  try{const r=await TreinoNativeBridge.getRecoverySnapshot({days:90});if(!r?.daily?.length)return toast('Sem dados novos','info');localStorage.setItem('healthRecoveryCacheV12',JSON.stringify(r));composition20()}catch{toast('Confira o acesso ao Health Connect','warn')}
 }));
 note('Última leitura de cada indicador no dia. Massa de gordura calculada apenas com peso e percentual na mesma data. Fontes podem variar.');
 for(const r of data)if(r.fatPct!=null&&weights[r.date]?.kg)r.fatKg=r.fatPct*weights[r.date].kg/100;
 for(const [key,name,unit] of [['fatPct','Gordura','%'],['fatKg','Gordura estimada',' kg'],['leanKg','Massa magra',' kg'],['waterKg','Água corporal',' kg']]){
  const list=data.filter(r=>Number.isFinite(r[key])).slice(0,30).reverse();
  if(!list.length)continue;
  section(name+' · '+fmt(list.at(-1)[key])+unit);
  const bars=el('div','','meter20'),max=Math.max(1,...list.map(r=>r[key])),value=el('p');
  body.append(bars,value);
  for(const r of list){
   const label=day(r.date)+' · '+fmt(r[key])+unit+' · '+(r.origin||'Health Connect');
   const bar=el('button');bar.setAttribute('aria-label',label);bar.style.height=100*r[key]/max+'%';bar.onclick=()=>value.textContent=label;bars.append(bar)
  }
  bars.lastElementChild.click()
 }
}
function sleep20(){
 page('Regularidade do sono');
 const data=health20().filter(r=>r.sleepStart&&r.sleepEnd&&r.date>=offset(now(),-41)),pairs=pairs197().filter(p=>p.comparable);
 if(!data.length)return note('Atualize os dados de recuperação para trazer os horários das noites registradas.');
 const minute=ts=>{const d=new Date(ts);return d.getHours()*60+d.getMinutes()},clock=t=>new Date(t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
 for(const [key,label] of [['sleepStart','Início'],['sleepEnd','Fim']]){
  const times=data.map(r=>(minute(r[key])+(key==='sleepStart'?720:0))%1440),mean=avg(times),spread=Math.sqrt(avg(times.map(t=>(t-mean)**2)));
  section(label+' · variação de '+fmt(spread,0)+' min');
  note('Desvio padrão em '+times.length+' noites. Horários locais.');
  for(const late of [false,true]){
   const dates=new Set(data.filter((r,i)=>(times[i]>mean)===late).map(r=>r.date));
   note((late?'Após a média':'Até a média')+' · '+trend197(pairs.filter(p=>dates.has(p.r.data))))
  }
 }
 for(const r of data.slice(-14).reverse())note(day(r.date)+' · '+clock(r.sleepStart)+' → '+clock(r.sleepEnd))
}
async function calendarBody20(){
 page('Calendário corporal');
 let photos=[];try{const db=await openPhotos();photos=await photoRead(db.transaction('photoIndex').objectStore('photoIndex').index('album').getAll('Evolução'));db.close()}catch{}
 if(title.textContent!=='Calendário corporal')return;
 const month=field('Mês','month',now().slice(0,7)),out=el('div'),info=el('div'),weights=getPesosParaTendencia(),marks=read().milestones||[];
 note('P peso · F foto · M medida');body.append(out,info);out.className='calendar20';
 function draw(){
  out.replaceChildren();info.replaceChildren();if(!month.value)return;
  const first=month.value+'-01',skip=(new Date(first+'T12:00:00').getDay()+6)%7;
  for(const d of 'STQQSSD')out.append(el('small',d));
  for(let i=0;i<skip;i++)out.append(el('span'));
  for(let n=0;n<31;n++){
   const date=offset(first,n);if(!date.startsWith(month.value))break;
   const pics=photos.filter(r=>r.date===date),measure=marks.filter(m=>m.date===date&&!['Marco','Desconforto','Dieta'].includes(m.kind)),kg=weights[date]?.kg;
   const b=el('button',String(n+1)),tags=[kg?'P':'',pics.length?'F':'',measure.length?'M':''].join('');
   b.append(el('small',tags));b.disabled=!tags;out.append(b);
   b.onclick=()=>{info.replaceChildren();section(day(date),info);if(kg)note(fmt(kg)+' kg',info);for(const m of measure)note(m.kind+' · '+m.text,info);if(pics.length){note(pics.map(p=>p.pose).join(' · '),info);link('Abrir fotos',()=>window.features18.photos(),info)}}
  }
 }
 month.onchange=draw;draw()
}
function sessionsByTime20(){
 page('Duração prevista');
 const history=ordered19(getHist());
 for(const t of getTreinosSalvos()){
  const matches=history.filter(g=>g[0].templateId===t.id&&boundsSessao(g).durationSec>0).slice(-8);
  section(t.nome);
  const times=matches.map(g=>boundsSessao(g).durationSec).sort((a,b)=>a-b);
  if(!times.length){note('Sem sessões cronometradas.');continue}
  note('Mediana · '+formatarDuracaoTreino(avg([times[Math.floor((times.length-1)/2)],times[Math.floor(times.length/2)]]))+' · '+times.length+' treinos, incluindo intervalos e trocas.')
 }
 link('Ver sessões e frequência cardíaca',session20)
}

function speed20(){
 page('Desempenho do aplicativo');
 note('Abertura · '+(window.start20||'—')+' ms');
 note('Tarefas acima de 50 ms nesta abertura · '+(window.lag20?.count??'indisponível'));
 if(window.lag20)note('Maior duração · '+lag20.max+' ms');
 note('Medição local. Nenhum dado pessoal é coletado.');
 for(const [name,m] of Object.entries(window.perTab201||{}).sort((a,b)=>b[1].max-a[1].max)){
  section(name);note('Última transição · '+(m.last||'—')+' ms · '+m.count+' tarefas longas · maior tarefa '+m.max+' ms')
 }
 if(window.lag20)body.append(btn('Zerar medição',()=>{window.perTab201={};lag20.count=lag20.max=0;speed20()}))
}
function quality19(){
 page('Cobertura dos registros');link('Diagnóstico de sincronização',diagnostic197);
 const days=periodData(),links=getHealthLinks(),hist=getHist();
 for(const n of [7,28]){
  section(n+' dias até hoje');
  const dates19=dates(now(),n),rows=dates19.map(d=>days.get(d));
  for(const k of ['kg','steps','sleep','kcal','hrv','rhr']){
   const last=rows.filter(r=>Number.isFinite(r?.[k]));
   note((k==='kcal'?'Alimentação completa':metrics[k])+' · '+(last.length?last.length+'/'+n+' dias · último em '+day(last.at(-1).date):'sem registros'))
  }
  const sessions=Object.keys(agruparSessoes(hist.filter(r=>dates19.includes(r.data))));
  note(sessions.length?'FC disponível em '+sessions.filter(k=>normalizarAmostrasHealth(links[k]).length).length+' de '+sessions.length+' treinos':'Sem treinos no período')
 }
 note('Treinos aguardando sincronização · '+Object.keys(getHealthPending()).length);
 link('Conferir inconsistências',integrity19)
}
function integrity19(){
 page('Conferir inconsistências');
 note('Revisão local. Nada é apagado ou alterado. Um nome repetido pode representar preparos ou marcas diferentes.');
 const hist=getHist(),food=getRegistrosNutricao(),items=getItensCatalogoPessoalNutricao(),ids=new Set(items.map(x=>x.id));
 function check(title,rows,f){
  section(title+' · '+rows.length);
  for(const x of rows.slice(0,8))note(f(x),body);
  if(rows.length>8)note('Mostrando os primeiros oito casos.')
 }
 for(const [label,list] of [['séries',hist],['alimentos registrados',food]])check('IDs repetidos em '+label,[...group(list.filter(x=>x.id),x=>x.id).values()].filter(a=>a.length>1),a=>a.length+' × '+(a[0].name||a[0].exercicio));
 check('Séries para revisar',hist.filter(x=>+x.reps<=0||+x.carga<0||x.completedAt>0&&x.setStartedAt>x.completedAt),x=>day(x.data)+' · '+x.exercicio);
 check('Itens fora do catálogo, histórico preservado',food.filter(x=>x.foodId&&!ids.has(x.foodId)),x=>day(x.date)+' · '+x.name);
 check('Dados nutricionais ausentes ou inválidos',items.filter(x=>nutrients.some(k=>x[k+'100']==null||!Number.isFinite(+x[k+'100'])||x[k+'100']<0)),x=>x.name);
 for(const [label,list] of [['Alimentos',items.map(x=>x.name+' '+(x.brand||''))],['Exercícios',[...new Set(hist.map(x=>x.exercicio).filter(Boolean))]]])
 check(label+' com nomes semelhantes',[...group(list,x=>normalizarBuscaNutricao(x.trim())).values()].filter(a=>a.length>1),a=>a.join(' / '));
 if(typeof abrirConciliacaoAlimentos==='function')body.append(btn('Revisar alimentos',go(abrirConciliacaoAlimentos)));
 body.append(btn('Exportar backup',go(exportarBackup)))
}
const curtain=el('dialog','','private19');
curtain.append(el('strong','TreinoApp · Modo privado'),el('p','Dados ocultos neste aparelho. Toque para voltar a exibir o app e os widgets.'),btn('Mostrar dados',()=>privacy19(false)));
document.body.append(curtain);curtain.oncancel=e=>e.preventDefault();
let updating19=false;
async function privacy19(hidden=true){
 if(updating19)return;
 updating19=true;
 try{
  if(hidden){
   localStorage.setItem('mask19','1');
   if(!curtain.open)curtain.showModal()
  }else{localStorage.removeItem('mask19');curtain.close()}
  if(isNativeAndroid())await window.Capacitor.Plugins.Device18.privacy19({hidden})
 }catch(e){toast('Não foi possível atualizar a privacidade dos widgets','warn')}
 finally{updating19=false}
}
window.hide19=()=>privacy19();
if(localStorage.getItem('mask19'))privacy19();
const oldBack19=window.back15;
window.back15=()=>curtain.open||oldBack19?.();
window.features18={tools205,queue205,beforeEnd205,sessionActions205,retro205,edit205,curve205,evolution205,timeline205,report202,query201,switch201,plates201,sides20,progress20,session20,sessionsByTime20,stimulus20,bilateral20,cut20,composition20,calendarBody20,closeMacros20,menu20,scale20,sleep20,customDates20,speed20,sunday197,diagnostic197,compareFood197,week197,weight197,quality19,integrity19,map19,phases19,variation19,coach19,swaps19,compare19,compose19,portions19,mealTargets,aliases19,daily,cycles,training,exercise,muscles,shortSession,cycles,nutrition,energy,log,photos:()=>photos(),recovery,cardio,routes,reports,controls,updates,audit,changes,body:()=>{
 page('Corpo');link('Mesmo peso e força relativa',evolution205);link('Linha do tempo corporal',timeline205);
 section('Peso e tendência');
 link('Peso e desempenho',weight197);link('Oscilações de peso',variation19);
 link('Gasto estimado',energy);link('Fases corporais',phases19);link('Projeção por fase',cut20);
 section('Medidas e fotos');
 link('Mapa de medidas',map19);link('Composição corporal',composition20);link('Medidas e marcos',log);
 link('Fotos de evolução',()=>photos());link('Calendário de fotos',calendarBody20)

}};
window.find18=[
 ['Mesmo peso e força relativa','manutenção muscular medidas kg cintura',evolution205],
 ['Linha do tempo corporal','gráfico peso treino dieta medidas',timeline205],
 ['Resumo mensal','relatório desempenho fadiga sono ordem estagnação projeções macros carboidratos',()=>report202()],
['Linha do tempo da sessão','session20',session20],
['Treinos que cabem no meu tempo','sessionsByTime20',sessionsByTime20],
['Estímulo por músculo','stimulus20',stimulus20],
['Histórico por lado','bilateral20',bilateral20],
['Projeção por fase','cut20',cut20],
['Composição corporal','composition20',composition20],
['Calendário de fotos','calendarBody20',calendarBody20],
['Completar macros','closeMacros20',closeMacros20],
['Cardápio e compras','menu20',menu20],
['Balança e rendimento','scale20',scale20],
['Regularidade do sono','sleep20',sleep20],
['Comparar datas livres','customDates20',customDates20],
['Desempenho do aplicativo','speed20',speed20],

 ['Comparar e trocar alimentos','porção equivalente macros',compareFood197],['Diagnóstico de sincronização','health connect dados backup',diagnostic197],
 ['Resumo semanal','relatório domingo',week197],['Peso e desempenho','projeção cutting estagnação cenário',weight197],
 ['Modo privado','ocultar dados widgets',window.hide19],['Organizar cartões','início tamanho',()=>window.organize19?.()],
 ['Desempenho por exercício','sono pausa estagnação frequência cardíaca',coach19],['Trocas frequentes','substituições',swaps19],
 ['Comparar fichas','treinos',compare19],['Mapa de medidas','corpo',map19],['Fases corporais','peso cutting bulking',phases19],
 ['Oscilações de peso','peso variação',variation19],['Cobertura dos registros','saúde sincronização',quality19],['Conferir inconsistências','dados auditoria duplicados',integrity19],
 ['Planejar ciclos','treino semana descanso volume fichas deload',cycles],
 ['Treino com tempo limitado','curto minutos',shortSession],['Aparelhos e regulagens','máquina exercício foto carga',exercise],
 ['Comparar percursos','cardio bicicleta caminhada corrida rota',routes],['Gasto estimado','peso metabolismo calorias',energy],
 ['Medidas e marcos','cintura corpo',log],['Fotos de evolução','corpo progresso',()=>photos()],
 ['Recuperação e desempenho','sono fadiga descanso',recovery],['Simular alimentação','macros dieta refeições',()=>simulate(false)],
 ['Converter cru e preparado','receita rendimento',()=>simulate(true)],['Atualizações','instalar apk github versão',updates],
 ['Edições e lixeira','desfazer recuperar excluídos',changes],['Comparar períodos','mês ano evolução',reports]
];

document.querySelector('.v-library').prepend(btn('Comparar alimentos',compareFoods));
const access=btn('Meu resumo',daily);
$('homeSlotShortcuts').after(access);
let feedback=false;
function apply(){
 const p=read();document.body.classList.toggle('noSwipe18',!!p.swipeOff);document.body.classList.toggle('reduced17',!!p.motion);feedback=!!p.feedback;access.hidden=!p.quick
}
apply();
document.addEventListener('click',e=>{
 if(!feedback||!navigator.vibrate)return;
 const target=e.target.closest('button');if(!target||target.disabled)return;
 if(target.id==='oneHandMainAction')navigator.vibrate(target.dataset.action==='complete'?[18,30,18]:12);
 else if(target.matches('#undo15,.btn-primary'))navigator.vibrate(10)
},true)
})();
