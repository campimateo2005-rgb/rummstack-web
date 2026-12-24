/* Mueble en 3D del cotizador y de /3d/.
   armar(R) recibe las mismas respuestas que el cotizador (index.html, const Q) y arma el mueble con placas de 18 mm.
   Todo en centímetros. Cada tramo se dibuja mirando de frente: x a lo largo de la pared, y para arriba, z hacia el que mira.
   Lo que todavía no se contestó no se dibuja (alacenas, torres, luz) o va con lo más común (cajones, mesada). */
import * as T from './three-rummstack.min.js';

export const TONOS = {
  blanco:  { n: 'Blanco',       fam: 'blanco', css: '#f7f4ee', base: [244, 241, 235] },
  roble:   { n: 'Roble claro',  fam: 'madera', css: '#c7a77f', base: [206, 183, 152], veta: [160, 130, 97] },
  nogal:   { n: 'Nogal',        fam: 'madera', css: '#74492f', base: [128, 92, 68],   veta: [72, 47, 34] },
  grafito: { n: 'Gris grafito', fam: 'liso',   css: '#4a4b4d', base: [80, 82, 85] },
  negro:   { n: 'Negro',        fam: 'liso',   css: '#1f1e1d', base: [38, 37, 36] },
};
const DE_FAMILIA = { blanco: 'blanco', madera: 'roble', liso: 'grafito', nose: 'roble' };
export const tonoDe = R => TONOS[R.tono] ? R.tono : DE_FAMILIA[R.color] || 'roble';

/* ---- Enlace para compartir: /3d/?tipo=cocina&forma=L&pared=3… ---- */
const NUM = { pared: [1, 12], pancho: [.4, 8], lmetros: [.5, 8], rancho: [.6, 8], eancho: [.5, 6], bancho: [.3, 10], palto: [2.4, 2.8], balto: [1, 2.5], torre: [0, 2], ecajon: [0, 2] };
const OPC = {
  forma: ['recta', 'L', 'U', 'isla'], alacena: ['toda', 'parte', 'no'], cajones: ['pocos', 'cajonera', 'muchos'], frente: ['manijas', 'gola', 'nose'],
  mesada: ['granito', 'laminado', 'no'], puertas: ['corredizas', 'batientes', 'sin'], interior: ['basico', 'completo'], espejo: ['si', 'no'],
  lavarropas: ['frontal', 'superior', 'no'], lalacena: ['si', 'no'], rarriba: ['nada', 'estantes', 'panel'], rguardado: ['puertas', 'cajones', 'mix', 'abierto'],
  luz: ['si', 'no'], etipo: ['simple', 'biblio', 'L'], bpuertas: ['abierta', 'abajo', 'todas'], tono: Object.keys(TONOS),
};
const CLAVES = {
  cocina: ['forma', 'pared', 'alacena', 'torre', 'cajones', 'frente', 'mesada'], placard: ['pancho', 'palto', 'puertas', 'interior', 'espejo', 'frente'],
  lavadero: ['lmetros', 'lavarropas', 'lalacena', 'mesada'], rack: ['rancho', 'rarriba', 'rguardado', 'luz', 'frente'],
  escritorio: ['eancho', 'etipo', 'ecajon', 'luz'], biblio: ['bancho', 'balto', 'bpuertas', 'luz'],
};
export const ANCHO = { cocina: 'pared', placard: 'pancho', lavadero: 'lmetros', rack: 'rancho', escritorio: 'eancho', biblio: 'bancho' };
export const hay3D = R => !!(ANCHO[R.tipo] && R[ANCHO[R.tipo]]);
export function aEnlace(R) {
  const q = new URLSearchParams({ tipo: R.tipo });
  CLAVES[R.tipo].concat('tono').forEach(k => { const v = k === 'tono' ? tonoDe(R) : R[k]; if (v !== undefined) q.set(k, v); });
  return q.toString();
}
/* Lo que llega por el enlace lo pudo escribir cualquiera: sólo pasan opciones conocidas y medidas dentro del límite. */
export function deEnlace(texto) {
  const q = new URLSearchParams(texto), R = {}, t = q.get('tipo');
  if (!Object.hasOwn(CLAVES, t || '')) return null;
  R.tipo = t;
  CLAVES[t].concat('tono').forEach(k => {
    const v = q.get(k); if (v === null) return;
    if (NUM[k]) { const n = Number(v); if (v !== '' && n >= NUM[k][0] && n <= NUM[k][1]) R[k] = n; }
    else if (OPC[k].includes(v)) R[k] = v;
  });
  if (!hay3D(R)) return null;
  if (R.tono) R.color = TONOS[R.tono].fam;
  return R;
}
const num = n => String(n).replace('.', ',') + ' m';
export function titulo(R) {
  const w = num(R[ANCHO[R.tipo]]);
  return {
    cocina: () => 'Cocina ' + ({ recta: 'recta', L: 'en L', U: 'en U', isla: 'con isla' }[R.forma] || 'recta') + ' de ' + w,
    placard: () => (R.puertas === 'sin' ? 'Vestidor' : 'Placard') + ' de ' + w + ' × ' + num(R.palto || 2.4),
    lavadero: () => 'Lavadero de ' + w, rack: () => 'Rack de TV de ' + w,
    escritorio: () => 'Escritorio ' + (R.etipo === 'L' ? 'en L ' : '') + 'de ' + w,
    biblio: () => 'Biblioteca de ' + w + ' × ' + num(R.balto || 1.8),
  }[R.tipo]();
}

/* ---- Azar con semilla: el mismo mueble sale siempre igual ---- */
let semilla = 1;
const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };

