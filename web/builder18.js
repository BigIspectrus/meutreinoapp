// Editor de fichas. Os mapas antigos continuam disponíveis para os demais módulos.
(()=>{
'use strict';
const node=(tag,text='',cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
const btn=(txt,fn,cls='')=>{const b=node('button',txt,cls);b.type='button';b.onclick=fn;return b};
const box=(...items)=>{const div=node('div','','bline');div.append(...items);return div};
const copy=v=>JSON.parse(JSON.stringify(v)), key=chaveExercicioSessao;
const dialog=node('dialog','','builder18'),header=node('header'),main=node('main'),foot=node('footer');
dialog.append(header,main,foot);document.body.append(dialog);
let d,undo,redo,homeScroll,storage,base,leave;
const normal=()=>({n:3,reps:'8-12',rest:getDescansoPadrao(),inc:2.5,rir:'',type:'workset'});
const rirText=v=>String(v)==='4'?'4+':v;
const label=t=>t==='workset'?'Trabalho':setTypeLabel(t);
const time=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
const desc=s=>[label(s.type),s.reps==='livre'?'Reps livres':s.reps+' reps',s.rir!==''?'RIR '+rirText(s.rir):'',time(s.rest)].filter(Boolean).join(' · ');
function item(name,c){
 return {name,inc:c.inc,mode:'',note:'',alternatives:[],sets:Array.from({length:c.n},()=>({type:c.type,reps:c.reps,rest:c.rest,rir:c.rir}))}
}
function unpack(t){
 const defaults={...normal(),n:t.series||3,...t.defaults18};
 const items=t.exercicios.map(name=>{
  const old=t.plan18?.[name],n=t.seriesMap?.[name]||defaults.n;
  const result=item(name,{...normal(),n,reps:t.repRangeMap?.[name]||'livre',rest:Number(t.restMap?.[name])||getDescansoPadrao(),inc:Number(t.incrementMap?.[name])||2.5});
  if(old?.sets?.length){
   Object.assign(result,copy(old),{name,sets:result.sets.map((s,i)=>copy(old.sets[i]||old.sets.at(-1)))})
  }
  return result
 });
 return {name:t.nome||'',icon:t.icone||'💪',defaults,items,transfers:[]}
}
function pack(t,state){
 const map=fn=>Object.fromEntries(state.items.map(x=>[x.name,fn(x)]));
 return {...t,nome:state.name.trim(),icone:state.icon,series:state.defaults.n,defaults18:state.defaults,
  exercicios:state.items.map(x=>x.name),plan18:map(x=>x),seriesMap:map(x=>x.sets.length),
  restMap:map(x=>x.sets[0].rest),incrementMap:map(x=>x.inc),repRangeMap:map(x=>(x.sets.find(s=>s.type==='workset')||x.sets[0]).reps)}
}
function stash(){
 try{localStorage.setItem(storage,JSON.stringify({base,d}))}catch{alert('Não foi possível guardar o rascunho. Confira o espaço disponível.')}
}
function change(fn){
 undo.push(copy(d));if(undo.length>35)undo.shift();redo=[];fn();stash()
}
function travel(from,to){if(from.length){to.push(copy(d));d=from.pop();stash();home()}}
function view(title,back=home){
 leave=back;header.replaceChildren(btn('‹',()=>leave()),node('strong',title));
 header.firstChild.setAttribute('aria-label','Voltar');
 main.replaceChildren();main.scrollTop=0;foot.replaceChildren()
}
function close(){
 if(localStorage.getItem(storage))toast('Rascunho guardado.','info');
 dialog.close()
}
dialog.oncancel=e=>{e.preventDefault();leave()};
const back=window.back15;window.back15=()=>{if(dialog.open){leave();return true}return back?.()};
window.abrirModalTreino=(id=null)=>{
 base=getTreinosSalvos().find(t=>String(t.id)===String(id))||null;
 storage='builder18:'+(base?.id??'new');let saved;
 try{saved=JSON.parse(localStorage.getItem(storage))}catch{}
 d=base?unpack(base):{name:'',icon:'💪',defaults:normal(),items:[],transfers:[]};
 if(saved?.d&&JSON.stringify(saved.base)===JSON.stringify(base)&&confirm('Retomar o rascunho desta ficha?'))d=saved.d;
 else localStorage.removeItem(storage);
 undo=[];redo=[];homeScroll=0;if(!dialog.open)dialog.showModal();home()
};
function field(parent,title,value,fn,opts){
 const l=node('label',title),n=node(opts?'select':'input');
 if(opts)for(const opt of opts){const [v,t]=Array.isArray(opt)?opt:[opt,opt];n.add(new Option(t,v))}
 n.value=value;n[opts?'onchange':'oninput']=()=>fn(n.value);l.append(n);parent.append(l);return n
}
function num(p,title,v,set,min=0,max=3600,step=1){
 const n=field(p,title,v,s=>{if(s&&n.validity.valid)set(+s)});
 Object.assign(n,{type:'number',min,max,step,required:true});n.inputMode=step===1?'numeric':'decimal';return n
}
function valid(){return [...main.querySelectorAll('input,select')].every(n=>n.reportValidity())}
const hint=(t,p=main)=>p.append(node('p',t));
function more(t,p=main){const m=node('details');m.append(node('summary',t));p.append(m);return m}
const primary=(t,fn)=>foot.append(btn(t,fn,'primary'));
function summary(x){
 const a=x.sets[0];
 return [x.block?.kind,x.sets.every(s=>s.reps===a.reps)&&a.reps!=='livre'?x.sets.length+' × '+a.reps:x.sets.length+' séries',x.sets.every(s=>s.rest===a.rest)?time(a.rest):'Pausas variadas',x.sets.every(s=>s.rir===a.rir&&s.type==='workset')?(a.rir!==''?'RIR '+rirText(a.rir):''):'Por série'].filter(Boolean).join(' · ')
}
function estimate(){
 const timings=new Map();
 for(const r of getHist()){
  const duration=(r.completedAt-r.setStartedAt)/1000;
  if(duration>=5&&duration<300){const a=timings.get(r.exercicio)||[];a.push(duration);timings.set(r.exercicio,a)}
 }
 let sec=0,count=0;
 for(const x of d.items){
  const samples=timings.get(x.name)?.slice(-15);
  const avg=samples?.length?samples.reduce((a,b)=>a+b,0)/samples.length:40;
  const peers=d.items.filter(y=>x.block&&y.block?.id===x.block.id);
  x.sets.forEach((s,i)=>{
   count++;sec+=avg;
   if(peers.length>1)sec+=peers.some(y=>d.items.indexOf(y)>d.items.indexOf(x)&&y.sets[i])?x.block.between:x.block.round;
   else sec+=s.rest
  });
  if(peers.length<2||peers.at(-1)===x)sec+=45
 }
 sec-=45+(d.items.at(-1)?.block?.round??d.items.at(-1)?.sets.at(-1).rest??0);
 return count+' séries · ~'+Math.max(1,Math.round(sec/60))+' min'
}
function home(){
 view(base?'Editar ficha':'Nova ficha',close);
 const prev=btn('↶',()=>travel(undo,redo)),next=btn('↷',()=>travel(redo,undo));
 prev.disabled=!undo.length;next.disabled=!redo.length;
 prev.setAttribute('aria-label','Desfazer');next.setAttribute('aria-label','Refazer');
 header.append(prev,next);
 const icon=btn(d.icon,()=>{icons.hidden=!icons.hidden}),icons=box();
 for(const i of ['💪','🏋️','🦵','🔥','⚡','🎯','🏃','🦾'])icons.append(btn(i,()=>{change(()=>d.icon=i);home()}));
 icons.hidden=true;
 const name=node('input');name.placeholder='Nome da ficha';name.setAttribute('aria-label','Nome da ficha');name.maxLength=80;name.value=d.name;
 let typing=false;name.oninput=()=>{if(!typing){change(()=>d.name=name.value);prev.disabled=false;next.disabled=true;typing=true}else{d.name=name.value;stash()}};
 const tools=btn('Opções',options);
 main.append(box(icon,name),icons,box(node('strong',d.items.length?d.items.length+' exercícios · '+estimate():'Exercícios'),tools));
 if(!d.items.length){hint('Escolha os exercícios na ordem do treino.');main.append(btn('Definir padrão de séries',()=>config(-1)))}
 if(d.items.length>1)main.append(box(btn('Reordenar',order),btn('Selecionar',batch)));
 d.items.forEach((x,i)=>{
  const b=btn('',()=>{homeScroll=main.scrollTop;config(i)},'exercise');
  b.append(node('strong',(i+1)+'. '+x.name),node('small',summary(x)));
  const menu=btn('⋮',()=>{homeScroll=main.scrollTop;actions(i)});menu.setAttribute('aria-label','Ações de '+x.name);
  main.append(box(b,menu))
 });
 if(d.transfers.length)main.append(btn(d.transfers.length+' transferências pendentes · revisar',()=>{
  view('Transferências pendentes');
  d.transfers.forEach(({id,x,from},j)=>{
   hint(x.name+' → '+(getTreinosSalvos().find(t=>t.id===id)?.nome||'Ficha indisponível'));
   main.append(btn('Cancelar transferência',()=>{
    change(()=>{d.transfers.splice(j,1);if(from!=null&&!d.items.some(y=>y.name===x.name))d.items.splice(from,0,x)});home()
   }))
  })
 }));
 foot.append(btn('+ Exercícios',()=>picker()));primary('Salvar ficha',save);main.scrollTop=homeScroll
}
function options(){
 view('Opções da ficha');
 main.append(btn('Padrões para novos exercícios',()=>config(-1)),btn('Analisar ficha e semana',analysis),btn('Prévia do treino',preview));
 if(base)main.append(btn('Salvar como nova ficha',()=>{if(confirm('Criar uma cópia com as alterações atuais?'))save(true)}));
 if(d.items.length>1)main.append(btn('Editar em lote ou agrupar',batch));
 main.append(btn('Descartar rascunho',()=>{if(confirm('Descartar as alterações?')){localStorage.removeItem(storage);dialog.close()}}))
}
function save(asNew=false){
 if(!d.name.trim()||!d.items.length)return alert('Informe o nome e inclua pelo menos um exercício.');
 const list=getTreinosSalvos(),idx=list.findIndex(t=>t.id===base?.id);
 if(base&&JSON.stringify(list[idx])!==JSON.stringify(base))return alert('A ficha mudou. Volte e salve uma cópia.');
 if(base&&asNew!==true&&String(getRascunhoValido()?.templateId)===String(base.id))return alert('Finalize o treino em andamento ou use Salvar como nova ficha.');
 for(const x of d.items){
  if((x.mode||tipoCargaExercicio(x.name))==='plates'&&!Number.isInteger(x.inc))return alert(x.name+' · use um incremento inteiro para placas.');
  if(x.sets.some(r=>!validRange(r.reps)))return alert(x.name+' · confira as repetições.');
 }
 const next=pack(base||{},d);
 if(asNew===true||!base){next.id=gerarId('treino');if(asNew===true)next.nome+=' — cópia';list.push(next)}else list[idx]=next;
 for(const {id,x} of d.transfers){
  const i=list.findIndex(t=>t.id===id);
  if(i<0||list[i].exercicios.some(n=>key(n)===key(x.name))||String(getRascunhoValido()?.templateId)===String(id))return alert('Destino indisponível ou exercício repetido. Desfaça a transferência.');
  const t=list[i];
  list[i]={...t,exercicios:[...t.exercicios,x.name],seriesMap:{...t.seriesMap,[x.name]:x.sets.length},
   repRangeMap:{...t.repRangeMap,[x.name]:(x.sets.find(r=>r.type==='workset')||x.sets[0]).reps},
   incrementMap:{...t.incrementMap,[x.name]:x.inc},restMap:{...t.restMap,[x.name]:x.sets[0].rest},
   plan18:{...t.plan18,[x.name]:x}}
 }
 try{setTreinosSalvos(list)}catch{return alert('Não foi possível salvar. Seu rascunho foi mantido.')}
 localStorage.removeItem(storage);dialog.close();
 renderizarTreinoSelector();renderizarListaTreinosSalvos();renderizarPlanoSemanal();renderizarAgendaMensal();toast('Ficha salva!','success')
}
const rirOpts=[['','Sem meta'],0,1,2,3,[4,'4+']];
function prescription(p,s,individual=false){
 const row=box();p.append(row);
 if(individual)field(row,'Tipo',s.type,v=>s.type=v,Object.keys(SET_TYPES).map(k=>[k,label(k)]));
 else{
  const n=num(row,'Séries',s.n,v=>s.n=v,1,30);
  const step=dir=>{dir>0?n.stepUp():n.stepDown();n.oninput()};
  n.before(btn('−',()=>step(-1)));n.after(btn('+',()=>step(1)))
 }
 field(row,'RIR alvo',s.rir,v=>s.rir=v,rirOpts);
 const bottom=box();p.append(bottom);
 const reps=field(bottom,'Reps ou faixa',s.reps,v=>{s.reps=v.trim();const [a,b=a]=s.reps.split('-').map(Number);reps.setCustomValidity(s.reps==='livre'||(/^\d+(-\d+)?$/.test(s.reps)&&a>0&&b>=a)?'':'Use 10, 8-12 ou livre.')});
 reps.required=true;
 const rest=num(bottom,'Descanso (s)',s.rest,v=>s.rest=v);
 if(!individual){
  const shortcuts=box();for(const n of [60,90,120,150,180])shortcuts.append(btn(time(n),()=>{rest.value=n;rest.oninput();rest.dispatchEvent(new Event('change'))}));p.append(shortcuts);
  num(p,'Incremento',s.inc,v=>s.inc=v,.01,1000,.01)
 }
}
function config(i){
 const x=copy(i<0?d.defaults:d.items[i]);
 view(i<0?'Padrão da ficha':x.name);
 if(i<0){
  prescription(main,x);hint('Aplicado aos novos exercícios. Os atuais continuam iguais.');
  primary('Aplicar',()=>{if(valid()){change(()=>d.defaults=x);home()}});return
 }
 const s={...x.sets[0],n:x.sets.length,inc:x.inc},original={...s};
 prescription(main,s);
 const custom=node('div');main.append(custom);
 function sync(){
  const diff=['reps','rir','rest'].filter(k=>s[k]!==original[k]);
  x.sets=x.sets.slice(0,s.n);
  while(x.sets.length<s.n)x.sets.push({...x.sets.at(-1)});
  for(const r of x.sets)for(const k of diff)r[k]=s[k];
  Object.assign(original,s);x.inc=s.inc
 }
 function draw(){
  custom.replaceChildren(node('h3','Tipo e RIR por série'));
  x.sets.forEach((r,j)=>{
   const m=more((j+1)+'. '+desc(r),custom);prescription(m,r,true);
   const refresh=()=>m.firstChild.textContent=(j+1)+'. '+desc(r);
   m.oninput=refresh;m.onchange=refresh
  })
 }
 draw();
 for(const input of main.querySelectorAll('input,select'))if(!custom.contains(input))input.addEventListener('change',()=>{if(valid()){sync();draw()}});
 // Stepper buttons update the list without waiting for blur.
 main.firstChild.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{if(valid()){sync();draw()}}));
 hint('Toque na série para personalizar. Alterar uma meta acima aplica o campo a todas as séries.');
 field(main,'Tipo de carga',x.mode,v=>x.mode=v,[['','Usar perfil do exercício'],...Object.entries(EXERCISE_LOAD_MODES).filter(([k])=>k!=='legacy').map(([k,m])=>[k,m.label])]);
 const m=more('Alternativas e observações');
 const profile=getPerfilExercicio(x.name);
 if(profile.setup?.length||profile.notes)hint([...(profile.setup||[]),profile.notes].filter(Boolean).join(' · '),m);
 field(m,'Nota durante o treino',x.note,v=>x.note=v).maxLength=250;
 const alts=node('div');m.append(alts);
 function list(){
  alts.replaceChildren();x.alternatives.forEach((n,j)=>alts.append(btn(n+' ×',()=>{x.alternatives.splice(j,1);list()})))
 }
 const choice=field(m,'Alternativas prioritárias','',v=>{if(v&&!x.alternatives.includes(v)){x.alternatives.push(v);list()}choice.value=''},[['','+ Alternativa'],...catalog(x.name).filter(n=>n!==x.name)]);
 list();
 const recent=getTreinosSalvos().filter(t=>t.id!==base?.id&&t.exercicios.includes(x.name)).at(-1);
 if(recent)main.insertBefore(btn('Usar configuração de '+recent.nome,()=>{const old=unpack(recent).items.find(y=>y.name===x.name);change(()=>d.items[i]={...old,block:x.block});config(i)}),m);
 primary('Aplicar alterações',()=>{
  if(!valid())return;sync();
  if((x.mode||tipoCargaExercicio(x.name))==='plates'&&!Number.isInteger(x.inc))return alert('Use um incremento inteiro para placas.');
  change(()=>d.items[i]=x);home()
 })
}
function catalog(ex){
 const group=grupoDoExercicio(ex),favorites=[...(d.items.find(x=>x.name===ex)?.alternatives||[]),...getPerfilExercicio(ex).alternatives];
 const pattern=key(ex).split(' ')[0];
 return exerciciosConhecidosToolkit().sort((a,b)=>Number(favorites.includes(b))-Number(favorites.includes(a))||Number(key(b).startsWith(pattern))-Number(key(a).startsWith(pattern))||Number(grupoDoExercicio(b)===group)-Number(grupoDoExercicio(a)===group))
}
function picker(index=-1){
 const old=d.items[index],picked=[],groups=Object.keys(obterExerciciosSalvos());
 view(old?'Substituir exercício':'Adicionar exercícios');
 const search=field(main,'Buscar exercício','',()=>draw());search.type='search';
 const row=box();main.append(row);
 const recent=new Set(getHist().slice(-250).reverse().map(r=>r.exercicio));
 const fav=new Set(JSON.parse(localStorage.getItem('favorites18')||'[]'));
 const filter=field(row,'Mostrar','all',()=>draw(),[['all','Todos'],['recent','Recentes'],['fav','Favoritos']]);
 const group=field(row,'Grupo','',()=>draw(),[['','Todos'],...groups]);
 const create=more('+ Criar exercício'),name=field(create,'Nome','',()=>{}),g=field(create,'Grupo muscular',groups[0],()=>{},groups);
 name.maxLength=70;create.ontoggle=()=>{if(create.open){name.value=search.value;if(group.value)g.value=group.value}};
 create.append(btn('Criar e selecionar',()=>{
  const n=name.value.trim();if(!n||n in Object.prototype||!salvarExercicioNovoDaSessao(n,g.value))return alert('Escolha um nome novo.');
  create.open=false;all.unshift(n);search.value='';filter.value='all';group.value='';toggle(n)
 }));
 const list=node('div');main.append(list);
 let all=catalog(old?.name||'').filter(n=>!d.items.some(x=>key(x.name)===key(n)));
 const apply=btn('',()=>{
  if(!picked.length)return;
  change(()=>{
   if(old){const name=picked[0];d.items[index]={...old,name,mode:'',note:'',alternatives:[],inc:tipoCargaExercicio(name)==='plates'?1:old.inc}}
   else for(const n of picked){
    const x=item(n,d.defaults);if(tipoCargaExercicio(n)==='plates')x.inc=1;d.items.push(x)
   }
  });homeScroll=0;home()
 },'primary');foot.append(apply);
 function toggle(n){
  if(picked.includes(n))picked.splice(picked.indexOf(n),1);
  else{if(old)picked.length=0;picked.push(n)}draw()
 }
 function draw(){
  list.replaceChildren();apply.disabled=!picked.length;apply.textContent=old?'Substituir':'Adicionar ('+picked.length+')';
  const q=key(search.value);
  for(const n of filter.value==='recent'?[...recent].filter(n=>all.includes(n)):all){
   if((q&&!key(n).includes(q))||(group.value&&grupoDoExercicio(n)!==group.value)||(filter.value==='fav'&&!fav.has(n)))continue;
   const j=picked.indexOf(n);
   const b=btn((j>=0?(j+1)+' · ':'')+n,()=>toggle(n),j>=0?'chosen':'exercise');
   const star=btn(fav.has(n)?'★':'☆',()=>{fav.has(n)?fav.delete(n):fav.add(n);localStorage.setItem('favorites18',JSON.stringify([...fav]));draw()});
   star.setAttribute('aria-label','Favorito '+n);list.append(box(b,star))
  }
  if(!list.childElementCount)hint('Nenhum exercício disponível neste filtro.',list)
 }
 draw()
}
function actions(i){
 const x=d.items[i];view(x.name);
 main.append(btn('Substituir',()=>picker(i)),btn('Duplicar como variação',()=>{
  const n=prompt('Nome da variação (histórico separado)',x.name+' B')?.trim().slice(0,70);
  if(!n)return;
  if(n in Object.prototype||d.items.some(y=>key(y.name)===key(n))||!salvarExercicioNovoDaSessao(n,grupoDoExercicio(x.name)||Object.keys(obterExerciciosSalvos())[0]))return alert('Use um nome novo.');
  change(()=>d.items.splice(i+1,0,{...copy(x),name:n,block:null}));home()
 }));
 for(const move of [false,true])main.append(btn(move?'Mover para outra ficha':'Copiar para outra ficha',()=>{
  view('Escolha a ficha');
  const targets=getTreinosSalvos().filter(t=>t.id!==base?.id&&!t.exercicios.some(n=>key(n)===key(x.name))&&!d.transfers.some(y=>y.id===t.id&&y.x.name===x.name));
  if(!targets.length)hint('Nenhuma outra ficha disponível sem este exercício.');
  for(const t of targets)main.append(btn(t.nome,()=>{change(()=>{d.transfers.push({id:t.id,from:move?i:null,x:{...copy(x),block:null}});if(move)d.items.splice(i,1)});home()}))
 }));
 main.append(btn('Remover da ficha',()=>{change(()=>d.items.splice(i,1));home()},'danger'))
}
function order(){
 view('Reordenar');const items=[...d.items];
 const list=node('div');main.append(list);
 function move(i,j){if(j>=0&&j<items.length&&i!==j){items.splice(j,0,items.splice(i,1)[0]);draw()}}
 function draw(){
  list.replaceChildren();items.forEach((x,i)=>{
   const grab=btn('⠿',()=>{},'grip'),line=box(grab,node('strong',x.name),btn('↑',()=>move(i,i-1)),btn('↓',()=>move(i,i+1)));
   line.dataset.pos=i;list.append(line);
   let target=i;
   grab.onpointerdown=e=>{grab.setPointerCapture(e.pointerId);line.classList.add('chosen')};
   grab.onpointermove=e=>{
    if(!grab.hasPointerCapture(e.pointerId))return;
    const rect=main.getBoundingClientRect();
    if(e.clientY>rect.bottom-42)main.scrollTop+=12;if(e.clientY<rect.top+42)main.scrollTop-=12;
    const row=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-pos]');
    if(row){list.children[target].classList.remove('drop');target=+row.dataset.pos;row.classList.add('drop')}
   };
   grab.onpointerup=()=>{move(i,target);draw()};grab.onpointercancel=draw
  })
 }
 draw();primary('Aplicar ordem',()=>{change(()=>d.items=items);home()})
}
function batch(){
 view('Selecionar exercícios');
 const selected=new Set();
 d.items.forEach(x=>{const b=btn(x.name,()=>{selected.has(x)?selected.delete(x):selected.add(x);b.classList.toggle('chosen',selected.has(x));b.setAttribute('aria-pressed',selected.has(x))});main.append(b)});
 foot.append(btn('Agrupar',()=>{if(selected.size)group([...selected])}));primary('Editar em lote',()=>{
  if(!selected.size)return alert('Selecione exercícios.');
  view('Alterar em lote',batch);
  hint('Marque apenas os campos que deseja substituir nas séries selecionadas.');
  const draft=copy(d.defaults),keys=new Set();
  for(const [k,title] of Object.entries({n:'Séries',reps:'Repetições',rest:'Descanso (s)',rir:'RIR alvo',inc:'Incremento'})){
   const row=box(),check=node('input');check.type='checkbox';check.setAttribute('aria-label','Aplicar '+title);
   row.append(check);main.append(row);
   check.onchange=()=>check.checked?keys.add(k):keys.delete(k);
   const set=v=>{draft[k]=v;keys.add(k);check.checked=true};
   if(k==='rir'||k==='reps')field(row,title,draft[k],set,k==='rir'?rirOpts:null);
   else num(row,title,draft[k],set,k==='rest'?0:k==='inc'?.01:1,k==='n'?30:3600,k==='inc'?.01:1)
  }
  primary('Aplicar a '+selected.size,()=>{
   if(!valid()||!keys.size)return;
   if(keys.has('reps')&&!validRange(draft.reps))return alert('Confira as repetições.');
   change(()=>{for(const x of selected){
    if(keys.has('inc'))x.inc=draft.inc;
    if(keys.has('n')){
     x.sets=x.sets.slice(0,draft.n);while(x.sets.length<draft.n)x.sets.push({...x.sets.at(-1)})
    }
    for(const s of x.sets)for(const k of ['reps','rir','rest'])if(keys.has(k))s[k]=draft[k]
   }});home()
  })
 })
}
function validRange(v){const [a,b=a]=String(v).split('-').map(Number);return v==='livre'||(/^\d+(-\d+)?$/.test(v)&&a>0&&b>=a)}
function group(items){
 view('Sequência de exercícios',batch);
 const kinds=items.length===2?['Bi-set','Superset','Circuito']:items.length===3?['Tri-set','Circuito']:['Circuito'];
 const block={id:gerarId('grupo'),kind:kinds[0],between:0,round:120};
 hint('A execução alterna os exercícios na ordem da ficha. O descanso do grupo substitui as pausas individuais.');
 field(main,'Formato',block.kind,v=>block.kind=v,kinds);
 num(main,'Entre exercícios (s)',0,v=>block.between=v);num(main,'Entre rodadas (s)',120,v=>block.round=v);
 foot.append(btn('Desagrupar',()=>{change(()=>items.forEach(x=>x.block=null));home()}));
 primary('Criar grupo',()=>{
  if(!valid())return;if(items.length<2)return alert('Selecione ao menos dois exercícios.');
  change(()=>{
   const groupItems=d.items.filter(x=>items.includes(x)),i=d.items.indexOf(groupItems[0]);
   d.items=d.items.filter(x=>!items.includes(x));d.items.splice(i,0,...groupItems);
   for(const x of items)x.block=block
  });home()
 })
}
function preview(){
 view('Prévia do treino');
 const plan=pack({},d);
 hint('Simulação · nenhum registro será criado');
 for(const [name,i] of sequence(plan)){
  const x=plan.plan18[name],s=x.sets[i];
  const card=node('section');card.append(node('strong',name+' · '+(i+1)+'/'+x.sets.length),node('small',desc(s)));
  if(x.block)hint(x.block.kind+' · '+x.block.between+' s / '+x.block.round+' s',card);
  if(x.note)hint(x.note,card);main.append(card)
 }
}
function analysis(){
 view('Análise da ficha');const table=new Map(),issues=[],seen=new Set();
 function count(x,weekly,delta=0){
  const p=getPerfilExercicio(x.name),sets=x.sets.slice();
  if(delta===1)sets.push(sets.at(-1));if(delta===-1&&sets.length>1)sets.pop();
  const total=sets.filter(s=>!['feeder','warmup'].includes(s.type)).length;
  for(const [j,names] of [p.primary.length?p.primary:[grupoDoExercicio(x.name)||'Sem grupo'],p.secondary].entries()){
   for(const n of names){const a=table.get(n)||[0,0,0,0];a[(weekly?2:0)+j]+=total;table.set(n,a)}
  }
 }
 const blocks=new Set();
 for(const x of d.items){
  count(x,false);
  const word=key(x.name).split(' ')[0];
  if(seen.has(word)&&['remada','puxada','agachamento','supino','rosca','desenvolvimento','crucifixo','elevacao'].includes(word))issues.push('Confira a variedade dos exercícios de '+word+'.');seen.add(word);
  if((x.mode||tipoCargaExercicio(x.name))==='plates'&&!Number.isInteger(x.inc))issues.push(x.name+' · ajuste o incremento para placas.');
  if(x.block)blocks.add(x.block.id)
 }
 for(const id of blocks){const peers=d.items.filter(x=>x.block?.id===id);if(peers.length<2)issues.push('Grupo incompleto em '+peers[0].name)}
 const list=getTreinosSalvos(),week=getWeeklyPlan();let planned=0;
 for(let i=0;i<7;i++){
  const date=dataOffsetNutricao(hoje(),i),cycle=window.cycle174?.(date),id=cycle?cycle.id:week[new Date(date+'T12:00').getDay()];
  const t=list.find(t=>String(t.id)===String(id));if(!t)continue;
  planned++;const delta=cycle?.phase==='light'?-1:cycle?.phase==='plus'?1:0;
  for(const x of t.id===base?.id?d.items:unpack(t).items)count(x,true,delta)
 }
 main.append(node('strong',estimate()));
 hint('Estimativa com tempo de execução registrado ou 40 s por série, descansos e 45 s de transição.');
 hint('Séries diretas / indiretas · sem aquecimentos e feeders. A semana considera a agenda dos próximos sete dias.');
 main.append(box(node('strong','Músculo'),node('span','Ficha'),node('span','Semana')));
 for(const [n,a] of table)main.append(box(node('strong',n),node('span',a[0]+' / '+a[1]),node('span',planned?a[2]+' / '+a[3]:'—')));
 if(!planned)hint('Nenhuma ficha programada no período.');
 for(const issue of new Set(issues))hint(issue)
}
function sequence(t){
 const result=[],done=new Set();
 for(const n of t.exercicios){
  const x=t.plan18?.[n],id=x?.block?.id;if(id&&done.has(id))continue;
  if(id)done.add(id);
  const names=id?t.exercicios.filter(y=>t.plan18[y]?.block?.id===id):[n];
  const size=y=>Number(t.seriesMap?.[y]||t.series||3);
  for(let i=0;i<Math.max(...names.map(size));i++)for(const name of names)if(i<size(name))result.push([name,i])
 }
 return result
}
// Runtime metadata stays on the row. Never prefill a measured RIR from a target.
function attach(row,x,s){
 if(!s)return;
 row.dataset.plan18=JSON.stringify(s);row.dataset.rest=String(s.rest);
 const sel=row.querySelector('.ativo-tipo');sel.value=normalizarSetType(s.type);atualizarSetTypeVisual(sel);
 const card=row.closest('.exercicio-card');
 if(x.block)card.dataset.block18=JSON.stringify(x.block);
 if(x.note)card.dataset.note18=x.note;
 row.dataset.goal=[x.block?.kind,label(s.type),s.reps==='livre'?'':s.reps+' reps',s.rir!==''?'RIR alvo '+rirText(s.rir):''].filter(Boolean).join(' · ');
 row.querySelector('.target18')?.remove();
 row.querySelector('.prev-val')?.append(node('small',row.dataset.goal,'target18'))
}
function setup(card,x){
 if(!x?.sets?.length)return;
 if(x.note){
  const note=more('Nota da ficha',card);note.append(node('p',x.note));card.querySelector('.ex-card-header')?.after(note)
 }
 card.querySelectorAll('.serie-row').forEach((r,i)=>{
  attach(r,x,x.sets[i]||x.sets.at(-1));
  if(x.mode)atualizarTipoCargaSerie(r,x.mode);
  if(x.mode==='body'&&!r.querySelector('.ativo-carga').value)r.querySelector('.ativo-carga').value='0'
 })
}
function sorted(rows){
 const result=[],seen=new Set();
 const groups=rows.map(r=>r.closest('.exercicio-card').dataset.block18);
 if(!groups.some(Boolean))return rows;
 rows.forEach((r,i)=>{
  const id=groups[i];if(!id){result.push(r);return}
  if(seen.has(id))return;seen.add(id);
  result.push(...rows.filter((_,j)=>groups[j]===id).sort((a,b)=>numeroSerieSessao(a)-numeroSerieSessao(b)))
 });return result
}
function interval(row,next){
 const card=row.closest('.exercicio-card'),block=card.dataset.block18;
 if(block&&getExerciseCards().filter(c=>c.dataset.block18===block&&!c.classList.contains('skipped')).length>1){
  const b=JSON.parse(block);
  return next&&next.closest('.exercicio-card').dataset.block18===block&&numeroSerieSessao(next)===numeroSerieSessao(row)?b.between:b.round
 }
 if(row.dataset.plan18)return Number(row.dataset.rest)
}
function goal(row){
 const bar=document.getElementById('goal18');if(!bar)return;
 const text=row?.dataset.goal||'',note=row?.closest('.exercicio-card').dataset.note18||'';
 if(bar.dataset.value===text+'|'+note)return;
 bar.dataset.value=text+'|'+note;bar.hidden=!text&&!note;bar.replaceChildren(node('span',text));
 if(note)bar.append(btn('Nota',()=>alert(note)))
}
function recap(host,records){
 if(!host||!records.some(r=>r.planned18))return;
 const panel=more('Planejado e realizado',host);
 for(const r of records){
  const plan=r.planned18;if(!plan)continue;
  const line=node('p');line.append(node('strong',r.exercicio+' · série '+r.numSerie),
   node('br'),node('span','Meta · '+desc(plan)),node('br'),
   node('span','Feito · '+label(r.setType)+' · '+r.reps+' reps · RIR '+(r.rir==null?'—':rirText(r.rir))));
  panel.append(line)
 }
}
// Keep the original prescription separate from the values actually recorded.
function replaySettings(row){
 const card=row.closest('.exercicio-card');
 const block=card.dataset.block18?JSON.parse(card.dataset.block18):null;
 return {inc:Number(card.dataset.increment),rest:Number(row.dataset.rest),block}
}
function normalizeGroups(items){
 const groups=new Map();
 for(const x of items){
  const b=x.block;
  if(!b)continue;
  if(typeof b.id!=='string'||!b.id||!['Bi-set','Tri-set','Superset','Circuito'].includes(b.kind)||
    ![b.between,b.round].every(n=>Number.isFinite(n)&&n>=0&&n<=3600)){delete x.block;continue}
  if(!groups.has(b.id))groups.set(b.id,[]);
  groups.get(b.id).push(x)
 }
 for(const peers of groups.values()){
  const b=peers[0].block;
  const valid=peers.length>=2&&(b.kind==='Circuito'||peers.length===(b.kind==='Tri-set'?3:2));
  for(const x of peers){
   if(valid)x.block=b;
   else delete x.block
  }
 }
}
function increment(mode,value){
 const n=Number(value);
 if(mode==='plates')return Number.isInteger(n)&&n>0?n:1;
 return n>0&&n<=1000?n:2.5
}
// A filtered history card may contain just one movement. Always replay the full session.
function repeatSession(id){
 if(treinoAtivoTemplate||getRascunhoValido())return toast('Conclua ou retome o treino aberto antes de repetir outro.','info');
 const records=getHist().filter(r=>String(getSessionKey(r))===String(id)&&r.exercicio);
 const groups=new Map();
 for(const r of records){
  if(!groups.has(r.exercicio))groups.set(r.exercicio,[]);
  groups.get(r.exercicio).push(r)
 }
 if(!groups.size)return toast('Sessão indisponível.','warn');
 const draft={name:records[0].templateNome||'Treino livre',icon:'',defaults:normal(),items:[]};
 for(const [name,rows] of groups){
  rows.sort((a,b)=>a.numSerie-b.numSerie);
  const mode=tipoCargaRegistro(rows.at(-1)),x=item(name,draft.defaults);
  x.mode=mode==='legacy'?'':mode;
  const settings=rows.find(r=>r.replay183)?.replay183;
  x.inc=increment(mode,settings?.inc);
  if(settings?.block)x.block=copy(settings.block);
  x.sets=rows.map(r=>{
   const p=r.planned18;
   return {type:normalizarSetType(r.setType),reps:validRange(p?.reps)?String(p.reps):(Number.isInteger(+r.reps)&&+r.reps>0?String(+r.reps):'livre'),
    rir:p?.rir??'',rest:Number.isFinite(p?.rest)?p.rest:(Number.isFinite(r.replay183?.rest)?r.replay183.rest:getDescansoPadrao())}
  });
  draft.items.push(x)
 }
 normalizeGroups(draft.items);
 const date=String(records[0].data||'').split('-').reverse().join('/');
 if(!confirm('Repetir o treino completo de '+date+'?\n'+groups.size+' exercícios · '+records.length+' séries. As cargas e o esforço ficam para preencher.'))return;
 const t=pack({id:gerarId('treino'),isAdHoc:true,isBlank:true,replay182:true},draft);
 irParaAba('treinar');selecionarTreino(t)
}
function editPending(card,only){
 if(!card?.isConnected||!treinoAtivoTemplate||dialog.open)return;
 const pending=[...card.querySelectorAll('.serie-row')].filter(r=>(!only||only===r)&&seriePendenteSessao(r)&&!serieEmAndamento(r));
 if(!pending.length)return toast('Não há séries pendentes para ajustar.','info');
 const session=window._treinoSessionId;
 dialog.showModal();view(card.dataset.ex,()=>dialog.close());
 hint('Só neste treino. As séries já iniciadas ficam intactas.');
 if(card.dataset.block18)hint('Nos grupos, o descanso segue os intervalos da rodada.');
 const updates=pending.map((r,i)=>{
  const meta=r.dataset.plan18?JSON.parse(r.dataset.plan18):{};
  const s={type:r.querySelector('.ativo-tipo').value,rir:meta.rir??'',rest:Number(r.dataset.rest??card.dataset.rest),reps:meta.reps||card.dataset.repRange||'livre'};
  const title=()=>numeroSerieSessao(r)+'. '+desc(s);
  const panel=more(title());panel.open=i===0;prescription(panel,s,true);
  panel.onchange=panel.oninput=()=>panel.firstChild.textContent=title();
  return {r,s,original:JSON.stringify(s)}
 });
 primary('Aplicar neste treino',()=>{
  if(!valid())return;
  if(session!==window._treinoSessionId||!card.isConnected||card.classList.contains('skipped')||updates.some(({r})=>!r.isConnected||!seriePendenteSessao(r)||serieEmAndamento(r))){
   dialog.close();return toast('O treino mudou. Confira as séries antes de ajustar.','warn')
  }
  for(const {r,s,original} of updates){
   if(original===JSON.stringify(s))continue;
   attach(r,{block:card.dataset.block18?JSON.parse(card.dataset.block18):null},s);
   const field=r.querySelector('.ativo-reps');
   field.placeholder=s.reps==='livre'?'reps':s.reps+' reps';
   r.querySelector('.set-target')?.remove()
  }
  dialog.close();atualizarFocoSeries(card);agendarTreinoUmaMao();
  if(!salvarRascunho())toast('Alteração apenas na memória. Mantenha o treino aberto.','warn')
 })
}
// One count per primary muscle per completed training set. Secondary muscles are omitted.
function muscles(){
 const totals=new Map(),profiles=new Map();
 for(const r of linhasValidasTreino()){
  if(!r.querySelector('.serie-check.checked')||['warmup','feeder'].includes(r.querySelector('.ativo-tipo').value))continue;
  const card=r.closest('.exercicio-card'),name=card.dataset.ex;
  if(!profiles.has(name)){
   const primary=getPerfilExercicio(name).primary;
   profiles.set(name,primary.length?primary:[card.dataset.group||grupoDoExercicio(name)||'Outros'])
  }
  for(const m of profiles.get(name))totals.set(m,(totals.get(m)||0)+1)
 }
 return totals
}
function overview(host,cards){
 const totals=muscles();
 if(totals.size){
  const recap=node('details','','volume182');
  recap.append(node('summary','Séries por músculo · '+[...totals].map(([n,c])=>n+' '+c).join(' · ')));
  hint('Séries concluídas por músculo principal ou grupo cadastrado, sem aquecimento e feeder. Uma série pode atingir mais de um músculo.',recap);
  host.prepend(recap)
 }
 for(const b of host.querySelectorAll('button[data-index]')){
  const card=cards[+b.dataset.index];
  if(card.classList.contains('skipped')||![...card.querySelectorAll('.serie-row')].some(r=>seriePendenteSessao(r)&&!serieEmAndamento(r)))continue;
  const line=box(),edit=btn('Editar séries',e=>{e.stopPropagation();fecharModal('pulseTimeline');editPending(card)});
  b.before(line);line.classList.add('row182');line.append(b,edit)
 }
}
function suggestions(){
 const totals=muscles(),scores=new Map();
 if(!totals.size)return scores;
 const profiles=new Map(getPerfisExercicios().map(p=>[key(p.exercise),p]));
 const done=new Set(getExerciseCards().map(c=>key(c.dataset.ex)));
 const latest=obterUltimaSessao(getHist().filter(r=>done.has(key(r.exercicio))&&r.data<=hoje()))?.[1]?.[0];
 const same=new Set(latest?getHist().filter(r=>getSessionKey(r)===getSessionKey(latest)).map(r=>key(r.exercicio)):[]);
 for(const [group,names] of Object.entries(obterExerciciosSalvos()))for(const name of names){
  const id=key(name),primary=profiles.get(id)?.primary;
  if(done.has(id))continue;
  const hits=(primary?.length?primary:[group]).filter(m=>totals.has(m)&&m!=='Outros');
  if(same.has(id)||hits.length)scores.set(id,{rank:(same.has(id)?10:0)+hits.length,reason:same.has(id)?'Feito junto antes':hits[0]})
 }
 return scores
}
window.builder18={replaySettings,normalizeGroups,increment,repeatSession,overview,suggestions,editPending,setup,attach,sorted,interval,goal,recap};
})();