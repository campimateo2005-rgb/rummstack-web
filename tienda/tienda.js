/* Tienda de Rummstack. Productos y precios en catalogo.json: es lo único que hay que tocar para cambiarlos.
   Acá no van costos ni descuentos de proveedores: este repo es público. */
(async()=>{
/* 'pedido': no se cobra; el pedido entra al sistema interno como una consulta y se contesta a mano. 'prueba': no se cobra ni se guarda nada.
   'cobro': el pedido va a la función de Supabase y de ahí a Mercado Pago (antes, cargar los pesos y las tarifas en catalogo.json). */
const q=new URLSearchParams(location.search);
/* Compra de prueba: /tienda/?prueba=CLAVE muestra un solo producto de $1.000 y lo cobra de verdad. La clave la controla la función tienda-pago: sin la buena no cobra nada. */
let PRUEBA=q.get('prueba')||'';try{const s=sessionStorage;if(PRUEBA&&PRUEBA!=='1')s.setItem('rs-prueba',PRUEBA);else if(PRUEBA)PRUEBA=s.getItem('rs-prueba')||PRUEBA}catch(e){}
const MODO=PRUEBA?'cobro':'pedido',PIDE=MODO==='pedido';
/* La misma entrada que usa el formulario de la portada. La clave es pública a propósito: sólo deja agregar un pedido, no leer nada. */
const PEDIR='https://xjcrasleagpxdsymotgz.supabase.co/rest/v1/rpc/pedir_presupuesto',CLAVE='sb_publishable_EvBGq-aiWGRq9aEHQNF_aw_myHDQm3k';
const PAGO='https://xjcrasleagpxdsymotgz.supabase.co/functions/v1/tienda-pago';
/* Retiro en el showroom: apagado hasta que abra. El descuento es para efectivo + retiro y sólo en lo de Campi. */
const RETIRO=false,DESC_EFECTIVO=0;/* se define al abrir */
const $=(s,d=document)=>d.querySelector(s),$$=(s,d=document)=>[...d.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pesos=n=>'$'+Math.round(n).toLocaleString('es-AR');
/* En algunas vistas previas no se puede tocar la dirección. */
const ruta=u=>{try{history.replaceState(null,'',u)}catch(e){}};
const medir=(ev,d)=>{if(!PRUEBA)try{gtag('event',ev,d)}catch(e){}};
let CAT;
try{const r=await fetch('/tienda/catalogo.json',{cache:'no-cache'});if(!r.ok)throw 0;CAT=await r.json()}
catch(e){$$('.grilla').forEach(g=>g.innerHTML='<p>No pudimos cargar los productos. Probá de nuevo en un ratito.</p>');return}
if(PRUEBA){CAT.correo.gratisDesde=1;CAT.productos=[{id:'prueba',parte:'hogar',grupo:'cocina',marca:'Rummstack',n:'Producto de prueba',d:'Sirve para probar la compra de punta a punta. Se cobra de verdad y después se devuelve.',med:'',envio:'correo',colores:[],v:[{sku:'PRUEBA1000',t:'',p:1000}],foto:'/fotos/tienda/ehcbm400220lan.webp'}];
 const m=document.createElement('meta');m.name='robots';m.content='noindex';document.head.append(m);
 $('#prueba').textContent='Compra de prueba: los $1.000 se cobran de verdad y después se devuelven.';$('#banio').hidden=true}
const P=CAT.productos,porId=id=>P.find(p=>p.id===id),porSku={};
P.forEach(p=>p.v.forEach(v=>porSku[v.sku]={p,v}));
$('#prueba').hidden=!PRUEBA&&MODO!=='prueba';
const GRUPOS={banio:[['','Todos'],['pie','De pie'],['aereo','Colgados'],['espejo','Espejos LED']],hogar:[['','Todos'],['cocina','Cocina'],['casa','Percheros y patas'],['puertas','Puertas']]};
const foto=(p,v)=>'<div class="foto"><img src="'+esc(v&&v.foto||p.foto)+'" alt="'+esc(p.n)+'" loading="lazy" width="400" height="400"></div>';
const conPrecio=p=>p.v.filter(v=>v.p>0);

/* ---- Grillas ---- */
function pintar(parte,g=''){
 $('[data-grilla="'+parte+'"]').innerHTML=P.filter(p=>p.parte===parte&&(!g||p.grupo===g)).map(p=>{
  const c=conPrecio(p),min=Math.min(...c.map(v=>v.p));
  return '<button type="button" class="prod" data-ver="'+esc(p.id)+'">'+foto(p)+'<div class="in"><small>'+esc(p.marca)+'</small><h3>'+esc(p.n)+'</h3><div class="pre">'+(c.length?(c.length>1?'<i>desde</i> ':'')+pesos(min):'<i>Próximamente</i>')+'</div></div></button>'}).join('')}
for(const parte in GRUPOS){const c=$('.chips[data-parte="'+parte+'"]');
 c.innerHTML=GRUPOS[parte].map(([v,t],i)=>'<button type="button" class="chip" data-g="'+v+'" aria-pressed="'+!i+'">'+t+'</button>').join('');
 c.addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;$$('.chip',c).forEach(x=>x.setAttribute('aria-pressed',x===b));pintar(parte,b.dataset.g)});pintar(parte)}
/* Las tapas de Cocina y Casa bajan a la grilla ya filtrada. */
$$('[data-ir]').forEach(a=>a.addEventListener('click',()=>$('.chips[data-parte="hogar"] [data-g="'+a.dataset.ir+'"]').click()));
document.addEventListener('click',e=>{const b=e.target.closest('[data-ver]');if(b)verProducto(b.dataset.ver)});

/* ---- Ventana (ficha y carrito) ---- */
const velo=$('#velo'),hoja=$('#hoja');let vuelve=null;
function abrir(html,lado,nombre){if(velo.hidden)vuelve=document.activeElement;velo.classList.toggle('lado',!!lado);hoja.setAttribute('aria-label',nombre);
 hoja.innerHTML='<button type="button" class="cerrar" aria-label="Cerrar">✕</button>'+html;velo.hidden=false;document.body.classList.add('quieto');hoja.scrollTop=0;hoja.focus({preventScroll:true})}
function cerrar(){velo.hidden=true;document.body.classList.remove('quieto');hoja.innerHTML='';if(new URLSearchParams(location.search).has('p'))ruta(location.pathname+location.hash);if(vuelve&&vuelve.isConnected)vuelve.focus({preventScroll:true})}
velo.addEventListener('click',e=>{if(e.target===velo||e.target.closest('.cerrar'))cerrar()});
document.addEventListener('keydown',e=>{if(velo.hidden)return;if(e.key==='Escape')return cerrar();
 if(e.key==='Tab'){const f=$$('button:not(:disabled),a[href],input,select',hoja);if(!f.length)return;const a=document.activeElement;if(e.shiftKey&&(a===f[0]||a===hoja)){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&a===f[f.length-1]){e.preventDefault();f[0].focus()}}});

/* ---- Ficha ---- */
const CRUCE={banio:['¿Otra medida o distribución?','Hacemos el vanitory a medida','/cotizar?tipo=vanitory'],cocina:['¿Vas a cambiar la cocina?','La hacemos a medida','/cotizar?tipo=cocina'],casa:['¿Necesitás un mueble que entre justo?','Cotizalo a medida','/cotizar'],puertas:['¿Es para un placard?','Mirá cuánto sale a medida','/cotizar?tipo=placard']};
/* cm: la medida que ya eligió en el cotizador (/tienda/?p=curve&cm=80). Si no existe, abre en la primera. */
function verProducto(id,cm){
 const p=porId(id);if(!p)return;let v=(cm&&conPrecio(p).find(x=>+(x.t.match(/\d+/)||[])[0]===+cm))||conPrecio(p)[0]||p.v[0],col=p.colores[0]||'';
 ruta(location.pathname+'?p='+encodeURIComponent(id)+location.hash);
 const cr=CRUCE[p.parte==='banio'?'banio':p.grupo];
 const dib=()=>{
  const variosT=p.v.length>1;
  abrir('<div class="ficha">'+foto(p,v)+'<div class="tx"><small>'+esc(p.marca)+'</small><h2>'+esc(p.n)+'</h2><p>'+esc(p.d)+'</p>'+
   (v.p?'<div class="precio">'+pesos(v.p)+'</div><span class="nota">'+(PIDE?'Precio con IVA, sin el envío.':'Precio final, en un pago. También en cuotas con tarjeta.')+'</span>':'<div class="precio">Próximamente</div><span class="nota">Todavía no tenemos el precio de este producto.</span>')+
   (variosT?'<fieldset class="campo"><legend>'+(p.parte==='banio'?'Medida':'Modelo')+'</legend><div class="ops" data-k="v">'+p.v.map(x=>'<button type="button" data-v="'+esc(x.sku)+'" aria-pressed="'+(x===v)+'">'+esc(x.t)+'</button>').join('')+'</div></fieldset>':'')+
   (p.colores.length>1?'<fieldset class="campo"><legend>Color</legend><div class="ops" data-k="c">'+p.colores.map(x=>'<button type="button" data-v="'+esc(x)+'" aria-pressed="'+(x===col)+'">'+esc(x)+'</button>').join('')+'</div></fieldset>':'')+
   (v.p?'<button type="button" class="btn ancho" id="sumar">Agregar al carrito</button>':'<a class="btn ancho" href="mailto:info@rummstack.com?subject='+encodeURIComponent('Avisame cuando llegue: '+p.n)+'">Avisame cuando llegue</a>')+
   '<ul class="datos-p">'+(!variosT&&v.t?'<li><b>Medida:</b> '+esc(v.t)+'</li>':'')+(p.med?'<li><b>Detalle:</b> '+esc(p.med)+'</li>':'')+(p.colores.length===1?'<li><b>Color:</b> '+esc(p.colores[0])+'</li>':'')+
   '<li><b>Código:</b> '+esc(v.sku)+'</li><li><b>Envío:</b> '+(p.envio==='correo'?'por correo a todo el país'+(CAT.correo.gratisDesde?', gratis desde '+pesos(CAT.correo.gratisDesde):''):'flete coordinado en CABA y Gran Buenos Aires; al interior, consultanos')+'</li>'+'</ul>'+
   (p.d3?'<p style="margin:14px 0 0"><a href="https://amoblamientoscampi.com.ar/3d/?linea='+esc(p.d3)+'" target="_blank" rel="noopener">Verlo en 3D en la web de Campi</a></p>':'')+
   '<p class="cruce">'+cr[0]+' <a href="'+cr[2]+'">'+cr[1]+'</a>.</p></div></div>',false,p.n);
  $$('.ops',hoja).forEach(o=>o.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(o.dataset.k==='v')v=porSku[b.dataset.v].v;else col=b.dataset.v;const y=hoja.scrollTop;dib();hoja.scrollTop=y;$('[data-v="'+CSS.escape(b.dataset.v)+'"]',hoja).focus({preventScroll:true})}));
  const s=$('#sumar');if(s)s.addEventListener('click',()=>{const ya=carro.find(x=>x.sku===v.sku&&x.col===col);if(ya)ya.n=Math.min(20,ya.n+1);else carro.push({sku:v.sku,col,n:1});guardar();medir('add_to_cart',{item:v.sku,value:v.p});verCarro()})};
 dib()}

