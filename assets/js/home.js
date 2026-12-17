/* Copyright Joshua Garcia Nieves (Y0shm4st3r). Escrito con Claude.
   Efectos de la portada: hero (foto que oscila con ASCII en ondas), fondo ASCII con "links" que reacciona al mouse,
   barra superior oscura sobre el hero y repos de GitHub en vivo. Sin dependencias. */
(function () {
  'use strict';
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- barra: oscura sobre el hero, normal al bajar ---------- */
  var bar = document.querySelector('.topbar'), hero = document.querySelector('.h-hero');
  function onScroll() { if (bar && hero) bar.classList.toggle('solid', scrollY > hero.offsetHeight - 60); }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- HERO: dos ondas cruzadas deciden, celda a celda, si se ve la foto o el carácter ----------
     La capa ASCII se dibuja una vez; cada frame solo se calcula una máscara de 1 píxel por celda. */
  (function () {
    var cv = document.getElementById('art'); if (!cv) return;
    var cx = cv.getContext('2d'), img = new Image(), RAMP = ' .:-=+*#%@', CELL = 10; // en celular 6: con 10 la imagen se ve muy gruesa
    var dpr, grid = null, layer = null, mask = null, tmp = null, vis = true, last = 0, t0 = performance.now();
    function layout() {
      var r = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); layer = null;
      if (!img.complete || !img.naturalWidth || !r.width) return;
      var narrow = matchMedia('(max-width:680px)').matches; CELL = narrow ? 6 : 10;
      var s = Math.min(r.width / img.width, r.height / img.height) * (narrow ? 1 : 1.08);
      var w = img.width * s, h = img.height * s, x = narrow ? (r.width - w) / 2 : r.width - w + w * .04, y = (r.height - h) / 2;
      var cols = Math.ceil(r.width / CELL), rows = Math.ceil(r.height / (CELL * 1.6));
      var off = document.createElement('canvas'); off.width = cols; off.height = rows; var oc = off.getContext('2d');
      oc.fillStyle = '#060405'; oc.fillRect(0, 0, cols, rows);
      oc.drawImage(img, x / CELL, y / (CELL * 1.6), w / CELL, h / (CELL * 1.6));
      grid = { cols: cols, rows: rows, d: oc.getImageData(0, 0, cols, rows).data, x: x, y: y, w: w, h: h, cw: CELL, ch: CELL * 1.6 };
    }
    function build() {
      var g = grid; layer = document.createElement('canvas'); layer.width = cv.width; layer.height = cv.height;
      var a = layer.getContext('2d'); a.setTransform(dpr, 0, 0, dpr, 0, 0);
      a.fillStyle = '#060405'; a.fillRect(0, 0, g.cols * g.cw, g.rows * g.ch);
      a.font = (g.ch * .9) + 'px "IBM Plex Mono", monospace'; a.textBaseline = 'top';
      for (var j = 0; j < g.rows; j++) for (var i = 0; i < g.cols; i++) {
        var k = (j * g.cols + i) * 4, r = g.d[k], gg = g.d[k + 1], b = g.d[k + 2], L = (r * .299 + gg * .587 + b * .114) / 255;
        if (L < .06) continue;
        a.fillStyle = 'rgb(' + Math.min(255, r * 1.5) + ',' + Math.min(255, gg * 1.5) + ',' + Math.min(255, b * 1.5) + ')';
        a.fillText(RAMP[Math.min(RAMP.length - 1, Math.floor(Math.pow(L, .8) * RAMP.length))], i * g.cw, j * g.ch);
      }
      mask = document.createElement('canvas'); mask.width = g.cols; mask.height = g.rows;
      tmp = document.createElement('canvas'); tmp.width = cv.width; tmp.height = cv.height;
    }
    function draw(now) {
      var g = grid, t = (now - t0) / 1000;
      if (!layer) build();
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.fillStyle = '#060405'; cx.fillRect(0, 0, cv.width, cv.height);
      cx.drawImage(img, g.x, g.y, g.w, g.h);
      if (RM) return;
      var m = mask.getContext('2d'), id = m.createImageData(g.cols, g.rows), D = id.data;
      for (var j = 0; j < g.rows; j++) { var v = j / g.rows; for (var i = 0; i < g.cols; i++) { var u = i / g.cols;
        var w = Math.sin(u * 7 + t * 1.1) * .5 + Math.sin(v * 5 - t * .8 + u * 3) * .5 + Math.sin(t * .35) * .6;
        D[(j * g.cols + i) * 4 + 3] = Math.min(1, Math.max(0, (w + .15) * 2.2)) * 255; } }
      m.putImageData(id, 0, 0);
      var tc = tmp.getContext('2d'); tc.globalCompositeOperation = 'copy'; tc.drawImage(layer, 0, 0);
      tc.globalCompositeOperation = 'destination-in'; tc.imageSmoothingEnabled = false;
      tc.drawImage(mask, 0, 0, g.cols * g.cw * dpr, g.rows * g.ch * dpr); tc.globalCompositeOperation = 'source-over';
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(tmp, 0, 0);
    }
    function frame(now) {
      requestAnimationFrame(frame);
      if (!grid || !vis || now - last < 12) return; last = now; draw(now);
    }
    new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }).observe(cv);
    img.onload = function () { layout(); if (RM) { if (grid) draw(0); } else requestAnimationFrame(frame); };
    // en celular, la versión recortada (sin márgenes negros) para que el dibujo se vea grande y centrado
    img.src = matchMedia('(max-width:680px)').matches ? cv.dataset.srcM : cv.dataset.src;
    addEventListener('resize', function () { layout(); if (RM && grid) draw(0); });
    if (document.fonts) document.fonts.ready.then(function () { layer = null; });
  })();

  /* ---------- FONDO: rejilla ASCII; "links" azules la recorren; el mouse empuja y enciende en azul;
     al pasar por una tarjeta de proyecto el fondo se aparta y se ilumina a su alrededor ---------- */
  (function () {
    var cv = document.getElementById('bg'); if (!cv || RM) return;
    var cx = cv.getContext('2d');
    // Valores elegidos por y0sh en el panel de la maqueta (2026-12-16)
    var P = { fuerza: 6, radio: 220, brilloR: 140, brillo: .79, margen: 36, curva: 1.6, halo: 95, haloA: .51,
              resorte: .05, friccion: .65, alfa: .02, celda: 15, paq: 1, vel: 1, estela: .81 };
    var CH = '01<>/{}[]=+-*#', ACC = '57,135,229';
    var W, H, dpr, GX, GY, cols, rows, pts = [], packets = [], atlas = null, mx = -1e4, my = -1e4, hov = null, last = 0, on = true;
    function ink() { var c = getComputedStyle(document.body).color.match(/\d+/g); return c ? c.slice(0, 3).join(',') : '238,234,227'; }
    function push(x, y, r) {
      if (!r) return [0, 0];
      var cxr = (r.left + r.right) / 2, cyr = (r.top + r.bottom) / 2, hw = r.width / 2 + P.margen, hh = r.height / 2 + P.margen;
      var dx = x - cxr, dy = y - cyr, s = Math.max(Math.abs(dx) / hw, Math.abs(dy) / hh, 1e-3);
      var g = Math.pow(Math.pow(s, P.curva) + 1, 1 / P.curva) / s - 1; return [dx * g, dy * g];
    }
    function dRect(x, y, r) { return Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); }
    function glow(x, y, r) {
      var g = 0, d;
      if (r) { d = dRect(x, y, r); if (d < P.halo) g = P.haloA * (1 - d / P.halo); }
      d = Math.hypot(x - mx, y - my); if (d < P.brilloR) g = Math.max(g, P.brillo * (1 - d / P.brilloR));
      return g;
    }
    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
      cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      GX = P.celda; GY = Math.round(P.celda * 1.47); cols = Math.ceil((W + GX) / GX); rows = Math.ceil((H + GY) / GY);
      pts = []; packets = []; atlas = null;
      for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) pts.push({ hx: i * GX, hy: j * GY, ox: 0, oy: 0, vx: 0, vy: 0, ci: Math.random() * 14 | 0, hot: 0 });
    }
    function makeAtlas(C) {
      // cada carácter dibujado una vez (tinta y azul) en celdas de píxeles enteros; luego solo se copia
      var w = Math.ceil(GX * dpr), h = Math.ceil(GY * dpr), c = document.createElement('canvas'); c.width = w * 14; c.height = h * 2;
      var a = c.getContext('2d'); a.font = Math.round(P.celda * .87 * dpr) + 'px "IBM Plex Mono", monospace'; a.textBaseline = 'top';
      [C, ACC].forEach(function (col, j) { a.fillStyle = 'rgb(' + col + ')'; for (var i = 0; i < 14; i++) a.fillText(CH[i], i * w, j * h); });
      atlas = { c: c, w: w, h: h, key: C };
    }
    function frame(now) {
      requestAnimationFrame(frame);
      if (!on || now - last < 33) return; last = now; // ~30 fps
      cx.clearRect(0, 0, W, H);
      var C = ink(); if (!atlas || atlas.key !== C) makeAtlas(C);
      var r = hov && hov.isConnected ? hov.getBoundingClientRect() : null;
      if (packets.length < W / 90 * P.paq && Math.random() < .3 * P.paq) { var hz = Math.random() < .6; packets.push({ h: hz, i: hz ? Math.random() * rows | 0 : Math.random() * cols | 0, p: 0, v: (.4 + Math.random() * .8) * P.vel }); }
      packets.forEach(function (k) { var from = Math.floor(k.p); k.p += k.v; var len = k.h ? cols : rows;
        for (var at = from; at <= Math.floor(k.p) && at < len; at++) { var p = pts[k.h ? k.i * cols + at : at * cols + k.i]; if (p) p.hot = 1; }
        if (k.p >= len) k.dead = 1; });
      packets = packets.filter(function (k) { return !k.dead; });
      var R = P.radio / 2;
      for (var n = 0; n < pts.length; n++) {
        var p = pts[n], t = push(p.hx, p.hy, r), x = p.hx + p.ox, y = p.hy + p.oy, ddx = x - mx, ddy = y - my, d2 = ddx * ddx + ddy * ddy;
        if (d2 < R * R && d2 > .01) { var d = Math.sqrt(d2), f = (1 - d / R) * P.fuerza; p.vx += ddx / d * f; p.vy += ddy / d * f; }
        p.vx = (p.vx + (t[0] - p.ox) * P.resorte) * P.friccion; p.vy = (p.vy + (t[1] - p.oy) * P.resorte) * P.friccion; p.ox += p.vx; p.oy += p.vy;
        x = p.hx + p.ox; y = p.hy + p.oy;
        var g = glow(x, y, r), a = P.alfa, row = 0;
        if (g > .05 && Math.random() < .08 || Math.random() < .002) p.ci = Math.random() * 14 | 0;
        if (g > .02) { a = Math.max(a, g); row = 1; }
        if (p.hot > .02) { a = Math.max(a, p.hot * .9); row = 1; p.hot *= P.estela; }
        if (a < .01) continue;
        cx.globalAlpha = a; cx.drawImage(atlas.c, p.ci * atlas.w, row * atlas.h, atlas.w, atlas.h, x, y, GX, GY);
      }
      cx.globalAlpha = 1;
    }
    addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { mx = e.clientX; my = e.clientY; } }, { passive: true });
    document.addEventListener('pointerleave', function () { mx = my = -1e4; });
    // solo las 3 tarjetas de proyecto apartan el fondo; el resto de la página no
    document.addEventListener('pointerover', function (e) { hov = e.target.closest ? e.target.closest('.h-proj') : null; });
    document.addEventListener('visibilitychange', function () { on = !document.hidden; });
    addEventListener('resize', size);
    if (document.fonts) document.fonts.ready.then(function () { atlas = null; });
    size(); requestAnimationFrame(frame);
  })();

  /* ---------- Repos de GitHub en vivo: propios sin forks + EXTRA (kyumoss aparece cuando sea público) ----------
     Cada tarjeta muestra los datos que trae la tarjeta automática de GitHub (lenguajes, estrellas, forks, issues,
     contribuidores), así no se pierden cuando el repo usa un banner propio. La cinta avanza sola y se arrastra con el mouse o el dedo. */
  (function () {
    var tracks = document.querySelectorAll('.h-track'); if (!tracks.length) return;
    // Orden: primero el trabajo de ingeniería, al final la configuración personal; el resto por fecha.
    var FIRST = ['Y0shm4st3r/ender3-mriscoc-12864-lcd', 'UnsyncLabs/kyumoss', 'UnsyncLabs/dojo-learn'], LAST = ['Y0shm4st3r/dotfiles', 'Y0shm4st3r/cachyos-rog-zephyrus-g16-2024-setup'];
    function rank(r) { var i = FIRST.indexOf(r.f); return i >= 0 ? i - 10 : LAST.indexOf(r.f) >= 0 ? 10 : 0; }
    var USER = 'Y0shm4st3r', EXCLUDE = ['Y0shm4st3r.github.io'], EXTRA = ['UnsyncLabs/dojo-learn', 'UnsyncLabs/kyumoss'], CACHE = 'repos-v3', TTL = 3600e3;
    // colores de lenguaje (los de GitHub) para la barra
    var LC = { Python: '#3572A5', Shell: '#89e051', C: '#555555', 'C++': '#f34b7d', JavaScript: '#f1e05a', TypeScript: '#3178c6', Rust: '#dea584', Java: '#b07219', HTML: '#e34c26', CSS: '#663399', Lua: '#000080', Kotlin: '#A97BFF', Go: '#00ADD8', Dockerfile: '#384d54', Makefile: '#427819', 'Vim Script': '#199f4b', QML: '#44a51c', SCSS: '#c6538c' };
    function gh(u) { return fetch('https://api.github.com/' + u).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
    function count(u) { // número de contribuidores sin bajar la lista entera: per_page=1 y el último número de página del header Link
      return fetch('https://api.github.com/' + u + '?per_page=1&anon=1').then(function (r) {
        if (!r.ok) return null; var l = r.headers.get('Link'), m = l && l.match(/[?&]page=(\d+)>; rel="last"/);
        return m ? +m[1] : r.json().then(function (j) { return j.length; });
      }).catch(function () { return null; });
    }
    function get() {
      try { var c = JSON.parse(localStorage.getItem(CACHE)); if (c && Date.now() - c.t < TTL) return Promise.resolve(c.r); } catch (e) {}
      return Promise.all([gh('users/' + USER + '/repos?per_page=100&sort=pushed')].concat(EXTRA.map(function (x) { return gh('repos/' + x); }))).then(function (res) {
        var own = (res[0] || []).filter(function (r) { return !r.fork && !r.private && !r.archived && EXCLUDE.indexOf(r.name) < 0; });
        var all = own.concat(res.slice(1).filter(function (r) { return r && !r.private; }))
          .map(function (r) { return { n: r.name, f: r.full_name, d: r.description || '', l: r.language || '', s: r.stargazers_count, k: r.forks_count, i: r.open_issues_count, p: r.pushed_at, u: r.html_url }; })
          .sort(function (a, b) { return rank(a) - rank(b) || b.p.localeCompare(a.p); });
        return Promise.all(all.map(function (r) {
          return Promise.all([gh('repos/' + r.f + '/languages'), count('repos/' + r.f + '/contributors')]).then(function (x) { r.g = x[0] || {}; r.c = x[1]; return r; });
        }));
      }).then(function (all) {
        if (all.length) try { localStorage.setItem(CACHE, JSON.stringify({ t: Date.now(), r: all })); } catch (e) {}
        return all;
      });
    }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function langBar(g) {
      var tot = 0, k; for (k in g) tot += g[k]; if (!tot) return '';
      var seg = Object.keys(g).sort(function (a, b) { return g[b] - g[a]; }).map(function (n) {
        return '<i style="flex:' + g[n] + ';background:' + (LC[n] || '#8b949e') + '" title="' + esc(n) + ' ' + (g[n] / tot * 100).toFixed(1) + '%"></i>'; }).join('');
      return '<div class="h-lbar">' + seg + '</div>';
    }
    function langList(g) {
      var tot = 0, k; for (k in g) tot += g[k]; if (!tot) return '';
      return '<div class="h-langs">' + Object.keys(g).sort(function (a, b) { return g[b] - g[a]; }).slice(0, 3).map(function (n) {
        return '<span><i style="background:' + (LC[n] || '#8b949e') + '"></i>' + esc(n) + ' ' + Math.round(g[n] / tot * 100) + '%</span>'; }).join('') + '</div>';
    }
    // "Ver todos": la cinta se detiene y los repos quedan quietos en cuadrícula
    var grid = false;
    document.querySelectorAll('.h-toggle').forEach(function (b) {
      b.addEventListener('click', function () {
        var sec = b.closest('.h-code'); grid = sec.classList.toggle('grid');
        document.querySelectorAll('.h-code').forEach(function (x) { x.classList.toggle('grid', grid); });
        document.querySelectorAll('.h-toggle').forEach(function (y) { y.setAttribute('aria-pressed', String(grid)); y.textContent = grid ? y.dataset.off : y.dataset.on; });
        tracks.forEach(function (tr) { tr.style.transform = ''; });
      });
    });
    // banners propios de GitHub (social preview) que el workflow diario guarda en _data/banners.json
    var BAN = {}; try { BAN = JSON.parse(document.getElementById('banners').textContent) || {}; } catch (e) {}
    get().then(function (list) {
      if (!list || !list.length) return; // se queda el enlace "ver en GitHub"
      tracks.forEach(function (tr) {
        var lang = tr.dataset.lang === 'es' ? 'es-PR' : 'en-US', L = tr.dataset;
        var cards = list.map(function (r) {
          var when = new Date(r.p).toLocaleDateString(lang, { month: 'short', year: 'numeric' });
          var st = '<span title="' + esc(L.stars) + '">★ ' + r.s + '</span><span title="' + esc(L.forks) + '">⑂ ' + r.k + '</span><span title="' + esc(L.issues) + '">◎ ' + r.i + '</span>' +
                   (r.c != null ? '<span title="' + esc(L.contrib) + '">' + r.c + ' ' + esc(r.c === 1 ? L.contrib1 : L.contrib) + '</span>' : '');
          return '<a class="h-repo" href="' + esc(r.u) + '" draggable="false"><img loading="lazy" alt="" draggable="false" src="' + esc(BAN[r.f] || 'https://opengraph.githubassets.com/' + Date.parse(r.p) + '/' + r.f) + '">' +
            (BAN[r.f] ? langBar(r.g) : '') + '<div class="b"><div class="h-owner">' + esc(r.f.split('/')[0]) + '</div><h3>' + esc(r.n) + '</h3><p>' + esc(r.d) + '</p>' + langList(r.g) +
            '<div class="h-meta">' + st + '</div><div class="h-meta"><span>' + esc(L.upd) + ' ' + esc(when) + '</span><span class="go">' + esc(L.open) + ' ↗</span></div></div></a>';
        }).join('');
        var reps = list.length < 6 ? 4 : 2;
        tr.innerHTML = new Array(reps + 1).join(cards);
        // las copias repetidas no deben leerse dos veces con lector de pantalla
        [].slice.call(tr.children, list.length).forEach(function (a) { a.setAttribute('aria-hidden', 'true'); a.tabIndex = -1; });
        drive(tr);
      });
    });

    // Cinta: avanza sola (si no hay "reducir movimiento"), se pausa con el mouse encima y se arrastra.
    function drive(tr) {
      var x = 0, v = 0, speed = RM ? 0 : 40, drag = false, moved = 0, pid = null, sx = 0, lx = 0, lt = 0, hover = false, last = performance.now();
      var box = tr.parentElement; box.style.cursor = 'grab'; box.style.touchAction = 'pan-y';
      function half() { return tr.scrollWidth / 2; }
      function wrap() { var h = half(); if (h > 0) { while (x <= -h) x += h; while (x > 0) x -= h; } }
      function tick(now) {
        var dt = Math.min(.05, (now - last) / 1000); last = now;
        if (!grid && tr.offsetParent) {
          if (!drag) { if (Math.abs(v) > 5) { x += v * dt; v *= Math.pow(.04, dt); } else { v = 0; if (!hover) x -= speed * dt; } }
          wrap(); tr.style.transform = 'translateX(' + x + 'px)';
        }
        requestAnimationFrame(tick);
      }
      box.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hover = true; });
      box.addEventListener('pointerleave', function () { hover = false; });
      box.addEventListener('pointerdown', function (e) {
        if (grid || e.button !== 0) return; drag = true; moved = 0; sx = lx = e.clientX; lt = performance.now(); v = 0;
        pid = e.pointerId;
      });
      box.addEventListener('pointermove', function (e) {
        if (!drag) return; var dx = e.clientX - lx, now = performance.now();
        x += dx; moved += Math.abs(dx); v = dx / Math.max(1, now - lt) * 1000; lx = e.clientX; lt = now;
        // Capturar el puntero solo al empezar a arrastrar: si se captura en pointerdown,
        // Chrome entrega el clic a la cinta y no al enlace, y un clic simple no abre el repo.
        if (moved > 6 && pid !== null && !box.hasPointerCapture(pid)) { box.setPointerCapture(pid); box.style.cursor = 'grabbing'; }
      });
      function end() { if (!drag) return; drag = false; pid = null; box.style.cursor = 'grab'; if (performance.now() - lt > 80) v = 0; }
      box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
      // si se arrastró, no abrir el repo al soltar
      box.addEventListener('click', function (e) { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
      requestAnimationFrame(tick);
    }
  })();

})();
