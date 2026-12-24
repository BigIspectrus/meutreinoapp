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
window.history17=(name,previous,next)=>{
 if(!previous||previous===next)return;
 try{
  const old=JSON.parse(previous),fresh=JSON.parse(next);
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
 note('Até 60 alterações recentes de fichas e alimentos durante 30 dias. Exclusões ficam na lixeira.');
 body.append(btn('Lixeira',go(abrirLixeira)),btn('Cópias locais',go(abrirSnapshots)));
 for(const item of [...(read().changes||[])].reverse()){
  const {row,name,time,after}=item;if(Date.now()-time>=2592e6)continue;
  body.append(btn(new Date(time).toLocaleString('pt-BR')+' · '+(row.nome||row.name)+(row.grams?' · '+row.grams+' g':''),async()=>{
   if(treinoAtivoTemplate||getRascunhoValido())return toast('Finalize o treino antes de restaurar.','info');
   if(!['treinosTemplates','nutritionEntriesV125'].includes(name))return;
   const current=localStorage.getItem(name),a=JSON.parse(current||'[]'),idx=a.findIndex(x=>x.id===row.id);
   if(idx<0||JSON.stringify(a[idx])!==JSON.stringify(after))return toast('O registro já mudou. Revise a versão mais recente.','info');
   if(!confirm('Restaurar a versão anterior deste registro?'))return;
   if(!await salvarSnapshotSeguro('antes_de_desfazer')||localStorage.getItem(name)!==current)return toast('Não foi possível restaurar com segurança.','error');
   a[idx]=row;if(name==='treinosTemplates')setTreinosSalvos(a);else salvarRegistrosNutricaoLocal(a);
   location.reload()
  }))
 }
}
async function audit(){
 page('Cópias e restauração');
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
   if(!await salvarSnapshotSeguro('antes_atualizacao'))throw Error('Não foi possível salvar a cópia de segurança.');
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
function nutrition(){
 page('Planejar alimentação');
 link('Refeição habitual do widget',()=>{
  page('Refeição habitual');
  note('No widget combinado, escolha Refeição habitual como botão principal. O atalho abre a prévia para revisão.');
  const txt=el('textarea');txt.value=read().usual||'';txt.maxLength=1200;txt.rows=5;txt.placeholder='Café da manhã - 40 g de aveia, 200 ml de leite';txt.style.width='100%';
  body.append(txt,btn('Guardar atalho',()=>{if(save({usual:txt.value.trim()}))back()}));
  if(txt.value)body.append(btn('Revisar para hoje',go(openUsual17)))
 });
 link('Simular o dia e calcular porções',()=>simulate(false));
 link('Rendimento de receitas e preparo',()=>simulate(true));
 link('Repetir itens de outra refeição',repeatFood);
 link('Comparar dois alimentos',compareFoods);
 link('Conferir a biblioteca',foodAudit);
 link('Salvo para digitação',()=>{
  page('Preferências por texto');const foods=catalogoTextoRefeicao();
  note('Suas escolhas manuais são priorizadas na próxima prévia. Toque para esquecer.');
  for(const [word,id] of read().choices||[]){
   const f=foods.find(x=>x.id===id);
   const b=btn(word+' → '+(f?.name||'Indisponível'),()=>{learn17(word,null);b.remove()});body.append(b)
  }
 });
 const entries=getRegistrosNutricao(),week=dates(now(),7),marks=getEstadoDiasNutricao();
 let balance=0,count=0;
 for(const d of week){const g=getMetasNutricao(d),rows=entries.filter(x=>x.date===d);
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
 const freq=group(entries.filter(r=>r.date<=now()&&r.date>=offset(now(),-29)),r=>r.name);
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
 const search=field(label,'search'),choice=select('Alimento',[]);
 function update(){
 const tokens=normalizarBuscaNutricao(search.value).split(' ');
 const list=foods.filter(f=>tokens.every(t=>normalizarBuscaNutricao(f.name+' '+(f.brand||'')).includes(t))).slice(0,70);
 choice.replaceChildren(...list.map(f=>new Option(f.name+(f.brand?' · '+f.brand:'')+' · '+fmt(+f.kcal100)+' kcal/100 g',f.id)));
 choice.dispatchEvent(new Event('change'))
 }
 search.oninput=update;update();return ()=>foods.find(f=>String(f.id)===choice.value)
}
const nutrients=['kcal','protein','carbs','fat'],units=['kcal','g de proteína','g de carboidratos','g de gordura'];
const macros=(a,m=1)=>a.map((x,i)=>fmt(x*m)+' '+units[i]).join(' · ');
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
 page('Comparar períodos');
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
function energy(){
 page('Peso e gasto estimado');
 const data=periodData(),end=offset(now(),-1);
 for(const n of [28,56,84]){
  const rows=dates(end,n).map(d=>data.get(d)),weights=rows.flatMap((r,i)=>r?.kg?[{i,w:r.kg}]:[]),food=values(rows,'kcal');
  section(n+' dias até ontem');note(weights.length+' pesagens · '+food.length+' dias de alimentação completos');
  if(weights.length<8||weights.at(-1).i-weights[0].i<n*.75||food.length<n*.85){note('Cobertura insuficiente para estimar.');continue}
  const x=avg(weights.map(r=>r.i)),y=avg(weights.map(r=>r.w)),ss=sum(weights.map(r=>(r.i-x)**2));
  const slope=sum(weights.map(r=>(r.i-x)*(r.w-y)))/ss,se=Math.sqrt(sum(weights.map(r=>(r.w-y-slope*(r.i-x))**2))/(weights.length-2)/ss);
  const estimate=avg(food)-7700*slope;
  note(fmt(slope*7,2)+' kg/semana · '+(Math.abs(slope)<=2*se?'tendência incerta ou estável':slope>0?'ganho':'perda'));
  if(estimate>0)note('Gasto estimado · '+fmt(estimate,0)+' kcal/dia');
  note('Em 30 dias, mantendo o ritmo · '+fmt(y+slope*(n+29-x))+' kg. Variação pelo erro da inclinação ± '+fmt(se*60,2)+' kg.')
 }
 note('Modelo exploratório. Média consumida menos a tendência diária de peso × 7.700 kcal/kg. Água, composição corporal e registros incompletos podem distorcer o resultado. A margem cobre apenas a inclinação. Nenhuma meta é ajustada.')
}
function recovery(){
 page('Recuperação e desempenho');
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
function training(){
 page('Planejar treino');
 link('Evolução por aparelho',exercise);
 link('Treino com tempo limitado',shortSession);
 link('Planejar ciclos',cycles);
 link('Intervalo entre estímulos',muscles);
 body.append(btn('Metas de séries por músculo',go(abrirMetasSeriesMusculares)));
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
function compareTemplates174(){
 page('Comparar fichas');
 const groups=group(Object.values(agruparSessoes(getHist())),a=>a[0]?.templateId||a[0]?.templateNome||'Avulso');
 if(!groups.size)note('Nenhum treino concluído.');
 for(const sessions of groups.values()){
  section(sessions.at(-1)[0]?.templateNome||'Avulso');
  const lengths=sessions.map(s=>boundsSessao(s).durationSec/60).filter(v=>v>0);
  note(sessions.length+' sessões · '+fmt(avg(lengths))+' min em média · '+fmt(avg(sessions.map(s=>s.length)))+' séries por sessão')
 }
}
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
async function photos(album='Evolução'){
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
  sort();draw();if(failed)root.prepend(el('p',failed+' foto(s) antigas preservadas, mas indisponíveis. Tente abrir novamente.'))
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
window.features18={daily,cycles,training,exercise,muscles,shortSession,cycles,nutrition,energy,log,photos:()=>photos(),recovery,cardio,routes,reports,controls,updates,audit,changes,body:()=>{
 page('Corpo');link('Gasto estimado',energy);link('Medidas e marcos',log);link('Fotos de evolução',()=>photos())
}};
window.find18=[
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