/* ---- Carrito ---- */
const LLAVE='rummstack-carrito'+(PRUEBA?'-prueba':'');let carro=[];
try{carro=(JSON.parse(localStorage.getItem(LLAVE))||[]).filter(x=>x&&Object.hasOwn(porSku,x.sku)&&porSku[x.sku].v.p>0&&x.n>=1).map(x=>({sku:x.sku,col:String(x.col||''),n:Math.min(20,Math.floor(x.n))}))}catch(e){}
function guardar(){try{localStorage.setItem(LLAVE,JSON.stringify(carro))}catch(e){}$('#cuantos').textContent=carro.reduce((a,x)=>a+x.n,0)}
guardar();
const subtotal=()=>carro.reduce((a,x)=>a+porSku[x.sku].v.p*x.n,0);
const hayFlete=()=>carro.some(x=>porSku[x.sku].p.envio==='flete');
/* Envío gratis: cuenta sólo lo que va por correo; los muebles de baño ni suman ni entran. El monto está en catalogo.json y la función tienda-pago usa el mismo. */
const porCorreo=()=>carro.reduce((a,x)=>a+(porSku[x.sku].p.envio==='correo'?porSku[x.sku].v.p*x.n:0),0);
const correoGratis=()=>CAT.correo.gratisDesde>0&&porCorreo()>=CAT.correo.gratisDesde;
const avisoGratis=()=>{const c=porCorreo(),g=CAT.correo.gratisDesde;return !c||!g?'':'<p class="nota">'+(c>=g?'<b>El envío por correo es gratis.</b>':'Te faltan '+pesos(g-c)+' en accesorios para que el envío por correo sea gratis.')+'</p>'};
/* Igual que en la función tienda-pago: sin peso cargado no hay tarifa. Correo: suma los pesos de lo que va por correo y busca el escalón. null = no entra en la tabla, se cotiza a mano. */
function correo(prov){if(correoGratis())return 0;if(carro.some(x=>porSku[x.sku].p.envio==='correo'&&!porSku[x.sku].p.kg))return null;const kg=carro.reduce((a,x)=>a+(porSku[x.sku].p.envio==='correo'?(porSku[x.sku].p.kg||0)*x.n:0),0);if(!kg)return 0;
 const t=CAT.correo.tarifas[CAT.correo.provincias[prov]];if(!t)return null;const k=Object.keys(t).map(Number).sort((a,b)=>a-b).find(x=>kg<=x);return k?t[k]:null}