/* ---- Texturas dibujadas acá (no se baja ninguna imagen) ---- */
function lienzo(w, h, pintar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  pintar(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.anisotropy = 8;
  return t;
}
function ruido(tam) {
  const g = Float32Array.from({ length: tam * tam }, azar), s = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = s(x - xi), fy = s(y - yi);
    const v = (a, b) => g[((b % tam + tam) % tam) * tam + (a % tam + tam) % tam];
    return (v(xi, yi) * (1 - fx) + v(xi + 1, yi) * fx) * (1 - fy) + (v(xi, yi + 1) * (1 - fx) + v(xi + 1, yi + 1) * fx) * fy;
  };
}
/* Veta vertical, 128 × 256 cm */
function madera({ base, veta }) {
  semilla = 77; const r = ruido(64);
  return lienzo(512, 1024, (g, w, h) => {
    const im = g.createImageData(w, h), d = im.data;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const u = x / w, v = y / h;
      const onda = r(u * 4, v * 1.3) * 1.1 + r(u * 9 + 9, v * 3) * .18;
      const anillo = .5 + .5 * Math.sin((u * 13 + onda * 2.6) * 6.283);
      const fibra = r(u * 230, v * 9) * .6 + r(u * 90 + 3, v * 4 + 7) * .4;
      const poro = r(u * 330 + 5, v * 26) > .8 ? .13 : 0;
      const k = Math.min(1, Math.pow(anillo, 4) * .2 + fibra * .5 + poro);
      for (let c = 0; c < 3; c++) d[i + c] = base[c] + (veta[c] - base[c]) * k;
      d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  });
}
function granito() {
  semilla = 31;
  return lienzo(512, 512, (g, w, h) => {
    g.fillStyle = '#8d8a86'; g.fillRect(0, 0, w, h);
    ['#5d5a57', '#b9b5af', '#3a3837', '#d3cfc8', '#77736f'].forEach((c, n) => {
      g.fillStyle = c; for (let i = 0; i < 2600; i++) { const s = .6 + azar() * (n === 2 ? 2 : 3); g.globalAlpha = .35 + azar() * .5; g.fillRect(azar() * w, azar() * h, s, s * (.6 + azar())); }
    });
  });
}
function azulejos() {
  return lienzo(512, 512, (g, w) => { // 80 × 80 cm, piezas de 20 × 10
    g.fillStyle = '#d5cec2'; g.fillRect(0, 0, w, w); semilla = 5;
    for (let f = 0; f < 8; f++) for (let c = -1; c < 4; c++) {
      const t = 247 - azar() * 9; g.fillStyle = `rgb(${t},${t - 2},${t - 7})`;
      g.fillRect(c * 128 + (f % 2) * 64 + 1.5, f * 64 + 1.5, 125, 61);
    }
  });
}
function piso() {
  semilla = 12; const r = ruido(64);
  return lienzo(1024, 1024, (g, w) => { // 240 × 240 cm, porcelanato de 60
    const im = g.createImageData(w, w), d = im.data;
    for (let y = 0, i = 0; y < w; y++) for (let x = 0; x < w; x++, i += 4) {
      const n = r(x / 90, y / 90) * .6 + r(x / 22, y / 22) * .3 + r(x / 5, y / 5) * .1;
      const j = x % 256 < 2 || y % 256 < 2 ? 26 : 0, t = (Math.floor(x / 256) * 3 + Math.floor(y / 256) * 5) % 4 * 2;
      d[i] = 212 - n * 22 - j - t; d[i + 1] = 200 - n * 23 - j - t; d[i + 2] = 183 - n * 25 - j - t; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  });
}
function brillo() {
  const t = lienzo(64, 64, (g) => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(255,205,140,.75)'); d.addColorStop(.5, 'rgba(255,190,120,.22)'); d.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); });
  return t;
}

/* ---- Materiales: se crean una vez y se reusan ---- */
const guardados = {};
const una = (k, f) => guardados[k] || (guardados[k] = f());
const std = (color, roughness = .6, o = {}) => new T.MeshStandardMaterial({ color, roughness, ...o });
const mapa = (t, w, h = w) => { t.userData = { w, h }; return t; };
const M = {
  tono: k => una('t' + k, () => { const c = TONOS[k]; return c.veta ? std(0xffffff, .55, { map: mapa(madera(c), 128, 256) }) : std(new T.Color(`rgb(${c.base})`), .5); }),
  interior: () => una('int', () => std(0xf3f0ea, .6)),
  acero: () => una('ace', () => std(0xc9cacb, .28, { metalness: .9 })),
  alu: () => una('alu', () => std(0xc4c3c0, .38, { metalness: .75 })),
  manija: () => una('man', () => std(0x2b2927, .4, { metalness: .5 })),
  oscuro: () => una('osc', () => std(0x1d1c1b, .5)),
  vidrio: () => una('vid', () => std(0x1b1d20, .12, { metalness: .3 })),
  zocalo: () => una('zoc', () => std(0x8f8b85, .5, { metalness: .3 })),
  granito: () => una('gra', () => std(0xffffff, .22, { map: mapa(granito(), 60) })),
  laminado: () => una('lam', () => std(0xe4dccf, .42)),
  fantasma: () => una('fan', () => { const m = std(0xffffff, .3, { transparent: true, opacity: .3, depthWrite: false }); m.userData.liviano = true; return m; }),
  espejo: () => una('esp', () => std(0xf2f6f8, .05, { metalness: 1, envMapIntensity: 2 })),
  pared: () => una('par', () => std(0xece7de, .95)),
  azulejo: () => una('azu', () => std(0xffffff, .25, { map: mapa(azulejos(), 80) })),
  piso: () => una('pis', () => std(0xffffff, .42, { map: mapa(piso(), 240) })),
  led: () => una('led', () => { const m = new T.MeshBasicMaterial({ color: 0xffe2b4, toneMapped: false }); m.userData.liviano = true; return m; }),
  brillo: () => una('bri', () => { const m = new T.MeshBasicMaterial({ map: brillo(), transparent: true, blending: T.AdditiveBlending, depthWrite: false }); m.userData.liviano = true; return m; }),
  liso: (c, r = .75) => una('l' + c + r, () => std(c, r)),
};

/* ---- Piezas ---- */
/* Las texturas se apoyan según la posición real, así la veta tiene el mismo tamaño en todas las placas. */
function apoyarTextura(g, mat, acostada) {
  const m = mat.map; if (!m || !m.userData.w) return;
  const { w, h } = m.userData, p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, du = azar() * 3, dv = azar() * 3;
  const fijo = mat === M.piso() || mat === M.azulejo() || mat === M.granito();
  for (let i = 0; i < p.count; i += 3) {
    let nx = 0, ny = 0, nz = 0;
    for (let j = i; j < i + 3; j++) { nx += Math.abs(n.getX(j)); ny += Math.abs(n.getY(j)); nz += Math.abs(n.getZ(j)); }
    for (let j = i; j < i + 3; j++) {
      let a, b;
      if (nz >= nx && nz >= ny) { a = p.getX(j); b = p.getY(j); } else if (nx >= ny) { a = p.getZ(j); b = p.getY(j); } else { a = p.getX(j); b = p.getZ(j); if (acostada) [a, b] = [b, a]; }
      if (acostada && ny < Math.max(nx, nz)) [a, b] = [b, a];
      uv.setXY(j, a / w + (fijo ? 0 : du), b / h + (fijo ? 0 : dv));
    }
  }
}
/* Placa con la esquina de abajo, atrás y a la izquierda en (x, y, z) */
function caja(G, w, h, d, x, y, z, mat, { canto = .12, acostada = false } = {}) {
  if (w <= 0 || h <= 0 || d <= 0) return null;
  const r = Math.min(canto, w / 3, h / 3, d / 3);
  let g = r > .05 ? new T.RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d);
  if (g.index) g = g.toNonIndexed();
  g.translate(x + w / 2, y + h / 2, z + d / 2);
  apoyarTextura(g, mat, acostada);
  const o = new T.Mesh(g, mat); G.add(o); return o;
}
function cilindro(G, r1, r2, h, x, y, z, mat, eje = 'y', lados = 24) {
  const g = new T.CylinderGeometry(r1, r2, h, lados).toNonIndexed();
  if (eje === 'x') g.rotateZ(Math.PI / 2); if (eje === 'z') g.rotateX(Math.PI / 2);
  g.translate(x, y, z); const o = new T.Mesh(g, mat); G.add(o); return o;
}
/* Junta en una sola malla todo lo que comparte material: el celular dibuja 20 cosas y no 400. */
function fundir(G) {
  const por = new Map();
  [...G.children].forEach(o => { if (o.isMesh) { if (!por.has(o.material)) por.set(o.material, []); por.get(o.material).push(o); G.remove(o); } else if (o.isGroup) fundir(o); });
  por.forEach((L, mat) => {
    const g = new T.BufferGeometry();
    [['position', 3], ['normal', 3], ['uv', 2]].forEach(([k, n]) => {
      const a = new Float32Array(L.reduce((s, o) => s + o.geometry.attributes[k].array.length, 0)); let i = 0;
      L.forEach(o => { a.set(o.geometry.attributes[k].array, i); i += o.geometry.attributes[k].array.length; });
      g.setAttribute(k, new T.Float32BufferAttribute(a, n));
    });
    L.forEach(o => o.geometry.dispose());
    const o = new T.Mesh(g, mat); o.castShadow = o.receiveShadow = !mat.userData.liviano; G.add(o);
  });
}

/* ---- Armado ---- */
const E = 1.8, CANAL = 4, LUZ = .2; // espesor de placa y luz de cada lado del frente
function taller(R) {
  const raiz = new T.Group(), moviles = [], cotas = [], frente = M.tono(tonoDe(R)), gola = R.frente === 'gola';
  const grupo = (x = 0, y = 0, z = 0, giro = 0, de = raiz) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = giro; de.add(g); return g; };

  /* Canal hundido de la misma placa, con la sombra que le hace lo que tiene arriba */
  const canal = (G, x, y, w, z, mat) => { caja(G, w, CANAL + LUZ, .6, x, y, z - .5, mat, { canto: 0, acostada: true }); caja(G, w, 1.5, .1, x, y + CANAL + LUZ - 1.5, z + .1, M.oscuro(), { canto: 0 }); };
  /* tir: dónde se agarra ('arriba', 'abajo', 'lado') */
  function puerta(G, x, y, w, h, z, { der = false, tir = 'arriba', mat = frente, espejo = false } = {}) {
    const P = grupo(der ? x + w - LUZ : x + LUZ, y, z, 0, G), a = w - 2 * LUZ, b = h - 2 * LUZ, x0 = der ? -a : 0;
    // Sin manijas: el frente se acorta y deja a la vista un canal hundido de la misma placa, por donde se agarra.
    const cl = gola && tir === 'lado' ? CANAL / 2 : 0, cv = gola && tir !== 'lado' ? CANAL : 0;
    caja(P, a - cl, b - cv, E, x0 + (der ? cl : 0), LUZ + (tir === 'abajo' ? cv : 0), 0, mat);
    if (espejo) caja(P, a - 6, b - 6, .5, x0 + 3, LUZ + 3, E, M.espejo(), { canto: 0 });
    const xl = der ? x0 : x0 + a;
    if (gola) {
      if (tir === 'lado') caja(G, CANAL / 2 + LUZ, h, .6, der ? x : x + w - CANAL / 2 - LUZ, y, z - .5, frente, { canto: 0 });
      else canal(G, x, tir === 'arriba' ? y + h - CANAL - LUZ : y, w, z, mat);
    } else {
      const largo = tir === 'lado' ? Math.min(32, b * .3) : Math.min(16, b * .4), xm = der ? xl + 4 : xl - 5;
      const ym = tir === 'arriba' ? LUZ + b - largo - 5 : tir === 'abajo' ? LUZ + 5 : Math.max(LUZ + 5, Math.min(100 - y, LUZ + b - largo - 5) - largo / 2);
      caja(P, 1, largo, 1, xm, ym, E + 2, M.manija(), { canto: .3 });
      [ym + 1.5, ym + largo - 2.3].forEach(q => caja(P, .8, .8, 2.2, xm + .1, q, E, M.manija(), { canto: 0 }));
    }
    moviles.push({ o: P, t: 'giro', v: (der ? 1 : -1) * 1.75 });
  }
  function puertas(G, x, y, w, h, z, o = {}) {
    if (w <= 62) return puerta(G, x, y, w, h, z, o);
    puerta(G, x, y, w / 2, h, z, o); puerta(G, x + w / 2, y, w / 2, h, z, { ...o, der: true, espejo: false });
  }
  function cajon(G, x, y, w, h, z, prof, mat = frente) {
    const C = grupo(x, y, z, 0, G), a = w - 2 * LUZ, b = h - 2 * LUZ, d = Math.min(prof - 4, 50), ch = Math.max(5, b - (gola ? 10 : 7)), i = M.interior();
    caja(C, a, gola ? b - CANAL : b, E, LUZ, LUZ, 0, mat, { acostada: false });
    const x0 = E + 1.4, wi = w - 2 * x0;
    caja(C, wi, 1.2, d, x0, 2.4, -d, i, { canto: 0 }); caja(C, 1.4, ch, d, x0, 2.4, -d, i, { canto: 0 }); caja(C, 1.4, ch, d, x0 + wi - 1.4, 2.4, -d, i, { canto: 0 }); caja(C, wi, ch, 1.4, x0, 2.4, -d, i, { canto: 0 });
    if (gola) canal(G, x, y + h - CANAL - LUZ, w, z, mat);
    else { const l = Math.min(20, a * .5), ym = LUZ + b - Math.min(5.5, b * .45); caja(C, l, 1, 1, w / 2 - l / 2, ym, E + 2, M.manija(), { canto: .3 }); [w / 2 - l / 2 + 1.5, w / 2 + l / 2 - 2.3].forEach(q => caja(C, .8, .8, 2.2, q, ym + .1, E, M.manija(), { canto: 0 })); }
    moviles.push({ o: C, t: 'z', base: z, v: d * (.42 + .22 * azar()) });
  }
  function cajonera(G, x, y, w, h, z, prof, n) { for (let i = 0; i < n; i++) { cajon(G, x, y + h / n * i, w, h / n, z, prof); if (i) caja(G, w - 1, 1.4, .3, x + .5, y + h / n * i - .7, z - .4, M.oscuro(), { canto: 0 }); } }
  /* Caja abierta al frente */
  function cuerpo(G, x, y, w, h, d, { mat = M.interior(), estantes = 0, fondo = mat } = {}) {
    caja(G, E, h, d, x, y, 0, mat, { canto: 0 }); caja(G, E, h, d, x + w - E, y, 0, mat, { canto: 0 });
    caja(G, w - 2 * E, E, d, x + E, y, 0, mat, { canto: 0, acostada: true }); caja(G, w - 2 * E, E, d, x + E, y + h - E, 0, mat, { canto: 0, acostada: true });
    caja(G, w - 2 * E, h - 2 * E, .6, x + E, y + E, .2, fondo, { canto: 0 });
    if (mat !== frente) [[x, E, h, y], [x + w - E, E, h, y], [x, w, E, y], [x, w, E, y + h - E]].forEach(([a, b, c, q]) => caja(G, b, c, .4, a, q, d - .3, frente, { canto: 0 })); // canto del color del frente
    for (let i = 1; i <= estantes; i++) caja(G, w - 2 * E, E, d - 2, x + E, y + h * i / (estantes + 1) - E / 2, .5, mat, { canto: 0, acostada: true });
  }
  const partir = (a, b, ideal) => { const n = Math.max(1, Math.round((b - a) / ideal)), w = (b - a) / n; return Array.from({ length: n }, (_, i) => [a + w * i, w]); };

  /* ---- Mesada, pileta, anafe ---- */
  function mesada(G, x0, x1, pil, d = 62) {
    const mat = R.mesada === 'no' ? M.fantasma() : R.mesada === 'laminado' ? M.laminado() : M.granito(), y = 87, h = 3, c = { canto: .3 };
    if (pil === undefined) caja(G, x1 - x0, h, d, x0, y, 0, mat, c);
    else {
      const w = Math.min(52, (x1 - x0) - 10), a = pil - w / 2, z0 = 12, z1 = 50, i = { canto: 0 };
      caja(G, a - x0, h, d, x0, y, 0, mat, i); caja(G, x1 - a - w, h, d, a + w, y, 0, mat, i); caja(G, w, h, z0, a, y, 0, mat, i); caja(G, w, h, d - z1, a, y, z1, mat, i);
      const s = M.acero(), f = 17;
      caja(G, w, .6, z1 - z0, a, 89 - f, z0, s, i); caja(G, .6, f, z1 - z0, a, 90 - f, z0, s, i); caja(G, .6, f, z1 - z0, a + w - .6, 90 - f, z0, s, i); caja(G, w, f, .6, a, 90 - f, z0, s, i); caja(G, w, f, .6, a, 90 - f, z1 - .6, s, i);
      cilindro(G, 2.4, 2.4, .4, pil, 89.8 - f, 31, M.oscuro());
      /* grifería */
      cilindro(G, 1.3, 1.6, 26, pil, 103, 7, s); const cu = new T.TorusGeometry(7, 1.1, 10, 20, Math.PI).toNonIndexed(); cu.rotateY(-Math.PI / 2); cu.translate(pil, 116, 14); G.add(new T.Mesh(cu, s)); cilindro(G, 1.1, 1.1, 5, pil, 113.5, 21, s); caja(G, 6, 1, 1.4, pil + 1, 98, 6.4, s);
    }
    if (R.mesada !== 'no') caja(G, x1 - x0, 5, 1.6, x0, 90, 0, mat, { canto: 0 });
  }
  function anafe(G, cx) {
    caja(G, 56, .7, 48, cx - 28, 90, 7, M.vidrio(), { canto: .2 });
    [[-14, 19, 9], [14, 19, 7], [-14, 42, 7], [14, 42, 9]].forEach(([a, z, r]) => { const g = new T.TorusGeometry(r, .25, 6, 32).toNonIndexed(); g.rotateX(Math.PI / 2); g.translate(cx + a, 90.75, z); G.add(new T.Mesh(g, M.liso(0x8b8d90, .4))); });
  }
  function horno(G, x, y, w, z) {
    const h = 59.5, m = M.acero(); caja(G, w - .4, h, 3, x + .2, y, z - 1, m); caja(G, w - 9, 36, .5, x + 4.5, y + 6, z + 2, M.vidrio(), { canto: 0 }); caja(G, w - 8, 1.6, 1.6, x + 4, y + 45, z + 4.2, m, { canto: .5 });
    [x + 6, x + w - 7.5].forEach(q => caja(G, 1.4, 1.4, 3, q, y + 45.1, z + 1.8, m, { canto: 0 })); caja(G, 14, 5, .4, x + w / 2 - 7, y + 50.5, z + 2, M.vidrio(), { canto: 0 });
    [.16, .28, .72, .84].forEach(k => cilindro(G, 1.8, 2, 2.4, x + w * k, y + 53, z + 3, M.oscuro(), 'z', 20));
    caja(G, w - 4, h - 3, z - 3, x + 2, y + 1.5, 1, M.oscuro(), { canto: 0 });
  }
  /* Tapa a la vista en la punta de un tramo */
  const costado = (G, x, y, h, d) => caja(G, E, h, d, x, y, 0, frente);

  /* Bajo mesada de x0 a x1. fn: {pileta, anafe, horno, cajonera, vacia:[a,b]}. Devuelve dónde quedaron. */
  function bajo(G, x0, x1, fn = {}, punta = [1, 1]) {
    const F = 58, d = F - E, y = 10, h = 77, L = partir(x0, x1, 60), n = L.length, r = {};
    let ip = fn.pileta ? Math.min(n - 1, Math.floor(n * (fn.anafe ? .28 : .5))) : -1, ia = fn.anafe ? Math.floor(n * (fn.pileta ? .74 : .5)) : -1;
    if (ia === ip && ia >= 0) { if (n > 1) ia = ip + 1; else ia = -1; }
    const libres = L.map((_, i) => i).filter(i => i !== ip && i !== ia);
    let conHorno = fn.horno && ia >= 0, ic = libres.length ? libres[libres.length > 1 && ia > 0 && libres.includes(ia - 1) ? libres.indexOf(ia - 1) : 0] : -1;
    if (ic < 0 && fn.cajonera && R.cajones && R.cajones !== 'pocos') { conHorno = false; ic = ia >= 0 ? ia : -1; }
    caja(G, x1 - x0, 10, 1.5, x0, 0, F - 7, M.zocalo(), { canto: 0 });
    L.forEach(([x, w], i) => {
      if (i === ip) r.pileta = x + w / 2; if (i === ia) r.anafe = [x, w];
      cuerpo(G, x, y, w, h, d, { estantes: i === ip || (i === ia && conHorno) ? 0 : 1 });
      if (i === ia && conHorno) { const o = Math.min(w, 60); if (w > 60.5) caja(G, w - o, h, E, x + o, y, d, frente); horno(G, x, y + h - 60, o, d + E); cajon(G, x, y, o, h - 60.5, d, d); return; }
      if (R.cajones === 'muchos' && i !== ip) return cajonera(G, x, y, w, h, d, d, 3);
      if (i === ic && fn.cajonera && R.cajones === 'cajonera') return cajonera(G, x, y, w, h, d, d, 4);
      if (i === ic && fn.cajonera) { cajon(G, x, y + h - 18, w, 18, d, d); return puertas(G, x, y, w, h - 18, d); }
      puertas(G, x, y, w, h, d, { der: i % 2 === 1 });
    });
    if (punta[0]) costado(G, x0 - .1, 0, 87, F); if (punta[1]) costado(G, x1 - E + .1, 0, 87, F);
    return r;
  }
  function alacena(G, x0, x1, hueco, punta = [1, 1]) {
    const y = 147, h = 70, d = 33, S = hueco && hueco[0] >= x0 - 1 && hueco[0] + hueco[1] <= x1 + 1 ? hueco : null;
    const tramo = (a, b, yy, hh) => { if (b - a < 8) { if (b - a > .5) caja(G, b - a, hh, d + E, a, yy, 0, frente); return; } partir(a, b, 52).forEach(([x, w], i) => { cuerpo(G, x, yy, w, hh, d, { estantes: hh > 50 ? 1 : 0 }); puertas(G, x, yy, w, hh, d, { der: i % 2 === 1, tir: 'abajo' }); }); };
    if (S) {
      const [a, w] = S; tramo(x0, a, y, h); tramo(a, a + w, y + 20, h - 20); tramo(a + w, x1, y, h);
      caja(G, w - 1, 5, 47, a + .5, y + 14.5, 0, M.acero(), { canto: .4 }); caja(G, w - 12, .5, 34, a + 6, y + 14.2, 8, M.oscuro(), { canto: 0 });
    } else tramo(x0, x1, y, h);
    if (tonoDe(R) !== 'blanco') caja(G, x1 - x0, .5, d + E, x0, y + h, 0, frente, { canto: 0, acostada: true });
    if (punta[0]) costado(G, x0 - .1, S && Math.abs(S[0] - x0) < 1 ? y + 20 : y, S && Math.abs(S[0] - x0) < 1 ? h - 20 : h, d + E);
    if (punta[1]) { const c = S && Math.abs(S[0] + S[1] - x1) < 1; costado(G, x1 - E + .1, c ? y + 20 : y, c ? h - 20 : h, d + E); }
  }
  function torre(G, x, w, tipo) {
    const F = 60, d = F - E, H = 217;
    caja(G, E, H, F, x, 0, 0, frente); caja(G, E, H, F, x + w - E, 0, 0, frente); caja(G, w, E, F, x, H - E, 0, frente, { acostada: true }); caja(G, w - 2 * E, 10, 1.5, x + E, 0, F - 7, M.zocalo(), { canto: 0 });
    const xi = x + E, wi = w - 2 * E;
    if (tipo === 'horno') {
      caja(G, wi, E, d, xi, 10, 0, M.interior(), { canto: 0 }); caja(G, wi, E, d, xi, 68, 0, M.interior(), { canto: 0 }); caja(G, wi, E, d, xi, 130.5, 0, M.interior(), { canto: 0 }); caja(G, wi, H, .6, xi, 0, .2, M.interior(), { canto: 0 }); caja(G, wi, E, d - 3, xi, 172, 0, M.interior(), { canto: 0 });
      cajonera(G, xi, 10, wi, 59, d, d, 2); horno(G, xi, 70, wi, d); puerta(G, xi, 131, wi, H - E - 131, d, { tir: 'abajo' });
    } else {
      const m = M.acero(), hb = 178; caja(G, wi - 1.6, hb, F + 3, xi + .8, 4, 1, m, { canto: .8 }); caja(G, wi - 1.6, .7, 1, xi + .8, 122, F + 3.4, M.oscuro(), { canto: 0 });
      caja(G, 1.8, 34, 1.8, xi + 5, 127, F + 7, m, { canto: .6 }); caja(G, 1.8, 44, 1.8, xi + 5, 73, F + 7, m, { canto: .6 }); [129, 157, 76, 113].forEach(q => caja(G, 1.2, 1.2, 3.6, xi + 5.3, q, F + 3.8, m, { canto: 0 }));
      caja(G, wi, E, d, xi, 185, 0, M.interior(), { canto: 0 }); caja(G, wi, 30, .6, xi, 185, .2, M.interior(), { canto: 0 }); puertas(G, xi, 185.5, wi, H - E - 185.5, d, { tir: 'abajo' });
    }
  }

  /* ---- Cosas de la casa, para dar escala ---- */
  function planta(G, x, y, z, s = 1) {
    cilindro(G, 5.5 * s, 4.2 * s, 9 * s, x, y + 4.5 * s, z, M.liso(0xc46a46, .8)); cilindro(G, 4.9 * s, 4.9 * s, .4, x, y + 9 * s, z, M.liso(0x4a3527, 1));
    for (let i = 0; i < 26; i++) { const a = azar() * 6.283, k = .3 + azar() * .9, g = new T.SphereGeometry(3.1 * s, 7, 5).toNonIndexed(); g.scale(.62, 1.35, .2); g.rotateX(k); g.translate(0, (4 + azar() * 8) * s, 0); g.rotateY(a); g.translate(x + Math.sin(a) * k * 5 * s, y + 10 * s, z + Math.cos(a) * k * 5 * s); G.add(new T.Mesh(g, M.liso(i % 3 ? 0x5f7f4e : 0x7c9a63, .8))); }
  }
  const TAPAS = [0xb9573a, 0x5d7560, 0xd9c7a6, 0x3d4b5c, 0xe9e2d4, 0x8a5a3a, 0xc99a4b];
  function libros(G, x, y, w, alto, d) {
    const tope = Math.min(alto - 3, 27); if (tope < 12) return; const modo = Math.floor(azar() * 4);
    if (modo === 3) { if (w > 24) { const r = Math.min(6, w / 5); cilindro(G, r * .55, r, Math.min(tope, 20), x + w * .32, y + Math.min(tope, 20) / 2, d * .55, M.liso(0xd8cdbb, .7)); for (let i = 0; i < 3; i++) caja(G, 22, 3, 15, x + w * .32 + r + 4, y + i * 3, d * .3, M.liso(TAPAS[Math.floor(azar() * 7)]), { canto: 0 }); } return; }
    let a = modo === 1 ? w * .4 : 2; const fin = modo === 1 ? w - 2 : w * (.5 + azar() * .4);
    while (a < fin - 4) { const g = 2 + azar() * 2.6, h = tope * (.72 + azar() * .26), p = 14 + azar() * 5; caja(G, g, h, p, x + a, y, d - p - 3, M.liso(TAPAS[Math.floor(azar() * 7)]), { canto: 0 }); a += g + .15; }
  }
  function ropa(G, x, y, w, d, largo) {
    cilindro(G, 1.3, 1.3, w, x + w / 2, y, d / 2, M.acero(), 'x', 14); let a = 7; const C = [0xe8e1d3, 0x6b7f8c, 0xb7a58d, 0x4b4f57, 0xc98f74, 0xf4f0e8, 0x7d8b6f];
    while (a < w * .82) { const l = largo * (.72 + azar() * .28), c = M.liso(C[Math.floor(azar() * 7)], .95); caja(G, 2.6, l, 38, x + a, y - 7 - l, d / 2 - 19, c, { canto: 1.1 }); cilindro(G, .25, .25, 6, x + a + 1.3, y - 3.6, d / 2, M.acero(), 'y', 6); a += 4.2 + azar() * 3.4; }
  }
  function doblada(G, x, y, w, d) { const C = [0xe8e1d3, 0x8fa0a8, 0xc7b295, 0xc98f74, 0x5f6b62]; for (let a = 4; a + 26 < w; a += 30) { const n = 2 + Math.floor(azar() * 4); for (let i = 0; i < n; i++) caja(G, 25, 3.2, 32, x + a + azar(), y + i * 3.4, d - 38, M.liso(C[Math.floor(azar() * 5)], .95), { canto: .9 }); } }
  function lavarropas(G, x, superior) {
    const b = M.liso(0xf4f4f2, .35);
    if (superior) { caja(G, 40, 86, 58, x, 1, 2, b, { canto: 1 }); caja(G, 38, 2, 40, x + 1, 87, 18, M.liso(0xdfe0df, .4), { canto: .5 }); caja(G, 38, 7, 13, x + 1, 87, 3, b, { canto: .6 }); caja(G, 12, 3, .5, x + 6, 89, 16, M.vidrio(), { canto: 0 }); return; }
    caja(G, 59.5, 84.5, 55, x, 1, 2, b, { canto: 1 }); caja(G, 56, 10, .5, x + 1.8, 73, 57, M.liso(0xe3e4e3, .4), { canto: 0 });
    const g = new T.TorusGeometry(17, 2.4, 14, 44).toNonIndexed(); g.translate(x + 29.7, 40, 58); G.add(new T.Mesh(g, M.acero())); cilindro(G, 16, 16, 1.6, x + 29.7, 40, 57.6, M.vidrio(), 'z', 40); cilindro(G, 3, 3.2, 2, x + 44, 78, 58, M.acero(), 'z', 24); caja(G, 15, 4, .5, x + 6, 76, 57.3, M.vidrio(), { canto: 0 });
  }
  function tele(G, cx, y, w, z) { const h = w * .565; caja(G, w, h, 3, cx - w / 2, y, z, M.oscuro(), { canto: .3 }); caja(G, w - 1.6, h - 1.6, .3, cx - w / 2 + .8, y + .8, z + 3, M.vidrio(), { canto: 0 }); return h; }
  function tira(G, x, y, w, z, abre = 34) {
    caja(G, w, .6, 1, x, y, z, M.led(), { canto: 0 });
    const g = new T.PlaneGeometry(w * 1.12, abre * 2).toNonIndexed(); g.translate(x + w / 2, y, z + .4); G.add(new T.Mesh(g, M.brillo()));
  }
  /* ---- Cuarto ---- */
  function plano(G, w, h, x, y, z, giro, mat) {
    const g = new T.PlaneGeometry(w, h).toNonIndexed(); g.translate(x + w / 2, y + h / 2, 0); apoyarTextura(g, mat);
    const o = new T.Mesh(g, mat), P = grupo(0, 0, 0, 0); P.position.copy(z); P.rotation.y = giro; P.add(o); return P;
  }
  const V = (x, y, z) => new T.Vector3(x, y, z);
  function cuarto(x0, x1, prof, alto, { izq = false, der = false, azulejo = 0 } = {}) {
    const p = M.pared(); plano(raiz, x1 - x0, alto, 0, 0, V(x0, 0, 0), 0, p);
    if (izq) plano(raiz, prof, alto, 0, 0, V(x0, 0, prof), Math.PI / 2, p); if (der) plano(raiz, prof, alto, 0, 0, V(x1, 0, 0), -Math.PI / 2, p);
    if (azulejo) { const a = M.azulejo(); plano(raiz, x1 - x0, azulejo, 0, 90, V(x0, 0, .3), 0, a); if (izq) plano(raiz, Math.min(prof, izq), azulejo, prof - Math.min(prof, izq), 90, V(x0 + .3, 0, prof), Math.PI / 2, a); if (der) plano(raiz, Math.min(prof, der), azulejo, 0, 90, V(x1 - .3, 0, 0), -Math.PI / 2, a); }
    if (!izq) caja(raiz, 8, alto, 8, x0 - 8, 0, -8, p, { canto: 0 }); if (!der) caja(raiz, 8, alto, 8, x1, 0, -8, p, { canto: 0 });
    caja(raiz, x1 - x0 + 16, 8, prof + 8, x0 - 8, -8, -8, M.piso(), { canto: 0 });
  }
  const cota = (a, b, texto) => cotas.push({ a, b, texto });

  const armado = {
    cocina() {
      const forma = R.forma || 'recta', corto = forma === 'U' ? 180 : forma === 'L' ? 120 : 100, W = Math.max(corto, R.pared * 100), izq = -W / 2, der = W / 2;
      const lado = forma === 'L' || forma === 'U' ? Math.min(Math.max(W, 130), W * .6 + 62) : 0, nt = +R.torre || 0, al = R.alacena;
      const G = grupo(izq), C = 65; // C: esquina ocupada por el otro tramo
      const cuantas = L => Math.max(0, Math.min(nt, Math.floor((L - 60) / 62)));
      const aT = t => t === 1 ? 70 : 60;
      cuarto(forma === 'L' ? izq : izq - (forma === 'U' ? 0 : 45), der + (forma === 'U' ? 0 : 45), Math.max(lado + 45, forma === 'isla' ? 330 : 190), 255, { izq: lado, der: forma === 'U' ? lado : 0, azulejo: 57 });
      if (forma === 'recta' || forma === 'isla') {
        let n = cuantas(W), t = n === 2 && W < 230 ? [60, 60] : [60, 70].slice(0, n), fin = W - t.reduce((a, b) => a + b, 0);
        const p = bajo(G, 0, fin, { pileta: 1, anafe: 1, horno: !n, cajonera: 1 }, [1, !n]); mesada(G, 0, fin, p.pileta); if (p.anafe) anafe(G, p.anafe[0] + p.anafe[1] / 2);
        t.forEach((w, i) => { torre(G, fin + t.slice(0, i).reduce((a, b) => a + b, 0), w, i ? 'heladera' : 'horno'); });
        if (al === 'toda') alacena(G, 0, fin, p.anafe, [1, !n]); if (al === 'parte') { const a = p.anafe || [0, fin], q = Math.max(0, Math.min(a[0], fin - W * .45)); alacena(G, q, Math.min(fin, Math.max(a[0] + a[1], q + W * .45)), p.anafe, [1, !n]); }
        planta(G, Math.min(14, fin * .1), 90, 16, .9);
      } else {
        const U = forma === 'U', Gi = grupo(izq, 0, lado, Math.PI / 2), li = lado - C; // en Gi, x=0 es la punta y x=li la esquina
        const Gd = U ? grupo(der, 0, 0, -Math.PI / 2) : null;
        let n = nt, tA = 0, tD = 0, t2 = 0;
        if (!U) { tA = cuantas(W - C) ? 1 : 0; t2 = nt > 1 && W - C > 200 ? 1 : 0; } else { tA = nt && li > 118 ? 1 : 0; t2 = nt > 1 && li > 165 ? 1 : 0; tD = nt > 1 && !t2 && li > 128 ? 1 : 0; }
        const finA = U ? W - C : W - (tA ? 60 : 0) - (t2 ? 70 : 0);
        /* fondo */
        const p = bajo(G, C, finA, U ? { pileta: 1, cajonera: li < 100 } : { anafe: 1, horno: !tA, cajonera: 1 }, [0, !U && !tA]);
        caja(G, 5, 87, 58, 60, 0, 0, frente); caja(G, 60, 77, 60, 0, 10, 0, frente, { canto: 0 }); if (U) { caja(G, 5, 87, 58, W - C, 0, 0, frente); caja(G, 60, 77, 60, W - 60, 10, 0, frente, { canto: 0 }); }
        mesada(G, 0, U ? W : finA, p.pileta); if (p.anafe) anafe(G, p.anafe[0] + p.anafe[1] / 2);
        if (!U) { if (tA) torre(G, finA, 60, 'horno'); if (t2) torre(G, finA + 60, 70, 'heladera'); }
        /* costado izquierdo */
        const i0 = U && tA ? (t2 ? 130 : 60) : 0, q = bajo(Gi, i0, li, U ? { cajonera: 1 } : { pileta: 1 }, [!i0, 0]); caja(Gi, 5, 87, 58, li, 0, 0, frente); mesada(Gi, i0, lado - 62, q.pileta); if (i0) torre(Gi, i0 - 60, 60, 'horno'); if (U && t2) torre(Gi, 0, 70, 'heladera');
        let r = {};
        if (U) { const f = li + C - (tD ? 70 : 0); r = bajo(Gd, C, f, { anafe: 1, horno: !tA, cajonera: 0 }, [0, !tD]); caja(Gd, 5, 87, 58, 60, 0, 0, frente); mesada(Gd, 62, f); if (r.anafe) anafe(Gd, r.anafe[0] + r.anafe[1] / 2); if (tD) torre(Gd, f, 70, 'heladera'); if (al === 'toda') alacena(Gd, 40, f, r.anafe, [0, !tD]); }
        if (al) { if (al !== 'no') { alacena(G, U ? 40 : 0, U ? W - 40 : finA, p.anafe, [0, !U && !tA]); if (U) { caja(G, 40, 70, 35, 0, 147, 0, frente); caja(G, 40, 70, 35, W - 40, 147, 0, frente); } } if (al === 'toda') { alacena(Gi, i0, lado - 40, null, [!i0, 0]); caja(Gi, 5, 70, 35, lado - 40, 147, 0, frente); } }
        planta(G, 30, 90, 28, 1);
      }
      if (forma === 'isla') {
        const I = grupo(75, 0, 255, Math.PI), d = 60; // los frentes miran a la cocina
        partir(0, 150, 50).forEach(([x, w]) => { cuerpo(I, x, 10, w, 77, d - E, { estantes: 1 }); if (R.cajones === 'muchos') cajonera(I, x, 10, w, 77, d - E, d, 3); else puertas(I, x, 10, w, 77, d - E); });
        caja(I, 150, 10, d - 8, 0, 0, 2, M.zocalo(), { canto: 0 }); costado(I, -.1, 0, 87, d); costado(I, 150 - E + .1, 0, 87, d); caja(I, 150, 87, E, 0, 0, -E, frente);
        const mat = R.mesada === 'no' ? M.fantasma() : R.mesada === 'laminado' ? M.laminado() : M.granito(); caja(I, 154, 3, 92, -2, 87, -30, mat, { canto: .3 });
        [38, 112].forEach(x => { const z = -34, m = M.manija(); cilindro(I, 17, 16, 4, x, 65, z, M.tono('roble'), 'y', 32); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const g = new T.CylinderGeometry(.9, .9, 64, 8).toNonIndexed(); g.rotateZ(-a * .11); g.rotateX(b * .11); g.translate(x + a * 13, 32, z + b * 13); I.add(new T.Mesh(g, m)); }); });
        planta(I, 24, 90, 12, 1);
      }
      if (W === R.pared * 100) cota(V(izq, 0, forma === 'isla' ? 300 : lado ? lado + 12 : 74), V(der, 0, forma === 'isla' ? 300 : lado ? lado + 12 : 74), num(R.pared));
      return { az: forma === 'L' ? .5 : forma === 'U' ? .16 : .42, el: forma === 'U' ? .5 : forma === 'isla' ? .42 : .3, alto: nt || (al && al !== 'no') ? 217 : 118 };
    },

    placard() {
      const W = R.pancho * 100, H = (R.palto || 2.4) * 100, D = 60, sin = R.puertas === 'sin', corr = R.puertas !== 'batientes' && !sin, comp = R.interior === 'completo', G = grupo(-W / 2);
      cuarto(-W / 2, W / 2, 150, H + 6, { izq: 1, der: 1 });
      const d = sin ? D : corr ? D - 8 : D - E, y0 = 8, mal = H - 42;
      caja(G, W, y0, 1.5, 0, 0, d - 4, frente, { canto: 0, acostada: true }); caja(G, W, E, d, 0, y0, 0, frente, { canto: 0, acostada: true }); caja(G, W, 3, D, 0, H - 3, 0, frente, { canto: 0, acostada: true }); caja(G, W, H, .6, 0, 0, .2, frente, { canto: 0 });
      const S = partir(0, W, 90); S.forEach(([x], i) => { if (i) caja(G, E, H - 11, d, x - E / 2, y0, 0, frente, { canto: 0 }); }); caja(G, E, H, D, 0, 0, 0, frente, { canto: 0 }); caja(G, E, H, D, W - E, 0, 0, frente, { canto: 0 });
      S.forEach(([x, w], i) => {
        const a = x + E, b = w - 2 * E, est = y => caja(G, b, E, d - 3, a, y, .5, frente, { canto: 0, acostada: true }), piso0 = y0 + E;
        est(mal); if (comp && b > 40) for (let q = 5; q + 34 < b; q += 40) caja(G, 34, 24, 34, a + q, mal + E, d - 42, M.liso(i % 2 ? 0xd9c9ae : 0xc4b393, .9), { canto: .8 }); else doblada(G, a, mal + E, b, d);
        const tipo = comp ? ['cajones', 'estantes', 'doble', 'cajones', 'doble'][i % 5] : S.length > 1 && i === S.length - 1 ? 'estantes' : 'barral';
        if (tipo === 'barral') { ropa(G, a, mal - 7, b, d, 100); if (S.length === 1) { est(58); est(34); doblada(G, a, 34 + E, b, d); } }
        if (tipo === 'doble') { ropa(G, a, mal - 7, b, d, 78); est((mal + y0) / 2); ropa(G, a, (mal + y0) / 2 - 7, b, d, 70); }
        if (tipo === 'cajones') { const h = 66; est(piso0 + h); const f = sin ? d - E : d - 3 - E; cajonera(G, a, piso0, b, h, f, f - 4, 3); ropa(G, a, mal - 7, b, d, 92); if (S.length === 1) doblada(G, a, piso0 + h + E, b * .6, d); }
        if (tipo === 'estantes') {
          const z = comp ? 62 : piso0, n = 4; if (comp) { est(z); [18, 42].forEach(y => { const t = grupo(a, y, 6, 0, G); t.rotation.x = .32; caja(t, b, E, d - 14, 0, 0, 0, frente, { canto: 0, acostada: true }); for (let q = 5; q + 9 < b; q += 11) caja(t, 8.5, 6, 26, q, E, d - 44, M.liso([0x3b3a39, 0xb48a63, 0xe9e4da, 0x7a4b34][Math.floor(q / 22) % 4], .7), { canto: 1.8 }); }); }
          for (let k = 0; k < n; k++) { const y = z + (mal - z) * k / n; if (k) est(y); doblada(G, a, y + E, b, d); }
        }
      });
      if (corr) {
        const n = W <= 240 ? 2 : Math.ceil(W / 120), w = W / n, a = w + (n > 1 ? 2.5 : 0);
        caja(G, W, 1, 7, 0, y0 + E - .2, d + .5, M.alu(), { canto: 0 }); caja(G, W, 4, 7.6, 0, H - 7, d + .4, M.alu(), { canto: 0 });
        for (let i = 0; i < n; i++) {
          const z = d + 1 + (i % 2) * 3, x = i === n - 1 ? W - a : Math.max(0, w * i - (i ? 1.2 : 0)), P = grupo(x, 0, z, 0, G), y = y0 + E + 1, h = H - 8 - y, esp = R.espejo === 'si' && i === Math.min(1, n - 1);
          caja(P, a - 3, h, E, 1.5, y, 0, esp ? M.espejo() : frente, { canto: 0 }); caja(P, 2.6, h, 2.6, 0, y, -.2, M.alu(), { canto: .3 }); caja(P, 2.6, h, 2.6, a - 2.6, y, -.2, M.alu(), { canto: .3 });
          if (i % 2 === 0 && i + 1 < n) moviles.push({ o: P, t: 'x', base: x, v: w - 6 });
        }
      } else if (!sin) S.forEach(([x, w], i) => {
        const a = i ? x : E, b = (i === S.length - 1 ? W - E : x + w) - a, esp = R.espejo === 'si' && i === 0, tope = H - 3;
        if (comp) { puertas(G, a, y0, b, mal + E / 2 - y0, d, { tir: 'lado', espejo: esp }); puertas(G, a, mal + E / 2, b, tope - mal - E / 2, d, { tir: 'abajo' }); } else puertas(G, a, y0, b, tope - y0, d, { tir: 'lado', espejo: esp });
      });
      cota(V(-W / 2, 0, 84), V(W / 2, 0, 84), num(R.pancho)); cota(V(W / 2, 0, 74), V(W / 2, H, 74), num(R.palto || 2.4));
      return { az: .34, el: .1, alto: H };
    },

    lavadero() {
      const W = R.lmetros * 100, G = grupo(-W / 2), lv = R.lavarropas, F = 58; let a = 0;
      cuarto(-W / 2 - 40, W / 2 + 40, 180, 255, { azulejo: 57 });
      const hueco = lv === 'superior' ? 44 : 62, con = lv && lv !== 'no' && W >= hueco;
      if (con) { a = hueco; lavarropas(G, lv === 'superior' ? 2 : 1.6, lv === 'superior'); if (lv === 'frontal') costado(G, 0, 0, 87, F); }
      let p = {};
      if (W - a >= 25) { p = bajo(G, a, W, { pileta: W - a >= 40, cajonera: 0 }); } else if (con && lv === 'frontal') { costado(G, W - E, 0, 87, F); }
      if (lv === 'superior' && con) { if (W - a >= 25) mesada(G, a, W, p.pileta); } else mesada(G, 0, W, p.pileta);
      if (R.lalacena === 'si') { alacena(G, 0, W); [0, 1, 2].forEach(i => { if (W > 90) cilindro(G, 3.4, 3.6, 17 + i * 3, W - 14 - i * 9, 98 + i * 1.5, 16, M.liso([0xe9e2d4, 0x8fa58a, 0xc9a273][i], .5)); }); }
      else if (W > 90) planta(G, W - 16, 90, 18, 1);
      cota(V(-W / 2, 0, 74), V(W / 2, 0, 74), num(R.lmetros));
      return { az: .42, el: .22, alto: R.lalacena === 'si' ? 217 : 118 };
    },

    rack() {
      const W = R.rancho * 100, G = grupo(-W / 2), D = 40, d = D - E, y = 12, h = 42, g = R.rguardado, arr = R.rarriba, panel = arr === 'panel', led = R.luz === 'si', zp = panel ? 3 : 0;
      cuarto(-W / 2 - 50, W / 2 + 50, 170, 255); const Gm = zp ? grupo(0, 0, zp, 0, G) : G;
      if (panel) partir(0, W, 60).forEach(([x, w]) => caja(G, w - .3, 255, E, x + .15, 0, .6, frente, { canto: .2 }));
      caja(Gm, W - 12, y, D - 12, 6, 0, 3, M.oscuro(), { canto: 0 }); caja(Gm, W, E, D, 0, y + h, 0, frente, { acostada: true });
      const L = partir(0, W, 60); L.forEach(([x, w], i) => {
        const caj = g === 'cajones' || (g === 'mix' && (L.length > 2 ? i > 0 && i < L.length - 1 : i % 2)), ab = g === 'abierto';
        cuerpo(Gm, x, y, w, h, ab ? D - .3 : d, { mat: frente, estantes: ab || !caj ? 1 : 0 });
        if (ab) { libros(Gm, x + E, y + E, w - 2 * E, h / 2 - 2, D); } else if (caj) cajonera(Gm, x, y, w, h, d, d, 2); else puertas(Gm, x, y, w, h, d, { der: i >= L.length / 2 });
      });
      if (g && g !== 'abierto') { costado(Gm, -.1, y, h, D); costado(Gm, W - E + .1, y, h, D); }
      const wt = Math.max(60, Math.min(145, W * (arr === 'estantes' && W >= 200 ? .52 : .68))), ht = wt * .565, yt = 78;
      tele(Gm, W / 2, yt, wt, panel ? 1 : 3);
      if (led) { const q = tira; q(Gm, W / 2 - wt / 2 + 4, yt + ht - 4, wt - 8, .4, 40); q(Gm, W / 2 - wt / 2 + 4, yt + 4, wt - 8, .4, 40); q(Gm, 8, y - 1.5, W - 16, D - 7, 14); }
      if (arr === 'estantes') {
        const ya = Math.max(yt + ht + 14, 176); partir(0, W, 70).forEach(([x, w], i) => { cuerpo(G, x, ya, w, 36, 30, { mat: frente }); puertas(G, x, ya, w, 36, 30, { der: i % 2 === 1, tir: 'abajo' }); });
        if (W >= 200) { const l = (W - wt) / 2 - 14; [0, W - l].forEach(x => [92, 122, 150].forEach((yy, k) => { caja(G, l, E + .4, 24, x, yy, 0, frente, { acostada: true }); if (ya - yy > 24) libros(G, x, yy + E + .4, l, 27, 24); if (led) tira(G, x + 1, yy - .8, l - 2, 1, 16); })); }
        if (led) tira(G, 4, ya - .9, W - 8, 2, 26);
      }
      planta(Gm, Math.min(16, W * .08), y + h + E, 20, 1.1);
      cota(V(-W / 2, 0, 56), V(W / 2, 0, 56), num(R.rancho));
      return { az: .36, el: .16, alto: panel ? 250 : arr === 'estantes' ? 214 : 150 };
    },

    escritorio() {
      const W = R.eancho * 100, G = grupo(-W / 2), D = 60, H = 75, n = +R.ecajon || 0, L = R.etipo === 'L', led = R.luz === 'si', lado = L ? Math.max(60, W * .6) : 0, wc = Math.min(42, (W - 45) / Math.max(1, n));
      cuarto(-W / 2 - (L ? 0 : 45), W / 2 + 45, Math.max(180, D + lado + 40), 255, { izq: L ? 1 : 0 });
      caja(G, W, 2.5, D, 0, H - 2.5, 0, frente, { acostada: true }); const pata = (x, z = 2, d = D - 4) => caja(G, 2.5, H - 2.5, d, x, 0, z, frente);
      const der = n >= 1 && wc > 20, iz = n === 2 && wc > 20 && !L;
      const caj = x => { cuerpo(G, x, 4, wc, H - 7, D - 6, { mat: frente }); cajonera(G, x, 4, wc, H - 7, D - 6, D - 8, 3); caja(G, wc - 4, 4, D - 14, x + 2, 0, 5, M.oscuro(), { canto: 0 }); };
      if (der) caj(W - wc); else pata(W - 2.5); if (iz) caj(0); else pata(0); if (L && n === 2 && wc > 20) { const P = grupo(0, 0, D + lado, Math.PI / 2, G), w = Math.min(42, lado - 15); if (w > 22) { cuerpo(P, 0, 4, w, H - 7, D - 6, { mat: frente }); cajonera(P, 0, 4, w, H - 7, D - 6, D - 8, 3); caja(P, w - 4, 4, D - 14, 2, 0, 5, M.oscuro(), { canto: 0 }); } }
      caja(G, W - (der ? wc : 0) - (iz ? wc : 0), 30, E, iz ? wc : 0, H - 32.5, 3, frente, { acostada: true });
      if (L) { caja(G, D, 2.5, lado, 0, H - 2.5, D, frente); if (!(n === 2 && Math.min(42, lado - 15) > 22 && wc > 20)) caja(G, D - 4, H - 2.5, 2.5, 2, 0, D + lado - 2.5, frente); }
      if (R.etipo === 'biblio') { const y0 = 122, h = 92, d = 28; partir(0, W, 65).forEach(([x, w]) => { cuerpo(G, x, y0, w, h, d, { mat: frente, estantes: 2 }); for (let k = 0; k < 3; k++) { libros(G, x + E, y0 + h * k / 3 + (k ? E / 2 : E), w - 2 * E, h / 3 - 2, d); if (led) tira(G, x + 3, y0 + h * (k + 1) / 3 - E - .8, w - 6, 1.2, 20); } }); if (led) tira(G, 3, y0 - .8, W - 6, 2, 30); }
      else if (led) tira(G, 4, H + .4, W - 8, .4, 34);
      /* monitor, teclado y lámpara */
      const cx = iz || !der ? W / 2 : (W - wc) / 2 + 4, mw = Math.min(56, W * .5); caja(G, mw, mw * .56, 2, cx - mw / 2, H + 12, 18, M.oscuro(), { canto: .4 }); caja(G, mw - 2, mw * .56 - 2, .3, cx - mw / 2 + 1, H + 13, 20, M.vidrio(), { canto: 0 }); caja(G, 5, 14, 1.5, cx - 2.5, H, 16.5, M.alu()); caja(G, 22, 1, 16, cx - 11, H, 11, M.alu(), { canto: .3 }); caja(G, 42, 1.4, 13, cx - 21, H, 36, M.liso(0xe7e5e1, .5), { canto: .4 });
      if (W > 110) planta(G, W - 16, H, 18, 1);
      cota(V(-W / 2, 0, D + lado + 14), V(W / 2, 0, D + lado + 14), num(R.eancho));
      return { az: L ? .5 : .42, el: .26, alto: R.etipo === 'biblio' ? 214 : 112 };
    },

    biblio() {
      const W = R.bancho * 100, H = (R.balto || 1.8) * 100, G = grupo(-W / 2), D = H <= 100 ? 40 : 33, d = D - E, z = 7, led = R.luz === 'si', p = R.bpuertas, corte = p === 'abajo' ? (H <= 100 ? H * .55 : 78) : p === 'todas' ? H : 0;
      cuarto(-W / 2 - (H > 240 ? 30 : 50), W / 2 + (H > 240 ? 30 : 50), 160, 255);
      caja(G, W - 1, z, D - 6, .5, 0, 1, frente, { canto: 0, acostada: true });
      partir(0, W, 70).forEach(([x, w], i, T0) => {
        const n = Math.max(1, Math.round((H - z) / 36)), h = (H - z - E) / n; cuerpo(G, x, z, w, H - z, d, { mat: frente });
        for (let k = 0; k < n; k++) {
          const y = z + h * k; if (k) caja(G, w - 2 * E, E, d - .5, x + E, y, .5, frente, { canto: 0, acostada: true });
          if (y + h * .5 > corte) { libros(G, x + E, y + E, w - 2 * E, h - 3, d); if (led) tira(G, x + 3, y + h - .8, w - 6, 1.2, 20); }
        }
        const k0 = Math.round((corte - z) / h), top = p === 'abajo' ? z + h * Math.max(1, k0) + E : H, o = { der: i >= T0.length / 2 };
        if (p === 'abajo') puertas(G, x, z, w, top - z, d, { ...o, tir: 'arriba' });
        if (p === 'todas') { if (H > 200) { puertas(G, x, z, w, 200 - z, d, { ...o, tir: 'lado' }); puertas(G, x, 200, w, H - 200, d, { ...o, tir: 'abajo' }); } else puertas(G, x, z, w, H - z, d, { ...o, tir: H > 120 ? 'lado' : 'arriba' }); }
      });
      if (H < 200) planta(G, W - Math.min(16, W * .3), H, 16, 1.1);
      cota(V(-W / 2, 0, 50), V(W / 2, 0, 50), num(R.bancho)); cota(V(W / 2 + 8, 0, D), V(W / 2 + 8, H, D), num(R.balto || 1.8));
      return { az: .4, el: H <= 100 ? .24 : .12, alto: H };
    },
  };
  semilla = 4321;
  const vista = armado[R.tipo](); fundir(raiz);
  return { raiz, moviles, cotas, vista };
}

