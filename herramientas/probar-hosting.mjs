// Compara una dirección con los archivos del repo: que esté todo, igual byte por byte, y que no salga lo que no debe.
// Uso: node herramientas/probar-hosting.mjs https://direccion-de-prueba
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const base = (process.argv[2] || '').replace(/\/$/, '');
if (!/^https?:\/\//.test(base)) { console.error('Falta la dirección a probar'); process.exit(2); }
const privado = f => /(^|\/)\.|^(wrangler\.jsonc|_headers|CNAME|CLAUDE\.md)$|^herramientas\//.test(f);
const archivos = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
const TIPOS = { html: 'text/html', js: 'javascript', css: 'text/css', json: 'application/json', txt: 'text/plain', xml: 'xml', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg', mp4: 'video/mp4' };
const fallas = [];
const ver = (bien, que) => { if (!bien) fallas.push(que); };
const pedir = (ruta, op) => fetch(base + ruta, { redirect: 'manual', ...op });

const probar = async f => {
  const ruta = '/' + f.replace(/(^|\/)index\.html$/, '$1').split('/').map(encodeURIComponent).join('/');
  const r = await pedir(ruta), cuerpo = Buffer.from(await r.arrayBuffer());
  if (privado(f)) return ver(r.status === 404, `${ruta} no debería verse (${r.status})`);
  if (f === '404.html') return; // se prueba abajo, con una dirección que no existe
  ver(r.status === 200, `${ruta} responde ${r.status}`);
  ver(cuerpo.equals(readFileSync(f)), `${ruta} no es igual al repo`);
  const tipo = TIPOS[f.split('.').pop()];
  if (tipo) ver((r.headers.get('content-type') || '').includes(tipo), `${ruta} sale como ${r.headers.get('content-type')}`);
};
const cola = [...archivos];
await Promise.all(Array.from({ length: 8 }, async () => { while (cola.length) { const f = cola.shift(); try { await probar(f); } catch (e) { fallas.push(`${f}: ${e.message}`); } } }));

for (const c of ['/tienda', '/cotizar', '/3d']) {
  const r = await pedir(c + '?utm_source=instagram'), a = r.headers.get('location') || '';
  ver([301, 307, 308].includes(r.status) && new URL(a, base).pathname === c + '/', `${c} debería llevar a ${c}/ (${r.status} ${a})`);
  ver(a.includes('utm_source=instagram'), `${c} pierde el origen de la visita (${a})`);
}
for (const c of ['/.git/config', '/.git/HEAD', '/algo.log']) ver((await pedir(c)).status === 404, `${c} no debería verse`);
const no = await pedir('/esto-no-existe');
ver(no.status === 404 && Buffer.from(await no.arrayBuffer()).equals(readFileSync('404.html')), 'una página que no existe debería dar 404 con nuestro cartel');

console.log(`${archivos.length} archivos revisados en ${base}: ${fallas.length ? fallas.length + ' fallas' : 'todo bien'}`);
fallas.forEach(f => console.log(' - ' + f));
process.exit(fallas.length ? 1 : 0);