const linea=(x,i)=>{const {p,v}=porSku[x.sku];return '<div class="linea">'+foto(p,v)+'<div><b>'+esc(p.n)+'</b><small>'+esc([v.t,x.col].filter(Boolean).join(' · '))+'</small><div class="cant"><button type="button" data-i="'+i+'" data-d="-1" aria-label="Quitar uno">−</button><span>'+x.n+'</span><button type="button" data-i="'+i+'" data-d="1" aria-label="Sumar uno">+</button></div></div><strong>'+pesos(v.p*x.n)+'</strong></div>'};
function verCarro(){
 abrir('<h2>Tu carrito</h2>'+(carro.length?carro.map(linea).join('')+'<div class="totales"><div class="t"><span>Subtotal</span><span>'+pesos(subtotal())+'</span></div></div>'+avisoGratis()+'<p class="nota">'+(PIDE?'Todavía no pagás nada: dejanos tu pedido y te escribimos.':'El envío se suma en el paso siguiente.')+'</p><button type="button" class="btn ancho" id="seguir">Continuar</button>':'<p>Todavía no agregaste nada.</p><button type="button" class="btn ancho" id="volver">Ver productos</button>'),true,'Tu carrito');
 $$('.cant button',hoja).forEach(b=>b.addEventListener('click',()=>{const x=carro[b.dataset.i];x.n=Math.min(20,x.n+ +b.dataset.d);if(x.n<1)carro.splice(b.dataset.i,1);guardar();verCarro()}));
 const s=$('#seguir'),v=$('#volver');if(s)s.addEventListener('click',()=>{medir('begin_checkout',{value:subtotal()});PIDE?verPedido():verDatos()});if(v)v.addEventListener('click',cerrar)}
