/* Cuenta las visitas para el panel del sistema interno: qué páginas y productos se miran, de dónde llegan y hasta dónde avanzan.
   Sin cookies ni datos personales: no manda nombre, celular ni ubicación. La visita lleva un código al azar que se borra al cerrar la pestaña.
   Escucha los mismos avisos que van a Google (gtag), así que medir algo nuevo no necesita tocar las páginas.
   La clave es pública a propósito: sólo deja agregar una visita, no leer nada. Si algo falla, la página sigue igual. */
(()=>{
const URL_BASE='https://xjcrasleagpxdsymotgz.supabase.co/rest/v1/rpc/anotar_visita',CLAVE='sb_publishable_EvBGq-aiWGRq9aEHQNF_aw_myHDQm3k';
try{
 const q=new URLSearchParams(location.search),ag=navigator.userAgent||'';
 /* rummstack.com/?nocontar=si deja de contar este aparato (para el equipo); ?nocontar=no vuelve a contarlo. */
 const nc=q.get('nocontar');
 if(nc){let ok=true;try{nc==='no'?localStorage.removeItem('rs-nocontar'):localStorage.setItem('rs-nocontar','1')}catch(e){ok=false}
  const a=document.createElement('div');a.setAttribute('role','status');a.style.cssText='position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;max-width:420px;margin:auto;padding:16px 18px;border-radius:14px;background:#2d241d;color:#fff;font:600 16px/1.4 system-ui,sans-serif;text-align:center';
  a.textContent=!ok?'Este navegador no deja guardar la preferencia.':nc==='no'?'Listo: las visitas desde este navegador vuelven a contarse.':'Listo: las visitas desde este navegador no se cuentan más.';
  document.body.append(a);setTimeout(()=>a.remove(),7000)}
 let fuera=false;try{fuera=!!localStorage.getItem('rs-nocontar')}catch(e){}
 if(fuera||!/^(www\.)?rummstack\.com$/.test(location.hostname)||navigator.webdriver||/bot|crawl|spider|slurp|lighthouse|headless|preview|facebookexternalhit/i.test(ag.replace(/cubot/gi,'')))return;

 /* De dónde llega: primero lo que dice el enlace (utm_source), después la app que lo abrió, después la página anterior. */
 const NOMBRES=[[/instagram|^ig$/,'instagram'],[/tiktok|musical_ly|bytedance/,'tiktok'],[/facebook|^fb$|fban|fbav|messenger/,'facebook'],[/whatsapp|^wa$|wa\.me/,'whatsapp'],[/youtu/,'youtube'],[/pinterest/,'pinterest'],[/chatgpt|openai|claude|perplexity|gemini|copilot/,'ia'],[/google/,'google'],[/bing|duckduckgo|yahoo/,'otros-buscadores'],[/mercadoli[bv]re/,'mercadolibre']];
 const cual=t=>{t=String(t||'').toLowerCase();const n=NOMBRES.find(([r])=>r.test(t));return n?n[1]:''};
 const limpio=t=>String(t||'').toLowerCase().replace(/^www\./,'').replace(/[^a-z0-9.-]/g,'').slice(0,40);
 const origen=()=>{
  const u=q.get('utm_source');if(u)return cual(u)||(/@|\d{5}/.test(u)?'otro':limpio(u))||'directo';
  if(q.has('igsh'))return'instagram';if(q.has('ttclid'))return'tiktok';if(q.has('gclid'))return'google';
  const app=(ag.match(/Instagram|musical_ly|TikTok|Bytedance|FBAN|FBAV|Pinterest/i)||[])[0];if(app)return cual(app);
  let r=document.referrer;try{r=sessionStorage.getItem('rs-viene')||r;sessionStorage.removeItem('rs-viene')}catch(e){}
  let h='';try{h=new URL(r).hostname}catch(e){}
  return!h||/(^|\.)rummstack\.com$/.test(h)?'directo':cual(h)||limpio(h)};
 const nueva=()=>({s:Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join(''),o:origen()});
 /* Media hora sin hacer nada = visita nueva. */
 let V=null;const visita=()=>{const ya=Date.now();try{V=JSON.parse(sessionStorage.getItem('rs-visita'))||V}catch(e){}
  if(!V||!/^[a-z0-9]{16}$/.test(V.s)||!(ya-V.t<18e5))V=nueva();V.t=ya;try{sessionStorage.setItem('rs-visita',JSON.stringify(V))}catch(e){}return V};
 const aparato=/iPad|Tablet|Android(?!.*Mobile)/i.test(ag)?'tablet':/Mobi|iPhone|Android/i.test(ag)?'celular':'compu';

 /* Tocar o escribir también es estar: sólo renueva la visita acá, no manda nada. */
 let toque=0;const sigue=()=>{const ya=Date.now();if(ya-toque<30000||!V||ya-V.t>=18e5)return;toque=ya;visita()};
 ['pointerdown','keydown','scroll'].forEach(t=>addEventListener(t,sigue,{passive:true,capture:true}));

 let cola=[],reloj=0,v0=null;
 const mandar=()=>{clearTimeout(reloj);reloj=0;while(cola.length){const e=cola.splice(0,20);
  fetch(URL_BASE,{method:'POST',keepalive:true,headers:{apikey:CLAVE,'Content-Type':'application/json'},body:JSON.stringify({p:{s:v0.s,o:v0.o,a:aparato,e}})}).catch(()=>{})}};
 const pagina=(location.pathname.replace(/index\.html$/,'').toLowerCase().match(/^\/[a-z0-9/_-]{0,40}$/)||['/'])[0];
 const anotar=(que,d,v)=>{const a=visita();if(v0&&v0.s!==a.s){mandar();if(que!=='pagina')cola.push({q:'pagina',p:pagina})}v0=a;
  const e={q:que,p:pagina};if(d)e.d=String(d).slice(0,60);if(Number.isFinite(v)&&v>=0)e.v=Math.round(v);cola.push(e);if(!reloj)reloj=setTimeout(mandar,1200)};
 addEventListener('pagehide',mandar);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')mandar()});

 anotar('pagina');mandar();/* la entrada sale ya: si se va enseguida, igual cuenta */
 /* En la tienda los avisos traen el código: se anota el nombre del producto, que es lo que se lee en el panel. */
 const enTienda=pagina==='/tienda/';
 const nombres=enTienda?fetch('/tienda/catalogo.json').then(r=>r.json()).then(c=>{const n={};c.productos.forEach(p=>{n[p.id]=p.n;p.v.forEach(x=>{n[x.sku]=p.n})});return n}).catch(()=>({})):Promise.resolve({});
 const producto=(que,k,v)=>nombres.then(n=>{if(Object.hasOwn(n,k))anotar(que,n[k],v)});
 if(enTienda){
  if(q.get('p'))producto('producto',q.get('p'));
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ver]');if(b)producto('producto',b.dataset.ver)},true)}

 const pasar=a=>{try{if(!a||a[0]!=='event')return;const n=a[1],d=a[2]||{},v=Number(d.value);
  if(n==='add_to_cart')producto('carrito',String(d.item),v);
  else if(n==='begin_checkout')anotar('pagar','',v);
  else if(n==='purchase')anotar('compra','',v);
  else if(n==='generate_lead'){anotar('pedido',d.line==='muebles'?'formulario':d.line);mandar()}
  else if(n==='cotizador_abrir'){anotar('cot_abrir');if(d.desde&&d.desde!=='web')anotar('cot_mueble',d.desde)}
  else if(n==='cotizador_paso'){if(d.paso==='tipo')anotar('cot_mueble',d.valor)}
  else if(n==='cotizador_fin')anotar('cot_fin',d.tipo)}catch(e){}};
 /* Lo que pasó antes de que cargara este archivo está en dataLayer. */
 [...(window.dataLayer||[])].forEach(pasar);
 const g=window.gtag;window.gtag=function(){pasar(arguments);if(g)return g.apply(this,arguments)};
}catch(e){}
})();
