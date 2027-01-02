/* Le avisa a Meta (Instagram) qué avisos traen gente que cotiza, para mostrar la publicidad a quien le sirve.
   Manda sólo tres cosas: entró a la web, llegó al precio y dejó un pedido. Nunca el nombre, el celular ni lo que escribe:
   por eso están apagados los avisos automáticos de Meta (autoConfig), que leen botones y formularios.
   No cuenta las pruebas ni los aparatos del equipo (rummstack.com/?nocontar=si). Si algo falla, la página sigue igual. */
(()=>{
const ID='2066359674034836';
try{
 let fuera=false;try{fuera=!!localStorage.getItem('rs-nocontar')}catch(e){}
 if(fuera||!/^(www\.)?rummstack\.com$/.test(location.hostname)||navigator.webdriver||window.fbq)return;
 const f=window.fbq=function(){f.callMethod?f.callMethod.apply(f,arguments):f.queue.push(arguments)};
 if(!window._fbq)window._fbq=f;
 f.push=f;f.loaded=true;f.version='2.0';f.queue=[];
 f.disablePushState=true;/* cada paso del cotizador cambia la dirección: sin esto contaría como otra visita */
 const s=document.createElement('script');s.async=true;s.src='https://connect.facebook.net/en_US/fbevents.js';document.head.append(s);
 f('set','autoConfig',false,ID);f('init',ID);f('track','PageView');

 let precio=false;
 const pasar=a=>{try{if(!a||a[0]!=='event')return;const d=a[2]||{};
  if(a[1]==='cotizador_fin'){if(!precio){precio=true;f('track','CustomizeProduct',{content_category:String(d.tipo||'')})}}
  else if(a[1]==='generate_lead')f('track','Lead',{content_category:String(d.line||'')})}catch(e){}};
 /* Igual que medir.js: escucha los avisos que ya van a Google, así las páginas no se tocan. */
 [...(window.dataLayer||[])].forEach(pasar);
 const g=window.gtag;window.gtag=function(){pasar(arguments);if(g)return g.apply(this,arguments)};
}catch(e){}
})();