$('#ver-carro').addEventListener('click',verCarro);

/* ---- Pedido sin cobro ---- */
const Q={nombre:'',tel:'',mail:'',prov:'Buenos Aires',loc:'',nota:''};
/* El mismo pedido mandado dos veces (doble toque, reintento) lleva la misma clave y entra una sola vez. */
let clavePedido=null;
function renglones(){
 const L=carro.map(x=>{const {p,v}=porSku[x.sku];return x.n+' × '+[p.n,v.t,x.col].filter(Boolean).join(' ')+' ('+x.sku+'): '+pesos(v.p*x.n)});
 /* La base guarda hasta 30 renglones de 200 letras: si el carrito es muy largo, van juntos. */
 const R=[];L.forEach(t=>{if(L.length>18&&R.length&&(R[R.length-1]+' · '+t).length<190)R[R.length-1]+=' · '+t;else R.push(t)});
 return [...R,'Total que vio: '+pesos(subtotal())+', con IVA y sin envío',...(correoGratis()?['Envío por correo GRATIS (se le prometió en la web)']:[]),'Provincia: '+Q.prov,...(Q.mail?['Mail: '+Q.mail]:[]),...(Q.nota.match(/[^]{1,190}/gu)||[])]}
function verPedido(){
 const campo=(k,t,x='')=>'<label>'+t+'<input name="'+k+'" value="'+esc(Q[k])+'" '+x+'></label>';
 abrir('<div class="pasos"><h2 style="margin:0">Dejar tu pedido</h2><p style="margin:0">Todavía no pagás nada. Te escribimos para confirmarte la disponibilidad, la entrega y cómo pagar.</p><form id="fin" novalidate><input name="sitio" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px"><fieldset><legend>Tus datos</legend>'+campo('nombre','Nombre y apellido','autocomplete="name" maxlength="60"')+campo('tel','Celular con código de área','type="tel" autocomplete="tel" maxlength="30" placeholder="11 2345 6789"')+campo('mail','Mail (si querés)','type="email" autocomplete="email" maxlength="120"')+
 '<label>Provincia<select name="prov">'+Object.keys(CAT.correo.provincias).map(x=>'<option'+(x===Q.prov?' selected':'')+'>'+x+'</option>').join('')+'</select></label>'+campo('loc','Localidad','autocomplete="address-level2" maxlength="80"')+campo('nota','¿Algo que quieras contarnos? (si querés)','maxlength="500"')+'</fieldset>'+
 '<div class="totales">'+(porCorreo()?'<div><span>Envío por correo</span><span>'+(correoGratis()?'Gratis':'Te lo cotizamos')+'</span></div>':'')+(hayFlete()?'<div><span>Flete de los muebles</span><span>Te lo cotizamos</span></div>':'')+(hayFlete()?'<p class="nota" style="margin:0">Los muebles de baño van con flete en CABA y Gran Buenos Aires. Si estás en el interior, te contamos las opciones.</p>':'')+'<div class="t"><span>Productos</span><span>'+pesos(subtotal())+'</span></div></div><button class="btn ancho" type="submit" id="pagar">Enviar pedido</button><p class="err" id="falla" role="alert" hidden></p><button type="button" class="btn alt ancho" id="atras">Volver al carrito</button><p class="nota">Usamos tus datos sólo para responderte. <a href="/privacy/" target="_blank">Privacidad</a> · <a href="/terms/" target="_blank">Términos</a></p></form></div>',true,'Dejar tu pedido');
 const f=$('#fin'),al=()=>new FormData(f).forEach((v,k)=>{if(Object.hasOwn(Q,k))Q[k]=String(v).trim()});
 f.addEventListener('input',e=>{al();const s=e.target.nextElementSibling;if(s&&s.matches('.err')){s.remove();e.target.removeAttribute('aria-invalid')}});
 $('#atras').addEventListener('click',verCarro);
 f.addEventListener('submit',e=>{e.preventDefault();al();
  $$('small.err',f).forEach(x=>x.remove());$$('[aria-invalid]',f).forEach(x=>x.removeAttribute('aria-invalid'));
  const mal=[],dig=Q.tel.replace(/\D/g,''),pone=(k,ok,t)=>{if(ok)return;const i=f.elements[k],s=document.createElement('small');s.className='err';s.textContent=t;i.after(s);i.setAttribute('aria-invalid','true');mal.push(i)};
  pone('nombre',Q.nombre,'Poné tu nombre.');pone('tel',dig.length>=10&&!dig.startsWith('15'),'Con código de área y sin el 15.');pone('mail',!Q.mail||/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(Q.mail),'Revisá el mail.');pone('loc',Q.loc,'Poné la localidad.');
  if(mal.length)return mal[0].focus();enviarPedido(f)})}
