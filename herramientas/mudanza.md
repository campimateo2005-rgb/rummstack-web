# Mudanza de rummstack.com: de GitHub Pages a Cloudflare

**Estado: con el sí de Mateo (2/1/2027), en curso.** Hasta terminar el paso 3, rummstack.com sigue en GitHub Pages.

- **Por qué:** GitHub no permite usar Pages como hosting gratis de un negocio online (https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).
- **Por qué Cloudflare:** los archivos de la web son gratis y sin tope de visitas (https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/). Firebase cambia menos cosas, pero en el plan gratis apaga la web al pasar 10 GB en el mes.
- **Lo que cuesta:** para usar rummstack.com hay que pasarle a Cloudflare todo el DNS, así que los registros del mail se copian iguales.
- **Ojo:** la página de planes describe el gratis para proyectos personales. No encontramos una regla que prohíba usarlo para un negocio ni una oficial que lo autorice. Si hiciera falta, el plan pago de Workers arranca en USD 5 por mes (https://developers.cloudflare.com/workers/platform/pricing/).

## 1. Cuenta y dirección de prueba (no toca la web en vivo)
1. Abrir la cuenta de Cloudflare con el mail de Rummstack, plan gratis, sin tarjeta.
2. En Cloudflare, conectar este repo de GitHub (Workers Builds), con acceso sólo a `rummstack-web`: rama `main`, sin paso de armado, publicar con `npx wrangler@4.177.0 deploy`. Así no hace falta ninguna clave.
3. Apagar la publicación de las otras ramas.
4. Comprobar: `node herramientas/probar-hosting.mjs https://rummstack-web.<cuenta>.workers.dev`.
5. Mirarla en el celular. Ahí la tienda se ve, pero no cobra: la función de cobro sólo acepta rummstack.com. El formulario sí mandaría un pedido de verdad.

Desde ese momento cada cambio en `main` sale en los dos lados. GitHub Pages no se apaga: es la copia para volver.

## 2. Pasar el DNS sin cambiar nada (con el sí de Mateo)
1. En Cloudflare, sumar `rummstack.com` en el plan gratis y copiar TODOS los registros de Namecheap, también los de la web tal como están hoy. Todos en "DNS only" (nube gris).
2. Antes de seguir, preguntarle a los servidores nuevos y comparar uno por uno: `dig @<servidor de Cloudflare> rummstack.com MX`, y lo mismo con cada registro de la tabla.
3. En Namecheap → Nameservers → Custom DNS, poner los dos de Cloudflare. Los registros de Namecheap no se borran.
4. Esperar a que figure activo (hasta 24 h) y probar un mail de ida y vuelta a @rummstack.com e interno.rummstack.com. La web sigue en GitHub.

### Tienen que quedar idénticos
| Nombre | Tipo | Valor | Para qué |
|---|---|---|---|
| @ | MX | 1 smtp.google.com | mail |
| @ | TXT | v=spf1 include:_spf.google.com ~all | mail |
| google._domainkey | TXT | v=DKIM1… (copiar entero, son dos partes) | mail |
| _dmarc | TXT | v=DMARC1; p=none; … | mail |
| @ | TXT | google-site-verification=… | Search Console |
| interno | CNAME | campimateo2005-rgb.github.io | sistema interno |

No hay AAAA, CAA ni DNSSEC (leído el 2/1/2027). Comparar también contra la lista completa del panel de Namecheap, por si hay algún nombre que no consultamos.

## 3. Pasar la web
1. Con el DNS activo y el mail probado, sacar los cuatro A de `@` y el CNAME de `www`, y enseguida asignar `rummstack.com` al Worker como Custom Domain. Hacerlo de madrugada: puede haber unos minutos sin web hasta que salga el certificado.
2. `www`: registro con proxy y una regla que redirija a `https://rummstack.com` conservando la dirección.
3. Comprobar en vivo: `node herramientas/probar-hosting.mjs https://rummstack.com`, `www`, el formulario, la tienda, interno.rummstack.com y el mail.

## 4. Volver atrás
- **Sólo la web:** en Cloudflare, sacar el Custom Domain y volver a poner, en "DNS only", `@` A 185.199.108.153, 185.199.109.153, 185.199.110.153 y 185.199.111.153, y `www` CNAME campimateo2005-rgb.github.io.
- **Todo:** en Namecheap, volver a los servidores de Namecheap (BasicDNS: dns1 y dns2.registrar-servers.com). Puede tardar hasta un día o dos; mientras tanto los dos lados tienen los mismos registros de mail.
- El certificado de GitHub vence el **5/3/2027** y no se renueva si el dominio apunta a otro lado: después de esa fecha, al volver puede haber un rato con aviso de sitio no seguro.
- Si lo que falló es un cambio de la web y no el dominio, alcanza con volver a la versión anterior desde Cloudflare.

## Probado el 2/1/2027
Con el programa de Cloudflare corriendo en una computadora, no en sus servidores: los archivos salen iguales al repo, las direcciones sin barra conservan `utm_source`, lo que no existe da 404 y los archivos internos no se publican. Portada, tienda, cotizador, 3D y legales cargan igual que en vivo y sin errores.
