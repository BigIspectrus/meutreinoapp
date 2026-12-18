let _systemBarTheme='';
function sincronizarTemaBarrasAndroid(){
  if(!isNativeAndroid()||!window.TreinoNativeBridge?.setSystemBarsStyle)return;
  const light=(document.documentElement.getAttribute('data-theme')||document.body.getAttribute('data-theme'))==='light',style=light?'LIGHT':'DARK';
  if(style===_systemBarTheme)return;_systemBarTheme=style;
  window.TreinoNativeBridge.setSystemBarsStyle(style).catch(error=>{_systemBarTheme='';console.warn('Barras Android',error);});
}
document.addEventListener('DOMContentLoaded',()=>{
  new MutationObserver(sincronizarTemaBarrasAndroid).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  sincronizarTemaBarrasAndroid();
});