async function enviarPedido(f){
 const b=$('#pagar'),falla=$('#falla');if(b.disabled)return;
 const datos={origen:'tienda',nombre:Q.nombre,telefono:Q.tel,localidad:Q.loc,mueble:'Tienda: '+(carro.length===1?porSku[carro[0].sku].p.n:carro.length+' productos'),detalle:renglones()},h=JSON.stringify(datos),total=subtotal();
 if(!clavePedido||clavePedido.h!==h)clavePedido={h,id:Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('')};
 b.disabled=true;b.textContent='Enviando…';falla.hidden=true;
 const mandar=()=>fetch(PEDIR,{method:'POST',headers:{apikey:CLAVE,'Content-Type':'application/json'},body:JSON.stringify({p:{...datos,clave:clavePedido.id,sitio:f.elements.sitio.value}}),signal:AbortSignal.timeout(12000)}).then(r=>{if(!r.ok)throw 0});
 try{
  try{await mandar()}catch(e){await new Promise(s=>setTimeout(s,1200));await mandar()}
  medir('generate_lead',{line:'tienda',value:total,currency:'ARS'});clavePedido=null;
  if(f.isConnected)listo('consulta');else{carro=[];guardar()}
 }catch(e){const a=document.createElement('a');a.textContent='Mandalo por mail';a.href='mailto:info@rummstack.com?subject='+encodeURIComponent('Pedido de la tienda: '+Q.nombre)+'&body='+encodeURIComponent(['Hola Rummstack, quiero hacer este pedido.',...datos.detalle,'Nombre: '+Q.nombre,'Celular: '+Q.tel,'Localidad: '+Q.loc].join('\n'));
  falla.replaceChildren('No pudimos mandarlo. Probá de nuevo o: ',a);falla.hidden=false;b.disabled=false;b.textContent='Enviar pedido'}}

