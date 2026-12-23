/* Copyright Joshua Garcia Nieves (Y0shm4st3r). Escrito con Claude.
   La torre de la portada: puntas de luz dibujan sus líneas desde la red hasta la placa, luego se rellena con la foto.
   Después descansa: cada pocos segundos pasa un brillo y una mancha de ASCII, que también sigue al mouse o al dedo.
   data-torre="foto" hace todo; "lineas" se queda en el dibujo y no usa foto.
   Los trazos salen de tools/trazos.py (foto) y tools/plano.py (dibujo por geometría, con un color por trazo). Sin dependencias.
   La idea del dibujado viene de un reel de @coded.by.adri; el código es propio. */
(function () {
  'use strict';
  var TRAZO = 1.7, RELLENO = 1.3, FIN = 1.5, CICLO = 9; // segundos: último trazo, inicio y duración del relleno, descanso entre brillos
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches, NEGRO = '#060405', cache = {};
  var COLOR = ['rgba(143,184,238,.95)', 'rgba(84,130,192,.9)', '#E8F1FF', '#38A0FF']; // estructura, detalle, red, cable o luz
  function una(k, f) { return cache[k] || (cache[k] = f()); }
  function foto(u) { return una(u, function () { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = u; }); }); }
  function json(u) { return una(u, function () { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }); }

  var luz = document.createElement('canvas'); luz.width = luz.height = 32;
  (function () { var x = luz.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(170,210,255,.75)'); g.addColorStop(1, 'rgba(60,130,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); })();

  function torre(cv, img, data) {
    var W = img ? img.naturalWidth : data.w, H = img ? img.naturalHeight : data.h, FX = W / 2, FY = 20, R = Math.hypot(W / 2, H) + 160, solo = cv.dataset.torre === 'lineas';
    var cx = cv.getContext('2d'), k = 1, t = 0, last = 0, raf = 0, seen = false, ancho = 0, quieta = false, limpio = false, lin, li, tmp, tc, asc;
    var dedo = { x: FX, y: H / 2, f: 0, on: false };
    var seg = (data ? data.t : []).map(function (p, n) {
      var d = [0]; for (var i = 2; i < p.length; i += 2) d.push(d[d.length - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
      var L = d[d.length - 1];
      return { p: p, d: d, L: L, c: COLOR[data.c ? data.c[n] : 0], s: Math.hypot(p[0] - FX, p[1] - FY) / R * TRAZO * 1.15 + Math.random() * .25, dur: .35 + L / 150 * .55, h: 0 };
    });
    if (!data) t = 99; // sin trazos se enseña la foto

    function lienzo() { var c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; return c; }
    function punto(s, l) { var i = 1; while (i < s.d.length - 1 && s.d[i] < l) i++;
      var f = (l - s.d[i - 1]) / (s.d[i] - s.d[i - 1] || 1), p = s.p, a = i * 2 - 2; return [p[a] + (p[a + 2] - p[a]) * f, p[a + 1] + (p[a + 3] - p[a + 1]) * f, i]; }
    function avanza(s, l) { // pinta solo el tramo nuevo: cada cuadro cuesta poco
      var a = punto(s, s.h), b = punto(s, l); li.strokeStyle = s.c; li.beginPath(); li.moveTo(a[0], a[1]);
      for (var i = a[2]; i < b[2]; i++) li.lineTo(s.p[i * 2], s.p[i * 2 + 1]);
      li.lineTo(b[0], b[1]); li.stroke(); s.h = l; return b;
    }
    function ascii() {
      asc = lienzo(); var a = asc.getContext('2d'), cw = 11, ch = 17, n = Math.ceil(W / cw), m = Math.ceil(H / ch), o = document.createElement('canvas'); o.width = n; o.height = m;
      var oc = o.getContext('2d'); oc.drawImage(img, 0, 0, n, m); var D = oc.getImageData(0, 0, n, m).data;
      a.setTransform(k, 0, 0, k, 0, 0); a.fillStyle = NEGRO; a.fillRect(0, 0, W, H); a.font = '500 15px "IBM Plex Mono",monospace'; a.textBaseline = 'top';
      for (var j = 0; j < m; j++) for (var i = 0; i < n; i++) {
        var q = (j * n + i) * 4, l = (D[q] * .3 + D[q + 1] * .59 + D[q + 2] * .11) / 255; if (l < .05) continue;
        a.fillStyle = 'rgb(' + Math.min(255, D[q] * 1.5 + 40) + ',' + Math.min(255, D[q + 1] * 1.6 + 60) + ',' + Math.min(255, D[q + 2] * 1.8 + 90) + ')';
        a.fillText('.:-=+*#%@'[Math.min(8, Math.pow(l, .7) * 9 | 0)], i * cw, j * ch);
      }
    }
    function disco(x, y, r, b) { var g = cx.createRadialGradient(x, y, Math.max(0, r - b), x, y, Math.max(1, r)); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); return g; }
    function anillo(r, a) { var g = cx.createRadialGradient(FX, FY, Math.max(0, r - a), FX, FY, r + a); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); return g; }
    function capa(src, op, mask) { // src recortado por un degradado radial
      tc.setTransform(1, 0, 0, 1, 0, 0); tc.globalCompositeOperation = 'copy'; tc.drawImage(src, 0, 0, cv.width, cv.height);
      tc.setTransform(k, 0, 0, k, 0, 0); tc.globalCompositeOperation = 'destination-in'; tc.fillStyle = mask; tc.fillRect(0, 0, W, H);
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalCompositeOperation = op; cx.drawImage(tmp, 0, 0); cx.globalCompositeOperation = 'source-over'; cx.setTransform(k, 0, 0, k, 0, 0);
    }
    function pinta(dt) {
      var puntas = [], u = Math.max(0, Math.min(1, (t - RELLENO) / FIN)), r = solo ? 0 : (u < .5 ? 2 * u * u : 1 - Math.pow(2 - 2 * u, 2) / 2) * R, lleno = r >= R;
      seg.forEach(function (s) { if (t < s.s || s.h >= s.L) return; var v = Math.min(1, (t - s.s) / s.dur), b = avanza(s, s.L * (1 - Math.pow(1 - v, 2))); if (v < 1) puntas.push(b); });
      if (solo && !limpio && seg.every(function (s) { return s.h >= s.L; })) { // pintar a tramos deja bordes punteados: al acabar, cada línea entera
        limpio = true; li.clearRect(0, 0, W, H);
        seg.forEach(function (s) { li.strokeStyle = s.c; li.beginPath(); for (var i = 0; i < s.p.length; i += 2) li.lineTo(s.p[i], s.p[i + 1]); li.stroke(); });
      }
      var c = (t - RELLENO - FIN - 1.2) % CICLO, brilla = !RM && c > 0 && c < 1.8;
      var pasea = !solo && lleno && !RM && !dedo.on && c > 2.6 && c < 6.2;
      if (pasea) { dedo.x = FX + Math.sin(t * .9) * W * .3; dedo.y = H * (.18 + (c - 2.6) / 3.6 * .62); }
      dedo.f += ((dedo.on || pasea ? 1 : 0) - dedo.f) * Math.min(1, dt * 6);
      var hay = lleno && dedo.f > .02;
      if ((lleno || solo) && !puntas.length && !brilla && !hay && t > RELLENO + FIN + .5) { if (quieta) return; quieta = true; } else quieta = false;
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
      if (!lleno) cx.drawImage(lin, 0, 0);
      if (lleno) cx.drawImage(img, 0, 0, cv.width, cv.height); else if (r > 0) { capa(img, 'source-over', disco(FX, FY, r, 90)); capa(lin, 'lighter', anillo(r, 70)); }
      if (brilla) capa(lin, 'lighter', anillo(c / 1.8 * R, 80));
      if (hay) capa(asc, 'source-over', disco(dedo.x, dedo.y, 210 * dedo.f, 90));
      cx.setTransform(k, 0, 0, k, 0, 0); cx.globalCompositeOperation = 'lighter';
      puntas.forEach(function (b) { cx.drawImage(luz, b[0] - 12, b[1] - 12, 24, 24); }); cx.globalCompositeOperation = 'source-over';
    }
    function cuadro(now) { raf = requestAnimationFrame(cuadro); var dt = Math.min(.05, (now - (last || now)) / 1000); last = now; t += dt; pinta(dt); }
    function sigue() { cancelAnimationFrame(raf); last = 0; if (!ancho) return; if (RM) { t = 50; pinta(0); } else if (seen && !document.hidden) raf = requestAnimationFrame(cuadro); }
    new ResizeObserver(function () {
      if (cv.clientWidth === ancho) return; ancho = cv.clientWidth; if (!ancho) return sigue();
      var d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(ancho * d); cv.height = Math.round(ancho * H / W * d); k = cv.width / W;
      lin = lienzo(); li = lin.getContext('2d'); li.setTransform(k, 0, 0, k, 0, 0); li.lineWidth = Math.max(1.2, (solo ? 1.25 * d : 1) / k); li.lineCap = li.lineJoin = 'round';
      tmp = lienzo(); tc = tmp.getContext('2d'); if (!solo) ascii(); seg.forEach(function (s) { s.h = 0; }); quieta = limpio = false; sigue();
    }).observe(cv);
    new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; sigue(); }, { threshold: solo ? .25 : 0 }).observe(cv);
    document.addEventListener('visibilitychange', sigue);
    if (document.fonts && !solo) document.fonts.ready.then(function () { if (ancho) ascii(); });
    if (solo || RM) return;
    function toca(e) { var b = cv.getBoundingClientRect(); dedo.x = (e.clientX - b.left) / b.width * W; dedo.y = (e.clientY - b.top) / b.height * H; dedo.on = true; }
    cv.addEventListener('pointerdown', toca); cv.addEventListener('pointermove', toca);
    ['pointerleave', 'pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { dedo.on = false; }); });
  }
  document.querySelectorAll('canvas[data-torre]').forEach(function (cv) {
    Promise.all([cv.dataset.src ? foto(cv.dataset.src) : null, json(cv.dataset.trazos).catch(function () { return null; })]).then(function (r) { torre(cv, r[0], r[1]); }).catch(function () {});
  });
})();