/* ---- Cotas: raya y medida ---- */
function dibujarCotas(L) {
  const G = new T.Group(), mat = una('cot', () => new T.LineBasicMaterial({ color: 0x8f5a2c, depthTest: false, transparent: true }));
  L.forEach(({ a, b, texto }) => {
    const vert = Math.abs(b.y - a.y) > 1, t = vert ? new T.Vector3(4, 0, 0) : new T.Vector3(0, 0, 4), y = vert ? 0 : 1;
    const pts = [a, b, a.clone().sub(t), a.clone().add(t), b.clone().sub(t), b.clone().add(t)].flatMap(p => [p.x, p.y + y, p.z]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); const l = new T.LineSegments(g, mat); l.renderOrder = 5; G.add(l);
    const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d');
    x.fillStyle = '#fffaf2'; x.beginPath(); x.roundRect(8, 8, 240, 80, 40); x.fill(); x.lineWidth = 4; x.strokeStyle = '#b9773f'; x.stroke(); x.fillStyle = '#2f2721'; x.font = '600 46px Figtree,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texto, 128, 51);
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: tx, depthTest: false, sizeAttenuation: false, toneMapped: false })); s.renderOrder = 6; s.position.copy(a).lerp(b, .5); s.position.y += y; G.add(s);
  });
  return G;
}