/* ---- Datos, entrega y pago ---- */
const D={nombre:'',tel:'',mail:'',entrega:'envio',prov:'Buenos Aires',cp:'',loc:'',dir:'',pago:'mp'};
function cuenta(){const s=subtotal(),envio=D.entrega==='retiro'?0:correo(D.prov),
 desc=D.entrega==='retiro'&&D.pago==='efectivo'?Math.round(carro.reduce((a,x)=>a+(porSku[x.sku].p.marca==='Campi'?porSku[x.sku].v.p*x.n:0),0)*DESC_EFECTIVO/100):0;
 return {s,envio,desc,total:s-desc+(envio||0)}}
function pintarCuenta(){const c=cuenta(),f=D.entrega==='envio'&&hayFlete();
 $('#cuenta').innerHTML='<div><span>Productos</span><span>'+pesos(c.s)+'</span></div>'+(c.desc?'<div><span>Descuento por efectivo y retiro</span><span>−'+pesos(c.desc)+'</span></div>':'')+
 (D.entrega==='envio'&&porCorreo()?'<div><span>Envío por correo</span><span>'+(c.envio===0?'Gratis':c.envio===null?'Te lo cotizamos':pesos(c.envio))+'</span></div>':'')+(f?'<div><span>Flete de los muebles</span><span>Te lo cotizamos según tu zona</span></div>':'')+'<div class="t"><span>Total</span><span>'+pesos(c.total)+'</span></div>'}
