const {chromium}=require('playwright-core'),fs=require('fs');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({viewport:{width:360,height:720},isMobile:true,hasTouch:true,serviceWorkers:'block'});const assert=require('node:assert/strict'),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);p.setDefaultNavigationTimeout(60000);
await p.route('**/*',r=>{let path=new URL(r.request().url()).pathname;let f='web'+(path=='/'?'/index.html':path);return fs.existsSync(f)?r.fulfill({path:f}):r.abort()});
await p.goto('http://localhost/');
await p.waitForTimeout(1150);
p.on("dialog",d=>d.accept());
await p.evaluate(async()=>{
 fecharNovidades();
 const day=hoje(),prev=dataOffsetNutricao(day,-25),t=Date.now()-120000;
 const hist=[day,prev].map((data,i)=>({id:'r'+i,sessionId:'key'+i,exercicio:'Supino reto',grupo:'Peito',data,templateNome:'Peito',loadSnapshot:{mode:'side'},reps:8,carga:20,numSerie:1,rir:2,setType:'workset',setStartedAt:t-i*25*864e5,completedAt:t+25000-i*25*864e5,startedAt:t-i*25*864e5,finishedAt:t+50000-i*25*864e5,durationSec:50}));
 localStorage.setItem('historicoTreinoV3',JSON.stringify(hist));localStorage.setItem('pesoCorporal',JSON.stringify({[day]:72,[prev]:72.2}));invalidarCache();
 const panel=document.querySelector('.lab17');
 const find=text=>[...panel.querySelectorAll('button')].find(b=>b.textContent.includes(text));
 const ensure=(v,msg)=>{if(!v)throw Error(msg+' '+panel.innerText.slice(0,170))};
 features18.evolution205();ensure(panel.innerText.includes('Peso semelhante'),'mesmo peso');
 features18.timeline205();ensure(panel.querySelector('canvas'),'timeline');
 features18.curve205(hist[0],{heartRateSamples:[{timeMs:t+15000,bpm:122}]});ensure(panel.innerText.includes('122 bpm'),'FC');
 panel.close();
 abrirDetalhesTreino('key0');ensure(document.querySelector('#detalhesSessaoContent').innerText.includes('Corrigir sessão'),'sessão');
 fecharModal('modalDetalhesSessao');features18.edit205('key0');
 find('Adicionar exercício').click();
 const fields=panel.querySelector('details:last-of-type').querySelectorAll('input');
 fields[0].value='Remada';fields[1].value='30';fields[2].value='10';
 await find('Salvar sessão').onclick();ensure(getHist().length===3,'adição de exercício');fecharModal('modalDetalhesSessao');
 const entries=[0,1,2,3].map(i=>({id:'e'+i,foodId:'abc',date:dataOffsetNutricao(day,-i),name:'Leite',grams:100,kcal:45,protein:2,carbs:8,fat:1,mealType:'lunch',time:'11:22'}));
 localStorage.setItem('nutritionEntriesV125',JSON.stringify(entries));
 const foods=['xyz','abc'].map(id=>({id,brand:id,name:'Leite'}));
 ensure(candidatosTextoRefeicao('leite',foods,'breakfast')[0].food.id==='abc','marca');
 document.getElementById('retroDate205').value=dataOffsetNutricao(day,-1);document.getElementById('retroCheck205').checked=true;
 await features18.retro205({...foods[1],kcal100:66,carbs100:10,protein100:4,fat100:1},localStorage.getItem(NUTRITION_FOODS_KEY));
 ensure(getRegistrosNutricao().map(e=>e.kcal).join(',')==='66,66,45,45','retroativo');
 irParaAba('treinar');selecionarTreino({id:'test',nome:'Peito',exercicios:['Supino reto','Tríceps corda'],series:3},null)
});
await p.waitForTimeout(500);
await p.evaluate(()=>{
 const panel=document.querySelector('.lab17'),find=text=>[...panel.querySelectorAll('button')].find(b=>b.textContent.includes(text));
 const row=_oneHandState.row;row.querySelector('.ativo-reps').value='10';row.querySelector('.ativo-carga').value='65';
 features18.tools205();find('Execução').click();panel.querySelector('input').value='2';find('Aplicar').click();
 if(!row.dataset.parts205)throw Error('execução');
 features18.tools205();find('Aquecimento').click();find('Iniciar aquecimento').click();panel.close();
 features18.tools205();find('troca de anilhas').click();if(!panel.innerText.includes('Total'))throw Error('anilhas');panel.close();
 features18.tools205();find('ocupados').click();find('Deixar').click();
 if(features18.beforeEnd205())throw Error('fila');find('Voltar aos aparelhos').click();find('Retomar').click();
 if(!features18.beforeEnd205())throw Error('retomar');
});
assert.deepEqual(errors,[]);console.log("OK 20.5");
}finally{await b.close()}})()