/* ---- Visor ---- */
export function crearVisor(caja3d, { alTocar } = {}) {
  const lienzo3d = new T.WebGLRenderer({ antialias: true });
  lienzo3d.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); lienzo3d.shadowMap.enabled = true; lienzo3d.shadowMap.type = T.PCFShadowMap; lienzo3d.shadowMap.autoUpdate = false;
  lienzo3d.toneMapping = T.NeutralToneMapping; lienzo3d.toneMappingExposure = 1;
  const el = lienzo3d.domElement; el.setAttribute('role', 'img'); caja3d.prepend(el);
  const esc = new T.Scene(); esc.background = new T.Color(0xe6dccb);
  const pm = new T.PMREMGenerator(lienzo3d); esc.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; esc.environmentIntensity = .5; pm.dispose();
  esc.add(new T.HemisphereLight(0xffffff, 0xcfc4b4, .5));
  const sol = new T.DirectionalLight(0xfff6ea, 1.55); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0006; sol.shadow.normalBias = 1.2; sol.shadow.radius = 5; esc.add(sol, sol.target);
  const cam = new T.PerspectiveCamera(30, 1, 10, 6000), ctr = new T.OrbitControls(cam, el);
  Object.assign(ctr, { enableDamping: true, enablePan: false, minPolarAngle: .35, maxPolarAngle: Math.PI / 2 - .02, minAzimuthAngle: -1.25, maxAzimuthAngle: 1.25, rotateSpeed: .7 });
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let obra = null, cotas = null, conCotas = true, abre = 0, meta = 0, tocado = false, pedido = 0, vaiven = 0, vivo = true, fijo = null, antes = 0;

  const pedir = () => { if (vivo && !pedido) pedido = requestAnimationFrame(cuadro); };
  function mover() {
    obra.moviles.forEach((m, i) => {
      const n = obra.moviles.length, r = n > 1 ? i / (n - 1) * .35 : 0, k = Math.min(1, Math.max(0, (abre - r) / .65)), s = k * k * (3 - 2 * k);
      if (m.t === 'giro') m.o.rotation.y = m.v * s; else m.o.position[m.t] = m.base + m.v * s;
    });
    lienzo3d.shadowMap.needsUpdate = true;
  }
  function cuadro(t) {
    pedido = 0; if (!vivo || !obra) return; const dt = Math.min(.05, (t - antes) / 1000 || .016); antes = t; let sigue = false;
    if (abre !== meta) { abre = quieto ? meta : meta > abre ? Math.min(meta, abre + dt / 1.3) : Math.max(meta, abre - dt / 1.1); mover(); sigue = abre !== meta; }
    if (vaiven > 0 && !tocado) { vaiven = Math.max(0, vaiven - dt / 2.6); const k = 1 - vaiven, s = 1 - Math.pow(1 - k, 3); mirar(obra.vista.az - .55 * (1 - s), obra.vista.el + .12 * (1 - s)); sigue = sigue || vaiven > 0; }
    if (ctr.update()) sigue = true;
    lienzo3d.render(esc, cam); if (sigue) pedir();
  }
  /* Distancia justa para que el mueble entre entero, en cualquier pantalla */
  function distancia(az, el2) {
    const { min, max } = fijo, c = new T.Vector3().addVectors(min, max).multiplyScalar(.5), z = new T.Vector3(Math.sin(az) * Math.cos(el2), Math.sin(el2), Math.cos(az) * Math.cos(el2)), x = new T.Vector3(Math.cos(az), 0, -Math.sin(az)), y = new T.Vector3().crossVectors(z, x);
    const tv = Math.tan(cam.fov * Math.PI / 360), th = tv * cam.aspect; let d = 0;
    for (let i = 0; i < 8; i++) { const p = new T.Vector3(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).sub(c), pz = p.dot(z); d = Math.max(d, pz + Math.abs(p.dot(x)) / th, pz + Math.abs(p.dot(y)) / tv); }
    return { c, z, d: d * 1.1 };
  }
  function mirar(az, el2) { const { c, z, d } = distancia(az, el2); ctr.target.copy(c); ctr.minDistance = d * .35; ctr.maxDistance = d * 1.5; cam.position.copy(c).addScaledVector(z, d); cam.lookAt(c); }
  const angulos = () => [ctr.getAzimuthalAngle(), Math.PI / 2 - ctr.getPolarAngle()];
  function tamano() {
    const w = caja3d.clientWidth, h = caja3d.clientHeight; if (!w || !h) return;
    lienzo3d.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const k = Math.min(.17, 62 / h) * .5359; if (cotas) cotas.children.forEach(o => { if (o.isSprite) o.scale.set(k * 256 / 96 * .62, k * .62, 1); });
    if (obra) { const [a, e] = tocado ? angulos() : [obra.vista.az, obra.vista.el]; if (!vaiven) mirar(a, e); } pedir();
  }
  const soltar = G => { esc.remove(G); G.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } }); };
  ctr.addEventListener('change', pedir);
  ctr.addEventListener('start', () => { vaiven = 0; if (!tocado) { tocado = true; if (alTocar) alTocar(); } pedir(); });
  const mira = new ResizeObserver(tamano); mira.observe(caja3d);

  return {
    armar(R) {
      const primera = !obra, ang = !primera && tocado ? angulos() : null, tipoAntes = obra && obra.clave;
      if (obra) soltar(obra.raiz); if (cotas) soltar(cotas);
      obra = taller(R); obra.clave = R.tipo + (R.forma || ''); esc.add(obra.raiz); cotas = dibujarCotas(obra.cotas); cotas.visible = conCotas; esc.add(cotas);
      el.setAttribute('aria-label', titulo(R) + ' en 3D');
      const an = R[ANCHO[R.tipo]] * 50, zs = obra.cotas.map(c => c.a.z), pr = Math.max(60, ...zs);
      fijo = { min: new T.Vector3(-an, 0, 0), max: new T.Vector3(an, obra.vista.alto, pr) };
      const m = Math.max(an * 1.3, obra.vista.alto, pr) + 60, s = sol.shadow.camera; sol.target.position.set(0, 70, pr / 3); sol.position.set(m * .55, m * 1.25 + 70, m * 1.5 + pr / 3); Object.assign(s, { left: -m, right: m, top: m, bottom: -m, near: 5, far: m * 5 }); s.updateProjectionMatrix();
      if (tipoAntes !== obra.clave) tocado = false;
      abre = quieto ? meta : Math.min(abre, meta); mover();
      if (!quieto && tipoAntes !== obra.clave) vaiven = 1;
      tamano(); if (ang && tocado) mirar(...ang); else if (!vaiven) mirar(obra.vista.az, obra.vista.el);
      pedir();
    },
    abrir(si) { meta = si ? 1 : 0; pedir(); },
    abierto: () => meta === 1,
    seAbre: () => !!obra && obra.moviles.length > 0,
    medidas(si) { conCotas = si; if (cotas) cotas.visible = si; pedir(); },
    /* Para las pruebas: una vista fija, ya */
    foto(az, el2, a = 0) { vaiven = 0; tocado = true; abre = meta = a; mover(); if (az !== undefined) mirar(az, el2); else mirar(obra.vista.az, obra.vista.el); ctr.update(); lienzo3d.render(esc, cam); return el.toDataURL('image/jpeg', .9); },
    destruir() { vivo = false; mira.disconnect(); ctr.dispose(); if (obra) soltar(obra.raiz); if (cotas) soltar(cotas); lienzo3d.dispose(); el.remove(); },
  };
}

