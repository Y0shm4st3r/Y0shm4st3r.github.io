/* Copyright Joshua Garcia Nieves (Y0shm4st3r). Escrito con Claude.
   Fondo animado de cada subpágina, según <body data-bg="...">:
     homelab          red de nodos en los colores de 4 VLAN; paquetes viajan por los enlaces
     ender3           piezas impresas en isométrico (cubo, vaso, logo) sobre camas con la malla de nivelación; QUIETAS
                      hasta que el mouse se acerca a una cama: ahí se imprime una pieza nueva capa por capa
     troubleshooting  líneas de log suben despacio; a veces una sale ERR y pasa a OK
   Muy tenue, no mueve nada de la página y se apaga con "reducir movimiento".
   La columna de texto la tapa una máscara en CSS (site.css, #bg) para no estorbar la lectura. */
(function () {
  'use strict';
  var kind = document.body.dataset.bg, cv = document.getElementById('bg');
  if (!kind || !cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var cx = cv.getContext('2d'), W, H, dpr, mx = -1e4, my = -1e4, last = 0, on = true, st = {};
  // Velocidad: la impresora queda QUIETA (distraía al leer); homelab y troubleshooting se mueven despacio.
  var VEL = kind === 'ender3' ? 0 : 1;
  function col(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  function rgb(hex) { var h = hex.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(','); }
  function ink() { var c = getComputedStyle(document.body).color.match(/\d+/g); return c ? c.slice(0, 3).join(',') : '238,234,227'; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---------- homelab: red ---------- */
  var NET = {
    init: function () {
      var cs = ['--s1', '--s2', '--s3', '--muted'].map(function (v) { return rgb(col(v) || '#888'); });
      st.nodes = Array.from({ length: Math.round(W * H / 15000) }, function () {
        return { x: rnd(0, W), y: rnd(0, H), vx: rnd(-.15, .15), vy: rnd(-.15, .15), c: cs[Math.random() * 4 | 0], r: rnd(1.4, 2.6) };
      });
      st.pk = [];
    },
    draw: function () {
      var N = st.nodes, C = ink(), E = [], i, j;
      N.forEach(function (n) { n.x += n.vx * VEL; n.y += n.vy * VEL; if (n.x < -20 || n.x > W + 20) n.vx *= -1; if (n.y < -20 || n.y > H + 20) n.vy *= -1; });
      for (i = 0; i < N.length; i++) for (j = i + 1; j < N.length; j++) {
        var a = N[i], b = N[j], d = Math.hypot(a.x - b.x, a.y - b.y); if (d < 160) E.push([a, b, d]);
      }
      cx.lineWidth = 1;
      E.forEach(function (e) {
        var near = Math.hypot((e[0].x + e[1].x) / 2 - mx, (e[0].y + e[1].y) / 2 - my) < 150, k = 1 - e[2] / 160;
        cx.strokeStyle = 'rgba(' + (near ? e[0].c : C) + ',' + (near ? .55 : .18) * k + ')';
        cx.beginPath(); cx.moveTo(e[0].x, e[0].y); cx.lineTo(e[1].x, e[1].y); cx.stroke();
      });
      if (E.length && st.pk.length < 16 && Math.random() < .2) { var e = E[Math.random() * E.length | 0]; st.pk.push({ a: e[0], b: e[1], t: 0 }); }
      st.pk.forEach(function (p) {
        p.t += .02; var x = p.a.x + (p.b.x - p.a.x) * p.t, y = p.a.y + (p.b.y - p.a.y) * p.t;
        cx.fillStyle = 'rgba(' + p.a.c + ',.85)'; cx.beginPath(); cx.arc(x, y, 2, 0, 7); cx.fill();
      });
      st.pk = st.pk.filter(function (p) { return p.t < 1; });
      N.forEach(function (n) { cx.fillStyle = 'rgba(' + n.c + ',.8)'; cx.beginPath(); cx.arc(n.x, n.y, n.r, 0, 7); cx.fill(); });
    }
  };

  /* ---------- ender3: impresión en 3D isométrico ----------
     En cada margen hay una cama de impresión; la boquilla traza el perímetro de cada capa y la pieza crece en Z.
     Piezas: cubo de calibración, cilindro (modo vaso) y el logo del sitio (matriz 3×3 con la celda azul). */
  var COS = Math.cos(Math.PI / 6), SIN = Math.sin(Math.PI / 6);
  function iso(o, x, y, z) { var k = o.s || 1; return [o.x + (x - y) * COS * k, o.y + ((x + y) * SIN - z) * k]; }
  function square(cx0, cy0, w) { return [[cx0 - w, cy0 - w], [cx0 + w, cy0 - w], [cx0 + w, cy0 + w], [cx0 - w, cy0 + w]]; }
  function circle(r) { var p = []; for (var i = 0; i < 28; i++) { var t = i / 28 * Math.PI * 2; p.push([Math.cos(t) * r, Math.sin(t) * r]); } return p; }
  var SHAPES = [
    function () { return { name: 'cube', layers: 22, polys: [{ pts: square(0, 0, 34) }] }; },
    function () { return { name: 'vase', layers: 30, polys: [{ pts: circle(30) }] }; },
    function () { // logo: 9 bloques; la diagonal y la celda azul más altas, como la matriz síntoma × causa
      var P = [], hi = { 0: 1, 4: 1, 8: 1, 6: 1 };
      for (var i = 0; i < 9; i++) { var gx = (i % 3 - 1) * 26, gy = ((i / 3 | 0) - 1) * 26; P.push({ pts: square(gx, gy, 10), top: hi[i] ? 1 : .45, acc: i === 6 }); }
      return { name: 'logo', layers: 24, polys: P };
    }
  ];
  var PRINT = {
    init: function () {
      var w = document.querySelector('.wrap'), r = w ? w.getBoundingClientRect() : { left: W * .25, right: W * .75 };
      var L = r.left, R = W - r.right, spots = [];
      st.k = Math.max(.8, Math.min(2, Math.min(L, R) / 260)); // tamaño de la pieza según el margen
      // camas: centradas en cada margen; si el margen es angosto, igual se ponen (quedan tenues bajo la máscara)
      [[L / 2, .3], [L / 2, .75], [W - R / 2, .3], [W - R / 2, .75]].forEach(function (s, i) { spots.push({ x: Math.max(110, Math.min(W - 110, s[0])), y: H * s[1], k: i }); });
      st.beds = spots.map(function (sp, i) { return PRINT.job(sp, i); });
    },
    // fresh = true: empieza en la capa 0 e imprime; si no, la pieza ya está terminada (quieta)
    job: function (sp, i, fresh) {
      var sh = SHAPES[(i + (Math.random() * 3 | 0)) % 3](), LH = 3;
      return { o: { x: sp.x, y: sp.y + 40, s: st.k }, sh: sh, LH: LH, layer: fresh ? 0 : sh.layers, poly: 0, t: 0, done: fresh ? 0 : 1, fade: .7, sp: sp, armed: !fresh, k: i };
    },
    // largo total del perímetro de un polígono
    perim: function (pts) { var L = 0; for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); } return L; },
    // punto a la fracción f del perímetro
    at: function (pts, f) {
      var L = PRINT.perim(pts) * f;
      for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L <= d) return [a[0] + (b[0] - a[0]) * L / d, a[1] + (b[1] - a[1]) * L / d, i]; L -= d; }
      return [pts[0][0], pts[0][1], pts.length - 1];
    },
    path: function (o, pts, z, upto) { // traza el polígono (completo o hasta la fracción upto) en isométrico
      var e = upto == null ? null : PRINT.at(pts, upto), n = e ? e[2] + 1 : pts.length;
      var p0 = iso(o, pts[0][0], pts[0][1], z); cx.moveTo(p0[0], p0[1]);
      for (var i = 1; i <= n; i++) { var q = pts[i % pts.length], p = iso(o, q[0], q[1], z); if (e && i === n) p = iso(o, e[0], e[1], z); cx.lineTo(p[0], p[1]); }
    },
    draw: function () {
      var C = ink(), A = rgb(col('--accent') || '#3987e5');
      st.beds.forEach(function (j, bi) {
        var o = j.o, sh = j.sh, al = j.fade;
        // cama: rombo con la malla de nivelación ondulando
        cx.strokeStyle = 'rgba(' + C + ',' + .14 * al + ')'; cx.lineWidth = 1; cx.beginPath(); PRINT.path(o, square(0, 0, 70), 0); cx.closePath(); cx.stroke();
        var t = 0;
        for (var gx = -60; gx <= 60; gx += 15) for (var gy = -60; gy <= 60; gy += 15) {
          var z = Math.sin(gx / 30 + t + bi) * Math.cos(gy / 26 - t) * 1.5, p = iso(o, gx, gy, z);
          cx.fillStyle = 'rgba(' + (Math.abs(z) > 1.1 ? A : C) + ',' + .22 * al + ')'; cx.fillRect(p[0] - .8, p[1] - .8, 1.6, 1.6);
        }
        // capas ya impresas
        sh.polys.forEach(function (pg, pi) {
          var maxL = Math.round(sh.layers * (pg.top || 1));
          var lim = Math.min(maxL, j.layer + (pi < j.poly ? 1 : 0));
          for (var L = 0; L < lim; L++) {
            var top = L === maxL - 1, near = Math.hypot(o.x - mx, o.y - L * j.LH * o.s - my) < 140 * o.s;
            var c = pg.acc ? A : (near ? A : C), a = (top ? .45 : .06 + .14 * L / sh.layers) * al * (near ? 1.6 : 1);
            cx.strokeStyle = 'rgba(' + c + ',' + a + ')'; cx.beginPath(); PRINT.path(o, pg.pts, L * j.LH); cx.closePath(); cx.stroke();
          }
        });
        // al acercar el mouse a una cama con la pieza terminada, se imprime una pieza nueva desde cero.
        // armed evita que se reinicie en bucle: el mouse tiene que salir y volver.
        var hot = Math.hypot(o.x - mx, o.y - 20 * o.s - my) < 130 * o.s;
        if (j.done) { if (!hot) j.armed = true; else if (j.armed) st.beds[bi] = PRINT.job(j.sp, j.k + 1, true); return; }
        // capa actual: la boquilla avanza por el perímetro del polígono actual
        var pg = sh.polys[j.poly], maxL = Math.round(sh.layers * (pg.top || 1));
        if (j.layer >= maxL) { j.poly++; if (j.poly >= sh.polys.length) { j.poly = 0; j.layer++; } if (j.layer >= sh.layers) j.done = 1; return; }
        j.t += 2.4 / PRINT.perim(pg.pts) * 6; // velocidad de impresión: más alto = más rápido
        var zc = j.layer * j.LH;
        cx.strokeStyle = 'rgba(' + A + ',' + .9 * al + ')'; cx.lineWidth = 1.4; cx.beginPath(); PRINT.path(o, pg.pts, zc, Math.min(1, j.t)); cx.stroke(); cx.lineWidth = 1;
        var e = PRINT.at(pg.pts, Math.min(1, j.t)), n = iso(o, e[0], e[1], zc);
        // boquilla: punta, bloque calefactor y brillo
        cx.fillStyle = 'rgba(' + A + ',.18)'; cx.beginPath(); cx.arc(n[0], n[1], 8, 0, 7); cx.fill();
        cx.fillStyle = 'rgba(' + C + ',.55)'; cx.beginPath(); cx.moveTo(n[0], n[1] - 1); cx.lineTo(n[0] - 4, n[1] - 8); cx.lineTo(n[0] + 4, n[1] - 8); cx.closePath(); cx.fill();
        cx.fillRect(n[0] - 7, n[1] - 17, 14, 9);
        cx.fillStyle = 'rgba(' + A + ',.95)'; cx.beginPath(); cx.arc(n[0], n[1], 1.8, 0, 7); cx.fill();
        if (j.t >= 1) { j.t = 0; j.poly++; if (j.poly >= sh.polys.length) { j.poly = 0; j.layer++; if (j.layer >= sh.layers) j.done = 1; } }
        // los bloques bajos del logo terminan antes: saltarlos cuando ya llegaron a su altura
        while (!j.done && j.layer >= Math.round(sh.layers * (sh.polys[j.poly].top || 1))) { j.poly++; if (j.poly >= sh.polys.length) { j.poly = 0; j.layer++; if (j.layer >= sh.layers) { j.done = 1; break; } } }
      });
    }
  };

  /* ---------- troubleshooting: log ---------- */
  var MSG = ['link down on uplink', 'dhcp lease renewed', 'dns query timeout', 'retrying in 5s', 'zfs scrub started', 'scrub repaired 0B',
    'service restarted', 'checksum mismatch', 'route added', 'tunnel up', 'tunnel down', 'disk smart ok', 'ups on battery', 'ups on line',
    'kernel: usb reset', 'mtu mismatch', 'arp entry stale', 'container healthy', 'container exited 137', 'cert renewed', 'ping 3/3 ok',
    'packet loss 12%', 'firmware flashed', 'mount timed out', 'backup verified', 'gpu passthrough ok', 'vlan tag mismatch'];
  var LOG = {
    init: function () {
      st.rows = []; st.lh = 22;
      var w = document.querySelector('.wrap'), r = w ? w.getBoundingClientRect() : { left: 0, right: W };
      st.cols = [];
      [[0, r.left], [r.right, W]].forEach(function (z) { var n = Math.max(1, Math.floor((z[1] - z[0]) / 300)); for (var i = 0; i < n; i++) st.cols.push(z[0] + (i + .5) * (z[1] - z[0]) / n - 110); });
      for (var y = 0; y < H + st.lh; y += st.lh) st.cols.forEach(function (x) { st.rows.push(LOG.row(x, y)); });
    },
    row: function (x, y) {
      var s = Math.random(), ts = new Date(Date.now() - rnd(0, 864e5)).toTimeString().slice(0, 8);
      return { x: x + rnd(-30, 30), y: y, txt: ts + '  ' + MSG[Math.random() * MSG.length | 0], st: s < .035 ? 'err' : 'n', t: 0 };
    },
    draw: function () {
      var C = ink(), A = rgb(col('--s2') || '#d95926'), O = rgb(col('--s3') || '#199e70');
      cx.font = '12px "IBM Plex Mono", monospace'; cx.textBaseline = 'top';
      st.rows.forEach(function (r) {
        r.y -= .25 * VEL; if (r.y < -st.lh) { var nr = LOG.row(r.x, r.y + Math.ceil((H + st.lh * 2) / st.lh) * st.lh); for (var k in nr) r[k] = nr[k]; }
        var near = Math.hypot(r.x + 80 - mx, r.y - my) < 110, a = near ? .4 : .08, c = C, tag = '';
        if (r.st === 'err') { r.t++; if (r.t > 180) r.st = 'ok'; tag = ' ERR'; c = A; a = .55; }
        else if (r.st === 'ok') { tag = ' OK'; c = O; a = .4; }
        cx.fillStyle = 'rgba(' + c + ',' + a + ')'; cx.fillText(r.txt + tag, r.x, r.y);
      });
      if (Math.random() < .01) { var r = st.rows[Math.random() * st.rows.length | 0]; if (r.st === 'n') { r.st = 'err'; r.t = 0; } }

    }
  };

  var M = { homelab: NET, ender3: PRINT, troubleshooting: LOG }[kind]; if (!M) return;
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); st = {}; M.init();
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!on || now - last < 33) return; last = now; // ~30 fps
    cx.clearRect(0, 0, W, H); M.draw();
  }
  addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { mx = e.clientX; my = e.clientY; } }, { passive: true });
  document.addEventListener('visibilitychange', function () { on = !document.hidden; });
  // la barra del navegador del celular cambia solo la altura: eso no debe reiniciar el fondo
  addEventListener('resize', function () { if (innerWidth !== W || cv.clientHeight > H) size(); });
  size(); requestAnimationFrame(frame);
})();