function verDatos(){
 const op=(n,v,t,s,no)=>'<label class="elige'+(no?' no':'')+'"><input type="radio" name="'+n+'" value="'+v+'"'+(D[n]===v?' checked':'')+(no?' disabled':'')+'><span>'+t+'<small>'+s+'</small></span></label>';
 const campo=(k,t,x='')=>'<label>'+t+'<input name="'+k+'" value="'+esc(D[k])+'" '+x+'></label>';
 abrir('<div class="pasos"><h2 style="margin:0">Terminar la compra</h2><form id="fin" novalidate><fieldset><legend>Tus datos</legend>'+campo('nombre','Nombre y apellido','autocomplete="name" maxlength="60"')+campo('tel','Celular con código de área','type="tel" autocomplete="tel" maxlength="30" placeholder="11 2345 6789"')+campo('mail','Mail','type="email" autocomplete="email" maxlength="120"')+'</fieldset>'+
 '<fieldset><legend>Entrega</legend>'+op('entrega','envio','Envío a domicilio','Lo chico va por correo a todo el país; los muebles, con flete.')+op('entrega','retiro','Retiro en el showroom',RETIRO?'Sin cargo. Te avisamos cuando está listo.':'Disponible cuando abramos.',!RETIRO)+
 '<div id="casa" style="display:grid;gap:12px"><div class="dos"><label>Provincia<select name="prov">'+Object.keys(CAT.correo.provincias).map(x=>'<option'+(x===D.prov?' selected':'')+'>'+x+'</option>').join('')+'</select></label>'+campo('cp','Código postal','inputmode="numeric" autocomplete="postal-code" maxlength="8"')+'</div>'+campo('loc','Localidad','autocomplete="address-level2" maxlength="80"')+campo('dir','Calle y número','autocomplete="street-address" maxlength="120"')+'</div></fieldset>'+
 '<fieldset><legend>Pago</legend>'+op('pago','mp','Mercado Pago','Tarjeta de crédito en cuotas, débito o dinero en cuenta.')+op('pago','transferencia','Transferencia','Te mandamos el alias y confirmamos el pedido cuando entra.')+(RETIRO?op('pago','efectivo','Efectivo al retirar','Con '+Math.round(DESC_EFECTIVO)+' % de descuento en los muebles de baño.'):'')+'</fieldset>'+
 '<div class="totales" id="cuenta"></div><button class="btn ancho" type="submit" id="pagar"></button><p class="err" id="falla" role="alert" hidden></p><button type="button" class="btn alt ancho" id="atras">Volver al carrito</button><p class="nota">Al comprar aceptás los <a href="/terms/" target="_blank">términos</a>. Tenés 10 días para arrepentirte.</p></form></div>',true,'Terminar la compra');
 const f=$('#fin'),al=()=>{new FormData(f).forEach((v,k)=>D[k]=String(v).trim());if(D.pago==='efectivo'&&D.entrega!=='retiro'){D.pago='mp';$('[value=mp]',f).checked=true}$('#casa').hidden=D.entrega==='retiro';$('#pagar').textContent=D.pago==='mp'?'Pagar con Mercado Pago':'Hacer el pedido';pintarCuenta()};
 f.addEventListener('input',al);al();$('#atras').addEventListener('click',verCarro);
 f.addEventListener('submit',e=>{e.preventDefault();al();
  $$('.err:not(#falla)',f).forEach(x=>x.remove());$$('[aria-invalid]',f).forEach(x=>x.removeAttribute('aria-invalid'));
  const mal=[],dig=D.tel.replace(/\D/g,''),pone=(k,ok,t)=>{if(ok)return;const i=f.elements[k],s=document.createElement('small');s.className='err';s.textContent=t;i.after(s);i.setAttribute('aria-invalid','true');mal.push(i)};
  pone('nombre',D.nombre,'Poné tu nombre.');pone('tel',dig.length>=10&&!dig.startsWith('15'),'Con código de área y sin el 15.');pone('mail',/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(D.mail),'Revisá el mail.');
  if(D.entrega==='envio'){pone('cp',/^([A-Za-z]\d{4}[A-Za-z]{3}|\d{4})$/.test(D.cp),'Son 4 números.');pone('loc',D.loc,'Poné la localidad.');pone('dir',D.dir,'Poné calle y número.')}
  if(mal.length)return mal[0].focus();comprar()});
 f.addEventListener('input',e=>{const s=e.target.nextElementSibling;if(s&&s.matches('.err:not(#falla)')){s.remove();e.target.removeAttribute('aria-invalid')}})}
let clave='';
/* Al volver con "atrás" desde Mercado Pago el navegador puede mostrar la página congelada, con el botón apagado. */
addEventListener('pageshow',e=>{if(e.persisted&&$('#pagar'))PIDE?verPedido():verDatos()});
async function comprar(){
 const b=$('#pagar'),t=b.textContent,falla=$('#falla');falla.hidden=true;
 if(MODO==='prueba')return D.pago==='mp'?pruebaMP():listo('prueba');
 b.disabled=true;b.textContent='Un momento…';
 /* La misma compra repetida (doble toque, reintento) lleva la misma clave: no se duplica. */
 const cuerpo={items:carro.map(x=>({sku:x.sku,color:x.col,n:x.n})),...D,total:cuenta().total,...(PRUEBA?{prueba:PRUEBA}:{})},h=JSON.stringify(cuerpo);if(!clave||clave.h!==h)clave={h,id:crypto.randomUUID()};
 try{const r=await fetch(PAGO,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...cuerpo,clave:clave.id}),signal:AbortSignal.timeout(20000)}),j=await r.json();
  if(!r.ok)throw new Error(j.error||'');
  if(j.ir){if(!/^https:\/\/([a-z]+\.)*mercadopago\.com(\.ar)?\//.test(j.ir))throw new Error('');try{localStorage.setItem('rs-compra',JSON.stringify({id:j.pedido,total:cuerpo.total}))}catch(e){}location.href=j.ir;return}
  listo('pedido',j.pedido)}
 catch(e){falla.textContent=(e.name==='Error'&&e.message)||'No pudimos conectar. Probá de nuevo o escribinos a info@rummstack.com.';falla.hidden=false;b.disabled=false;b.textContent=t}}
