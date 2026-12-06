/* Contador propio de visitas de rummstack.com (lo ve el equipo en interno.rummstack.com → Clientes → Marketing).
   Anónimo: sin cookies, sin datos personales; cada pestaña es una visita. Los dispositivos del equipo no cuentan (?equipo=1 una vez). */
(function () {
  try {
    var URL_BASE = 'https://xjcrasleagpxdsymotgz.supabase.co/rest/v1/visitas_web';
    var CLAVE = 'sb_publishable_EvBGq-aiWGRq9aEHQNF_aw_myHDQm3k'; // clave pública por diseño (sólo puede anotar visitas)
    var q = new URLSearchParams(location.search);
    if (q.get('equipo') === '1') localStorage.setItem('rs-equipo', '1');
    if (q.get('equipo') === '0') localStorage.removeItem('rs-equipo');
    if (localStorage.getItem('rs-equipo') === '1' || /bot|crawl|spider|slurp|headless|lighthouse|preview/i.test(navigator.userAgent)) return;
    var corto = function (t, n) { return String(t || '').slice(0, n || 80); };
    var sesion = sessionStorage.getItem('rs-visita');
    if (!sesion) { sesion = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); sessionStorage.setItem('rs-visita', sesion); }
    var origen = '';
    try { var r = document.referrer && new URL(document.referrer); if (r && r.hostname !== location.hostname) origen = r.hostname.replace(/^www\./, ''); } catch (e) {}
    var base = {
      pagina: corto(location.pathname.replace(/index\.html$/, '') || '/'),
      origen: corto(origen),
      campana: corto(q.get('utm_source') || q.get('from') || ''),
      dispositivo: matchMedia('(max-width: 760px)').matches ? 'celu' : 'compu',
      idioma: corto(document.documentElement.lang || navigator.language, 10),
      sesion: sesion.slice(0, 24)
    };
    var anotar = function (tipo, detalle) {
      var d = Object.assign({ tipo: tipo, detalle: corto(detalle) }, base);
      fetch(URL_BASE, { method: 'POST', keepalive: true, headers: { apikey: CLAVE, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(d) }).catch(function () {});
    };
    anotar('vista', '');
    // Los mismos eventos que ya van a Google Analytics.
    var EVENTOS = { cta_click: 'cta', generate_lead: 'contacto', view_booking_page: 'agenda' };
    var orig = window.gtag;
    window.gtag = function (a, nombre, p) {
      try { if (a === 'event' && EVENTOS[nombre]) anotar(EVENTOS[nombre], p && (p.label || p.line || '')); } catch (e) {}
      if (orig) return orig.apply(this, arguments);
    };
  } catch (e) { /* nunca romper la página */ }
})();
