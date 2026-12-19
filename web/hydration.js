'use strict';
(function(){
  const storeKey='hydrationV1219';
  const validVolume=ml=>Number.isInteger(ml)&&ml>=1&&ml<=5000;
  const format=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:3});
  const byId=id=>document.getElementById(id);
  const showVolume=ml=>ml<1000?ml+' mL':format.format(ml/1000)+' L';

  function read(){
    const saved=parseJSONSeguro(localStorage.getItem(storeKey)||'{}',{},storeKey)||{};
    return {
      bottleMl:validVolume(saved.bottleMl)?saved.bottleMl:500,
      goalMl:Number.isInteger(saved.goalMl)&&saved.goalMl>0&&saved.goalMl<=2147483647?saved.goalMl:0,
      widgetIds:Array.isArray(saved.widgetIds)?saved.widgetIds:[],
      days:saved.days&&typeof saved.days==='object'&&!Array.isArray(saved.days)?saved.days:{}
    };
  }
  function entriesFor(state,date){
    const entries=state.days[date];
    return Array.isArray(entries)?entries.filter(ml=>validVolume(ml)):[];
  }
  function summary(date){
    const state=read();
    const entries=entriesFor(state,date);
    return {widgetIds:state.widgetIds,bottleMl:state.bottleMl,goalMl:state.goalMl,entries,totalMl:entries.reduce((sum,ml)=>sum+ml,0)};
  }
  function write(state){
    try{localStorage.setItem(storeKey,JSON.stringify(state));return true;}
    catch(error){toast('Não foi possível salvar o registro de água.','error');return false;}
  }
  function render(){
    if(!byId('hydrationCard'))return;
    const {bottleMl,goalMl,entries,totalMl}=summary(_nutritionDate);
    const future=_nutritionDate>hoje();
    const total=showVolume(totalMl)+(goalMl?' de '+showVolume(goalMl):'');
    if(byId('hydrationTotal').textContent!==total)byId('hydrationTotal').textContent=total;
    const bar=byId('hydrationProgress');
    bar.hidden=!goalMl;
    bar.value=goalMl?Math.min(100,totalMl/goalMl*100):0;
    byId('hydrationNote').textContent=future?'Disponível na data selecionada':!goalMl?'Defina a meta quando quiser.':totalMl>=goalMl?'Meta atingida':'Faltam '+showVolume(goalMl-totalMl);
    const bottle=byId('hydrationBottle');
    if(![...bottle.options].some(o=>o.value===String(bottleMl))){
      bottle.querySelector('[data-custom]')?.remove();
      const custom=new Option(showVolume(bottleMl),String(bottleMl));custom.dataset.custom='1';bottle.add(custom);
    }
    bottle.value=String(bottleMl);
    const log=byId('hydrationLog15');
    if(log&&!byId('hydrationGoalForm').hidden){
      log.replaceChildren();
      entries.forEach((ml,index)=>{
        const remove=document.createElement('button');
        remove.type='button';remove.className='btn btn-ghost btn-sm';remove.textContent=showVolume(ml)+' ×';
        remove.setAttribute('aria-label','Remover registro '+(index+1)+' de '+showVolume(ml));
        remove.onclick=()=>{
          const day=_nutritionDate,current=read(),items=entriesFor(current,day);
          if(items[index]!==ml)return render();
          items.splice(index,1);current.days[day]=items;
          if(write(current)){render();atualizarWidgetNativo();offerWaterUndo(day,index,ml,items)}
        };
        log.append(remove);
      });
    }
    byId('hydrationAdd').textContent='+ '+showVolume(bottleMl);
    byId('hydrationAdd').disabled=future;
    byId('hydrationUndo').hidden=!entries.length||future;
  }
  function offerWaterUndo(day,index,ml,expected){
    window.undo15?.('Água removida',()=>{
      const current=read(),items=entriesFor(current,day);
      if(String(items)!==String(expected))return toast('Os registros mudaram. Confira a água do dia.','info');
      items.splice(index,0,ml);current.days[day]=items;
      if(write(current)){render();atualizarWidgetNativo()}
    });
  }
  function record(undo,date=_nutritionDate){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>hoje())return;
    const state=read(),entries=entriesFor(state,date);
    const last=entries.at(-1);
    if(undo){if(!entries.length)return;entries.pop();}
    else entries.push(state.bottleMl);
    if(entries.length)state.days[date]=entries;
    else delete state.days[date];
    if(write(state)){
      render();
      if(date===hoje())atualizarWidgetNativo();
      if(_currentTab==="dashboard")renderizarDashboard();
      if(undo)offerWaterUndo(date,entries.length,last,entries);
      else window.undo15?.('Água registrada',()=>{
        if(String(entriesFor(read(),date))===String(entries))record(true,date);
        else toast('Confira os registros da data original.','info');
      });
    }
  }
  function showGoal(open){
    byId('hydrationGoalForm').hidden=!open;
    byId('hydrationGoalToggle').setAttribute('aria-expanded',String(open));
    if(open){
      byId('hydrationGoal').value=read().goalMl||'';
      byId('customBottle15').value=read().bottleMl;render();
    }
  }
  document.addEventListener('DOMContentLoaded',()=>{
    byId('hydrationBottle')?.addEventListener('change',event=>{
      const ml=Number(event.currentTarget.value);
      if(!validVolume(ml))return;
      const state=read();
      state.bottleMl=ml;byId('customBottle15').value=ml;
      if(write(state))atualizarWidgetNativo();
      render();
    });
    byId('hydrationAdd')?.addEventListener('click',()=>record(false));
    byId('hydrationUndo')?.addEventListener('click',()=>record(true));
    byId('hydrationGoalToggle')?.addEventListener('click',()=>showGoal(byId('hydrationGoalForm').hidden));
    byId('hydrationGoalForm')?.addEventListener('submit',event=>{
      event.preventDefault();
      const input=byId('hydrationGoal');
      if(!input.validity.valid)return;
      const state=read();
      const ml=Number(byId('customBottle15').value);if(!validVolume(ml))return;
      state.bottleMl=ml;state.goalMl=Number(input.value);
      if(write(state)){
        showGoal(false);
        byId('hydrationGoalToggle').focus();
        render();
        atualizarWidgetNativo();
      }
    });
  });
  // Persist receipts and entries together. A retry after interruption must never add the same tap twice.
  async function importWater(){
    const bridge=window.TreinoNativeBridge;
    if(!bridge?.isNative?.()||!bridge.pendingWater)return;
    try{
      const {taps}=await bridge.pendingWater();
      if(!Array.isArray(taps))return;
      const state=read(),seen=new Set(state.widgetIds),ids=new Set();
      for(const tap of taps){
        if(!tap.id||!/^\d{4}-\d{2}-\d{2}$/.test(tap.date)||!validVolume(Math.abs(tap.ml)))continue;
        ids.add(tap.id);
        if(seen.has(tap.id))continue;
        seen.add(tap.id);
        const list=entriesFor(state,tap.date);
        if(tap.ml>0)list.push(tap.ml);
        else if(list.at(-1)===-tap.ml)list.pop();
        state.days[tap.date]=list;
      }
      if(!ids.size&&!state.widgetIds.length)return;
      state.widgetIds=[...ids];
      if(!write(state))return;
      render();
      await atualizarWidgetNativo();
    }catch(error){console.warn('Água do widget',error);}
  }
  let importing=null;
  function syncWater(){
    importing=(importing||Promise.resolve()).then(importWater);
    return importing;
  }
  window.addEventListener('focus',syncWater);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncWater();});
  document.addEventListener('DOMContentLoaded',syncWater);
  window.TreinoHydration={summary,render,syncWater,addToday:()=>record(false,hoje())};
  window.abrirAguaWidget=function(){
    abrirDiaAlimentacaoWidget();
    const card=byId('hydrationCard');
    card?.focus({preventScroll:true});
    card?.scrollIntoView({block:'center'});
  };
})();