function pruebaMP(){
 abrir('<h2>Mercado Pago</h2><div class="mp"><h3>Acá se abre Mercado Pago</h3><p>El cliente paga '+pesos(cuenta().total)+' con tarjeta, débito o dinero en cuenta, y elige las cuotas. Esto es una prueba: no se cobra nada.</p><button type="button" class="btn ancho" id="si">Simular pago aprobado</button><button type="button" class="btn alt ancho" id="no" style="margin-top:10px">Simular pago rechazado</button></div>',true,'Mercado Pago, prueba');
 $('#si').addEventListener('click',()=>listo('ok'));$('#no').addEventListener('click',()=>listo('error'))}
const MENSAJES={consulta:['¡Listo! Ya nos llegó tu pedido.','Te escribimos en el día hábil para confirmarte la disponibilidad, la entrega y cómo pagar. Todavía no pagaste nada.'],ok:['¡Gracias por tu compra!','Cuando Mercado Pago nos confirma el pago te escribimos para coordinar la entrega.'],pendiente:['Tu pago está en proceso','Mercado Pago todavía lo está revisando. Te escribimos apenas se confirme.'],error:['El pago no se completó','No se te cobró nada. Tu carrito sigue como estaba: podés probar con otro medio de pago.'],pedido:['¡Recibimos tu pedido!','Te escribimos en el día hábil con los datos para pagar y coordinar la entrega.'],prueba:['Así termina un pedido por transferencia','El cliente recibe el alias y ustedes confirman cuando entra la plata. Es una prueba: no se guardó nada.']};
function listo(k,num){const m=MENSAJES[k];if(!m)return;if(k!=='error'){carro=[];guardar()}
 abrir('<h2>'+m[0]+'</h2><p>'+m[1]+'</p>'+(num?'<p><b>Pedido '+esc(num)+'</b></p>':'')+'<button type="button" class="btn ancho" id="fin-ok">'+(k==='error'?'Volver al carrito':'Seguir mirando')+'</button>',true,m[0]);
 $('#fin-ok').addEventListener('click',()=>k==='error'?verCarro():cerrar())}

/* Vuelta de Mercado Pago (?pago=…) o enlace a un producto (?p=…). La vuelta sólo muestra un cartel: quien confirma es el aviso de Mercado Pago. */
/* La venta se mide una sola vez, y sólo si el pago salió de este navegador. */
if(!PIDE&&q.get('pago')==='ok')try{const c=JSON.parse(localStorage.getItem('rs-compra'));if(c&&c.id===q.get('pedido')){localStorage.removeItem('rs-compra');medir('purchase',{transaction_id:c.id,value:c.total,currency:'ARS'})}}catch(e){}
if(!PIDE&&['ok','pendiente','error'].includes(q.get('pago'))){const k=q.get('pago'),num=/^[A-Z0-9-]{4,20}$/.test(q.get('pedido')||'')?q.get('pedido'):'';ruta(location.pathname);listo(k,num)}
else if(q.get('p'))verProducto(q.get('p'),q.get('cm'));
else if(location.hash){const h=document.getElementById(location.hash.slice(1));if(h)h.scrollIntoView()}

/* Para buscadores: los productos que se pueden comprar. */
const ld=document.createElement('script');ld.type='application/ld+json';
ld.textContent=JSON.stringify({'@context':'https://schema.org','@type':'ItemList',itemListElement:P.filter(p=>conPrecio(p).length).map((p,i)=>({'@type':'ListItem',position:i+1,item:{'@type':'Product',name:p.n,brand:p.marca,description:p.d,...{image:'https://rummstack.com'+p.foto},url:'https://rummstack.com/tienda/?p='+p.id,offers:{'@type':'AggregateOffer',priceCurrency:'ARS',lowPrice:Math.min(...conPrecio(p).map(v=>v.p)),highPrice:Math.max(...conPrecio(p).map(v=>v.p)),offerCount:conPrecio(p).length}}}))}).replace(/</g,'\\u003c');
if(!PRUEBA)document.head.append(ld);
})();
