# Mudanza de rummstack.com: de GitHub Pages a Firebase Hosting

**Estado: preparada, sin hacer.** No se crea el proyecto ni se toca el dominio sin el sí de Mateo.

Por qué: GitHub no permite usar Pages como hosting gratis de un negocio online
(https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).
Por qué Firebase: se cambia sólo la dirección de la web. Cloudflare no tiene tope de visitas, pero para rummstack.com obliga a pasarle todo el DNS, mail incluido.

Tope gratis: 10 GB de descarga por mes (https://firebase.google.com/docs/hosting/usage-quotas-pricing). Una visita que recorre toda la portada baja de 1,2 a 1,9 MB (medido el 2/1/2027): entre 5.000 y 8.000 visitas completas.
**Si se pasa en el plan gratis, la web se apaga hasta el mes siguiente.** El plan Blaze lo evita: USD 0,15 por GB extra, necesita tarjeta y no tiene tope de gasto, sólo avisos.

## 1. Proyecto y dirección de prueba (no toca la web en vivo)
1. Con la cuenta de Google de Rummstack, crear el proyecto en Firebase, sin Analytics y en el plan Spark.
2. Crear una cuenta de servicio con el rol "Firebase Hosting Admin" solamente. Si al publicar falta un permiso, sumar sólo ese.
3. En GitHub, en este repo: secreto `FIREBASE_CUENTA` (la clave de esa cuenta; nunca por chat ni en el código) y variable `FIREBASE_PROYECTO` (el id).
4. Correr a mano "Publicar en Firebase" en `main`. El último paso compara todo contra el repo.
5. Mirar `https://<id>.web.app` en el celular. Ahí la tienda se ve, pero no cobra: la función de cobro sólo acepta rummstack.com. El formulario sí mandaría un pedido de verdad.

Desde ese momento cada cambio en `main` sale en los dos lados. GitHub Pages no se apaga: es la copia para volver.

## 2. Dominio (con el sí de Mateo, de mañana y sin videos recién publicados)
1. En Firebase, sumar `rummstack.com` con **Advanced setup**, y `www.rummstack.com` como redirección a `rummstack.com`.
2. En Namecheap, agregar los TXT que pida (`hosting-site=…` y `_acme-challenge`). No borrar ningún TXT. La web sigue en GitHub.
3. Esperar a que Firebase tenga listo el certificado. **No seguir antes.**
4. En Namecheap, cambiar los cuatro A de `@` por el que da Firebase, y el CNAME de `www` por lo que pida.
5. Comprobar en vivo: `node herramientas/probar-hosting.mjs https://rummstack.com`, `www`, el formulario, la tienda, interno.rummstack.com y un mail de ida y vuelta a @rummstack.com.

El cambio tarda cerca de 30 minutos en llegar a todos (TTL 1800); mientras tanto unos ven un lado y otros el otro, con la misma web.

### No tocar nunca
| Nombre | Tipo | Valor | Para qué |
|---|---|---|---|
| @ | MX | 1 smtp.google.com | mail |
| @ | TXT | v=spf1 include:_spf.google.com ~all | mail |
| google._domainkey | TXT | v=DKIM1… | mail |
| _dmarc | TXT | v=DMARC1; p=none; … | mail |
| @ | TXT | google-site-verification=… | Search Console |
| interno | CNAME | campimateo2005-rgb.github.io | sistema interno |

No hay AAAA, CAA ni DNSSEC. Los servidores de nombres siguen siendo los de Namecheap.

## 3. Volver atrás
En Namecheap, dejar `@` y `www` como estaban:
- `@` A: 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153
- `www` CNAME: campimateo2005-rgb.github.io

Vuelve en unos 30 minutos. El certificado de GitHub vence el **5/3/2027** y no se renueva si el dominio apunta a otro lado: después de esa fecha, al volver puede haber un rato con aviso de sitio no seguro.
Si lo que falló es un cambio de la web y no el dominio, alcanza con volver a la versión anterior en Firebase → Hosting.

## Probado el 2/1/2027
Con el emulador de Firebase en una computadora, no en los servidores de Google: los archivos salen iguales al repo, las direcciones sin barra conservan `utm_source`, lo que no existe da 404 y los archivos internos no se publican. Portada, tienda, cotizador, 3D y legales cargan igual que en vivo y sin errores.