/* ---- Visor con sus botones: abrir, medidas, agrandar y colores ---- */
const I3 = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
export function crearMandos(donde, { alTono, alAgrandar, agrandable = true } = {}) {
  donde.innerHTML = '<span class="v3-pista">Arrastrá para girarlo</span><div class="v3-arriba"><button type="button" class="v3-b" data-v="medidas" aria-pressed="true" aria-label="Mostrar medidas" title="Medidas">' + I3('M3 8v8M21 8v8M3 12h18M6 9l-3 3 3 3M18 9l3 3-3 3') + '</button>'
    + (agrandable ? '<button type="button" class="v3-b" data-v="grande" aria-pressed="false" aria-label="Ver en grande" title="Ver en grande">' + I3('M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5') + '</button>' : '')
    + '</div><div class="v3-abajo"><div class="v3-tonos" role="group" aria-label="Color">' + Object.entries(TONOS).map(([k, t]) => `<button type="button" data-tono="${k}" aria-label="${t.n}" title="${t.n}" aria-pressed="false"><i style="background:${t.css}"></i></button>`).join('')
    + '</div><button type="button" class="v3-b" data-v="abrir" aria-pressed="false">Abrir</button></div>';
  const $ = s => donde.querySelector(s), pista = $('.v3-pista'), visor = crearVisor(donde, { alTocar: () => pista.classList.add('no') });
  let R = null; const marca = (b, si) => b.setAttribute('aria-pressed', si);
  const api = {
    visor,
    armar(r) {
      R = { ...r }; visor.armar(R); const t = tonoDe(R); donde.querySelectorAll('[data-tono]').forEach(b => marca(b, b.dataset.tono === t));
      $('[data-v=abrir]').hidden = !visor.seAbre();
    },
    agrandar(si) { if (!agrandable) return; donde.classList.toggle('grande', si); const b = $('[data-v=grande]'); marca(b, si); b.setAttribute('aria-label', si ? 'Achicar' : 'Ver en grande'); if (alAgrandar) alAgrandar(si); },
    grande: () => donde.classList.contains('grande'),
  };
  donde.addEventListener('click', e => {
    const t = e.target.closest('[data-tono]'); if (t) { R.tono = t.dataset.tono; api.armar(R); if (alTono) alTono(R.tono); return; }
    const b = e.target.closest('[data-v]'); if (!b) return; const si = b.getAttribute('aria-pressed') !== 'true';
    if (b.dataset.v === 'abrir') { marca(b, si); b.textContent = si ? 'Cerrar' : 'Abrir'; visor.abrir(si); }
    if (b.dataset.v === 'medidas') { marca(b, si); visor.medidas(si); }
    if (b.dataset.v === 'grande') api.agrandar(si);
  });
  return api;
}
