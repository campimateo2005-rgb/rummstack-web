/* Visor 3D "Mirá cómo funciona" de la tienda.
   Script clásico: deja window.RummVisor = { soporta(p), montar(T, cont, p) }.
   T es el módulo three ya importado (js/three-rummstack.min.js). Todo en centímetros:
   x a lo largo de la pared, y para arriba, z hacia el que mira. El piso está en y = 0.
   Regla de oro: el botón Medidas solo acota lo que figura en la ficha o en el nombre del producto. */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* Estilos (un único <style id="v3-css">)                              */
  /* ------------------------------------------------------------------ */
  const CSS = `
.v3-raiz{position:relative;overflow:hidden;background:var(--bg,#f6efe4);color:var(--ink,#2f2721);-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.v3-lienzo{display:block;width:100%;height:100%;touch-action:none;cursor:grab;outline:none}
.v3-lienzo:active{cursor:grabbing}
.v3-capa{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.v3-capa svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.v3-linea{stroke:var(--ink,#2f2721);stroke-width:1.6;fill:none;stroke-linecap:round}
.v3-halo{stroke:var(--card,#fffaf2);stroke-width:4.5;fill:none;stroke-linecap:round;opacity:.85}
.v3-guia{stroke:var(--ink2,#6b5d51);stroke-width:1.2;fill:none;stroke-linecap:round}
.v3-punto{fill:var(--wood,#b9773f);stroke:var(--card,#fffaf2);stroke-width:1.5}
.v3-eti{position:absolute;left:0;top:0;white-space:nowrap;font-size:12px;line-height:1.2;font-weight:600;padding:4px 9px;border-radius:999px;background:var(--card,#fffaf2);border:1px solid var(--line,#e2d4bf);color:var(--ink,#2f2721);box-shadow:0 1px 4px rgba(47,39,33,.14);will-change:transform}
.v3-cota{z-index:1;background:var(--ink,#2f2721);border-color:var(--ink,#2f2721);color:var(--card,#fffaf2);font-variant-numeric:tabular-nums}
.v3-barra{position:absolute;left:0;right:0;bottom:10px;display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:0 8px;pointer-events:none}
.v3-btn{pointer-events:auto;min-height:40px;padding:0 16px;border-radius:999px;border:1px solid var(--line,#e2d4bf);background:var(--card,#fffaf2);color:var(--ink,#2f2721);font:inherit;font-size:14px;font-weight:600;line-height:1;cursor:pointer;box-shadow:0 1px 4px rgba(47,39,33,.10);transition:background .15s,color .15s,border-color .15s}
.v3-btn:hover{border-color:var(--ink2,#6b5d51)}
.v3-btn[aria-pressed="true"]{background:var(--sage,#4f6a4a);border-color:var(--sage,#4f6a4a);color:#fff}
.v3-principal{background:var(--ink,#2f2721);border-color:var(--ink,#2f2721);color:var(--card,#fffaf2)}
.v3-principal:hover{background:var(--wood,#b9773f);border-color:var(--wood,#b9773f)}
.v3-btn:focus-visible{outline:3px solid var(--wood,#b9773f);outline-offset:2px}
.v3-chico .v3-btn{font-size:13px;padding:0 12px}
.v3-chico .v3-barra{gap:6px;bottom:8px}
.v3-chico .v3-eti{font-size:11px;padding:3px 7px}
.v3-pista{position:absolute;top:10px;left:50%;transform:translateX(-50%);padding:6px 12px;border-radius:999px;background:var(--card,#fffaf2);border:1px solid var(--line,#e2d4bf);color:var(--ink2,#6b5d51);font-size:12px;font-weight:600;white-space:nowrap;pointer-events:none;transition:opacity .4s;box-shadow:0 1px 4px rgba(47,39,33,.10)}
.v3-pista.v3-fuera{opacity:0}
.v3-error{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;color:var(--ink2,#6b5d51);font-size:14px;line-height:1.4;background:var(--bg2,#efe4d3)}
@media (prefers-reduced-motion:reduce){.v3-btn,.v3-pista{transition:none}}
`;
  function inyectarCss() {
    if (document.getElementById('v3-css')) return;
    const s = document.createElement('style');
    s.id = 'v3-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ------------------------------------------------------------------ */
  /* Utilidades                                                          */
  /* ------------------------------------------------------------------ */
  const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
  const suave = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);          // ease in-out cúbico
  const tramo = (t, a, b) => { const k = limitar((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }; // parte de la animación, suavizada
  const mezclar = (a, b, k) => a + (b - a) * k;
  const coma = n => String(Math.round(n * 100) / 100).replace('.', ',');
  const cm = n => coma(n) + ' cm';

  /* Lectura de la ficha y del nombre: nunca inventa, devuelve null si no está. */
  function fichaDe(p, clave) {
    const f = (p.ficha || []).find(r => r[0].toLowerCase().indexOf(clave.toLowerCase()) === 0);
    return f ? String(f[1]) : null;
  }
  const numero = s => (s == null ? null : parseFloat(String(s).replace(',', '.')));
  /* "45x12 cm" de la ficha (o del nombre) -> [45, 12] */
  function medidasAxB(p) {
    const m = /(\d+(?:[.,]\d+)?)\s*x\s*(\d+(?:[.,]\d+)?)\s*cm/i.exec((fichaDe(p, 'Medidas') || '') + ' ' + (p.nombre || ''));
    return m ? [numero(m[1]), numero(m[2])] : null;
  }
  const esBlanco = p => /blanc/i.test(fichaDe(p, 'Color') || p.nombre || '') && !/negro/i.test(p.nombre || '');

  /* ------------------------------------------------------------------ */
  /* Contexto de construcción: materiales y piezas básicas               */
  /* ------------------------------------------------------------------ */
  function crearContexto(T) {
    const texturas = [], materiales = [];
    const std = (o, Clase) => { const m = new (Clase || T.MeshStandardMaterial)(o); materiales.push(m); return m; };

    /* Veta de madera pintada en un canvas (sin archivos externos). */
    function texturaMadera(base, veta, vertical) {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = base; g.fillRect(0, 0, 256, 256);
      let semilla = 7;
      const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 90; i++) {
        const y = azar() * 256, alto = .6 + azar() * 2.2;
        g.globalAlpha = .05 + azar() * .16; g.fillStyle = veta;
        g.beginPath(); g.moveTo(0, y);
        for (let x = 0; x <= 256; x += 32) g.lineTo(x, y + Math.sin(x / 40 + i) * 2.5);
        g.lineTo(256, y + alto); g.lineTo(0, y + alto); g.fill();
      }
      g.globalAlpha = 1;
      const t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping;
      if (vertical) { t.center.set(.5, .5); t.rotation = Math.PI / 2; }
      texturas.push(t);
      return t;
    }
    const madera = (base, veta, vertical) => std({ map: texturaMadera(base, veta, vertical), roughness: .62, metalness: 0 });

    const m = {
      blanco: std({ color: 0xf6f3ed, roughness: .7 }),                       // melamina blanca mate
      plastico: std({ color: 0xfdfdfb, roughness: .35 }),                    // plástico blanco
      contexto: std({ color: 0xe6dccb, roughness: .95 }),                    // mueble de contexto, neutro
      cristal: std({ color: 0xc4b7a2, roughness: .9, transparent: true, opacity: .32, depthWrite: false }), // contexto en corte
      pared: std({ color: 0xe6dccb, roughness: 1 }),
      paredBano: std({ color: 0xc9c5bd, roughness: .9 }),                    // pared de baño, gris cálido para que resalte el blanco
      gris: std({ color: 0x9a9c9c, roughness: .7 }),
      negro: std({ color: 0x2a2a2d, roughness: .5, metalness: .25 }),        // acero pintado negro mate
      zinc: std({ color: 0xc8ccd1, roughness: .34, metalness: .9 }),         // zincado / galvanizado
      cromo: std({ color: 0xeef0f3, roughness: .1, metalness: 1 }),
      inox: std({ color: 0xd3d6d9, roughness: .28, metalness: .95 }),
      antracita: std({ color: 0x41454b, roughness: .55 }),
      oscuro: std({ color: 0x1c1c1e, roughness: .8 }),
      loza: std({ color: 0xffffff, roughness: .1, clearcoat: 1, clearcoatRoughness: .08 }, T.MeshPhysicalMaterial),
      vidrio: std({ color: 0xd8ecf0, roughness: .05, metalness: 0, transparent: true, opacity: .38, depthWrite: false }),
      salvia: std({ color: 0x5f7d59, roughness: .9 }),
      tela: std({ color: 0x8d99a8, roughness: .95 }),
      cuero: std({ color: 0xb9773f, roughness: .7 }),
      crema: std({ color: 0xf3e6cf, roughness: .8 }),
      ambar: std({ color: 0x9a5a2a, roughness: .2, transparent: true, opacity: .82 }),
      pantalla: std({ color: 0x2c3a4a, roughness: .2, metalness: .1 }),
    };
    m.roble = madera('#cfa873', '#8f6a3c', false);
    m.robleV = madera('#cfa873', '#8f6a3c', true);

    const sombra = o => { if (!o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } return o; };
    const V = (x, y, z) => new T.Vector3(x, y, z);
    const ARRIBA = new T.Vector3(0, 1, 0);

    /* Caja centrada en (x,y,z). Con radio > 0 sale con bordes redondeados. */
    function caja(an, al, pr, mat, x, y, z, radio) {
      const r = radio ? Math.min(radio, Math.min(an, al, pr) / 2 - .01) : 0;
      const g = r > .02 ? new T.RoundedBoxGeometry(an, al, pr, 3, r) : new T.BoxGeometry(an, al, pr);
      const o = new T.Mesh(g, mat);
      o.position.set(x || 0, y || 0, z || 0);
      return sombra(o);
    }
    /* Cilindro centrado; eje 'x', 'y' o 'z'. r2 = radio de abajo (cono truncado). */
    function cil(r, largo, mat, x, y, z, eje, r2, abierto) {
      const o = new T.Mesh(new T.CylinderGeometry(r, r2 == null ? r : r2, largo, 28, 1, !!abierto), mat);
      if (abierto) { mat.side = T.DoubleSide; }
      o.position.set(x || 0, y || 0, z || 0);
      if (eje === 'x') o.rotation.z = Math.PI / 2;
      if (eje === 'z') o.rotation.x = Math.PI / 2;
      return sombra(o);
    }
    /* Pieza entre dos puntos (para varillas, pistones, planchuelas inclinadas). */
    function ponerEntre(o, a, b) {
      const d = b.clone().sub(a), largo = Math.max(d.length(), .001);
      o.position.copy(a).addScaledVector(d, .5);
      o.scale.y = largo;
      o.quaternion.setFromUnitVectors(ARRIBA, d.multiplyScalar(1 / largo));
      return o;
    }
    const tubo = (a, b, r, mat) => ponerEntre(sombra(new T.Mesh(new T.CylinderGeometry(r, r, 1, 16), mat)), a, b);
    const barra = (a, b, an, pr, mat) => ponerEntre(sombra(new T.Mesh(new T.BoxGeometry(an, 1, pr), mat)), a, b);
    function toro(R, r, mat, x, y, z, arco) {
      const o = new T.Mesh(new T.TorusGeometry(R, r, 12, 40, arco || Math.PI * 2), mat);
      o.position.set(x || 0, y || 0, z || 0);
      return sombra(o);
    }
    const esfera = (r, mat, x, y, z) => { const o = new T.Mesh(new T.SphereGeometry(r, 24, 16), mat); o.position.set(x || 0, y || 0, z || 0); return sombra(o); };
    function grupo(x, y, z) { const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); for (let i = 3; i < arguments.length; i++) g.add(arguments[i]); return g; }
    /* Marca piezas que no cuentan para encuadrar la cámara (paredes, pisos de contexto). */
    const fuera = o => { o.traverse(x => { x.userData.fuera = true; }); return o; };
    /* Objeto que "aparece" apoyándose: k de 0 (no está) a 1 (apoyado). */
    function aparecer(o, k, caida) {
      if (o.userData.y0 === undefined) o.userData.y0 = o.position.y;
      o.visible = k > .01;
      const s = mezclar(.82, 1, k);
      o.scale.set(s, s, s);
      o.position.y = o.userData.y0 + (1 - k) * (caida == null ? 7 : caida);
    }

    return { T, m, std, madera, V, caja, cil, tubo, barra, ponerEntre, toro, esfera, grupo, fuera, aparecer, texturas, materiales };
  }

  /* ------------------------------------------------------------------ */
  /* Objetos de utilería (platos, tazas, frascos...)                     */
  /* ------------------------------------------------------------------ */
  function utileria(c) {
    const { m, caja, cil, toro, grupo } = c;
    return {
      plato: (r, x, y, z) => cil(r, r * .13, m.loza, x, y + r * .065, z, 'y', r * .55),
      taza(x, y, z, mat) {
        const g = grupo(x, y, z, cil(3.6, 8, mat || m.loza, 0, 4, 0, 'y', 3.1));
        const asa = toro(2.2, .5, mat || m.loza, 3.9, 4.2, 0); g.add(asa);
        g.add(cil(3.2, .2, m.oscuro, 0, 8.02, 0));
        return g;
      },
      frasco(x, y, z, alto, mat) {
        const h = alto || 14;
        return grupo(x, y, z, cil(3.4, h, mat || m.vidrio, 0, h / 2, 0), cil(3.5, 1.6, m.negro, 0, h + .8, 0));
      },
      botella(x, y, z, mat) {   // envase con dosificador
        return grupo(x, y, z, cil(3.3, 15, mat || m.crema, 0, 7.5, 0), cil(1.1, 2.2, m.negro, 0, 16.1, 0), caja(3.4, .8, 1.2, m.negro, .9, 17.6, 0, .3));
      },
      libro: (x, y, z, an, al, mat) => caja(an, al, 13, mat, x, y + al / 2, z, .25),
      toalla: (an, al, pr, mat, x, y, z) => caja(an, al, pr, mat || m.tela, x, y, z, Math.min(an, al, pr) * .32),
    };
  }

  /* ------------------------------------------------------------------ */
  /* Núcleo: renderer, cámara, luces, controles, cotas y etiquetas       */
  /* ------------------------------------------------------------------ */
  function montar(T, cont, p) {
    inyectarCss();
    p = p || {};
    const claseVieja = cont.className;
    cont.textContent = '';
    cont.classList.add('v3-raiz');
    const limpiarCont = () => { cont.textContent = ''; cont.className = claseVieja; };

    let renderer, ctx, def;
    const fallo = (e) => {
      try { if (renderer) { renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss(); } } catch (_) { /* nada */ }
      cont.textContent = '';
      const d = document.createElement('div');
      d.className = 'v3-error';
      d.textContent = 'No pudimos mostrar la vista 3D en este dispositivo. Mirá las fotos y la ficha del producto.';
      cont.appendChild(d);
      if (window.console && e) console.warn('RummVisor:', e && e.message ? e.message : e);
      const nada = () => {};
      return { destruir: limpiarCont, poner: nada, medidas: nada, partes: nada, alternar: nada, error: true };
    };

    try {
      const lienzo = document.createElement('canvas');
      renderer = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
      ctx = crearContexto(T);
      ctx.u = utileria(ctx);
      def = (ESCENAS[p.sub] || escenaGenerica)(T, ctx, p);
    } catch (e) { return fallo(e); }

    try {
      return armarVisor(T, cont, p, renderer, ctx, def, limpiarCont);
    } catch (e) { return fallo(e); }
  }

  function armarVisor(T, cont, p, renderer, ctx, def, limpiarCont) {
    const lienzo = renderer.domElement;
    const sinMovimiento = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let vivo = true, cuadro = 0, t = 0, anim = null, verMedidas = false, verPartes = false, ancho = 0, alto = 0;

    /* --- Renderer --- */
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.toneMapping = T.NeutralToneMapping;
    renderer.toneMappingExposure = 1.05;
    lienzo.className = 'v3-lienzo';
    lienzo.setAttribute('role', 'img');
    lienzo.setAttribute('aria-label', 'Vista 3D interactiva de ' + (p.nombre || 'producto') + '. Arrastrá para girar.');
    lienzo.style.touchAction = 'none';
    cont.appendChild(lienzo);

    /* --- Escena y luces --- */
    const escena = new T.Scene();
    const pm = new T.PMREMGenerator(renderer);
    const entorno = pm.fromScene(new T.RoomEnvironment(), .04);
    escena.environment = entorno.texture;
    escena.environmentIntensity = .5;
    pm.dispose();
    escena.add(new T.HemisphereLight(0xfff8ee, 0xd9c9b0, .3));
    const sol = new T.DirectionalLight(0xfff3e2, 2.5);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    sol.shadow.bias = -.0005;
    sol.shadow.radius = 5;
    escena.add(sol, sol.target);
    escena.add(def.grupo);

    /* --- Encuadre: una caja para el modelo cerrado y otra para el abierto; la cámara acompaña --- */
    const tmp = new T.Box3();
    function cajaDe(estado) {
      const caja = new T.Box3();
      def.actualizar(estado);
      def.grupo.updateMatrixWorld(true);
      (function recorrer(o) {
        if (!o.visible) return;
        if (o.isMesh && !o.userData.fuera) {
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          caja.union(tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
        }
        o.children.forEach(recorrer);
      })(def.grupo);
      return caja;
    }
    const caja1 = def.cajaAbierta || cajaDe(1), caja0 = cajaDe(0), cajaTotal = caja0.clone().union(caja1);
    const c0 = caja0.getCenter(new T.Vector3()), c1 = caja1.getCenter(new T.Vector3());
    const r0 = Math.max(caja0.getSize(new T.Vector3()).length() / 2, 1), r1 = Math.max(caja1.getSize(new T.Vector3()).length() / 2, 1);
    const centro = cajaTotal.getCenter(new T.Vector3()), radio = Math.max(cajaTotal.getSize(new T.Vector3()).length() / 2, 1);

    sol.position.set(centro.x - radio * 1.1, centro.y + radio * 2.3, centro.z + radio * 1.5);   // luz principal desde arriba a la izquierda
    sol.target.position.copy(centro);
    const sc = sol.shadow.camera, alcance = radio * 1.9;
    sc.left = -alcance; sc.right = alcance; sc.top = alcance; sc.bottom = -alcance; sc.near = radio * .2; sc.far = radio * 7;
    sc.updateProjectionMatrix();
    sol.shadow.normalBias = radio * .004;

    /* --- Piso: disco que se funde con el fondo (sin horizonte) --- */
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const g2 = cv.getContext('2d'), deg = g2.createRadialGradient(128, 128, 10, 128, 128, 128);
    deg.addColorStop(0, 'rgba(236,224,205,1)'); deg.addColorStop(.45, 'rgba(240,230,214,.9)'); deg.addColorStop(1, 'rgba(246,239,228,0)');
    g2.fillStyle = deg; g2.fillRect(0, 0, 256, 256);
    const texPiso = new T.CanvasTexture(cv); texPiso.colorSpace = T.SRGBColorSpace;
    ctx.texturas.push(texPiso);
    const piso = new T.Mesh(new T.CircleGeometry(radio * 3.2, 64), ctx.std({ map: texPiso, transparent: true, roughness: 1, metalness: 0, depthWrite: false }));
    piso.rotation.x = -Math.PI / 2; piso.position.set(centro.x, -.02, centro.z);
    piso.receiveShadow = true; piso.renderOrder = -1;
    escena.add(piso);

    /* --- Cámara y órbita --- */
    const camara = new T.PerspectiveCamera(30, 1, radio * .05, radio * 40);
    const dirDe = v => new T.Vector3(v[0], v[1], v[2]).normalize();
    const dir0 = dirDe(def.vista || [.62, .42, 1]);
    const dir1 = def.vistaAbierta ? dirDe(def.vistaAbierta) : null;
    const foco = new T.Vector3(), rel = new T.Vector3();
    const controles = new T.OrbitControls(camara, lienzo);
    controles.enableDamping = true; controles.dampingFactor = .09;
    controles.enablePan = false;
    controles.rotateSpeed = .8;
    controles.minPolarAngle = .12;
    controles.maxPolarAngle = def.polarMax || Math.PI / 2 - .04;
    let distAhora = 1, primera = true;
    /* Pone el foco y la distancia que corresponden al estado k (0 cerrado, 1 abierto),
       respetando el giro y el zoom que haya elegido la persona. */
    function encuadrar(k, guiar) {
      const r = mezclar(r0, r1, k);
      const vfov = camara.fov * Math.PI / 180, hfov = 2 * Math.atan(Math.tan(vfov / 2) * camara.aspect);
      const d = r / Math.sin(Math.min(vfov, hfov) / 2) * (def.aire || 1.1);
      rel.copy(camara.position).sub(controles.target);
      const zoom = primera ? 1 : rel.length() / distAhora;
      if (primera) rel.copy(dir0); else rel.normalize();
      if (dir1 && guiar) rel.copy(dir0).lerp(dir1, k).normalize();       // cámara guiada por la acción (solo escenas con vistaAbierta)
      foco.lerpVectors(c0, c1, k); foco.y -= r * .1;                      // deja lugar a la barra de botones
      distAhora = d; primera = false;
      controles.target.copy(foco);
      controles.minDistance = d * .5; controles.maxDistance = d * 1.45;
      camara.position.copy(foco).addScaledVector(rel, limitar(d * zoom, d * .5, d * 1.45));
      camara.updateProjectionMatrix();
    }

    /* --- Capa de cotas y etiquetas (HTML/SVG sobre el canvas) --- */
    const capa = document.createElement('div'); capa.className = 'v3-capa'; capa.setAttribute('aria-hidden', 'true');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    capa.appendChild(svg); cont.appendChild(capa);
    const etiqueta = (texto, clase) => { const e = document.createElement('div'); e.className = 'v3-eti ' + (clase || ''); e.textContent = texto; e.style.display = 'none'; capa.appendChild(e); return e; };
    const cotas = (def.cotas || []).map(c => Object.assign({ el: etiqueta(c.texto, 'v3-cota') }, c));
    const partes = (def.partes || []).map(c => Object.assign({ el: etiqueta(c.texto) }, c));
    const v3 = new T.Vector3();
    const punto = (q) => (typeof q === 'function' ? q(t) : q);
    const proyectar = q => { v3.copy(punto(q)).project(camara); return { x: (v3.x * .5 + .5) * ancho, y: (-v3.y * .5 + .5) * alto, ok: v3.z < 1 }; };
    const medir = e => { if (!e._an) { e._an = e.offsetWidth; e._al = e.offsetHeight; } };
    const colocar = (e, x, y) => { e.style.transform = 'translate(' + Math.round(x - e._an / 2) + 'px,' + Math.round(y - e._al / 2) + 'px)'; };
    function dibujarCapa() {
      let s = '';
      const fijos = [], margen = 6, piso2 = alto - (barra.offsetHeight || 44) - 16;
      const dentro = r => { r.x = limitar(r.x, margen + r.an / 2, ancho - margen - r.an / 2); r.y = limitar(r.y, margen + r.al / 2 + 2, piso2 - r.al / 2); };
      cotas.forEach(c => {
        c.el.style.display = verMedidas ? '' : 'none';
        if (!verMedidas) return;
        medir(c.el);
        const a = proyectar(c.a), b = proyectar(c.b);
        const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L * 6, ny = dx / L * 6;
        const d = 'M' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + 'L' + b.x.toFixed(1) + ' ' + b.y.toFixed(1) +
          'M' + (a.x - nx).toFixed(1) + ' ' + (a.y - ny).toFixed(1) + 'L' + (a.x + nx).toFixed(1) + ' ' + (a.y + ny).toFixed(1) +
          'M' + (b.x - nx).toFixed(1) + ' ' + (b.y - ny).toFixed(1) + 'L' + (b.x + nx).toFixed(1) + ' ' + (b.y + ny).toFixed(1);
        s += '<path class="v3-halo" d="' + d + '"/><path class="v3-linea" d="' + d + '"/>';
        const r = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, an: c.el._an, al: c.el._al, el: c.el };
        dentro(r); fijos.push(r);
      });
      /* Dos cotas encimadas: se separan a lo largo de la vertical. */
      for (let i = 0; i < fijos.length; i++) for (let j = 0; j < i; j++) {
        const a = fijos[i], b = fijos[j];
        if (Math.abs(a.x - b.x) < (a.an + b.an) / 2 + 4 && Math.abs(a.y - b.y) < (a.al + b.al) / 2 + 4) { a.y = b.y + (a.y >= b.y ? 1 : -1) * ((a.al + b.al) / 2 + 5); dentro(a); }
      }
      fijos.forEach(r => colocar(r.el, r.x, r.y));

      const moviles = [];
      const c0 = proyectar(centro);
      partes.forEach(c => {
        c.el.style.display = verPartes ? '' : 'none';
        if (!verPartes) return;
        medir(c.el);
        const a = proyectar(c.punto);
        let dx = a.x - c0.x, dy = a.y - c0.y;
        if (c.lado) { dx = c.lado[0]; dy = c.lado[1]; }
        const L = Math.hypot(dx, dy);
        if (L < 1) { dx = 0; dy = -1; } else { dx /= L; dy /= L; }
        const lejos = ancho * .1 + 22;
        const r = { x: a.x + dx * (lejos + c.el._an * .35 * Math.abs(dx)), y: a.y + dy * lejos - 6, an: c.el._an, al: c.el._al, el: c.el, ancla: a };
        dentro(r); moviles.push(r);
      });
      /* Separa etiquetas encimadas empujándolas en vertical. */
      for (let n = 0; n < 12; n++) {
        let toco = false;
        for (let i = 0; i < moviles.length; i++) {
          const a = moviles[i];
          const otros = fijos.concat(moviles);
          for (let j = 0; j < otros.length; j++) {
            const b = otros[j]; if (a === b) continue;
            const sx = (a.an + b.an) / 2 + 6 - Math.abs(a.x - b.x), sy = (a.al + b.al) / 2 + 5 - Math.abs(a.y - b.y);
            if (sx > 0 && sy > 0) {
              const fijo = fijos.indexOf(b) >= 0, signo = a.y === b.y ? (i > j ? 1 : -1) : (a.y > b.y ? 1 : -1);
              a.y += signo * (fijo ? sy : sy / 2);
              if (!fijo) b.y -= signo * sy / 2;
              dentro(a); if (!fijo) dentro(b);
              toco = true;
            }
          }
        }
        if (!toco) break;
      }
      moviles.forEach(r => {
        colocar(r.el, r.x, r.y);
        /* La línea termina en el borde de la etiqueta, no en el centro. */
        const dx = r.ancla.x - r.x, dy = r.ancla.y - r.y;
        const k = Math.min(1, (r.an / 2) / (Math.abs(dx) || 1e-6), (r.al / 2) / (Math.abs(dy) || 1e-6));
        const d = 'M' + r.ancla.x.toFixed(1) + ' ' + r.ancla.y.toFixed(1) + 'L' + (r.x + dx * k).toFixed(1) + ' ' + (r.y + dy * k).toFixed(1);
        s += '<path class="v3-halo" d="' + d + '"/><path class="v3-guia" d="' + d + '"/>' +
          '<circle class="v3-punto" r="4" cx="' + r.ancla.x.toFixed(1) + '" cy="' + r.ancla.y.toFixed(1) + '"/>';
      });
      svg.innerHTML = s;
    }

    /* --- Barra de controles --- */
    const barra = document.createElement('div'); barra.className = 'v3-barra';
    const boton = (texto, clase) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'v3-btn ' + (clase || ''); b.textContent = texto; barra.appendChild(b); return b; };
    const accion = def.accion || { abrir: 'Ver en uso', cerrar: 'Volver' };
    const bAccion = boton(accion.abrir, 'v3-principal');
    const bMedidas = cotas.length ? boton('Medidas') : null;
    const bPartes = partes.length ? boton('Partes') : null;
    if (bMedidas) bMedidas.setAttribute('aria-pressed', 'false');
    if (bPartes) bPartes.setAttribute('aria-pressed', 'false');
    cont.appendChild(barra);
    const pista = document.createElement('div'); pista.className = 'v3-pista'; pista.textContent = 'Arrastrá para girar';
    cont.appendChild(pista);

    /* --- Render bajo demanda --- */
    let destino = 0, sombraSucia = true;
    function pedir() { if (vivo && !cuadro) cuadro = requestAnimationFrame(dibujar); }
    function aplicar(k) {
      t = k;
      def.actualizar(t);
      encuadrar(t, true);
      sombraSucia = true;
    }
    function dibujar() {
      cuadro = 0;
      if (!vivo) return;
      if (anim) {
        const ahora = performance.now();
        const k = limitar((ahora - anim.inicio) / anim.dura, 0, 1);
        aplicar(mezclar(anim.desde, anim.hasta, suave(k)));
        if (k >= 1) anim = null; else pedir();
      }
      controles.update();                       // con damping: si todavía se mueve dispara 'change' y pide otro cuadro
      if (sombraSucia) { renderer.shadowMap.needsUpdate = true; sombraSucia = false; }
      renderer.render(escena, camara);
      if (verMedidas || verPartes || svg.firstChild) dibujarCapa();
    }
    function irA(valor, yaMismo) {
      destino = valor ? 1 : 0;
      bAccion.textContent = destino ? accion.cerrar : accion.abrir;
      if (yaMismo || sinMovimiento) { anim = null; aplicar(destino); }
      else anim = { desde: t, hasta: destino, inicio: performance.now(), dura: Math.max(350, (def.dura || 900) * Math.abs(destino - t)) };
      pedir();
    }
    const alCambiar = () => pedir();
    controles.addEventListener('change', alCambiar);

    const ocultarPista = () => pista.classList.add('v3-fuera');
    const ponerMedidas = v => { if (v) ocultarPista(); verMedidas = !!v && cotas.length > 0; if (bMedidas) bMedidas.setAttribute('aria-pressed', String(verMedidas)); pedir(); };
    const ponerPartes = v => { if (v) ocultarPista(); verPartes = !!v && partes.length > 0; if (bPartes) bPartes.setAttribute('aria-pressed', String(verPartes)); pedir(); };
    const clicAccion = () => irA(!destino);
    const clicMedidas = () => ponerMedidas(!verMedidas);
    const clicPartes = () => ponerPartes(!verPartes);
    bAccion.addEventListener('click', clicAccion);
    if (bMedidas) bMedidas.addEventListener('click', clicMedidas);
    if (bPartes) bPartes.addEventListener('click', clicPartes);
    const primerToque = () => { ocultarPista(); lienzo.removeEventListener('pointerdown', primerToque); };
    lienzo.addEventListener('pointerdown', primerToque);
    const sinContexto = e => { e.preventDefault(); };
    lienzo.addEventListener('webglcontextlost', sinContexto);

    /* --- Tamaño --- */
    function medirCont() {
      const an = Math.max(cont.clientWidth, 50), al = Math.max(cont.clientHeight, 50);
      if (an === ancho && al === alto) return;
      ancho = an; alto = al;
      renderer.setSize(an, al, false);
      camara.aspect = an / al;
      cont.classList.toggle('v3-chico', an < 400);
      partes.concat(cotas).forEach(c => { c.el._an = 0; });
      encuadrar(t, false);
      /* Dibuja ya mismo: setSize borra el canvas y así no parpadea al redimensionar. */
      if (cuadro) { cancelAnimationFrame(cuadro); cuadro = 0; }
      dibujar();
    }
    let ro = null;
    if (window.ResizeObserver) { ro = new ResizeObserver(medirCont); ro.observe(cont); }
    else window.addEventListener('resize', medirCont);
    medirCont();
    aplicar(0);
    pedir();

    /* --- API --- */
    return {
      destruir() {
        if (!vivo) return;
        vivo = false;
        if (cuadro) cancelAnimationFrame(cuadro);
        if (ro) ro.disconnect(); else window.removeEventListener('resize', medirCont);
        controles.removeEventListener('change', alCambiar);
        controles.dispose();
        bAccion.removeEventListener('click', clicAccion);
        if (bMedidas) bMedidas.removeEventListener('click', clicMedidas);
        if (bPartes) bPartes.removeEventListener('click', clicPartes);
        lienzo.removeEventListener('pointerdown', primerToque);
        lienzo.removeEventListener('webglcontextlost', sinContexto);
        escena.traverse(o => { if (o.geometry) o.geometry.dispose(); });
        ctx.materiales.forEach(m => m.dispose());
        ctx.texturas.forEach(x => x.dispose());
        entorno.dispose();
        renderer.dispose();
        if (renderer.forceContextLoss) renderer.forceContextLoss();
        limpiarCont();
      },
      /* Extras opcionales (los usa la página de pruebas; index.html puede ignorarlos). */
      poner(valor) { irA(valor >= .5, true); },          // salta al estado 0 (cerrado) o 1 (abierto) sin animar
      alternar() { irA(!destino); },                     // lo mismo que tocar el botón principal
      medidas: ponerMedidas,
      partes: ponerPartes,
      estado: () => ({ t, abierto: !!destino, medidas: verMedidas, partes: verPartes, tieneMedidas: cotas.length > 0, tienePartes: partes.length > 0 }),
    };
  }

  /* ================================================================== */
  /* ESCENAS. Cada una devuelve:                                         */
  /* { grupo, accion:{abrir,cerrar}, actualizar(t), cotas, partes,       */
  /*   vista?, vistaAbierta?, polarMax?, aire? }                         */
  /* cotas: [{a, b, texto}]  partes: [{punto, texto, lado?}]             */
  /* a, b y punto pueden ser Vector3 o función (t) => Vector3.           */
  /* ================================================================== */

  /* ---------- Constructor: mueble bajo en corte con un cajón ---------- */
  function muebleCajon(c, o) {
    const { m, caja, grupo } = c, e = 1.8;
    const W = o.W, L = o.L, D = L + 5, H = o.H || 20, Wi = W - 2 * e, hd = o.hd || 11, yCaj = e + 2.6;
    const zF = D / 2, Wd = Wi - 2.6, mc = o.matCajon || m.blanco;
    const g = grupo();
    /* Mueble: lateral derecho translúcido y sin tapa, para ver el herraje. */
    g.add(caja(Wi, e, D, m.contexto, 0, e / 2, 0));
    g.add(caja(e, H, D, m.contexto, -W / 2 + e / 2, H / 2, 0));
    g.add(caja(e, H, D, m.cristal, W / 2 - e / 2, H / 2, 0));
    g.add(caja(Wi, H - e, e, m.contexto, 0, e + (H - e) / 2, -D / 2 + e / 2));
    /* Cajón */
    const cajon = grupo();
    const yM = yCaj + hd / 2;
    cajon.add(caja(1.5, hd, L, mc, -Wd / 2 + .75, yM, zF - L / 2));
    cajon.add(caja(1.5, hd, L, mc, Wd / 2 - .75, yM, zF - L / 2));
    cajon.add(caja(Wd - 3, hd, 1.5, mc, 0, yM, zF - L + .75));
    cajon.add(caja(Wd - 3, hd, 1.5, mc, 0, yM, zF - .75));
    cajon.add(caja(Wd - 3, .6, L - 3, o.fondoCristal ? m.cristal : mc, 0, yCaj + .9, zF - L / 2));
    cajon.add(caja(W - .4, H - .4, 1.8, o.matFrente || m.roble, 0, H / 2, zF + .95, .2));
    if (!o.push) {
      cajon.add(caja(14, 1.1, 1.1, m.negro, 0, H * .62, zF + 4.1, .4));
      cajon.add(caja(1, 1, 2.4, m.negro, -5.5, H * .62, zF + 2.9), caja(1, 1, 2.4, m.negro, 5.5, H * .62, zF + 2.9));
    }
    g.add(cajon);
    /* Herraje: tres tramos por lado (fijo, medio, el del cajón) */
    const mg = o.matGuia || m.zinc, medios = [];
    let xG, yG;
    if (o.oculta) {
      xG = Wd / 2 - 3.2; yG = e + 1.05;
      [-1, 1].forEach(s => {
        g.add(caja(2.2, 1.3, L, mg, s * xG, e + 1.05, zF - L / 2 - .3));
        const medio = caja(1.7, 1, L, mg, s * xG, e + 1.6, zF - L / 2 - .3); g.add(medio); medios.push(medio);
        cajon.add(caja(1.2, .8, L - .4, mg, s * xG, yCaj + .1, zF - L / 2 - .3));
      });
    } else {
      const hp = o.hp || 4.5;
      xG = Wi / 2 - .65; yG = yM;
      [-1, 1].forEach(s => {
        g.add(caja(1.2, hp, L, mg, s * xG, yM, zF - L / 2 - .3));
        const medio = caja(.85, hp * .72, L, mg, s * xG, yM, zF - L / 2 - .3); g.add(medio); medios.push(medio);
        cajon.add(caja(.5, hp * .44, L - .4, mg, s * xG, yM, zF - L / 2 - .3));
      });
    }
    const z0 = zF - L / 2 - .3, est = { dz: 0 };
    function actualizar(t) {
      /* Push open: el frente se hunde apenas y después sale solo. */
      const k = o.push ? (t < .16 ? -(.8 / L) * Math.sin(Math.PI * t / .16) : tramo(t, .16, 1)) : t;
      est.dz = k * L * .97;
      cajon.position.z = est.dz;
      medios.forEach(x => { x.position.z = z0 + Math.max(0, est.dz) / 2; });
    }
    return { g, cajon, actualizar, est, W, L, D, H, Wi, Wd, zF, yCaj, hd, xG, yG, e };
  }

  /* ---------- 1. Correderas y guías ---------- */
  function escenaCorrederas(T, c, p) {
    const { m, V } = c;
    const mmLargo = numero(fichaDe(p, 'Largo'));
    const L = mmLargo ? mmLargo / 10 : 40;
    const mmPerfil = numero(fichaDe(p, 'Altura del perfil'));
    const oculta = p.sub === 'Guías';
    const push = /push/i.test(p.nombre || '');
    const negro = /negr/i.test(fichaDe(p, 'Terminación') || p.nombre || '');
    const k = muebleCajon(c, { W: 45, L, hp: mmPerfil ? mmPerfil / 10 : 4.5, oculta, push, matGuia: negro ? m.negro : m.zinc, fondoCristal: oculta });
    const nombre = oculta ? 'Guía oculta (x2, un par)' : 'Corredera (x2, un par)';
    return {
      grupo: k.g,
      accion: { abrir: push ? 'Tocá el frente' : 'Abrir cajón', cerrar: 'Cerrar cajón' },
      actualizar: k.actualizar,
      vista: [.78, .72, 1],
      cotas: mmLargo ? [{ a: V(k.W / 2 + 2, k.H + 3, k.zF - .3), b: V(k.W / 2 + 2, k.H + 3, k.zF - .3 - L), texto: cm(L) }] : [],
      partes: [
        { punto: () => V(oculta ? k.xG : k.xG, k.yG + (oculta ? 0 : 1), k.zF - L * .45 + k.est.dz / 2), texto: nombre, lado: [1, -.5] },
        { punto: () => V(-k.Wd / 4, k.yCaj + k.hd, k.zF - 1 + k.est.dz), texto: 'Cajón', lado: [-.4, 1] },
        { punto: V(-k.W / 2 + .9, k.H, -k.D / 4), texto: 'Lateral del mueble', lado: [-.6, -1] },
      ],
    };
  }

  /* ---------- 2. Cubierteros y porta platos (adentro del cajón) ---------- */
  function escenaInteriorCajon(T, c, p) {
    const { m, V, caja, cil, grupo, u } = c;
    const esPlatos = p.sub === 'Porta platos';
    const mmMod = numero(fichaDe(p, 'Módulo'));
    const W = mmMod ? mmMod / 10 : 60, L = 45;
    const k = muebleCajon(c, { W, L, H: esPlatos ? 25 : 20, hd: esPlatos ? 15 : 10, matCajon: m.contexto, matGuia: m.gris });
    const yB = k.yCaj + 1.2, zC = k.zF - L / 2, wi = k.Wd - 3.6, partes = [];
    if (esPlatos) {
      /* Soporte: base con varillas que abrazan la pila de platos. */
      const n = wi > 50 ? 2 : 1, r = 11.5;
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * (r * 2 + 3.5), g = grupo(x, yB, zC);
        g.add(caja(r * 2 + 2.5, .8, 3, m.plastico, 0, .4, 0, .3), caja(3, .8, r * 2 + 2.5, m.plastico, 0, .4, 0, .3));
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => g.add(cil(.75, 12, m.plastico, d[0] * (r + .9), 6.8, d[1] * (r + .9))));
        for (let j = 0; j < 7; j++) g.add(u.plato(r, 0, .8 + j * 1.05, 0));
        k.cajon.add(g);
      }
      partes.push({ punto: () => V((n - 1) / 2 * (r * 2 + 3.5) + r + .9, yB + 12, zC + k.est.dz), texto: 'Porta platos regulable', lado: [1, -1] });
    } else {
      /* Cubiertero: bandeja blanca con divisiones. */
      const dT = Math.min(L - 4.5, 42), hT = 4.6, g = grupo(0, yB, zC);
      g.add(caja(wi, .4, dT, m.plastico, 0, .2, 0));
      g.add(caja(wi, hT, .6, m.plastico, 0, hT / 2, dT / 2 - .3), caja(wi, hT, .6, m.plastico, 0, hT / 2, -dT / 2 + .3));
      g.add(caja(.6, hT, dT, m.plastico, -wi / 2 + .3, hT / 2, 0), caja(.6, hT, dT, m.plastico, wi / 2 - .3, hT / 2, 0));
      const zCruz = -dT / 2 + 9.5;                                   // compartimiento cruzado al fondo
      g.add(caja(wi - 1, hT - .6, .5, m.plastico, 0, (hT - .6) / 2, zCruz));
      const n = Math.max(3, Math.round(wi / 9.5)), paso = (wi - .6) / n, largoComp = dT / 2 - zCruz;
      for (let i = 1; i < n; i++) g.add(caja(.5, hT - .6, largoComp - .6, m.plastico, -wi / 2 + .3 + i * paso, (hT - .6) / 2, zCruz + largoComp / 2));
      for (let i = 0; i < n; i++) {                                  // cubiertos estilizados
        const x = -wi / 2 + .3 + (i + .5) * paso, z = zCruz + largoComp / 2;
        if (i % 3 === 0) g.add(caja(1.3, .3, 19, m.inox, x - 1.2, .75, z, .14), caja(1.3, .3, 19, m.inox, x + 1.2, .75, z, .14));
        else if (i % 3 === 1) g.add(caja(1, .3, 12, m.inox, x, .75, z - 4, .14), caja(2.6, .3, 6, m.inox, x, .75, z + 5.5, .14));
        else g.add(caja(1, .3, 12, m.inox, x, .75, z - 4, .14), cil(1.9, .35, m.inox, x, .8, z + 5.5));
      }
      g.add(caja(wi * .45, 1.2, 2, m.roble, 0, 1, zCruz - 4.6, .5));   // cucharón de madera en el fondo
      k.cajon.add(g);
      partes.push({ punto: () => V(wi / 2 - .3, yB + hT, zC + k.est.dz), texto: 'Cubiertero', lado: [1, -1] });
    }
    partes.push({ punto: () => V(-k.Wd / 2 + .7, k.yCaj + k.hd, k.zF - L * .35 + k.est.dz), texto: 'Cajón', lado: [-1, .2] });
    if (mmMod) partes.push({ punto: V(-W / 2 + .9, k.H, -k.D / 4), texto: 'Módulo de ' + cm(W), lado: [-.6, -1] });
    return {
      grupo: k.g,
      accion: { abrir: 'Abrir cajón', cerrar: 'Cerrar cajón' },
      actualizar: k.actualizar,
      vista: [.6, .95, 1],
      cotas: mmMod ? [{ a: V(-W / 2, k.H + 2.5, -k.D / 2), b: V(W / 2, k.H + 2.5, -k.D / 2), texto: cm(W) }] : [],
      partes,
    };
  }

  /* ---------- 3. Cestos de residuos extraíbles ---------- */
  function escenaCestos(T, c, p) {
    const { m, V, caja, grupo } = c, e = 1.8;
    const mmMod = numero(fichaDe(p, 'Módulo'));
    const W = mmMod ? mmMod / 10 : 40, H = 72, D = 52, Wi = W - 2 * e;
    const cap = /(\d+)\s*recipientes?\s*de\s*(\d+)/i.exec(fichaDe(p, 'Capacidad') || '');
    const n = cap ? +cap[1] : (/doble/i.test(p.nombre || '') ? 2 : 1), litros = cap ? +cap[2] : null;
    const g = grupo();
    /* Bajo mesada en corte */
    g.add(caja(Wi, e, D, m.contexto, 0, e / 2, 0));
    g.add(caja(e, H, D, m.contexto, -W / 2 + e / 2, H / 2, 0));
    g.add(caja(e, H, D, m.cristal, W / 2 - e / 2, H / 2, 0));
    g.add(caja(Wi, H - e, e, m.contexto, 0, e + (H - e) / 2, -D / 2 + e / 2));
    g.add(caja(Wi, e, 9, m.contexto, 0, H - e / 2, D / 2 - 4.5), caja(Wi, e, 9, m.contexto, 0, H - e / 2, -D / 2 + e + 4.5));
    /* Puerta con bisagras a la izquierda */
    const puerta = grupo(-W / 2, 0, D / 2);
    puerta.add(caja(W - .4, H - .4, 1.8, m.blanco, W / 2, H / 2, .95, .2));
    puerta.add(caja(1.1, 14, 1.1, m.negro, W - 4, H - 13, 4, .4), caja(1, 1, 2.2, m.negro, W - 4, H - 8, 2.9), caja(1, 1, 2.2, m.negro, W - 4, H - 18, 2.9));
    g.add(puerta);
    /* Bastidor con los cestos */
    const bw = Wi - 6, bd = n === 1 ? 32 : (litros && litros < 18 ? 19 : 20), bh = n === 1 ? 40 : (litros && litros < 18 ? 36 : 38);
    const total = n * bd + (n - 1) * 2.5, Df = total + 5, yB = e + 3.2;
    const zB = D / 2 - 3 - Df / 2;                                       // centro del bastidor, cerrado
    const bast = grupo(0, 0, zB);
    bast.add(caja(Wi - 3.4, 1, Df, m.zinc, 0, yB - .5, 0));
    const yAro = yB + bh - 5, xA = (Wi - 3.4) / 2 - .5;
    bast.add(caja(1, 1, Df, m.zinc, -xA, yAro, 0), caja(1, 1, Df, m.zinc, xA, yAro, 0));
    bast.add(caja(Wi - 3.4, 1, 1, m.zinc, 0, yAro, Df / 2 - .5), caja(Wi - 3.4, 1, 1, m.zinc, 0, yAro, -Df / 2 + .5));
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(s => bast.add(caja(1, yAro - yB, 1, m.zinc, s[0] * xA, (yAro + yB) / 2, s[1] * (Df / 2 - .5))));
    const cestos = [];
    for (let i = 0; i < n; i++) {
      const z = (i - (n - 1) / 2) * (bd + 2.5), cesto = grupo(0, yB, z);
      cesto.add(caja(bw, bh, bd, m.antracita, 0, bh / 2, 0, 2.2));
      cesto.add(caja(bw + 1.6, 1.8, bd + 1.6, m.antracita, 0, bh - .9, 0, .7));
      cesto.add(caja(bw - 2.4, .12, bd - 2.4, m.oscuro, 0, bh + .03, 0));
      bast.add(cesto); cestos.push(z);
    }
    g.add(bast);
    /* Rieles: tramo fijo al piso del mueble + tramo medio */
    const medios = [];
    [-1, 1].forEach(s => {
      g.add(caja(1.6, 1.4, D - 8, m.zinc, s * (Wi / 2 - 2.6), e + .7, -1));
      const md = caja(1.1, 1, D - 8, m.gris, s * (Wi / 2 - 2.6), e + 1.9, -1); g.add(md); medios.push(md);
    });
    const viaje = Df + 3, est = { dz: 0 };
    const partes = [];
    cestos.forEach((z, i) => partes.push({ punto: () => V(bw / 2 - 2, yB + bh, zB + z + est.dz), texto: 'Cesto' + (litros ? ' ' + litros + ' L' : ''), lado: [1, i ? -.9 : -.1] }));
    partes.push({ punto: () => V(-xA, yAro, zB + Df / 2 - 2 + est.dz), texto: 'Bastidor extraíble', lado: [-.5, 1] });
    partes.push({ punto: V(-W / 2 + .9, H, -D / 4), texto: mmMod ? 'Módulo de ' + cm(W) : 'Módulo bajo mesada', lado: [-.5, -1] });
    return {
      grupo: g,
      accion: { abrir: 'Sacar el cesto', cerrar: 'Guardar el cesto' },
      dura: 1300,
      actualizar(t) {
        puerta.rotation.y = -tramo(t, 0, .5) * 105 * Math.PI / 180;
        est.dz = tramo(t, .3, 1) * viaje;
        bast.position.z = zB + est.dz;
        medios.forEach(x => { x.position.z = -1 + est.dz / 2; });
      },
      vista: [.85, .5, 1],
      cotas: mmMod ? [{ a: V(-W / 2, H + 3, -D / 2), b: V(W / 2, H + 3, -D / 2), texto: cm(W) }] : [],
      partes,
    };
  }

  /* ---------- Constructor: pedazo de pared de estudio ---------- */
  function pared(c, an, al, x, y, z, mat) {
    return c.fuera(c.caja(an, al, 3, mat || c.m.pared, x || 0, (y || 0) + al / 2, (z || 0) - 1.5, .6));
  }

  /* ---------- 4. Pistones a gas ---------- */
  function escenaPistones(T, c, p) {
    const { m, V, caja, grupo, tubo, esfera, ponerEntre } = c, e = 1.8;
    const W = 60, H = 38, D = 32, Wi = W - 2 * e, y0 = 26, zT = D / 2;      // zT: plano del frente
    const fuerza = (fichaDe(p, 'Fuerza') || '').replace(/\s+/g, '');
    const g = grupo();
    g.add(pared(c, W + 44, y0 + H + 22, 0, 0, -D / 2));
    g.add(caja(Wi, e, D, m.contexto, 0, y0 + e / 2, 0), caja(Wi, e, D, m.contexto, 0, y0 + H - e / 2, 0));
    g.add(caja(e, H, D, m.contexto, -W / 2 + e / 2, y0 + H / 2, 0));
    g.add(caja(e, H, D, m.cristal, W / 2 - e / 2, y0 + H / 2, 0));
    g.add(caja(Wi, H - 2 * e, 1, m.contexto, 0, y0 + H / 2, -D / 2 + .5));
    /* Puerta elevable: gira sobre el canto de arriba */
    const puerta = grupo(0, y0 + H, zT);
    puerta.add(caja(W - .4, H - .4, 1.8, m.roble, 0, -H / 2, .95, .2));
    [-1, 1].forEach(s => puerta.add(caja(5, 1.2, 1.6, m.zinc, s * (W / 2 - 9), -1.4, -.8)));   // bisagras de arriba
    g.add(puerta);
    /* Pistón: cuerpo negro fijo al lateral + vástago cromado a la puerta */
    const xP = W / 2 - e - 1.4, A = V(xP, y0 + H - 30, zT - 3), B = V(), punta = V(), CUERPO = 17;
    const cuerpo = tubo(A, V(xP, A.y + 1, A.z), 1, m.negro), vastago = tubo(A, V(xP, A.y + 1, A.z), .42, m.cromo);
    const rotA = esfera(1.1, m.zinc, A.x, A.y, A.z), rotB = esfera(1, m.zinc);
    g.add(cuerpo, vastago, rotA, rotB, caja(1.2, 3, 3, m.zinc, xP + .9, A.y, A.z));
    const herrajeB = caja(1.2, 3, 1.6, m.zinc, xP, -11, -.75); puerta.add(herrajeB);
    return {
      grupo: g,
      accion: { abrir: 'Levantar la puerta', cerrar: 'Bajar la puerta' },
      actualizar(t) {
        const a = -t * 100 * Math.PI / 180, yb = -11, zb = -1.5;
        puerta.rotation.x = a;
        B.set(xP, y0 + H + yb * Math.cos(a) - zb * Math.sin(a), zT + yb * Math.sin(a) + zb * Math.cos(a));
        const d = B.clone().sub(A).normalize();
        punta.copy(A).addScaledVector(d, CUERPO);
        ponerEntre(cuerpo, A, punta);
        ponerEntre(vastago, A.clone().addScaledVector(d, CUERPO - 1), B);
        rotB.position.copy(B);
      },
      vista: [.95, .2, 1],
      cotas: [],
      partes: [
        { punto: () => A.clone().lerp(B, .45), texto: 'Pistón a gas' + (fuerza ? ' ' + fuerza : ''), lado: [1, .7] },
        { punto: () => V(-W / 4, y0 + H + (-H * .6) * Math.cos(puerta.rotation.x), zT + (-H * .6) * Math.sin(puerta.rotation.x) + 1.9), texto: 'Puerta elevable', lado: [-1, .3] },
      ],
    };
  }

  /* ---------- 5. Bisagras ---------- */
  function escenaBisagras(T, c, p) {
    const { m, V, caja, cil, grupo, tubo, ponerEntre } = c, e = 1.8;
    const W = 40, H = 62, D = 34, Wi = W - 2 * e;
    const mmCazoleta = numero(fichaDe(p, 'Diámetro de cazoleta'));
    const grados = numero(fichaDe(p, 'Apertura')) || 105;
    const suaveTxt = /cierre suave/i.test((fichaDe(p, 'Tipo') || '') + (p.nombre || ''));
    const g = grupo();
    g.add(caja(Wi, e, D, m.contexto, 0, e / 2, 0), caja(Wi, e, D, m.contexto, 0, H - e / 2, 0));
    g.add(caja(e, H, D, m.contexto, -W / 2 + e / 2, H / 2, 0));
    g.add(caja(e, H, D, m.cristal, W / 2 - e / 2, H / 2, 0));
    g.add(caja(Wi, H - 2 * e, 1, m.contexto, 0, H / 2, -D / 2 + .5));
    g.add(caja(Wi, e, D - 3, m.contexto, 0, H * .5, -1));                       // estante
    const puerta = grupo(-W / 2, 0, D / 2);
    puerta.add(caja(W - .4, H - .4, 1.8, m.roble, W / 2, H / 2, .95, .2));
    g.add(puerta);
    const xF = -W / 2 + e + 1.2, alturas = [11, H - 11], uniones = [];
    alturas.forEach(y => {
      g.add(caja(.5, 3.6, 6, m.zinc, -W / 2 + e + .25, y, D / 2 - 4.6));            // base atornillada al lateral
      g.add(caja(1.7, 2, 6, m.zinc, xF, y, D / 2 - 4.2, .3));                       // brazo
      puerta.add(cil(1.75, 1, m.zinc, 4.3, y, -.35, 'z'));                          // cazoleta embutida en la puerta
      puerta.add(caja(1.4, 5.4, .3, m.zinc, 4.3, y, -.1));
      const u = tubo(V(0, 0, 0), V(0, 1, 0), .6, m.zinc); g.add(u); uniones.push({ u, y });
    });
    const copa = (y, a) => V(-W / 2 + 4.3 * Math.cos(a) + (-.35) * Math.sin(a), y, D / 2 - 4.3 * Math.sin(a) + (-.35) * Math.cos(a));
    return {
      grupo: g,
      accion: { abrir: 'Abrir la puerta', cerrar: 'Cerrar la puerta' },
      actualizar(t) {
        const a = -t * grados * Math.PI / 180;
        puerta.rotation.y = a;
        uniones.forEach(x => ponerEntre(x.u, V(xF, x.y, D / 2 - 1.4), copa(x.y, a)));
      },
      vista: [1, .32, .85],
      cotas: [],
      partes: [
        { punto: V(xF, alturas[1], D / 2 - 4), texto: 'Bisagra' + (suaveTxt ? ' cierre suave' : ''), lado: [.6, -1] },
        { punto: () => copa(alturas[0], puerta.rotation.y), texto: 'Cazoleta' + (mmCazoleta ? ' ' + coma(mmCazoleta) + ' mm' : ''), lado: [.3, 1] },
        { punto: V(-W / 2 + e + .3, H * .72, -D / 4), texto: 'Lateral del mueble', lado: [.9, -.3] },
      ],
    };
  }

  const mmDe = s => { const r = /(\d+(?:[.,]\d+)?)\s*mm/i.exec(s || ''); return r ? numero(r[1]) : null; };

  /* ---------- 6. Soportes para colgar alacena ---------- */
  function escenaSoportesAlacena(T, c, p) {
    const { m, V, caja, cil, grupo } = c, e = 1.8;
    const W = 60, H = 40, D = 30, Wi = W - 2 * e, y0 = 30, zW = -D / 2;      // zW: plano de la pared
    const blanco = /blanc/i.test((fichaDe(p, 'Cobertor') || '') + (p.nombre || ''));
    const g = grupo();
    g.add(pared(c, W + 50, y0 + H + 34, 0, 0, zW));
    /* Riel atornillado a la pared */
    const yRiel = y0 + H - e - 7.5;
    g.add(caja(Wi - 2, 3.4, .7, m.zinc, 0, yRiel, zW + .35));
    [-1, -.33, .33, 1].forEach(k => g.add(cil(.7, .35, m.oscuro, k * (Wi / 2 - 6), yRiel, zW + .85, 'z')));
    /* Alacena sin puerta y con la tapa translúcida */
    const al = grupo(0, y0, 0);
    al.add(caja(Wi, e, D, m.contexto, 0, e / 2, 0));
    al.add(caja(Wi, e, D, m.cristal, 0, H - e / 2, 0));
    al.add(caja(e, H, D, m.contexto, -W / 2 + e / 2, H / 2, 0), caja(e, H, D, m.cristal, W / 2 - e / 2, H / 2, 0));
    al.add(caja(Wi, H - 2 * e, .6, m.cristal, 0, H / 2, zW + 2.3));           // fondo embutido 2 cm (translúcido para ver el enganche)
    const xS = Wi / 2 - 2.6, yS = H - e - 3.4;
    [-1, 1].forEach(s => {
      al.add(caja(5.2, 6.8, 2.4, blanco ? m.plastico : m.gris, s * xS, yS, zW + 2.6 + 1.2, .5));   // cobertor
      al.add(caja(3, 4.2, 1, m.zinc, s * xS, yS - .25, zW + 1.3));                                 // gancho que sale por atrás
      al.add(cil(.45, .3, m.zinc, s * xS, yS + 1.6, zW + 5.05, 'z'), cil(.45, .3, m.zinc, s * xS, yS - 1.6, zW + 5.05, 'z')); // tornillos de regulación
    });
    g.add(al);
    return {
      grupo: g,
      accion: { abrir: 'Colgar la alacena', cerrar: 'Descolgar' },
      actualizar(t) {
        al.position.z = (1 - tramo(t, 0, .6)) * 12;
        al.position.y = y0 + (1 - tramo(t, .45, 1)) * 11;
      },
      vista: [.42, .34, 1],
      cotas: [],
      partes: [
        { punto: () => V(xS, al.position.y + yS + 2, al.position.z + zW + 5), texto: 'Soporte con cobertor' + (blanco ? ' blanco' : ''), lado: [1, -.6] },
        { punto: V(-Wi / 4, yRiel, zW + .7), texto: 'Riel fijado a la pared', lado: [-.8, -1] },
        { punto: () => V(-W / 2 + .9, al.position.y + H * .4, al.position.z + D / 2), texto: 'Alacena', lado: [-1, .6] },
      ],
    };
  }

  /* ---------- Constructor: alacena con dos puertas batientes ---------- */
  function alacena(c, W, H, D, y0, o) {
    const { m, caja, grupo } = c, e = 1.8, Wi = W - 2 * e;
    const g = grupo(0, y0, 0);
    g.add(caja(Wi, e, D, m.contexto, 0, H - e / 2, 0));
    if (!o.sinPiso) g.add(caja(Wi, e, D, m.contexto, 0, e / 2, 0));
    g.add(caja(e, H, D, m.contexto, -W / 2 + e / 2, H / 2, 0), caja(e, H, D, m.cristal, W / 2 - e / 2, H / 2, 0));
    g.add(caja(Wi, H - e, 1, m.contexto, 0, (H - e) / 2, -D / 2 + .5));
    const hojas = [-1, 1].map(s => {
      const h = grupo(s * W / 2, 0, D / 2);
      h.add(caja(W / 2 - .4, H - .4, 1.8, o.matPuerta || m.roble, -s * W / 4, H / 2, .95, .2));
      h.add(caja(1, 9, 1, m.negro, -s * (W / 2 - 3.5), 7, 2.6, .4));
      g.add(h); return h;
    });
    const abrir = k => { hojas[0].rotation.y = -k * 1.9; hojas[1].rotation.y = k * 1.9; };
    return { g, abrir, Wi, e };
  }

  /* ---------- 7. Secaplatos para alacena ---------- */
  function escenaSecaplatos(T, c, p) {
    const { m, V, caja, cil, grupo, tubo } = c;
    const mmMod = mmDe(fichaDe(p, 'Módulo')) || mmDe(p.nombre);
    const W = mmMod ? mmMod / 10 : 70, H = 62, D = 32, y0 = 22;
    const inox = /inox/i.test((fichaDe(p, 'Material') || '') + (p.nombre || ''));
    const g = grupo();
    g.add(pared(c, W + 46, y0 + H + 22, 0, 0, -D / 2));
    const a = alacena(c, W, H, D, 0, { sinPiso: true });
    g.add(a.g); a.g.position.y = y0;
    const Wi = a.Wi, sec = grupo(0, y0, 0);
    /* Rejilla: dos largueros + varillas cada 2,3 cm */
    function rejilla(y, conSeparadores) {
      const r = grupo(0, y, 0), zA = -D / 2 + 3, zB = D / 2 - 3;
      r.add(cil(.35, Wi - .4, m.inox, 0, 0, zA, 'x'), cil(.35, Wi - .4, m.inox, 0, 0, zB, 'x'));
      const n = Math.floor((Wi - 4) / 2.3);
      for (let i = 0; i <= n; i++) {
        const x = -Wi / 2 + 2 + i * (Wi - 4) / n;
        r.add(tubo(V(x, 0, zA), V(x, 0, zB), .17, m.inox));
        if (conSeparadores) r.add(tubo(V(x, 0, zA + 6), V(x, 5.5, zA + 3), .17, m.inox));
      }
      return r;
    }
    sec.add(rejilla(7, true), rejilla(35, false));
    sec.add(caja(Wi - 1, .7, D - 5, m.inox, 0, 2.2, 0, .3));                   // bandeja para el agua
    sec.add(caja(Wi - 1, 1.6, .5, m.inox, 0, 2.6, D / 2 - 2.6), caja(Wi - 1, 1.6, .5, m.inox, 0, 2.6, -D / 2 + 2.6));
    for (let i = 0; i < 9; i++) sec.add(cil(10.5, .9, m.loza, -Wi / 2 + 6 + i * 4.6, 7.4 + 10.5, 1, 'x'));   // platos parados
    for (let i = 0; i < 4; i++) sec.add(cil(3.4, 9, m.vidrio, Wi / 2 - 7 - i * 9.2, 35.4 + 4.5, 2, 'y', 3, true));   // vasos boca abajo
    sec.add(cil(8, 6, m.loza, -Wi / 2 + 12, 35.4 + 3, 0, 'y', 4.5), cil(8, 6, m.loza, -Wi / 2 + 30, 35.4 + 3, 0, 'y', 4.5));  // bowls boca abajo
    g.add(sec);
    return {
      grupo: g,
      accion: { abrir: 'Abrir alacena', cerrar: 'Cerrar alacena' },
      actualizar(t) { a.abrir(t); },
      vista: [.5, .16, 1],
      cotas: mmMod ? [{ a: V(-W / 2, y0 + H + 3, D / 2), b: V(W / 2, y0 + H + 3, D / 2), texto: cm(W) }] : [],
      partes: [
        { punto: V(Wi / 4, y0 + 35, D / 2 - 3), texto: 'Secaplatos' + (inox ? ' de acero inoxidable' : ''), lado: [.2, -1] },
        { punto: V(-Wi / 4, y0 + 2.6, D / 2 - 2.6), texto: 'Bandeja para el agua', lado: [-.3, 1] },
        { punto: V(-W / 2 + .9, y0 + H, 0), texto: mmMod ? 'Alacena de ' + cm(W) : 'Alacena', lado: [-1, -.6] },
      ],
    };
  }

  /* ---------- 8. Organizadores de alacena ---------- */
  function escenaOrganizador(T, c, p) {
    const { m, V, caja, grupo, u, aparecer } = c, e = 1.8;
    const med = medidasAxB(p), blanco = esBlanco(p);
    const an = med ? med[0] : 31, al = 14, pr = 20, mat = blanco ? m.plastico : m.negro;
    const W = 62, D = 30, H = 34;
    const g = grupo();
    g.add(caja(W, e, D, m.contexto, 0, e / 2, 0));
    g.add(caja(W, H, 1, m.contexto, 0, e + H / 2, -D / 2 + .5));
    g.add(caja(e, H, D - 1, m.contexto, -W / 2 + e / 2, e + H / 2, .5), caja(e, H, D - 1, m.cristal, W / 2 - e / 2, e + H / 2, .5));
    /* Organizador: chapa plegada en U invertida */
    const x0 = -7, org = grupo(x0, e, 1);
    org.add(caja(an, .4, pr, mat, 0, al - .2, 0), caja(.4, al - .4, pr, mat, -an / 2 + .2, (al - .4) / 2, 0), caja(.4, al - .4, pr, mat, an / 2 - .2, (al - .4) / 2, 0));
    g.add(org);
    for (let i = 0; i < 6; i++) g.add(u.plato(8.6, x0 - 4, e + i * .95, 1));                 // platos abajo
    g.add(c.cil(5.6, 5, m.loza, x0 + 9, e + 2.5, 1, 'y', 3.4));
    g.add(u.frasco(W / 2 - 12, e, -2, 15, m.ambar), u.frasco(W / 2 - 12 + 8, e, 3, 11, m.vidrio));
    const arriba = [u.taza(x0 - 8, e + al, 1.5), u.taza(x0 + 1.5, e + al, -1, m.salvia), u.frasco(x0 + 10.5, e + al, 1, 12, m.vidrio)];
    arriba.forEach(o => g.add(o));
    return {
      grupo: g,
      accion: { abrir: 'Ordenar', cerrar: 'Vaciar' },
      actualizar(t) { arriba.forEach((o, i) => aparecer(o, tramo(t, i * .22, .56 + i * .22), 9)); },
      vista: [.5, .5, 1],
      cotas: med ? [{ a: V(x0 - an / 2, e + al + 14, 1 + pr / 2), b: V(x0 + an / 2, e + al + 14, 1 + pr / 2), texto: cm(an) }] : [],
      partes: [
        { punto: V(x0 + an / 2, e + al * .55, 1 + pr / 2), texto: 'Organizador de acero ' + (blanco ? 'blanco' : 'negro'), lado: [.7, 1] },
        { punto: V(x0 - 4, e + 6, 1 + 8), texto: 'Abajo: platos', lado: [-1, .5] },
        { punto: V(x0, e + al + .2, 1), texto: 'Arriba: tazas o frascos', lado: [-.4, -1] },
      ],
    };
  }

  /* ---------- 9. Soporte para copas ---------- */
  function escenaCopas(T, c, p) {
    const { m, V, caja, cil, grupo } = c;
    const cromado = /crom/i.test((fichaDe(p, 'Color') || '') + (p.nombre || ''));
    const W = 46, D = 30, y0 = 34, mat = cromado ? m.cromo : m.inox, yV = y0 - 2.4, largo = 26;
    const g = grupo();
    g.add(pared(c, W + 44, y0 + 26, 0, 0, -D / 2));
    g.add(caja(W, 2.6, D, m.roble, 0, y0 + 1.3, 0, .3));                        // estante o piso de la alacena
    const filas = [-6.5, 6.5], copas = [];
    filas.forEach(x => {
      [-1.15, 1.15].forEach(dx => {
        g.add(cil(.3, largo, mat, x + dx, yV, 0, 'z'));
        g.add(cil(.3, 2.4, mat, x + dx, yV + 1.2, -largo / 2 + .3), cil(.3, 2.4, mat, x + dx, yV + 1.2, largo / 2 - 6));
      });
      g.add(caja(4.6, .3, 2.2, mat, x, y0 - .15, -largo / 2 + .3), caja(4.6, .3, 2.2, mat, x, y0 - .15, largo / 2 - 6));
      g.add(cil(.3, 2.6, mat, x, yV, -largo / 2, 'x'));
      for (let i = 0; i < 3; i++) {
        const copa = grupo(x, yV, -largo / 2 + 4.5 + i * 8.3);
        copa.add(cil(3.3, .28, m.vidrio, 0, .45, 0), cil(.32, 8, m.vidrio, 0, -3.7, 0));
        const caliz = new T.Mesh(new T.SphereGeometry(3.9, 28, 16, 0, Math.PI * 2, 0, Math.PI * .74), m.vidrio);   // cáliz boca abajo
        m.vidrio.side = T.DoubleSide; caliz.scale.y = 1.35; caliz.position.y = -7.6 - 5.2; copa.add(caliz);
        copa.userData.z0 = copa.position.z; copa.userData.i = copas.length;
        g.add(copa); copas.push(copa);
      }
    });
    return {
      grupo: g,
      accion: { abrir: 'Colgar copas', cerrar: 'Sacar copas' },
      dura: 1300,
      actualizar(t) {
        copas.forEach((o, i) => {
          const k = tramo(t, i * .1, .5 + i * .1);
          o.visible = k > .01;
          o.position.z = o.userData.z0 + (1 - k) * 24;
        });
      },
      vista: [.75, .1, 1],
      cotas: [],
      partes: [
        { punto: V(filas[1] + 1.15, yV, largo / 2 - 2), texto: 'Soporte doble' + (cromado ? ' cromado' : ''), lado: [1, .8] },
        { punto: V(-W / 4, y0 + 2.6, D / 2), texto: 'Estante o alacena', lado: [-.6, -1] },
      ],
    };
  }

  /* ---------- 10. Kit de puerta granero ---------- */
  function escenaGranero(T, c, p) {
    const { m, V, caja, cil, grupo } = c;
    const crudo = /(\d+(?:,\d+)?)\s*m\b/i.exec(fichaDe(p, 'Largo del riel') || '') || /riel de (\d+(?:,\d+)?)\s*m\b/i.exec(p.nombre || '');
    const L = crudo ? numero(crudo[1]) * 100 : 180;
    const dw = L / 2 - 2, dh = 205, vano = dw - 12, yR = 212, zR = 3.2, altoPared = 238;
    const x0 = -L / 2 + dw / 2 + 2, x1 = L / 2 - dw / 2 - 2;
    const g = grupo();
    /* Pared con el vano */
    const anP = L + 60, izq = x0 - vano / 2 + anP / 2, der = anP / 2 - (x0 + vano / 2);
    const muro = grupo(0, 0, -4);
    muro.add(caja(izq, altoPared, 8, m.pared, -anP / 2 + izq / 2, altoPared / 2, 0));
    muro.add(caja(der, altoPared, 8, m.pared, anP / 2 - der / 2, altoPared / 2, 0));
    muro.add(caja(vano, altoPared - 203, 8, m.pared, x0, 203 + (altoPared - 203) / 2, 0));
    muro.add(caja(vano, 203, .4, c.std({ color: 0xd9ccb8, roughness: 1 }), x0, 101.5, -4.2));      // se ve el otro ambiente
    g.add(c.fuera(muro));
    /* Riel con separadores y topes */
    g.add(caja(L, 4, .6, m.negro, 0, yR, zR));
    const nSep = Math.max(4, Math.round(L / 40));
    for (let i = 0; i < nSep; i++) {
      const x = -L / 2 + 8 + i * (L - 16) / (nSep - 1);
      g.add(cil(1.1, zR - .3, m.negro, x, yR, (zR - .3) / 2, 'z'), cil(.9, .5, m.zinc, x, yR, zR + .5, 'z'));
    }
    [-1, 1].forEach(s => g.add(caja(2.4, 5, 3, m.negro, s * (L / 2 - 2.6), yR + 3.4, zR, .5)));
    /* Puerta de madera colgada de dos ruedas */
    const puerta = grupo(x0, 0, 0), xRueda = dw / 2 - 11, yRueda = yR + 2 + 5.4;
    puerta.add(caja(dw, dh, 3.8, m.robleV, 0, 1.2 + dh / 2, zR, .3));
    puerta.add(caja(dw, 13, .9, m.roble, 0, 1.2 + 14, zR + 2.3, .2), caja(dw, 13, .9, m.roble, 0, 1.2 + dh - 14, zR + 2.3, .2));
    puerta.add(caja(1.6, 26, 1.6, m.negro, -dw / 2 + 8, 100, zR + 4, .6), caja(1.4, 1.4, 2, m.negro, -dw / 2 + 8, 110, zR + 2.8), caja(1.4, 1.4, 2, m.negro, -dw / 2 + 8, 90, zR + 2.8));
    [-1, 1].forEach(s => {
      puerta.add(caja(4.2, yRueda - (dh - 22), .5, m.negro, s * xRueda, (yRueda + dh - 22) / 2, zR + 3.05, .2));   // planchuela
      puerta.add(cil(5.4, 1.5, m.negro, s * xRueda, yRueda, zR, 'z'), cil(1.5, 3.4, m.zinc, s * xRueda, yRueda, zR + 1.6, 'z'));
      puerta.add(cil(.9, .5, m.zinc, s * xRueda, dh - 6, zR + 3.5, 'z'), cil(.9, .5, m.zinc, s * xRueda, dh - 16, zR + 3.5, 'z'));
    });
    g.add(puerta);
    /* Guía de piso */
    g.add(caja(7, .5, 7.4, m.negro, 0, .25, zR), caja(7, 3.2, .5, m.negro, 0, 1.6, zR - 2.6), caja(7, 3.2, .5, m.negro, 0, 1.6, zR + 2.6));
    return {
      grupo: g,
      accion: { abrir: 'Correr la puerta', cerrar: 'Cerrar la puerta' },
      dura: 1200,
      actualizar(t) { puerta.position.x = mezclar(x0, x1, t); },
      vista: [.42, .12, 1],
      cotas: crudo ? [{ a: V(-L / 2, yR + 16, zR), b: V(L / 2, yR + 16, zR), texto: 'Riel de ' + crudo[1] + ' m' }] : [],
      partes: [
        { punto: V(L * .08, yR, zR + .4), texto: 'Riel', lado: [0, 1] },
        { punto: () => V(puerta.position.x + xRueda, yRueda, zR + 1), texto: 'Rueda con rulemán', lado: [.2, -1] },
        { punto: V(-L / 2 + 2.6, yR + 4, zR + 1.5), texto: 'Tope', lado: [-.6, 1] },
        { punto: V(0, 2, zR + 3), texto: 'Guía de piso', lado: [.8, -.6] },
      ],
    };
  }

  /* ---------- 11. Vanitorys ---------- */
  function escenaVanitory(T, c, p) {
    const { m, V, caja, cil, grupo, toro } = c;
    const nombre = (p.nombre || '') + ' ' + (fichaDe(p, 'Línea') || '');
    const linea = /curve/i.test(nombre) ? 'curve' : /jazz/i.test(nombre) ? 'jazz' : /iron/i.test(nombre) ? 'iron' : /circle/i.test(nombre) ? 'circle' : /tango/i.test(nombre) ? 'tango' : 'curve';
    const med = fichaDe(p, 'Medidas') || '';
    const leer = re => { const r = re.exec(med); return r ? numero(r[1]) : null; };
    const fFrente = leer(/frente\s*(\d+(?:,\d+)?)/i), fAlto = leer(/alto\s*(\d+(?:,\d+)?)/i), fProf = leer(/profundidad\s*(\d+(?:,\d+)?)/i);
    const nAncho = /(\d+)\s*cm/i.exec(p.nombre || '');
    const colgante = /colg/i.test((fichaDe(p, 'Tipo de instalación') || '') + (p.nombre || ''));
    const W = fFrente || (nAncho ? +nAncho[1] : 60), D = fProf || 46, H = fAlto || (colgante ? 46 : 83.5);
    const loza = /loza/i.test((fichaDe(p, 'Material de la mesada') || '') + (p.nombre || ''));
    const tm = 3, yTop = colgante ? 85 : H, yCuerpoArriba = yTop - tm;
    const patas = colgante ? 0 : linea === 'curve' ? 27 : linea === 'jazz' ? 17 : 13;
    const yCuerpo = colgante ? yTop - H : patas, hc = yCuerpoArriba - yCuerpo;
    const e = 1.6, Wc = linea === 'iron' ? W - 5.4 : W - 1, Dc = D - 2.5, zF = Dc;          // el mueble va de z = 0 (pared) a z = Dc
    const vintage = /roble/i.test(fichaDe(p, 'Color') || nombre) ? c.madera('#b79c7c', '#4f3d2c', false) : null;
    const mCuerpo = vintage || (linea === 'circle' ? c.std({ color: 0x8f9396, roughness: .7 }) : m.blanco), mFrente = vintage || m.blanco;
    const g = grupo();
    g.add(pared(c, W + 76, 150, 0, 0, 0, m.paredBano));

    /* Cuerpo */
    g.add(caja(e, hc, Dc, mCuerpo, -Wc / 2 + e / 2, yCuerpo + hc / 2, Dc / 2), caja(e, hc, Dc, mCuerpo, Wc / 2 - e / 2, yCuerpo + hc / 2, Dc / 2));
    g.add(caja(Wc - 2 * e, e, Dc, mCuerpo, 0, yCuerpo + e / 2, Dc / 2), caja(Wc - 2 * e, hc - e, 1, mCuerpo, 0, yCuerpo + e + (hc - e) / 2, .5));

    /* Patas o estructura */
    let textoApoyo, puntoApoyo;
    if (colgante) { textoApoyo = 'Se cuelga de la pared'; puntoApoyo = V(-Wc / 2 + .8, yCuerpo + 1, 3); }
    else if (linea === 'iron') {
      [-1, 1].forEach(sx => [3 / 2, Dc - 1.5].forEach(z => g.add(caja(2.6, yCuerpoArriba, 2.6, m.negro, sx * (W / 2 - 1.3), yCuerpoArriba / 2, z))));
      [-1, 1].forEach(sx => g.add(caja(2.2, 2.2, Dc - 4, m.negro, sx * (W / 2 - 1.3), patas - 1.1, Dc / 2), caja(2.2, 2.2, Dc - 4, m.negro, sx * (W / 2 - 1.3), yCuerpoArriba - 1.1, Dc / 2)));
      g.add(caja(W - 4, 2.2, 2.2, m.negro, 0, patas - 1.1, Dc - 1.5), caja(W - 4, 2.2, 2.2, m.negro, 0, patas - 1.1, 1.5));
      textoApoyo = 'Estructura metálica negra'; puntoApoyo = V(W / 2 - 1.3, patas * .6, Dc - 1.5);
    } else {
      [-1, 1].forEach(sx => [2.4, Dc - 2.4].forEach(z => g.add(caja(3.6, patas, 3.6, mCuerpo, sx * (Wc / 2 - 1.8), patas / 2, z, .4))));
      textoApoyo = 'Patas'; puntoApoyo = V(Wc / 2 - 1.8, patas * .5, Dc - 2.4);
    }

    /* Frentes: cajones (o puerta + estante abierto en Tango) */
    const moviles = [];
    const dCaj = /(\d+)\s*cajones/i.exec(p.desc || '');                     // la cantidad de cajones sale de la descripción
    const nCaj = dCaj ? +dCaj[1] : linea === 'iron' ? 3 : (linea === 'circle' || linea === 'tango') ? 1 : 2;
    const hZona = linea === 'tango' ? hc * .64 : hc, yZona = yCuerpo + hc - hZona, hf = hZona / nCaj;
    let puerta = null;
    if (linea === 'tango') {
      g.add(caja(Wc - 2 * e, e, Dc - 1, mCuerpo, 0, yZona - e / 2, Dc / 2 + .5));          // piso del sector cerrado: abajo queda el estante abierto
      puerta = grupo(-Wc / 2, 0, zF);
      puerta.add(caja(Wc - .4, hZona - .4, 1.8, mFrente, Wc / 2, yZona + hZona / 2, .95, .2));
      g.add(puerta);
    } else {
      for (let i = 0; i < nCaj; i++) {
        const y = yZona + hZona - (i + 1) * hf, cj = grupo(0, 0, 0), hCaja = Math.max(6, hf - (i === 0 ? 10.5 : 5)), lar = Dc - 6;
        cj.add(caja(Wc - .4, hf - .5, 1.8, mFrente, 0, y + hf / 2, zF + .95, linea === 'curve' ? .5 : .2));
        if (linea === 'jazz') {                                             // frente enmarcado clásico
          const mk = (an, al, x, yy) => cj.add(caja(an, al, .7, mFrente, x, yy, zF + 2.1, .25));
          mk(Wc - 6, 1.6, 0, y + hf - 3.4); mk(Wc - 6, 1.6, 0, y + 3.4); mk(1.6, hf - 6.8, -Wc / 2 + 3.8, y + hf / 2); mk(1.6, hf - 6.8, Wc / 2 - 3.8, y + hf / 2);
        }
        /* Tirador */
        if (linea === 'circle') cj.add(toro(5.5, .7, m.cromo, 0, y + hf / 2, zF + 2.4));
        else if (linea === 'iron') cj.add(caja(11, 3.4, .7, m.negro, 0, y + hf / 2, zF + 2.2, .2), caja(8.6, 1.4, .75, mFrente, 0, y + hf / 2, zF + 2.2));
        else { cj.add(cil(.6, 13, m.cromo, 0, y + hf / 2, zF + 4, 'x')); [-1, 1].forEach(s => cj.add(cil(.45, 2.2, m.cromo, s * 5, y + hf / 2, zF + 2.9, 'z'))); }
        /* Caja del cajón */
        const wC = Wc - 2 * e - 2, yC = y + 2;
        cj.add(caja(1.3, hCaja, lar, m.blanco, -wC / 2 + .65, yC + hCaja / 2, zF - lar / 2), caja(1.3, hCaja, lar, m.blanco, wC / 2 - .65, yC + hCaja / 2, zF - lar / 2));
        cj.add(caja(wC - 2.6, hCaja, 1.3, m.blanco, 0, yC + hCaja / 2, zF - lar + .65), caja(wC - 2.6, .8, lar - 1.3, m.blanco, 0, yC + .4, zF - lar / 2 + .65));
        cj.userData.viaje = nCaj === 1 ? 26 : mezclar(15, 27, i / (nCaj - 1));
        cj.userData.i = i;
        g.add(cj); moviles.push(cj);
      }
    }

    /* Mesada con bacha integrada: marco + bacha hundida */
    const ms = grupo(0, yCuerpoArriba, 0), bAtras = 11.5, bFrente = 4.5, bLado = Math.min(6, W * .1);
    const hueW = W - 2 * bLado, hueD = D - bAtras - bFrente, zHue = bAtras + hueD / 2, prof = 9.5;
    ms.add(caja(W, tm, bAtras, m.loza, 0, tm / 2, bAtras / 2), caja(W, tm, bFrente, m.loza, 0, tm / 2, D - bFrente / 2));
    ms.add(caja(bLado, tm, hueD, m.loza, -W / 2 + bLado / 2, tm / 2, zHue), caja(bLado, tm, hueD, m.loza, W / 2 - bLado / 2, tm / 2, zHue));
    ms.add(caja(hueW + 1.2, .8, hueD + 1.2, m.loza, 0, tm - prof - .4, zHue));
    ms.add(caja(hueW + 1.2, prof - .02, .6, m.loza, 0, tm - prof / 2 - .02, bAtras - .3), caja(hueW + 1.2, prof - .02, .6, m.loza, 0, tm - prof / 2 - .02, D - bFrente + .3));
    ms.add(caja(.6, prof - .02, hueD, m.loza, -hueW / 2 - .3, tm - prof / 2 - .02, zHue), caja(.6, prof - .02, hueD, m.loza, hueW / 2 + .3, tm - prof / 2 - .02, zHue));
    ms.add(cil(2.3, .3, m.cromo, 0, tm - prof + .15, zHue - hueD * .12));        // desagüe
    ms.add(cil(1.7, .1, m.oscuro, 0, tm + .04, bAtras * .5));                    // agujero para la grifería (no incluida)
    ms.add(caja(W, 5, 1.2, m.loza, 0, tm + 2.5, .6, .4));                        // zócalo contra la pared
    g.add(ms);

    const cotas = [];
    if (fFrente || nAncho) cotas.push({ a: V(-W / 2, yTop + 9, D), b: V(W / 2, yTop + 9, D), texto: cm(W) });
    if (fAlto) cotas.push({ a: V(W / 2 + 6, yTop - H, D), b: V(W / 2 + 6, yTop, D), texto: cm(H) });
    if (fProf) cotas.push({ a: V(-W / 2 - 6, yTop, 0), b: V(-W / 2 - 6, yTop, D), texto: cm(D) });
    const partes = [
      { punto: V(-W * .3, yTop, D - bFrente / 2), texto: 'Mesada' + (loza ? ' de loza' : '') + ' con bacha integrada', lado: [-1, .75] },
      { punto: V(0, yTop, bAtras * .5), texto: 'Agujero para grifería (no incluida)', lado: [.2, -1] },
      { punto: puntoApoyo, texto: textoApoyo, lado: [1, .6] },
    ];
    if (puerta) partes.push({ punto: V(0, yZona - hc * .18, Dc * .8), texto: 'Estante abierto', lado: [-1, .8] });
    else partes.push({ punto: () => V(-Wc * .3, yZona + hZona - hf * .5, zF + 2 + moviles[0].position.z), texto: dCaj ? nCaj + ' cajones' :  (linea === 'circle' ? 'Frente con tirador circular' : 'Frente'), lado: [-.6, 1] });
    return {
      grupo: g,
      accion: (puerta || !dCaj) ? { abrir: 'Abrir', cerrar: 'Cerrar' } : { abrir: 'Abrir cajones', cerrar: 'Cerrar cajones' },
      actualizar(t) {
        if (puerta) puerta.rotation.y = -t * 100 * Math.PI / 180;
        moviles.forEach((o, i) => { o.position.z = tramo(t, i * .12, .7 + i * .12 > 1 ? 1 : .7 + i * .12) * o.userData.viaje; });
      },
      vista: [.7, .42, 1],
      cotas, partes,
    };
  }

  /* ---------- 12. Patas de hierro ---------- */
  function escenaPatas(T, c, p) {
    const { m, V, caja, barra, grupo } = c;
    const med = medidasAxB(p);
    const alto = med ? med[0] : 72, ancho = med ? med[1] : 50;
    const escritorio = /escritorio/i.test(p.nombre || '') || alto > 60;
    const largo = escritorio ? 128 : 104, prof = ancho + (escritorio ? 12 : 8), esp = 3.8, xP = largo / 2 - (escritorio ? 20 : 17);
    const arriba = ancho * .62, an = 4.6, gr = 1.5;
    const g = grupo();
    [-1, 1].forEach(s => {
      const x = s * xP;
      g.add(caja(an, gr, ancho, m.negro, x, .5 + gr / 2, 0), caja(an, gr, arriba, m.negro, x, alto - gr / 2, 0));
      [-1, 1].forEach(z => g.add(barra(V(x, .5 + gr / 2, z * (ancho / 2 - gr / 2)), V(x, alto - gr / 2, z * (arriba / 2 - gr / 2)), an, gr, m.negro)));
      [-1, 1].forEach(z => g.add(caja(3, .5, 3, m.oscuro, x, .25, z * (ancho / 2 - 3), .2)));       // regatones
    });
    const tapa = grupo(0, alto + esp / 2, 0, caja(largo, esp, prof, m.roble, 0, 0, 0, .5));
    g.add(tapa);
    return {
      grupo: g,
      accion: { abrir: 'Poner la tapa', cerrar: 'Levantar la tapa' },
      actualizar(t) { tapa.position.y = alto + esp / 2 + (1 - t) * (escritorio ? 26 : 20); },
      vista: [.72, .34, 1],
      cotas: med ? [
        { a: V(xP + an / 2 + 5, 0, ancho / 2), b: V(xP + an / 2 + 5, alto, ancho / 2), texto: cm(alto) },
        { a: V(xP, 0, -ancho / 2), b: V(xP, 0, ancho / 2), texto: cm(ancho) },
      ] : [],
      partes: [
        { punto: V(-xP, alto * .55, (ancho * .81 / 2)), texto: 'Pata de hierro', lado: [-1, .2] },
        { punto: V(-xP, .4, ancho / 2 - 3), texto: 'Regatones', lado: [-.6, 1] },
        { punto: () => V(largo * .2, tapa.position.y + esp / 2, prof / 2), texto: 'Tapa (no incluida)', lado: [.6, -1] },
      ],
    };
  }

  /* ---------- 13. Percheros ---------- */
  function gancho(c, mat) {
    const { V, caja, barra, grupo } = c;
    const g = grupo();
    g.add(caja(2.6, 9.4, .35, mat, 0, -1, .45), caja(2.6, .35, 3.6, mat, 0, -5.55, 2.1));
    g.add(barra(V(0, -5.6, 3.8), V(0, -2.7, 5.2), 2.6, .35, mat), barra(V(0, 3.6, .5), V(0, 5.6, 2.8), 2.6, .35, mat));
    return g;
  }
  function escenaPercheros(T, c, p) {
    const { m, V, caja, cil, grupo, toro, u, aparecer } = c;
    const nombre = p.nombre || '';
    const tipo = /clip/i.test(nombre) ? 'clip' : /puerta/i.test(nombre) ? 'puerta' : 'barra';
    const med = medidasAxB(p);
    const nFicha = numero(fichaDe(p, 'Cantidad de ganchos'));
    const n = tipo === 'clip' ? 3 : tipo === 'puerta' ? 4 : (nFicha || 3);
    const an = tipo === 'clip' ? 50 : (med ? med[0] : 45);
    const kit = /kit de instalaci/i.test((fichaDe(p, 'Contenido') || '') + (p.desc || ''));
    const g = grupo(), prod = grupo(), xs = [];
    let yP, partes, cotas = [];
    if (tipo === 'puerta') {
      /* Puerta (parte de arriba) con el perchero colgado del canto */
      const altoP = 112; yP = altoP - 12;
      const hoja = grupo(0, 0, 0, caja(78, altoP, 4, m.robleV, 0, altoP / 2, -2, .3));
      [-18.5, 18.5].forEach(x => hoja.add(caja(27, 62, .5, m.robleV, x, 40, .1, .25)));
      g.add(c.fuera(hoja));
      [-1, 1].forEach(s => {
        const x = s * (an / 2 - 4);
        prod.add(caja(2.8, .35, 4.9, m.negro, x, altoP + .2, -2), caja(2.8, 3.2, .35, m.negro, x, altoP - 1.3, -4.3), caja(2.8, 11, .35, m.negro, x, altoP - 5.2, .3));
      });
      prod.add(caja(an, 3.2, .35, m.negro, 0, yP, .32));
      partes = [{ punto: V(an / 2 - 4, altoP + .4, -1), texto: 'Se cuelga del canto de la puerta', lado: [.4, -1] }, { punto: V(-an / 2 + 4, yP - 4, 4), texto: 'Ganchos', lado: [-1, .6] }];
    } else {
      yP = 84;
      g.add(pared(c, Math.max(an + 56, 100), 112, 0, 0, 0));
      if (tipo === 'barra') {
        prod.add(caja(an, 3.2, .35, m.negro, 0, yP, .2));
        [-1, 1].forEach(s => prod.add(cil(.55, .25, m.zinc, s * (an / 2 - 2.2), yP, .5, 'z')));
        partes = [{ punto: V(-an / 2 + 5, yP - 4.5, 4.5), texto: n + ' ganchos', lado: [-1, .7] }, { punto: V(an * .2, yP, .4), texto: 'Hierro macizo', lado: [.3, -1] }];
        if (kit) partes.push({ punto: V(an / 2 - 2.2, yP, .6), texto: 'Tornillos incluidos', lado: [1, -.5] });
      } else {
        partes = [{ punto: V(-an / 2 + 5, yP, .6), texto: 'Perchero clip', lado: [-.8, -1] }, { punto: V(0, yP + 7, 0), texto: 'Los ponés a la distancia que quieras', lado: [.3, -1] }];
      }
    }
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? 0 : -an / 2 + 5 + i * (an - 10) / (n - 1), gh = gancho(c, m.negro);
      gh.position.set(x, yP, tipo === 'clip' ? 0 : .3);
      if (tipo === 'clip') { gh.add(caja(5, 7.5, .35, m.negro, 0, 0, .18, .15)); gh.add(cil(.5, .25, m.zinc, 0, 2, .5, 'z')); }
      prod.add(gh); xs.push(x);
    }
    g.add(prod);
    if (med && tipo !== 'clip') cotas = [{ a: V(-an / 2, yP + 10, .5), b: V(an / 2, yP + 10, .5), texto: cm(an) }];
    /* Cosas colgadas: campera, bolso y toalla estilizados */
    const yG = yP - 5.4, cosas = [];
    const campera = grupo(xs[0], yG, 5);
    campera.add(caja(25, 36, 6.5, m.salvia, 0, -20, 0, 3), caja(13, 6, 5.5, m.salvia, 0, -2.6, 0, 2.4));
    [-1, 1].forEach(s => { const mg = caja(7, 31, 5.6, m.salvia, s * 14.2, -19, 0, 2.6); mg.rotation.z = s * .13; campera.add(mg); });
    campera.add(caja(.4, 30, .3, m.oscuro, 0, -21, 3.3));
    const bolso = grupo(xs[n - 1], yG, 4.6);
    bolso.add(caja(23, 24, 7, m.cuero, 0, -21, 0, 2), toro(9, .55, m.oscuro, 0, -9.4, 0, Math.PI), caja(8, 1.4, .5, m.oscuro, 0, -14, 3.6));
    if (tipo === 'puerta') cosas.push(u.toalla(10, 36, 3.4, m.tela, xs[0], yG - 17, 4.4), bolso);   // ganchos juntos: toalla en vez de campera
    else cosas.push(campera, bolso);
    if (tipo === 'barra' && n >= 4) cosas.push(u.toalla(10, 34, 3.4, m.tela, xs[2], yG - 16, 4.4));
    cosas.forEach(o => g.add(o));
    return {
      grupo: g,
      accion: { abrir: 'Colgar', cerrar: 'Descolgar' },
      actualizar(t) { cosas.forEach((o, i) => aparecer(o, tramo(t, i * .2, .6 + i * .2), 8)); },
      vista: [.5, .12, 1],
      cotas, partes,
    };
  }

  /* ---------- 14. Accesorios de pared (baño y hogar) ---------- */
  function escenaParedHogar(T, c, p) {
    const { m, V, caja, cil, grupo, barra, esfera, u, aparecer } = c;
    const med = medidasAxB(p), sub = p.sub, yC = 62;
    const mat = esBlanco(p) ? m.plastico : m.negro;
    const g = grupo(), cosas = [];
    let an = med ? med[0] : 40, accion = { abrir: 'Usar', cerrar: 'Vaciar' }, partes = [], vista = [.6, .32, 1], cotas = null, anPared = 0, caida = 7, actualizarExtra = null;
    const poner = o => { cosas.push(o); g.add(o); return o; };
    const kit = /kit de instalaci|componentes de instalaci|componentes para instalar/i.test((fichaDe(p, 'Contenido') || '') + (p.desc || ''));

    if (sub === 'Porta rollos') {
      const pr = 9.5;
      g.add(caja(an, .35, pr, mat, 0, yC, pr / 2), caja(an, 1.8, .35, mat, 0, yC + .9, pr - .17), caja(an, 9, .35, mat, 0, yC - 4.5, .18));
      g.add(caja(.35, 8.6, 5.5, mat, -an / 2 + .18, yC - 4.3, 3.6), cil(.55, an - 1, mat, -.5, yC - 6.6, 5.2, 'x'));
      const rollo = grupo(0, yC - 6.6, 5.2, cil(5.3, 10, m.plastico, 0, 0, 0, 'x'), cil(1.9, 10.1, m.crema, 0, 0, 0, 'x'), caja(10, 8, .16, m.plastico, 0, -4, 5.22));
      poner(rollo);
      const cel = grupo(0, yC + .2, pr / 2, caja(12.6, .8, 6.3, m.gris, 0, .4, 0, .35), caja(11.6, .06, 5.4, m.pantalla, 0, .83, 0));
      poner(cel);
      accion = { abrir: 'Poner el rollo', cerrar: 'Sacar' };
      partes = [{ punto: V(an / 2 - 1, yC + .3, pr - .5), texto: 'Estante para el celular', lado: [.8, -1] }, { punto: V(-an / 2 + .3, yC - 6.6, 5.2), texto: 'Porta rollo', lado: [-1, .5] }];
      vista = [.7, .55, 1];
    } else if (sub === 'Jaboneras') {
      const pr = 8;
      g.add(caja(an, .3, pr, mat, 0, yC, pr / 2 + .3), caja(an, 3.4, .3, mat, 0, yC - 1.6, .15), caja(an, 1.1, .3, mat, 0, yC + .5, pr + .15));
      [-1, 0, 1].forEach(k => g.add(caja(an * .62, .04, .7, m.oscuro, 0, yC + .17, pr / 2 + .3 + k * 1.9)));     // ranuras para que escurra
      poner(caja(8.2, 2.5, 5.2, m.crema, 0, yC + 1.42, pr / 2 + .3, 1.1));
      accion = { abrir: 'Apoyar el jabón', cerrar: 'Sacar' };
      partes = [{ punto: V(an / 2 - 1, yC, pr), texto: 'Jabonera de acero', lado: [1, .6] }, { punto: V(-an * .3, yC + .2, pr / 2 + 2.2), texto: 'Ranuras para que escurra', lado: [-.8, -1] }];
      vista = [.7, .55, 1];
    } else if (sub === 'Repisas de ducha') {
      const pr = 9;
      g.add(caja(an, .3, pr, mat, 0, yC, pr / 2), caja(an, 7, .3, mat, 0, yC + 3.5, .15), cil(.32, an, mat, 0, yC + 4.6, pr - .3, 'x'));
      [-1, 1].forEach(s => g.add(caja(.3, 4.8, pr, mat, s * (an / 2 - .15), yC + 2.4, pr / 2)));
      [[-18, m.ambar], [-9, m.crema], [4, m.ambar], [16, m.plastico]].forEach(d => poner(u.botella(d[0] * an / 60, yC + .15, pr / 2, d[1])));
      accion = { abrir: 'Apoyar los envases', cerrar: 'Vaciar' };
      partes = [{ punto: V(an * .3, yC + 4.6, pr - .3), texto: 'Baranda', lado: [.6, 1] }, { punto: V(-an / 2 + 2, yC + 6, .3), texto: 'Se atornilla a la pared', lado: [-.6, -1] }];
    } else if (sub === 'Esquineros') {
      /* Rincón: dos paredes y el estante triangular */
      const r = an / Math.SQRT2, P = 66;
      g.add(c.fuera(caja(P, 96, 3, m.paredBano, P / 2 - 3, 48, -1.5, .5)), c.fuera(caja(3, 96, P, m.paredBano, -1.5, 48, P / 2 - 3, .5)));
      const tri = new T.Mesh(new T.CylinderGeometry(r, r, .3, 1, 1, false, 0, Math.PI / 2), mat); tri.position.set(0, yC, 0); tri.castShadow = true; tri.receiveShadow = true;
      const borde = caja(an, 2.2, .3, mat, r / 2, yC + 1, r / 2); borde.rotation.y = Math.PI / 4;
      g.add(tri, borde);
      poner(u.botella(6, yC + .15, 6.5, m.plastico)); poner(u.botella(13.5, yC + .15, 4.5, m.ambar)); poner(caja(6, 2.2, 4, m.crema, 5, yC + 1.25, 14, .9));
      accion = { abrir: 'Apoyar los envases', cerrar: 'Vaciar' };
      partes = [{ punto: V(r * .75, yC + 2, r * .25), texto: 'Borde para que no se caiga nada', lado: [1, .8] }, { punto: V(.3, yC + 14, .3), texto: 'Va en el rincón', lado: [-.4, -1] }];
      cotas = med ? [{ a: V(r, yC + 2.4, 0), b: V(0, yC + 2.4, r), texto: cm(an) }] : [];
      vista = [1, .55, 1];
    } else if (sub === 'Estantes con toallero') {
      const pr = 12;
      g.add(caja(an, .35, pr, mat, 0, yC, pr / 2), caja(an, 3.4, .35, mat, 0, yC + 1.7, .18));
      [-1, 1].forEach(s => g.add(caja(.35, 8, 2.6, mat, s * (an / 2 - .18), yC - 4, pr - 1.3)));
      g.add(caja(an, 1.2, .5, mat, 0, yC - 7.4, pr - .6));
      poner(grupo(an * .12, yC - 7.4, pr - .6, u.toalla(27, 34, 1.5, m.tela, 0, -16.4, .9), u.toalla(27, 13, 1.5, m.tela, 0, -5.9, -.9), u.toalla(27, 1.8, 3.2, m.tela, 0, .5, 0)));
      poner(grupo(-an * .2, yC + .2, pr / 2, cil(5, 24, m.crema, 0, 5, 0, 'x')));
      accion = { abrir: 'Colgar la toalla', cerrar: 'Sacar' };
      partes = [{ punto: V(an / 2 - 4, yC + .3, pr), texto: 'Estante', lado: [.8, -1] }, { punto: V(-an / 2 + 5, yC - 7.4, pr - .3), texto: 'Barral toallero', lado: [-.9, .8] }];
    } else if (sub === 'Estantes flotantes') {
      const pr = 10;
      g.add(caja(an, .35, pr, mat, 0, yC, pr / 2), caja(an, 2.2, .35, mat, 0, yC + 1.1, pr - .18), caja(an, 2.6, .35, mat, 0, yC - 1.3, .18));
      const cuadro = grupo(-an * .22, yC + .2, 3.2, caja(17, 22, 1.2, m.negro, 0, 11, 0, .2), caja(14, 19, .2, m.crema, 0, 11, .62), caja(6, 8, .05, m.salvia, -1, 10, .75)); cuadro.rotation.x = -.13;
      poner(cuadro);
      poner(grupo(an * .05, yC + .2, 4.5, u.libro(-2.2, 0, 0, 3.4, 17, m.cuero), u.libro(1.3, 0, 0, 3, 15, m.salvia), u.libro(4.5, 0, 0, 2.6, 16, m.tela)));
      poner(grupo(an * .33, yC + .2, pr / 2, cil(3.8, 6, m.crema, 0, 3, 0, 'y', 3), esfera(4.6, m.salvia, 0, 9.5, 0), esfera(3.2, m.salvia, 2.6, 12.2, .6)));
      accion = { abrir: 'Decorar', cerrar: 'Vaciar' };
      partes = [{ punto: V(an / 2 - 3, yC + 1.6, pr), texto: 'Borde frontal', lado: [.9, .8] }, { punto: V(-an / 2 + 3, yC, pr / 2), texto: 'Estante de acero', lado: [-.9, .8] }];
    } else if (sub === 'Ménsulas') {
      const pr = 15, tabla = 70, xM = 23;
      [-1, 1].forEach(s => {
        g.add(caja(3, 15, .4, mat, s * xM, yC - 7.5, .2), caja(3, .4, pr, mat, s * xM, yC - .2, pr / 2));
        g.add(barra(V(s * xM, yC - 13.5, .5), V(s * xM, yC - .5, pr - 1.6), 3, .4, mat));
        g.add(cil(.5, .25, m.zinc, s * xM, yC - 3.5, .5, 'z'), cil(.5, .25, m.zinc, s * xM, yC - 10.5, .5, 'z'));
      });
      const est = grupo(0, yC + 1.1, 9, caja(tabla, 2.2, 18, m.roble, 0, 0, 0, .4));
      g.add(est);
      poner(grupo(-18, yC + 2.25, 9, u.libro(-2.2, 0, 0, 3.4, 18, m.salvia), u.libro(1.3, 0, 0, 3, 16, m.cuero), u.libro(4.6, 0, 0, 2.8, 17, m.crema)));
      poner(grupo(16, yC + 2.25, 9, cil(4.2, 7, m.crema, 0, 3.5, 0, 'y', 3.2), esfera(5, m.salvia, 0, 11, 0), esfera(3.4, m.salvia, -2.6, 13.6, .5)));
      accion = { abrir: 'Poner el estante', cerrar: 'Desarmar' };
      actualizarExtra = t => { est.position.y = yC + 1.1 + (1 - tramo(t, 0, .5)) * 18; cosas.forEach((o, i) => aparecer(o, tramo(t, .45 + i * .15, .85 + i * .15), 7)); };
      partes = [{ punto: V(xM, yC - 8, 6), texto: 'Ménsula de hierro macizo', lado: [1, .7] }, { punto: () => V(-tabla / 2 + 6, est.position.y + 1.1, 18), texto: 'Estante: la tabla que quieras', lado: [-.5, -1] }];
      an = tabla; cotas = [];
    } else {   // Zapateros
      const pr = 20;
      g.add(caja(an, .35, pr, mat, 0, yC, pr / 2 + .4), caja(an, 1.6, .35, mat, 0, yC + .8, pr + .25), caja(an, 6, .35, mat, 0, yC - 2.8, .18));
      [-1, 1].forEach(s => g.add(barra(V(s * (an / 2 - 1), yC - 5.4, .4), V(s * (an / 2 - 1), yC - .3, pr * .7), 1.6, .35, mat)));
      [5.6, 15.2].forEach((z, i) => {
        const zap = grupo(0, yC + .2, z + .4);
        zap.add(caja(25, 1.8, 8.8, m.plastico, 0, .9, 0, .8));                                    // suela
        zap.add(caja(23.4, 3.4, 7.8, m.tela, .4, 3.2, 0, 1.5));                                    // capellada
        zap.add(caja(8.6, 3.4, 7.2, m.tela, 7.6, 6, 0, 1.3));                                      // caña del talón
        zap.add(caja(6, 2.2, 8, m.plastico, -9.4, 2.7, 0, 1));                                     // puntera
        const cord = caja(8.4, .5, 3.2, m.oscuro, -1.4, 5.2, 0, .2); cord.rotation.z = .16; zap.add(cord);   // cordones
        poner(zap);
      });
      accion = { abrir: 'Guardar las zapatillas', cerrar: 'Sacar' };
      partes = [{ punto: V(an / 2 - 1, yC + 1.2, pr), texto: 'Zapatero de acero', lado: [1, .8] }, { punto: V(-an / 2 + 3, yC - 4, .4), texto: 'Se fija a la pared', lado: [-.8, 1] }];
      vista = [.7, .4, 1];
    }
    if (kit && sub !== 'Esquineros' && sub !== 'Zapateros' && sub !== 'Repisas de ducha') partes.push({ punto: V(0, yC - (sub === 'Estantes con toallero' ? -2 : 2), .4), texto: 'Trae kit de instalación', lado: [0, sub === 'Estantes con toallero' ? -1 : 1] });
    if (sub !== 'Esquineros') g.add(pared(c, Math.max(an + 44, 62), 100, 0, 0, 0, /rollos|Jaboneras|ducha|toallero/.test(sub) ? m.paredBano : m.pared));
    if (cotas === null) cotas = med ? [{ a: V(-an / 2, yC + (sub === 'Repisas de ducha' ? 10 : 5), (sub === 'Jaboneras' ? 8.6 : sub === 'Zapateros' ? 20.6 : sub === 'Porta rollos' ? 9.6 : sub === 'Estantes con toallero' ? 12 : 10)), b: V(an / 2, yC + (sub === 'Repisas de ducha' ? 10 : 5), (sub === 'Jaboneras' ? 8.6 : sub === 'Zapateros' ? 20.6 : sub === 'Porta rollos' ? 9.6 : sub === 'Estantes con toallero' ? 12 : 10)), texto: cm(an) }] : [];
    return {
      grupo: g, accion, vista, cotas, partes,
      actualizar: actualizarExtra || (t => cosas.forEach((o, i) => aparecer(o, tramo(t, i * .18, Math.min(1, .6 + i * .18)), caida))),
    };
  }

  /* ---------- 15. Escritorio: base para monitor y organizador de cables ---------- */
  function escenaEscritorio(T, c, p) {
    const { m, V, caja, cil, grupo, tubo, aparecer } = c;
    const med = medidasAxB(p), esBase = p.sub === 'Bases para monitor';
    const mat = m.negro, yT = 74, esp = 3;                    // yT: cara de arriba de la tapa
    const g = grupo();
    if (esBase) {
      const an = med ? med[0] : 40, pr = 20, al = 9, AN = 96, PR = 52;
      const mesa = grupo(0, 0, 0, caja(AN, esp, PR, m.roble, 0, yT - esp / 2, 0, .4));
      [-1, 1].forEach(sx => [-1, 1].forEach(sz => mesa.add(caja(3.4, yT - esp, 3.4, m.negro, sx * (AN / 2 - 5), (yT - esp) / 2, sz * (PR / 2 - 5)))));
      g.add(c.fuera(mesa));
      const zB = -6, base = grupo(0, yT, zB);
      base.add(caja(an, .4, pr, mat, 0, al - .2, 0), caja(.4, al - .4, pr, mat, -an / 2 + .2, (al - .4) / 2, 0), caja(.4, al - .4, pr, mat, an / 2 - .2, (al - .4) / 2, 0));
      g.add(base);
      const monitor = grupo(0, yT + al, zB, caja(21, 1, 15, m.oscuro, 0, .5, 0, .4), caja(4.5, 13, 2, m.oscuro, 0, 7, -3), caja(56, 32.5, 2, m.oscuro, 0, 27, -1.4, .7), caja(53.6, 30, .1, m.pantalla, 0, 27.2, -.36));
      g.add(monitor);
      const teclado = grupo(0, yT, 14, caja(31, 1.3, 11, m.gris, 0, .65, 0, .45), caja(29, .15, 9, m.oscuro, 0, 1.36, 0));
      g.add(teclado);
      return {
        grupo: g,
        accion: { abrir: 'Apoyar el monitor', cerrar: 'Sacar el monitor' },
        actualizar(t) { aparecer(monitor, tramo(t, 0, .6), 12); teclado.position.z = mezclar(14, zB + 1.5, tramo(t, .5, 1)); },
        vista: [.6, .38, 1],
        cotas: med ? [{ a: V(-an / 2, yT + al + .3, zB + pr / 2 + .6), b: V(an / 2, yT + al + .3, zB + pr / 2 + .6), texto: cm(an) }] : [],
        partes: [
          { punto: V(an / 2, yT + al * .5, zB + pr / 2), texto: 'Base elevadora de metal', lado: [1, .7] },
          { punto: V(-an / 4, yT + 1, zB + pr / 2), texto: 'Abajo queda lugar libre', lado: [-1, .8] },
        ],
      };
    }
    /* Organizador de cables: bandeja atornillada debajo de la tapa */
    const an = med ? med[0] : 42, pr = 13, al = 10, AN = 86, PR = 50, yB = yT - esp, zO = -PR / 2 + 12;
    g.add(caja(AN, esp, PR, m.roble, 0, yT - esp / 2, 0, .4));
    const patasMesa = grupo();
    [-1, 1].forEach(sx => [-1, 1].forEach(sz => patasMesa.add(caja(3.4, yB, 3.4, m.negro, sx * (AN / 2 - 5), yB / 2, sz * (PR / 2 - 5)))));
    g.add(c.fuera(patasMesa));
    const org = grupo(0, yB, zO);
    org.add(caja(an, .35, 4.5, mat, 0, -.18, -pr / 2 - 2), caja(an, al, .35, mat, 0, -al / 2, -pr / 2), caja(an, .35, pr, mat, 0, -al, 0), caja(an, 2.2, .35, mat, 0, -al + 1.1, pr / 2));
    org.add(caja(30, 3.6, 5.4, m.plastico, -3, -al + 2, -1, 1));                            // zapatilla
    [-12, -6, 0, 6].forEach(x => org.add(caja(3.2, 2.4, 3.4, m.oscuro, x - 1, -al + 4.6, -1, .5)));   // enchufes y fuentes
    org.add(caja(7, 4.4, 5, m.oscuro, 15, -al + 2.4, -.5, .8));
    g.add(org);
    /* Cables: suben a la tapa y uno baja al tomacorriente */
    [[-13, -18], [-7, -6], [-1, 10], [5, 22]].forEach(d => g.add(tubo(V(d[0], yB - al + 5.6, zO - 1), V(d[1], yB - .2, zO - 5), .32, m.oscuro)));
    g.add(tubo(V(-18, yB - al + 2, zO - 1), V(-AN / 2 + 7, yB - al + 1, zO - 4), .35, m.oscuro), tubo(V(-AN / 2 + 7, yB - al + 1, zO - 4), V(-AN / 2 + 6.4, 2, zO - 6), .35, m.oscuro));
    /* Arriba queda limpio: notebook y taza */
    g.add(caja(32, 1.2, 22, m.gris, 4, yT + .6, 2, .4));
    const tapaNb = caja(32, 21, .8, m.gris, 4, yT + 11, -9.6, .4); tapaNb.rotation.x = -.22; g.add(tapaNb);
    g.add(c.u.taza(-26, yT, 6, m.salvia));
    return {
      grupo: g,
      accion: { abrir: 'Ver por debajo', cerrar: 'Ver de arriba' },
      actualizar() {},
      vista: [.5, .42, 1],
      vistaAbierta: [.42, -.07, 1],            // casi a la altura de la bandeja: se ve la zapatilla escondida
      cajaAbierta: new T.Box3(V(-an / 2 - 6, yB - al - 5, zO - pr), V(an / 2 + 6, yT + 2, zO + pr)),
      polarMax: Math.PI / 2 + .3,
      cotas: med ? [{ a: V(-an / 2, yB - al - 3, zO + pr / 2), b: V(an / 2, yB - al - 3, zO + pr / 2), texto: cm(an) }] : [],
      partes: [
        { punto: V(an / 2 - 2, yB - al, zO + pr / 2), texto: 'Organizador de cables', lado: [1, .8] },
        { punto: V(-3, yB - al + 3.8, zO - 1), texto: 'Zapatilla y fuentes escondidas', lado: [-.6, 1] },
      ],
    };
  }

  /* ---------- Genérica: la caja del producto contra una pared ---------- */
  function escenaGenerica(T, c, p) {
    const { m, V, caja, grupo } = c;
    const g = grupo();
    g.add(pared(c, 90, 80, 0, 0, -14));
    const cajaProd = grupo(0, 0, 0, caja(34, 22, 20, c.std({ color: 0xc9a57a, roughness: .9 }), 0, 11, 0, .5), caja(34.2, 5, 6, m.crema, 0, 11, 0));
    g.add(cajaProd);
    return {
      grupo: g,
      accion: { abrir: 'Girar', cerrar: 'Volver' },
      actualizar(t) { cajaProd.rotation.y = t * Math.PI * .5; },
      vista: [.6, .4, 1], cotas: [], partes: [{ punto: V(0, 22, 0), texto: p.nombre ? String(p.nombre).slice(0, 40) : 'Producto', lado: [0, -1] }],
    };
  }

  /* ---------- Registro: qué escena va con cada subcategoría ---------- */
  const ESCENAS = {
    'Correderas': escenaCorrederas, 'Guías': escenaCorrederas,
    'Cubierteros': escenaInteriorCajon, 'Porta platos': escenaInteriorCajon,
    'Cestos de residuos': escenaCestos,
    'Pistones': escenaPistones,
    'Bisagras': escenaBisagras,
    'Soportes de alacena': escenaSoportesAlacena,
    'Secaplatos': escenaSecaplatos,
    'Organizadores de alacena': escenaOrganizador,
    'Soportes para copas': escenaCopas,
    'Kits de puerta granero': escenaGranero,
    'Vanitorys': escenaVanitory,
    'Patas de hierro': escenaPatas,
    'Percheros': escenaPercheros,
    'Porta rollos': escenaParedHogar, 'Jaboneras': escenaParedHogar, 'Repisas de ducha': escenaParedHogar, 'Esquineros': escenaParedHogar,
    'Estantes con toallero': escenaParedHogar, 'Estantes flotantes': escenaParedHogar, 'Ménsulas': escenaParedHogar, 'Zapateros': escenaParedHogar,
    'Bases para monitor': escenaEscritorio, 'Organizadores de cables': escenaEscritorio,
  };

  window.RummVisor = {
    soporta: p => !!(p && Object.prototype.hasOwnProperty.call(ESCENAS, p.sub)),
    montar,
  };
})();
