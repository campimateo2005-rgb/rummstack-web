/* Visor 3D de los muebles de Rummstack.
   Cada mueble se arma con placas de 18 mm a partir de sus medidas (en cm) en MODELOS.
   Para sumar un modelo: agregarlo acá y poner data-3d="<clave>" en su <article class="prod"> del index.html. */
import * as THREE from './three.module.min.js';
import { OrbitControls } from './OrbitControls.js';

const T = 1.8; // espesor de placa (cm)
export const COLORES = {
  'Blanco':       { base: '#f1eee8', veta: null },
  'Nogal':        { base: '#6e4a30', veta: '#4f3421' },
  'Roble claro':  { base: '#c9a273', veta: '#a98457' },
  'Gris grafito': { base: '#56575a', veta: null },
  'Negro':        { base: '#262422', veta: null },
};

/* Tipos de frente: 'puerta' (rebatible hacia abajo), 'cajon', 'nicho' (abierto con estante), 'estante' (hueco abierto) */
export const MODELOS = {
  rack120: { nombre: 'Rack de TV 120', an: 120, al: 55, pr: 40, patas: 15, cols: [['puerta', 60], ['nicho', 60]] },
  rack150: { nombre: 'Rack de TV 150', an: 150, al: 55, pr: 40, patas: 15, cols: [['puerta', 50], ['nicho', 50], ['puerta', 50]] },
  rack180: { nombre: 'Rack de TV 180', an: 180, al: 55, pr: 40, patas: 15, cols: [['puerta', 60], ['nicho', 60], ['puerta', 60]] },
  mesa1:   { nombre: 'Mesita de luz 1 cajón', an: 45, al: 55, pr: 35, patas: 20, filas: ['cajon', 'estante'] },
  mesa2:   { nombre: 'Mesita de luz 2 cajones', an: 45, al: 60, pr: 35, patas: 20, filas: ['cajon', 'cajon'] },
};

function texturaVeta(c) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
  const g = cv.getContext('2d');
  g.fillStyle = c.base; g.fillRect(0, 0, 512, 512);
  if (c.veta) {
    g.strokeStyle = c.veta; g.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const y = Math.random() * 512, a = 0.08 + Math.random() * 0.22;
      g.globalAlpha = a; g.lineWidth = 0.6 + Math.random() * 2.4;
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 60 + i) * (2 + Math.random() * 3));
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.5, 1.5);
  return t;
}

