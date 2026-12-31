/* Módulos, agujeros y placas del cotizador. Lo usan index.html (dibujo de frente, precio y resumen) y mueble3d.js (el 3D): por eso las cuentas viven sólo acá.
   No toca la página: recibe las respuestas del cotizador (R) y devuelve datos o texto SVG. Todo en centímetros, salvo las piezas de corte (mm).

   Un módulo elegido se guarda como texto corto «tipo.cantidad.lado»: «pe.2.d» = puerta a la derecha y 2 estantes abiertos al lado. R.mods = {Ab0:'pe.2.d'}
   Un agujero, igual: «tramo.tipo.x.alto». R.pasos = ['A.en.120.40']. Vienen también en el enlace para compartir: se validan siempre con est() y pasos(). */
(function (g) {
  'use strict';
  /* Celulares con iOS anterior a 15.4 o WebView viejo. */
  if (!Object.hasOwn) Object.hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const E = 1.8, partir = (a, b, ideal) => { const n = Math.max(1, Math.round((b - a) / ideal)), w = (b - a) / n; return Array.from({ length: n }, (_, i) => [a + w * i, w]); };
  const tope = (v, a, b) => Math.min(b, Math.max(a, v));

  /* q: qué se cuenta con el − y el + ('e' estantes, 'c' cajones, 'z' filas de zapatos). */
  const TIPOS = {
    p1: { t: '1 puerta', q: 'e', a: 0, b: 4, n: 1, lado: 1 },
    p2: { t: '2 puertas', q: 'e', a: 0, b: 4, n: 1 },
    pe: { t: '1 puerta y estantes a la vista', q: 'e', a: 1, b: 5, n: 2, lado: 1 },
    pc: { t: '1 puerta y cajones al lado', q: 'c', a: 1, b: 5, n: 3, lado: 1 },
    cp: { t: 'Cajón arriba y puerta abajo', q: 'c', a: 1, b: 2, n: 1 },
    c: { t: 'Sólo cajones', q: 'c', a: 1, b: 5, n: 3 },
    ab: { t: 'Abierto, con estantes', q: 'e', a: 0, b: 8, n: 1 },
    lv: { t: 'Hueco para lavavajillas' },
    ho: { t: 'Horno bajo el anafe' },
    pa: { t: 'Puertas abajo, estantes arriba', q: 'e', a: 2, b: 8, n: 5 },
    ca: { t: 'Cajones abajo, estantes arriba', q: 'c', a: 1, b: 4, n: 2 },
    pt: { t: 'Todo con puertas', q: 'e', a: 0, b: 8, n: 5 },
    bar: { t: 'Barral para colgar' },
    dob: { t: 'Doble barral' },
    est: { t: 'Estantes', q: 'e', a: 2, b: 8, n: 4 },
    caj: { t: 'Cajones y barral', q: 'c', a: 2, b: 5, n: 3 },
    zap: { t: 'Zapatero y estantes', q: 'z', a: 2, b: 4, n: 2 },
  };
  const PASO = { en: 'Enchufe', dp: 'Desagüe a la pared', ds: 'Desagüe al piso', ag: 'Agua fría y caliente', ga: 'Gas', ca: 'Pasacables' };
  const PASO_DE = { cocina: ['en', 'dp', 'ag', 'ga'], lavadero: ['en', 'dp', 'ag'], vanitory: ['en', 'dp', 'ag'], rack: ['en', 'ca'], escritorio: ['en', 'ca'], placard: ['en'], biblio: ['en', 'ca'] };

  /* ---- Dónde va cada módulo ---- */
  /* Bajo mesada de x0 a x1. fn: {pileta, anafe, horno, cajonera} */
  function bajos(R, id, x0, x1, fn) {
    const L = partir(x0, x1, 60), n = L.length, r = {};
    let ip = fn.pileta ? Math.min(n - 1, Math.floor(n * (fn.anafe ? .28 : .5))) : -1, ia = fn.anafe ? Math.floor(n * (fn.pileta ? .74 : .5)) : -1;
    if (ia === ip && ia >= 0) { if (n > 1) ia = ip + 1; else ia = -1; }
    const libres = L.map((_, i) => i).filter(i => i !== ip && i !== ia);
    let conHorno = !!fn.horno && ia >= 0, ic = libres.length ? libres[libres.length > 1 && ia > 0 && libres.includes(ia - 1) ? libres.indexOf(ia - 1) : 0] : -1;
    if (ic < 0 && fn.cajonera && R.cajones && R.cajones !== 'pocos') { conHorno = false; ic = ia >= 0 ? ia : -1; }
    r.mods = L.map(([x, w], i) => {
      const pil = i === ip, m = { id: id + 'b' + i, z: 'b', x, w, y: 10, h: 77, fn: pil ? 'pileta' : i === ia ? 'anafe' : '' };
      if (pil) r.pileta = x + w / 2; if (i === ia) r.anafe = [x, w];
      m.def = i === ia && conHorno ? 'ho' : R.cajones === 'muchos' && !pil ? 'c.3' : i === ic && fn.cajonera ? (R.cajones === 'cajonera' ? 'c.4' : 'cp.1') : puertasDe(w, i, pil ? 0 : 1);
      m.ops = pil ? ['p1', 'p2', 'pe', 'pc', 'c', 'ab'] : ['p1', 'p2', 'pe', 'pc', 'cp', 'c', 'ab'].concat(R.tipo === 'cocina' && i !== ia && w >= 58 ? 'lv' : [], i === ia && fn.horno ? 'ho' : []);
      return m;
    });
    return r;
  }
  const puertasDe = (w, i, n) => (w <= 62 ? 'p1.' : 'p2.') + n + (i % 2 ? '.d' : '.i');
  function alacenas(id, x0, x1, hueco) {
    const S = hueco && hueco[0] >= x0 - 1 && hueco[0] + hueco[1] <= x1 + 1 ? hueco : null, mods = [], rell = [];
    const tramo = (a, b, y, h, fn) => { if (b - a < 8) { if (b - a > .5) rell.push([a, b - a, y, h]); return; } partir(a, b, 52).forEach(([x, w], i) => mods.push({ id: id + 'a' + mods.length, z: 'a', x, w, y, h, fn, def: puertasDe(w, i, h > 50 ? 1 : 0), ops: ['p1', 'p2', 'pe', 'ab'] })); };
    if (S) { tramo(x0, S[0], 147, 70, ''); tramo(S[0], S[0] + S[1], 167, 50, 'campana'); tramo(S[0] + S[1], x1, 147, 70, ''); } else tramo(x0, x1, 147, 70, '');
    return { x0, x1, S, mods, rell };
  }
  const torre = (x, w, tipo) => ({ x, w, y: 0, h: 217, n: tipo === 'horno' ? 'Horno' : 'Heladera', torre: tipo });

  const PLAN = {
    cocina(R) {
      const forma = R.forma || 'recta', corto = forma === 'U' ? 180 : forma === 'L' ? 120 : 100, W = Math.max(corto, R.pared * 100), nt = +R.torre || 0, al = R.alacena, C = 65;
      const lado = forma === 'L' || forma === 'U' ? Math.min(Math.max(W, 130), W * .6 + 62) : 0, li = lado - C, cuantas = L => Math.max(0, Math.min(nt, Math.floor((L - 60) / 62)));
      const T = { W, lado, li, C, tramos: [] };
      const tr = (id, n, ancho, b0, b1, fn, fijos = []) => { const r = { id, n, ancho, b0, b1, fijos, ...(b1 - b0 >= 10 ? bajos(R, id, b0, b1, fn) : { mods: [] }) }; T.tramos.push(r); return r; };
      const pon = (r, x0, x1, S) => { r.al = alacenas(r.id, x0, x1, S); };
      if (!lado) {
        const n = cuantas(W), t = n === 2 && W < 230 ? [60, 60] : [60, 70].slice(0, n), fin = W - t.reduce((a, b) => a + b, 0); let x = fin; T.torres = t;
        const A = tr('A', 'Pared', W, 0, fin, { pileta: 1, anafe: 1, horno: !n, cajonera: 1 }, t.map((w, i) => { const f = torre(x, w, i ? 'heladera' : 'horno'); x += w; return f; })), a = A.anafe || [0, fin];
        if (al === 'toda') pon(A, 0, fin, A.anafe);
        if (al === 'parte') { const q = Math.max(0, Math.min(a[0], fin - W * .45)); pon(A, q, Math.min(fin, Math.max(a[0] + a[1], q + W * .45)), A.anafe); }
        if (forma === 'isla') T.tramos.push({ id: 'I', n: 'Isla', ancho: 150, b0: 0, b1: 150, fijos: [], mods: partir(0, 150, 50).map(([x, w], i) => ({ id: 'Ib' + i, z: 'b', x, w, y: 10, h: 77, fn: '', def: R.cajones === 'muchos' ? 'c.3' : 'p1.1.i', ops: ['p1', 'p2', 'pe', 'pc', 'cp', 'c', 'ab'] })) });
        return T;
      }
      const U = forma === 'U', esq = (x, h = 87) => ({ x, w: C, y: 0, h, n: 'Esquina' });
      let tA, tD = 0, t2;
      if (!U) { tA = cuantas(W - C) ? 1 : 0; t2 = nt > 1 && W - C > 200 ? 1 : 0; } else { tA = nt && li > 118 ? 1 : 0; t2 = nt > 1 && li > 165 ? 1 : 0; tD = nt > 1 && !t2 && li > 128 ? 1 : 0; }
      Object.assign(T, { tA, tD, t2 });
      const finA = U ? W - C : W - (tA ? 60 : 0) - (t2 ? 70 : 0), i0 = U && tA ? (t2 ? 130 : 60) : 0; Object.assign(T, { finA, i0 });
      const A = tr('A', 'Pared del fondo', W, C, finA, U ? { pileta: 1, cajonera: li < 100 } : { anafe: 1, horno: !tA, cajonera: 1 }, [esq(0)].concat(U ? [esq(W - C)] : [], !U && tA ? [torre(finA, 60, 'horno')] : [], !U && t2 ? [torre(finA + 60, 70, 'heladera')] : []));
      const B = tr('B', 'Pared de la izquierda', lado, i0, li, U ? { cajonera: 1 } : { pileta: 1 }, [esq(li)].concat(i0 ? [torre(i0 - 60, 60, 'horno')] : [], U && t2 ? [torre(0, 70, 'heladera')] : []));
      if (U) { const f = li + C - (tD ? 70 : 0), D = tr('D', 'Pared de la derecha', lado, C, f, { anafe: 1, horno: !tA, cajonera: 0 }, [esq(0)].concat(tD ? [torre(f, 70, 'heladera')] : [])); D.fin = f; if (al === 'toda') pon(D, 40, f, D.anafe); }
      if (al && al !== 'no') { pon(A, U ? 40 : 0, U ? W - 40 : finA, A.anafe); if (al === 'toda') pon(B, i0, lado - 40, null); }
      return T;
    },
    lavadero(R) {
      const W = R.lmetros * 100, lv = R.lavarropas, hueco = lv === 'superior' ? 44 : 62, con = !!lv && lv !== 'no' && W >= hueco, a = con ? hueco : 0, bien = W - a >= 25;
      const r = { id: 'A', n: 'Lavadero', ancho: W, b0: a, b1: W, fijos: con ? [{ x: 0, w: hueco, y: 0, h: 87, n: 'Lavarropas', lava: 1 }] : [], ...(bien ? bajos(R, 'A', a, W, { pileta: W - a >= 40 }) : { mods: [] }) };
      if (R.lalacena === 'si') r.al = alacenas('A', 0, W, null);
      return { W, con, a, hueco, tramos: [r] };
    },
    vanitory(R) {
      const W = R.vancho * 100, dos = R.vbachas === '2' && W >= 110, piso = R.vapoyo || 'colgado', y = { colgado: 35, patas: 17, zocalo: 9 }[piso], h = 84 - y, L = [], bac = [];
      const b = (x, w) => { L.push([x, w, 1]); bac.push(x + w / 2); }, resto = (a, c) => { if (c - a > 1) partir(a, c, 50).forEach(([x, w]) => L.push([x, w, 0])); };
      if (dos) { const w = W - 120 >= 25 ? 60 : W / 2; b(0, w); resto(w, W - w); b(W - w, w); }
      else if (W <= 95) b(0, W);
      else if (R.vlugar === 'izq') { const w = W < 110 ? W - 40 : 65; b(0, w); resto(w, W); }
      else if (R.vlugar === 'der') { const w = W < 110 ? W - 40 : 65; resto(0, W - w); b(W - w, w); }
      else { const s = Math.max(25, (W - 65) / 2); resto(0, s); b(s, W - 2 * s); resto(W - s, W); }
      return { W, y, h, D: (+R.vfondo || .45) * 100, piso, bachas: bac, tramos: [{ id: 'A', n: 'Vanitory', ancho: W, b0: 0, b1: W, pileta: bac[0], fijos: [], mods: L.map(([x, w, p], i) => ({ id: 'Ab' + i, z: 'b', x, w, y, h, fn: p ? 'bacha' : '', def: p ? puertasDe(w, 0, 0) : w < 38 ? 'c.3' : puertasDe(w, i, 1), ops: ['p1', 'p2', 'pe', 'pc'].concat(p ? [] : 'cp', 'c', 'ab') })) }] };
    },
    rack(R) {
      const W = R.rancho * 100, g = R.rguardado, L = partir(0, W, 60);
      return { W, tramos: [{ id: 'A', n: 'Rack', ancho: W, b0: 0, b1: W, fijos: [], tele: 1, mods: L.map(([x, w], i) => {
        const caj = g === 'cajones' || (g === 'mix' && (L.length > 2 ? i > 0 && i < L.length - 1 : i % 2));
        return { id: 'Ab' + i, z: 'b', x, w, y: 12, h: 42, fn: '', def: g === 'abierto' ? 'ab.1' : caj ? 'c.2' : puertasDe(w, i >= L.length / 2 ? 1 : 0, 1), ops: ['p1', 'p2', 'pe', 'pc', 'c', 'ab'] };
      }) }] };
    },
    escritorio(R) {
      const W = R.eancho * 100, n = +R.ecajon || 0, w = Math.min(42, (W - 45) / Math.max(1, n)), f = [{ x: 0, w: W, y: 72.5, h: 2.5, n: '' }];
      if (w > 20) { if (n) f.push({ x: W - w, w, y: 4, h: 68, n: 'Cajonera' }); if (n === 2 && R.etipo !== 'L') f.push({ x: 0, w, y: 4, h: 68, n: 'Cajonera' }); }
      return { W, wc: w, tramos: [{ id: 'A', n: 'Escritorio', ancho: W, fijos: f, mods: [] }] };
    },
    biblio(R) {
      const W = R.bancho * 100, H = (R.balto || 1.8) * 100, p = R.bpuertas, n = Math.max(1, Math.round((H - 7) / 36)) - 1, k = p === 'abajo' ? 'pa' : p === 'todas' ? 'pt' : 'ab', bajo = H <= 100;
      return { W, H, D: bajo ? 40 : 33, tramos: [{ id: 'A', n: 'Mueble', ancho: W, b0: 0, b1: W, fijos: [], mods: partir(0, W, 70).map(([x, w], i, L) => ({ id: 'Ab' + i, z: 'v', x, w, y: 7, h: H - 7, fn: '', def: k + '.' + n + (i >= L.length / 2 ? '.d' : '.i'), ops: bajo ? ['ab', 'pa', 'pt', 'pe', 'pc', 'c'] : ['ab', 'pa', 'ca', 'pt'] })) }] };
    },
    placard(R) {
      const W = R.pancho * 100, H = (R.palto || 2.4) * 100, comp = R.interior === 'completo';
      return { W, H, tramos: [{ id: 'A', n: 'Placard, por dentro', ancho: W, b0: 0, b1: W, fijos: [{ x: 0, w: W, y: H - 42, h: 39, n: 'Maletero' }], mods: partir(0, W, 90).map(([x, w], i, S) => ({ id: 'Ab' + i, z: 'p', x, w, y: 8, h: H - 50, fn: '', def: comp ? ['caj.3', 'zap.2', 'dob', 'caj.3', 'dob'][i % 5] : S.length > 1 && i === S.length - 1 ? 'est.4' : 'bar', ops: ['bar', 'dob', 'est', 'caj', 'zap'] })) }] };
    },
  };
  const ANCHO = { cocina: 'pared', placard: 'pancho', lavadero: 'lmetros', rack: 'rancho', escritorio: 'eancho', biblio: 'bancho', vanitory: 'vancho' };
  function plan(R) {
    if (!PLAN[R.tipo] || !(R[ANCHO[R.tipo]] > 0)) return { tramos: [] };
    const p = PLAN[R.tipo](R);
    p.tramos.forEach(t => {
      t.todos = t.mods.concat(t.al ? t.al.mods : []);
      t.alto = R.tipo === 'rack' ? 150 : Math.max(R.tipo === 'escritorio' ? 100 : 90, ...t.todos.concat(t.fijos).map(m => m.y + m.h));
    });
    return p;
  }

  /* ---- Qué eligió para un módulo ---- */
  function limites(m, k) {
    const T = TIPOS[k]; if (!T.q) return [0, 0]; if (m.z === 'v' || m.z === 'p') return m.h < 100 ? [T.a, Math.min(T.b, T.q === 'c' ? 4 : 2)] : [T.a, T.b];
    /* Un cajón de menos de 13 cm de frente no sirve, y entre estantes hacen falta 15. */
    return [T.a, Math.max(T.a, Math.min(T.b, T.q === 'c' ? Math.floor((k === 'cp' ? m.h * .5 : m.h) / 13) : Math.floor(m.h / 15) - 1))];
  }
  function opcionesDe(m) { return m.ops.filter(k => (k === 'p1' ? m.w <= 62 : k === 'p2' ? m.w >= 45 : k === 'pe' || k === 'pc' ? m.w >= 45 : k === 'cp' ? m.w >= 28 : k === 'c' ? m.w >= 22 : true) || m.def.split('.')[0] === k); }
  function leer(m, txt) {
    const x = /^([a-z][a-z0-9]{0,2})(?:\.(\d))?(?:\.([id]))?$/.exec(String(txt || '')); if (!x || !opcionesDe(m).includes(x[1])) return null;
    const [a, b] = limites(m, x[1]), T = TIPOS[x[1]];
    return { k: x[1], n: T.q ? tope(x[2] === undefined ? T.n : +x[2], a, b) : 0, l: T.lado && x[3] === 'd' ? 'd' : 'i' };
  }
  const est = (R, m) => (R.mods && Object.hasOwn(R.mods, m.id) && leer(m, R.mods[m.id])) || leer(m, m.def);
  const texto = s => s.k + '.' + s.n + '.' + s.l;
  const cambiado = (R, m) => texto(est(R, m)) !== texto(leer(m, m.def));
  const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
  function decir(m, s) {
    const e = n => n ? plural(n, 'estante', 'estantes') : 'sin estantes', c = n => plural(n, 'cajón', 'cajones'), lado = s.l === 'd' ? 'derecha' : 'izquierda';
    return ({
      p1: () => '1 puerta, ' + e(s.n), p2: () => '2 puertas, ' + e(s.n), pe: () => '1 puerta (' + lado + ') y ' + plural(s.n, 'estante', 'estantes') + ' a la vista', pc: () => '1 puerta (' + lado + ') y ' + c(s.n) + ' al lado',
      cp: () => c(s.n) + ' arriba y puerta abajo', c: () => c(s.n), ab: () => 'abierto, ' + e(s.n), lv: () => 'hueco para lavavajillas', ho: () => 'horno bajo el anafe y un cajón', pa: () => 'puertas abajo, ' + e(s.n), ca: () => c(s.n) + ' abajo y estantes arriba', pt: () => 'todo con puertas, ' + e(s.n),
      bar: () => 'barral', dob: () => 'doble barral', est: () => e(s.n), caj: () => c(s.n) + ' y barral', zap: () => 'zapatero de ' + plural(s.n, 'fila', 'filas') + ' y estantes',
    }[s.k])();
  }
  const FN = { pileta: 'pileta', bacha: 'bacha', anafe: 'anafe', campana: 'campana' };
  /* Renglones para el pedido: cada uno entra en el tope de 200 letras de la base. */
  function resumenMods(R) {
    const out = [];
    plan(R).tramos.forEach(t => [['mods', ''], ['al', ' (alacenas)']].forEach(([k, ap]) => {
      const L = k === 'al' ? (t.al ? t.al.mods : []) : t.mods; if (!L.length) return;
      let r = t.n + ap + ', de izquierda a derecha: ';
      L.forEach((m, i) => { const x = Math.round(m.w) + ' cm' + (FN[m.fn] ? ' con ' + FN[m.fn] : '') + ', ' + decir(m, est(R, m)); if (r.length + x.length > 190) { out.push(r); r = t.n + ap + ' (sigue): '; } r += (/: $/.test(r) ? '' : ' · ') + x; });
      out.push(r);
    }));
    return out;
  }
  const conFrentes = R => plan(R).tramos.some(t => t.todos.some(m => !['ab', 'lv', 'bar', 'dob', 'est', 'zap'].includes(est(R, m).k)));

  /* ---- Agujeros previstos ---- */
  const MAXPASOS = 16;
  function pasosBase(R) {
    const P = [], p = plan(R), pon = (t, k, x, y) => P.push(t.id + '.' + k + '.' + Math.round(tope(x, 4, t.ancho - 4)) + '.' + Math.round(y));
    p.tramos.forEach(t => {
      (R.tipo === 'vanitory' ? p.bachas : t.pileta !== undefined ? [t.pileta] : []).forEach(x => { pon(t, 'dp', x, 48); pon(t, 'ag', x + 15, 58); });
      if (t.anafe) { const m = t.mods.find(q => q.fn === 'anafe'); pon(t, 'ga', t.anafe[0] + t.anafe[1] - 10, 60); if (est(R, m).k === 'ho') pon(t, 'en', t.anafe[0] + 12, 60); }
      if (t.al && t.al.S) pon(t, 'en', t.al.S[0] + t.al.S[1] / 2, 200);
      t.mods.forEach(m => { if (est(R, m).k === 'lv') { pon(t, 'en', m.x + 10, 40); } });
      t.fijos.forEach(f => { if (f.torre) pon(t, 'en', f.x + f.w / 2, f.torre === 'horno' ? 60 : 40); if (f.lava) { pon(t, 'dp', 12, 60); pon(t, 'ag', 28, 70); pon(t, 'en', 48, 70); } });
      if (R.tipo === 'rack') { pon(t, 'en', t.ancho / 2 - 10, 34); pon(t, 'ca', t.ancho / 2 + 10, 34); }
      if (R.tipo === 'escritorio') { const c = p.wc > 20 && +R.ecajon ? p.wc : 0; pon(t, 'ca', t.ancho - c - 12, 75); pon(t, 'en', t.ancho - c - 12, 40); }
    });
    return P.slice(0, MAXPASOS);
  }
  /* Los que sirven, ya separados. Lo que no se entiende o cae afuera del mueble se descarta. */
  function pasos(R, L = R.pasos) {
    const T = plan(R).tramos;
    return (Array.isArray(L) ? L : []).slice(0, MAXPASOS).map(s => {
      const x = /^([A-Z])\.([a-z]{2})\.(\d{1,4})\.(\d{1,3})$/.exec(String(s)), t = x && T.find(q => q.id === x[1]);
      return t && PASO_DE[R.tipo].concat('ds').includes(x[2]) && (x[2] !== 'ds' || PASO_DE[R.tipo].includes('dp')) && +x[3] <= t.ancho && +x[4] <= t.alto ? { tr: t.id, k: x[2], x: +x[3], y: x[2] === 'ds' ? 0 : +x[4], n: t.n } : null;
    }).filter(Boolean);
  }
  function resumenPasos(R) {
    const L = pasos(R), varios = plan(R).tramos.length > 1; if (!L.length) return ['Agujeros previstos: ninguno'];
    const out = []; let r = 'Agujeros previstos (cm desde la izquierda y desde el piso): ';
    L.forEach(p => { const x = PASO[p.k] + ' a ' + p.x + (p.k === 'ds' ? '' : ' y ' + p.y) + (varios ? ' (' + p.n.toLowerCase() + ')' : ''); if (r.length + x.length > 190) { out.push(r); r = 'Agujeros (sigue): '; } r += (/: $/.test(r) ? '' : ' · ') + x; });
    return out.concat(r);
  }

  /* Módulos y agujeros del enlace: sólo los que existen en ese mueble y con una opción válida. */
  function deEnlace(R, q) {
    const r = {}, a = q.get('mods'), b = q.get('pasos');
    if (a !== null) { r.mods = {}; const L = plan(R).tramos.flatMap(t => t.todos); a.slice(0, 1200).split('_').forEach(x => { const [id, v] = x.split('-'), m = L.find(o => o.id === id), s = m && leer(m, v); if (s) r.mods[id] = texto(s); }); }
    if (b !== null) r.pasos = pasos({ ...R, ...r }, b.slice(0, 600).split('_')).map(p => [p.tr, p.k, p.x, p.y].join('.'));
    return r;
  }

  /* ---- Dibujo de frente (SVG). u: píxeles por cm ---- */
  const r1 = n => Math.round(n * 10) / 10;
  function frente(m, s, u, alto) {
    const X = x => r1(x * u), Y = y => r1((alto - y) * u), caja = (x, y, w, h, c) => '<rect class="' + c + '" x="' + X(x) + '" y="' + Y(y + h) + '" width="' + r1(Math.max(.5, w * u)) + '" height="' + r1(Math.max(.5, h * u)) + '"/>', li = (x1, y1, x2, y2, c) => '<path class="' + c + '" d="M' + X(x1) + ' ' + Y(y1) + 'L' + X(x2) + ' ' + Y(y2) + '"/>';
    const { x, y, w, h } = m, g = .7; let o = '';
    const pu = (a, b, c, d, der) => { o += caja(a + g, b + g, c - 2 * g, d - 2 * g, 'f') + li(der ? a + c - g : a + g, b + g, der ? a + g : a + c - g, b + d / 2, 'gi') + li(der ? a + c - g : a + g, b + d - g, der ? a + g : a + c - g, b + d / 2, 'gi'); };
    const pus = (a, b, c, d, der) => { if (c <= 62) pu(a, b, c, d, der); else { pu(a, b, c / 2, d, false); pu(a + c / 2, b, c / 2, d, true); } };
    const ca = (a, b, c, d, n) => { for (let i = 0; i < n; i++) o += caja(a + g, b + d * i / n + g, c - 2 * g, d / n - 2 * g, 'f') + li(a + c * .35, b + d * (i + .72) / n, a + c * .65, b + d * (i + .72) / n, 'ti'); };
    const es = (a, b, c, d, n) => { o += caja(a + g, b + g, c - 2 * g, d - 2 * g, 'h'); for (let i = 1; i <= n; i++) o += li(a + g, b + d * i / (n + 1), a + c - g, b + d * i / (n + 1), 'es'); };
    const oc = (a, b, c, d, n) => { for (let i = 1; i <= n; i++) o += li(a + 3, b + d * i / (n + 1), a + c - 3, b + d * i / (n + 1), 'oc'); };
    const izq = s.l !== 'd', md = mitad(m), dx = izq ? x : x + w - md, ox = izq ? x + md : x;
    const F = {
      p1: () => { pu(x, y, w, h, !izq); oc(x, y, w, h, s.n); }, p2: () => { pu(x, y, w / 2, h, false); pu(x + w / 2, y, w / 2, h, true); oc(x, y, w, h, s.n); },
      pe: () => { pu(dx, y, md, h, !izq); es(ox, y, w - md, h, s.n); }, pc: () => { pu(dx, y, md, h, !izq); ca(ox, y, w - md, h, s.n); },
      cp: () => { const a = altoCajon(m, s); ca(x, y + h - a, w, a, s.n); pus(x, y, w, h - a); }, c: () => ca(x, y, w, h, s.n), ab: () => es(x, y, w, h, s.n),
      lv: () => { o += caja(x + g, 1, w - 2 * g, y + h - 2, 'a') + li(x + w * .2, y + h - 10, x + w * .8, y + h - 10, 'ti'); }, ho: () => { ca(x, y, w, h - 60, 1); o += caja(x + g, y + h - 60, w - 2 * g, 59, 'a') + caja(x + 7, y + h - 52, w - 14, 32, 'h'); },
      pa: () => { const c = corteBajo(m); es(x, y + c, w, h - c, Math.max(0, s.n - 2)); pus(x, y, w, c, !izq); }, ca: () => { const c = corteBajo(m); es(x, y + c, w, h - c, Math.max(1, Math.round((h - c) / 36) - 1)); ca(x, y, w, c, s.n); },
      pt: () => { pus(x, y, w, h, !izq); oc(x, y, w, h, s.n); },
      bar: () => { es(x, y, w, h, 0); perchas(x, y + h - 7, w, 95); }, dob: () => { es(x, y, w, h, 1); perchas(x, y + h - 7, w, 70); perchas(x, y + h / 2 - 7, w, 65); }, est: () => es(x, y, w, h, s.n),
      caj: () => { const a = s.n * 22; es(x, y + a, w, h - a, 0); ca(x, y, w, a, s.n); perchas(x, y + h - 7, w, 85); }, zap: () => { const a = s.n * 24 + 8; es(x, y + a, w, h - a, 3); es(x, y, w, a, 0); for (let i = 0; i < s.n; i++) o += li(x + 2, y + 6 + i * 24, x + w - 2, y + 13 + i * 24, 'es'); },
    };
    function perchas(a, b, c, l) { o += li(a + 2, b, a + c - 2, b, 'ti'); for (let q = a + 8; q < a + c - 6; q += 9) o += li(q, b, q, b - l, 'gi'); }
    F[s.k](); return o;
  }
  /* Medidas que comparten el dibujo, el 3D y el corte */
  /* Donde hay pileta la división se corre, para no caer justo en el desagüe. */
  const mitad = m => m.fn === 'pileta' || m.fn === 'bacha' ? Math.min(60, m.w * .65) : m.w / 2, altoCajon = (m, s) => (m.h < 60 ? 16 : 18) * s.n, corteBajo = m => m.h > 95 ? 71 : m.h * .55;
  const icono = (m, s) => { const h = m.h > 100 ? 80 : m.h, u = 34 / Math.max(60, h), q = { ...m, x: 0, y: 0, w: m.h > 100 ? 50 : tope(m.w, 40, 62), h }; if (m.h > 100) return '<svg class="mi" viewBox="0 0 ' + r1(m.w * 34 / m.h) + ' 34" aria-hidden="true">' + frente({ ...m, x: 0, y: 0 }, s, 34 / m.h, m.h) + '</svg>'; return '<svg class="mi" viewBox="0 0 ' + r1(q.w * u) + ' ' + r1(h * u) + '" aria-hidden="true">' + frente(q, s, u, h) + '</svg>'; };

  /* ---- Piezas y placas. Placa de 18 mm; frentes y vistos del color elegido ('c'), interior blanco ('b') y fondos de 3 mm ('f'). ---- */
  /* Medidas de venta en la Argentina (dic 2026): Egger 2,60 × 1,83; Enchapadora San Juan 2,75 × 1,83 (algunos la publican 1,84: se toma la menor). En mm. */
  const PLACAS = { egger: { n: 'Egger', largo: 2600, ancho: 1830 }, sj: { n: 'Enchapadora San Juan', largo: 2750, ancho: 1830 } };
  const DISCO = 4, REFILADO = 10;
  function piezas(R) {
    const P = [], p = plan(R), blanco = R.color === 'blanco' && (!R.tono || R.tono === 'blanco'), int = blanco || ['rack', 'biblio', 'placard', 'escritorio'].includes(R.tipo) ? 'c' : 'b';
    /* l: el lado de la veta. q: 1 = si no entra en la placa se puede hacer en partes (zócalo, tapa, lateral de piso a techo). */
    const pon = (n, l, a, mat = int, cant = 1) => { if (l > 1 && a > 1) for (let i = 0; i < cant; i++) P.push({ n, l: Math.round(l * 10), a: Math.round(a * 10), m: mat }); };
    const cajon = (w, h, prof) => { const d = Math.min(50, prof - 4), a = Math.max(6, Math.min(18, h - 7)); pon('Frente de cajón', h - .4, w - .4, 'c'); pon('Costado de cajón', d, a, int, 2); pon('Frente y fondo de cajón', w - 2 * E - 2.6 - 2 * E, a, int, 2); pon('Piso de cajón', w - 2 * E - 2.6, d, 'f'); };
    const pus = (w, h) => w <= 62 ? pon('Puerta', h - .4, w - .4, 'c') : pon('Puerta', h - .4, w / 2 - .4, 'c', 2);
    const caja = (w, h, d, vista) => { const c = vista ? 'c' : int; pon('Lateral', h, d, c, 2); pon('Piso', w - 2 * E, d, c); pon('Techo', w - 2 * E, d, c); pon('Fondo', h - .2, w - .2, 'f'); };
    const estantes = (w, d, n, c = int) => pon('Estante', w - 2 * E - .2, d - 2, c, n);
    const armar = (m, d) => {
      const s = est(R, m), w = m.w, h = m.h, f = mitad(m); if (s.k === 'lv') return;
      if (m.z !== 'p') caja(w, h, d, s.k === 'ab');
      const div = () => pon('División', h - 2 * E, d, s.k === 'pe' ? 'c' : int);
      ({
        p1() { pus(w, h); estantes(w, d, s.n); }, p2() { pon('Puerta', h - .4, w / 2 - .4, 'c', 2); estantes(w, d, s.n); }, pe() { div(); pus(f, h); estantes(w - f + E, d, s.n, 'c'); if (!m.fn) estantes(f + E, d, 1); }, pc() { div(); pus(f, h); for (let i = 0; i < s.n; i++) cajon(w - f, h / s.n, d); },
        cp() { const a = altoCajon(m, s); for (let i = 0; i < s.n; i++) cajon(w, a / s.n, d); pus(w, h - a); estantes(w, d, 1); }, c() { for (let i = 0; i < s.n; i++) cajon(w, h / s.n, d); }, ab() { estantes(w, d, s.n, 'c'); }, ho() { cajon(w, h - 60, d); estantes(w, d, 1); },
        pa() { pus(w, corteBajo(m)); estantes(w, d, s.n, 'c'); }, ca() { const c = corteBajo(m); for (let i = 0; i < s.n; i++) cajon(w, c / s.n, d); estantes(w, d, Math.max(1, Math.round((h - c) / 36) - 1) + 1, 'c'); }, pt() { if (h > 200) { pus(w, 193); pus(w, h - 193); } else pus(w, h); estantes(w, d, s.n); },
        bar() { if (p.tramos[0].mods.length === 1) estantes(w, d, 2); }, dob() { estantes(w, d, 1); }, est() { estantes(w, d, s.n); }, caj() { for (let i = 0; i < s.n; i++) cajon(w - 2 * E, 22, d - 5); estantes(w, d, 1); }, zap() { estantes(w, d - 12, s.n); estantes(w, d, 4); },
      }[s.k])();
    };
    p.tramos.forEach(t => {
      const d = { cocina: t.id === 'I' ? 58.2 : 56.2, lavadero: 56.2, vanitory: (p.D || 45) - E, rack: 38.2, biblio: (p.D || 33) - E, placard: 60 - (R.puertas === 'sin' ? 0 : R.puertas === 'batientes' ? E : 8), escritorio: 54 }[R.tipo];
      t.mods.forEach(m => armar(m, d));
      if (t.al) { t.al.mods.forEach(m => armar(m, 33)); pon('Costado a la vista', 70, 34.8, 'c', 2); }
      if (t.mods.length && ['cocina', 'lavadero'].includes(R.tipo)) { pon('Zócalo', t.b1 - t.b0, 10, 'c'); pon('Costado a la vista', 87, 58, 'c', t.id === 'I' ? 2 : 1); if (t.id === 'I') pon('Espaldar de isla', 87, 75, 'c', 2); }
      t.fijos.forEach(f => {
        if (f.n === 'Esquina') { pon('Lateral', 77, 56, int, 2); pon('Piso y techo de esquina', 100, 56, int, 2); pon('Puerta', 76.6, 40, 'c'); pon('Frente ciego', 77, 60, 'c'); pon('Fondo', 76.8, 99.8, 'f'); }
        if (f.torre) { const w = f.w, i = w - 2 * E; pon('Lateral de torre', 217, 60, 'c', 2); pon('Techo de torre', i, 60, 'c'); pon('Fondo', 200, w - .2, 'f'); if (f.torre === 'horno') { pon('Estante de torre', i, 56, int, 4); cajon(w, 29.5, 58); cajon(w, 29.5, 58); pus(w, 84); } else { pon('Estante de torre', i, 56, int, 1); pus(w, 29.7); } }
        if (f.n === 'Cajonera') { caja(f.w, 68, 54, 1); for (let i = 0; i < 3; i++) cajon(f.w, 68 / 3, 54); }
        if (f.lava && R.lavarropas === 'frontal') pon('Costado a la vista', 87, 58, 'c');
      });
    });
    const W = p.W, H = p.H;
    if (R.tipo === 'vanitory') { pon('Costado a la vista', p.h, p.D, 'c', 2); if (p.piso === 'zocalo') pon('Zócalo', W, p.y, 'c'); if (R.vmesada === 'placa') pon('Tapa', W, p.D + 1, 'c', 2); if ((R.vextra || []).includes('botiquin')) { caja(Math.min(W, 80), 70, 14, 1); pon('Puerta', 69.6, Math.min(W, 80) / 2 - .4, 'c', 2); estantes(Math.min(W, 80), 14, 2); } }
    if (R.tipo === 'rack') {
      pon('Tapa', W, 40, 'c'); pon('Zócalo', W - 12, 12, 'c', 2);
      if (R.rarriba === 'panel') partir(0, W, 60).forEach(([, w]) => pon('Panel', 255, w - .3, 'c'));
      if (R.rarriba === 'estantes') { partir(0, W, 70).forEach(([, w]) => { caja(w, 36, 28.2, 1); pus(w, 36); }); if (W >= 200) pon('Estante de pared', W * .24 - 14, 24, 'c', 6); }
    }
    if (R.tipo === 'escritorio') {
      pon('Tapa', W, 60, 'c'); pon('Faldón', W - (p.wc > 20 ? p.wc * (+R.ecajon || 0) : 0), 30, 'c'); pon('Pata', 72.5, 56, 'c', Math.max(0, 2 - (+R.ecajon || 0)));
      if (R.etipo === 'L') { const l = Math.max(60, W * .6); pon('Tapa del costado', l, 60, 'c'); pon('Pata', 72.5, 56, 'c'); }
      if (R.etipo === 'biblio') partir(0, W, 65).forEach(([, w]) => { caja(w, 92, 28, 1); estantes(w, 28, 2, 'c'); });
    }
    if (R.tipo === 'biblio') pon('Zócalo', W, 7, 'c', 2);
    if (R.tipo === 'placard') {
      const S = p.tramos[0].mods, d = 60 - (R.puertas === 'sin' ? 0 : R.puertas === 'batientes' ? E : 8); pon('Lateral de piso a techo', H, 60, 'c', 2); pon('División', H - 11, d, 'c', S.length - 1); pon('Zócalo', W, 8, 'c'); S.forEach(m => { pon('Piso', m.w - E, d, 'c'); pon('Techo', m.w - E, 60, 'c'); pon('Estante del maletero', m.w - 2 * E, d - 3, 'c'); pon('Fondo', H - 8, m.w - .2, 'f'); });
      if (R.puertas === 'corredizas') { const n = W <= 240 ? 2 : Math.ceil(W / 120); pon('Puerta corrediza', H - 19, W / n + (n > 1 ? 2.5 : 0), 'c', n); }
      if (R.puertas === 'batientes') S.forEach(m => { const v = m.w <= 62 ? 1 : 2; if (R.interior === 'completo') { pon('Puerta', H - 50, m.w / v - .4, 'c', v); pon('Puerta de maletero', 38, m.w / v - .4, 'c', v); } else pon('Puerta', H - 11, m.w / v - .4, 'c', v); });
    }
    return P;
  }
  /* Cortes de escuadradora (de punta a punta): tiras a lo largo de la placa, cada tira en trozos y los trozos apilados.
     Es la misma cuenta del optimizador del sistema interno, en versión corta. Devuelve cuántas placas hacen falta. */
  function acomodar(U, pl) {
    const UX = pl.largo - 2 * REFILADO, UY = pl.ancho - 2 * REFILADO, k = DISCO;
    const correr = anchas => {
      const N = [];
      U.map(u => { const o = [[u.l, u.a]]; if (u.gira && u.l !== u.a) o.push([u.a, u.l]); const s = o.filter(q => q[0] <= UX && q[1] <= UY); s.sort((a, b) => anchas ? b[1] - a[1] : a[1] - b[1]); return s; })
        .sort((a, b) => b[0][1] - a[0][1] || b[0][0] - a[0][0]).forEach(os => {
          let mejor = null; const ver = (s, f) => { if (!mejor || s < mejor.s) mejor = { s, f }; };
          N.forEach(P => P.t.forEach(t => os.forEach(([x, y]) => {
            if (y > t.h) return;
            t.c.forEach(c => { if (x <= c.w && c.u + k + y <= t.h) ver((c.w - x) * 2 + (t.h - c.u - k - y) * .01, () => { c.u += k + y; }); });
            const x2 = t.u + k + x; if (x2 <= UX) { const n = Math.max(1, Math.floor((t.h + k) / (y + k))); ver(t.h - n * y - (n - 1) * k + .5, () => { t.c.push({ w: x, u: y }); t.u = x2; }); }
          })));
          if (mejor) return mejor.f();
          const [x, y] = os[0]; let P = N.find(q => q.u + (q.t.length ? k : 0) + y <= UY); if (!P) N.push(P = { t: [], u: 0 });
          P.u += (P.t.length ? k : 0) + y; P.t.push({ h: y, u: x, c: [{ w: x, u: y }] });
        });
      return N.length;
    };
    return U.length ? Math.min(correr(false), correr(true)) : 0;
  }
  function placas(R) {
    const P = piezas(R), veta = R.tono ? ['roble', 'nogal'].includes(R.tono) : R.color === 'madera' || R.color === 'nose', out = {};
    Object.entries(PLACAS).forEach(([id, pl]) => {
      const UX = pl.largo - 2 * REFILADO, UY = pl.ancho - 2 * REFILADO, r = { n: pl.n, medida: pl.largo + ' × ' + pl.ancho + ' mm', c: 0, b: 0, f: 0, partidas: [] }, G = { c: [], b: [], f: [] };
      P.forEach(q => {
        const gira = q.m !== 'c' || !veta, L = Math.max(q.l, q.a), C = Math.min(q.l, q.a);
        if ((q.l <= UX && q.a <= UY) || (gira && L <= UX && C <= UY)) { G[q.m].push({ l: q.l, a: q.a, gira }); return; }
        /* No entra entera: se hace en partes iguales, y se avisa. */
        const nl = Math.ceil(q.l / UX), na = Math.ceil(q.a / UY); for (let i = 0; i < nl * na; i++) G[q.m].push({ l: Math.ceil(q.l / nl), a: Math.ceil(q.a / na), gira }); if (q.m !== 'f') r.partidas.push(q.n);
      });
      ['c', 'b', 'f'].forEach(k => { r[k] = acomodar(G[k], pl); }); r.partidas = [...new Set(r.partidas)]; out[id] = r;
    });
    out.piezas = P.length; return out;
  }
  function decirPlacas(r) { return [[r.c, 'del color'], [r.b, r.b === 1 ? 'blanca de interior' : 'blancas de interior'], [r.f, 'de fondo']].filter(x => x[0]).map(x => x[0] + ' ' + x[1]).join(' + '); }

  g.MODULOS = { E, TIPOS, PASO, PASO_DE, MAXPASOS, plan, est, leer, texto, cambiado, decir, limites, opcionesDe, resumenMods, conFrentes, pasosBase, pasos, resumenPasos, deEnlace, frente, icono, mitad, altoCajon, corteBajo, piezas, placas, decirPlacas, PLACAS };
})(typeof window === 'undefined' ? globalThis : window);