export function crearVisor(contenedor) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  contenedor.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(35, 1, 1, 2000);
  scene.add(new THREE.HemisphereLight(0xfff6ea, 0xb89a7a, 1.3));
  const sol = new THREE.DirectionalLight(0xfff1de, 2.2);
  sol.position.set(120, 220, 160); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 10, far: 600 });
  scene.add(sol);
  const piso = new THREE.Mesh(new THREE.CircleGeometry(220, 48), new THREE.ShadowMaterial({ opacity: 0.18 }));
  piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; scene.add(piso);

  const ctr = new OrbitControls(cam, renderer.domElement);
  ctr.enableDamping = true; ctr.enablePan = false; ctr.maxPolarAngle = Math.PI / 2 - 0.05;
  ctr.autoRotate = true; ctr.autoRotateSpeed = 0.8;
  ctr.addEventListener('start', () => { ctr.autoRotate = false; });

  let grupo = null, moviles = [], abierto = 0, objetivo = 0, mat = null, matPata = null;

  function placa(w, h, d, x, y, z, m = mat) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b;
  }
  function tirador(x, y, z, horizontal = true) {
    const m = new THREE.MeshStandardMaterial({ color: 0xb9b4ad, metalness: 0.8, roughness: 0.3 });
    return placa(horizontal ? 12 : 1, horizontal ? 1 : 12, 1.2, x, y, z, m);
  }

  function armar(clave, color) {
    if (grupo) { scene.remove(grupo); grupo.traverse(o => o.geometry && o.geometry.dispose()); }
    const M = MODELOS[clave], c = COLORES[color] || COLORES['Nogal'];
    mat = new THREE.MeshStandardMaterial({ color: c.veta ? 0xffffff : c.base, map: c.veta ? texturaVeta(c) : null, roughness: 0.62 });
    matPata = new THREE.MeshStandardMaterial({ color: 0xc89a64, roughness: 0.55 });
    grupo = new THREE.Group(); moviles = [];
    const { an, al, pr, patas } = M, h = al - patas, y0 = patas, z0 = 0;
    // cuerpo
    grupo.add(placa(an, T, pr, 0, y0 + T / 2, z0));              // piso
    grupo.add(placa(an, T, pr, 0, y0 + h - T / 2, z0));          // techo
    grupo.add(placa(T, h - 2 * T, pr, -an / 2 + T / 2, y0 + h / 2, z0)); // lateral izq
    grupo.add(placa(T, h - 2 * T, pr, an / 2 - T / 2, y0 + h / 2, z0));  // lateral der
    grupo.add(placa(an - 2 * T, h - 2 * T, 0.5, 0, y0 + h / 2, -pr / 2 + 0.25)); // fondo
    const zf = pr / 2 + T / 2; // frente
    if (M.cols) {
      let x = -an / 2;
      M.cols.forEach(([tipo, w], i) => {
        const cx = x + w / 2;
        if (i > 0) grupo.add(placa(T, h - 2 * T, pr - 0.5, x, y0 + h / 2, z0 + 0.25)); // división
        if (tipo === 'nicho') grupo.add(placa(w - T, T, pr - 2, cx, y0 + h / 2, z0 + 0.5));
        if (tipo === 'puerta') {
          const piv = new THREE.Group(); piv.position.set(cx, y0 + T, zf - T / 2);
          const p = placa(w - 0.6, h - 2 * T - 0.4, T, 0, (h - 2 * T) / 2, T / 2);
          p.add(tirador(0, (h - 2 * T) / 2 - 4, T / 2 + 0.6));
          piv.add(p); grupo.add(piv); moviles.push({ tipo: 'puerta', o: piv });
        }
        x += w;
      });
    } else if (M.filas) {
      const n = M.filas.length, hi = (h - 2 * T) / n;
      M.filas.forEach((tipo, i) => {
        const cy = y0 + h - T - hi * (i + 0.5);
        if (i > 0) grupo.add(placa(an - 2 * T, T, pr - 0.5, 0, y0 + h - T - hi * i, z0 + 0.25));
        if (tipo === 'cajon') {
          const caj = new THREE.Group(); caj.position.set(0, cy, 0);
          const wf = an - 0.6, hf = hi - 0.6, dc = pr - 6;
          const f = placa(wf, hf, T, 0, 0, zf, mat); f.add(tirador(0, hf / 2 - 3, T / 2 + 0.6)); caj.add(f);
          const mb = new THREE.MeshStandardMaterial({ color: 0xeee9e0, roughness: 0.8 });
          caj.add(placa(an - 2 * T - 2, 1.2, dc, 0, -hf / 2 + 2, zf - dc / 2 - T / 2, mb));
          caj.add(placa(1.2, hf - 5, dc, -(an - 2 * T - 2) / 2, -1, zf - dc / 2 - T / 2, mb));
          caj.add(placa(1.2, hf - 5, dc, (an - 2 * T - 2) / 2, -1, zf - dc / 2 - T / 2, mb));
          caj.add(placa(an - 2 * T - 2, hf - 5, 1.2, 0, -1, zf - dc - T / 2, mb));
          grupo.add(caj); moviles.push({ tipo: 'cajon', o: caj, dc });
        }
      });
    }
    // patas cónicas inclinadas
    const ins = Math.min(8, an * 0.12);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const g = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.1, patas + 1, 16), matPata);
      g.castShadow = true;
      g.position.set(sx * (an / 2 - ins), patas / 2, sz * (pr / 2 - 6));
      g.rotation.z = sx * 0.12; g.rotation.x = -sz * 0.08;
      grupo.add(g);
    });
    scene.add(grupo);
    // cámara
    tamaño();
    const r = Math.max(an, al * 1.6, pr) * Math.max(1, 1.3 / cam.aspect);
    cam.position.set(r * 0.75, al * 1.25 + r * 0.25, r * 1.25);
    ctr.target.set(0, al * 0.45, 0); ctr.minDistance = r * 0.6; ctr.maxDistance = r * 3;
    ctr.update(); abierto = objetivo = 0;
  }

  function tamaño() {
    const w = contenedor.clientWidth, h = contenedor.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  new ResizeObserver(tamaño).observe(contenedor);
  let vivo = true;
  (function loop() {
    if (!vivo) return;
    requestAnimationFrame(loop);
    abierto += (objetivo - abierto) * 0.12;
    moviles.forEach(m => {
      if (m.tipo === 'puerta') m.o.rotation.x = abierto * 1.45;
      else m.o.position.z = abierto * m.dc * 0.7;
    });
    ctr.update(); renderer.render(scene, cam);
  })();
  tamaño();
  return {
    armar,
    abrir(v) { objetivo = v ? 1 : 0; },
    abiertoAhora: () => objetivo === 1,
    destruir() { vivo = false; renderer.dispose(); renderer.domElement.remove(); },
  };
}
