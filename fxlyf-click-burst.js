/* FXLYF premium click burst (2026-12-02, owner: "premium mouse cursor interaction effect ... luxury boom / energy
   blast on every click"). One fixed, pointer-transparent <canvas> over the page; a burst = (2026-12-02: dots only, no ring / core - owner) formerly a soft core glow, one thin
   expanding ring (~54 px; 2026-12-02 tuned with the owner: 60 too big, 30 too small, 44 then +20 % with more dots) and 20-26 glowing particles plus 10-14 fine inner sparkles that fly out in a circle at varied speeds, slow down with drag (+ a whisper
   of gravity), leave tapered light trails and fade out (about 0.6-0.95 s). Brand lime #C5ED51 with a warm white-hot core.
   Design and performance were reviewed by two agents (filmstrips; 20 clicks/s storms; 400-click heap test: no growth):
   - particles and the core are stamped from pre-rendered glow sprites (drawImage), not built from arcs/gradients;
   - all state lives in pre-allocated typed arrays (no allocation per click -> no GC / leaks), with a hard cap;
   - fewer particles per burst only while many bursts overlap (looks the same, caps GPU work);
   - the rAF loop runs ONLY while something is alive, and the canvas is hidden when idle (no permanent top layer);
   - DPR capped at 2 (1.5 on touch screens), additive blending, no shadowBlur.
   Desktop: on pointerdown (instant). Touch: on a tap (pointerup without movement), never while scrolling.
   Not inside text fields or [data-fx-no-burst]. Reduced motion: a single faint ring only. */
(function () {
  'use strict';
  if (window.__fxClickBurst || !window.requestAnimationFrame) return; window.__fxClickBurst = 1;

  var MAXP = 640, MAXR = 32;                      // particle / ring pools
  var px = new Float32Array(MAXP), py = new Float32Array(MAXP), vx = new Float32Array(MAXP), vy = new Float32Array(MAXP);
  var spin = new Float32Array(MAXP), age = new Float32Array(MAXP), life = new Float32Array(MAXP), size = new Float32Array(MAXP), tone = new Uint8Array(MAXP);
  var pAlive = new Uint8Array(MAXP), pNext = 0, pCount = 0;
  var rx = new Float32Array(MAXR), ry = new Float32Array(MAXR), rAge = new Float32Array(MAXR), rLife = new Float32Array(MAXR), rMax = new Float32Array(MAXR);
  var rAlive = new Uint8Array(MAXR), rNext = 0, rCount = 0;

  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  var canvas = null, ctx = null, W = 0, H = 0, dpr = 1, raf = 0, last = 0;
  var sprA = null, sprB = null, sprC = null;
  var LIME = 'rgb(197,237,81)', TINT = 'rgb(214,245,140)';

  var seed = 1234567;
  function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }

  // a soft glow sprite: white-hot centre -> colour -> transparent
  function sprite(rgb, hot) {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(250,255,225,1)'); gr.addColorStop(hot, 'rgba(' + rgb + ',0.95)');
    gr.addColorStop(hot * 2, 'rgba(' + rgb + ',0.26)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c;
  }
  function ensureCanvas() {
    if (canvas) return true;
    canvas = document.createElement('canvas');
    canvas.className = 'fx-click-burst'; canvas.setAttribute('aria-hidden', 'true');
    var s = canvas.style;
    s.position = 'fixed'; s.left = '0'; s.top = '0'; s.width = '100vw'; s.height = '100vh';
    s.pointerEvents = 'none'; s.zIndex = '2147483000'; s.contain = 'strict'; s.visibility = 'hidden';
    ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
    if (!ctx) { canvas = null; return false; }
    sprA = sprite('197,237,81', 0.16); sprB = sprite('214,245,140', 0.16); sprC = sprite('197,237,81', 0.3);
    document.body.appendChild(canvas);
    resize();
    return true;
  }
  function resize() {
    if (!canvas) return;
    dpr = Math.min(coarse ? 1.5 : 2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  var rzT = 0;
  window.addEventListener('resize', function () { clearTimeout(rzT); rzT = setTimeout(resize, 120); }, { passive: true });

  function burst(x, y) {
    if (!ensureCanvas()) return;
    var r = rNext; rNext = (rNext + 1) % MAXR;
    if (!rAlive[r]) rCount++;
    rAlive[r] = 1; rx[r] = x; ry[r] = y; rAge[r] = 0; rLife[r] = reduce ? 0.5 : 0.7; rMax[r] = reduce ? 26 : (coarse ? 46 : 54);
    if (!reduce) {
      var n = coarse ? 20 : 26, m = coarse ? 10 : 14;
      if (pCount > 300 || rCount > 8) { n = n >> 1; m = m >> 2; } else if (pCount > 170 || rCount > 4) { n = (n * 3) >> 2; m = m >> 1; }   // busy (click storm): fewer new dots each
      var base = rnd() * Math.PI * 2;
      for (var i = 0; i < n; i++) {
        var p = pNext; pNext = (pNext + 1) % MAXP;
        if (!pAlive[p]) pCount++;
        var a = base + (i / n) * Math.PI * 2 + (rnd() - 0.5) * 0.5;
        var sp = (coarse ? 135 : 145) + rnd() * (coarse ? 190 : 215);   // px/s, varied: an organic burst, not a wheel
        pAlive[p] = 1; px[p] = x; py[p] = y; vx[p] = Math.cos(a) * sp; vy[p] = Math.sin(a) * sp; spin[p] = (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 1.1);
        age[p] = 0; life[p] = 0.55 + rnd() * 0.35; size[p] = 0.75 + rnd() * 1.0; tone[p] = rnd() < 0.28 ? 1 : 0;
      }
      // inner layer: fine, slower sparkles that fill the burst (more dots, still delicate)
      for (var j = 0; j < m; j++) {
        var q = pNext; pNext = (pNext + 1) % MAXP;
        if (!pAlive[q]) pCount++;
        var b = rnd() * Math.PI * 2, sq = (coarse ? 55 : 60) + rnd() * (coarse ? 95 : 110);
        pAlive[q] = 1; px[q] = x; py[q] = y; vx[q] = Math.cos(b) * sq; vy[q] = Math.sin(b) * sq; spin[q] = (rnd() < 0.5 ? -1 : 1) * (0.8 + rnd() * 1.4);
        age[q] = 0; life[q] = 0.45 + rnd() * 0.4; size[q] = 0.45 + rnd() * 0.5; tone[q] = rnd() < 0.5 ? 3 : 2;
      }
    }
    if (!raf) { canvas.style.visibility = ''; last = 0; raf = requestAnimationFrame(frame); }
  }

  function frame(now) {
    if (!last) last = now;
    var dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    var drag = Math.exp(-5 * dt), g = 30 * dt;
    // rings + core glows
    ctx.strokeStyle = LIME;
    for (var r = 0; r < MAXR; r++) {
      if (!rAlive[r]) continue;
      rAge[r] += dt; var t = rAge[r] / rLife[r];
      if (t >= 1) { rAlive[r] = 0; rCount--; continue; }
      var e = 1 - Math.pow(1 - t, 4);                       // easeOutQuart
      if (reduce) {                                         // reduced motion: one faint ring is the only cue
        ctx.globalAlpha = 0.3 * (1 - t) * (1 - t); ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.arc(rx[r], ry[r], 4 + rMax[r] * e, 0, 6.2832); ctx.stroke();
      }
      if (false) {                            // soft core glow (first ~0.2 s)
        var c = t / 0.3, cr = 4 + 9 * Math.sin(c * 1.5708);
        ctx.globalAlpha = 0.6 * (1 - c) * (1 - c);
        ctx.drawImage(sprC, rx[r] - cr, ry[r] - cr, cr * 2, cr * 2);
      }
    }
    // particles: tapered light trail + glow sprite (halo and white-hot head in one stamp)
    ctx.lineCap = 'round';
    for (var p = 0; p < MAXP; p++) {
      if (!pAlive[p]) continue;
      age[p] += dt; var k = age[p] / life[p];
      if (k >= 1) { pAlive[p] = 0; pCount--; continue; }
      var w = spin[p] * dt, cw = Math.cos(w), sw = Math.sin(w), ox = vx[p];
      vx[p] = (ox * cw - vy[p] * sw) * drag; vy[p] = (ox * sw + vy[p] * cw) * drag + g;
      px[p] += vx[p] * dt; py[p] += vy[p] * dt;
      var fade = Math.pow(1 - k, 1.35) * Math.min(1, k * 14), s = size[p] * (1 - 0.35 * k);
      if (tone[p] < 2) { ctx.globalAlpha = 0.34 * fade; ctx.strokeStyle = tone[p] ? TINT : LIME; ctx.lineWidth = s * 0.8;
        ctx.beginPath(); ctx.moveTo(px[p] - vx[p] * 0.05, py[p] - vy[p] * 0.05); ctx.lineTo(px[p], py[p]); ctx.stroke(); }
      var d = s * 6;
      ctx.globalAlpha = 0.9 * fade;
      ctx.drawImage((tone[p] & 1) ? sprB : sprA, px[p] - d * 0.5, py[p] - d * 0.5, d, d);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (pCount > 0 || rCount > 0) raf = requestAnimationFrame(frame);
    else { raf = 0; ctx.clearRect(0, 0, W, H); canvas.style.visibility = 'hidden'; }
  }

  function skip(t) {
    for (var n = t; n && n.nodeType === 1; n = n.parentElement) {
      var tag = n.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || n.isContentEditable) return true;
      if (n.hasAttribute && n.hasAttribute('data-fx-no-burst')) return true;
    }
    return false;
  }
  // desktop / pen: instant on press. Touch: only a real tap (no scroll / swipe).
  var tx = 0, ty = 0, tt = 0, tid = -1;
  window.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'touch') { tid = e.pointerId; tx = e.clientX; ty = e.clientY; tt = e.timeStamp; return; }
    if (e.button !== 0 || skip(e.target)) return;
    burst(e.clientX, e.clientY);
  }, { passive: true, capture: true });
  window.addEventListener('pointerup', function (e) {
    if (e.pointerType !== 'touch' || e.pointerId !== tid) return;
    tid = -1;
    if (e.timeStamp - tt > 600 || Math.abs(e.clientX - tx) > 10 || Math.abs(e.clientY - ty) > 10 || skip(e.target)) return;
    burst(e.clientX, e.clientY);
  }, { passive: true, capture: true });
  window.addEventListener('pointercancel', function (e) { if (e.pointerId === tid) tid = -1; }, { passive: true, capture: true });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0; pAlive.fill(0); rAlive.fill(0); pCount = rCount = 0; if (ctx) { ctx.clearRect(0, 0, W, H); canvas.style.visibility = 'hidden'; } }
  });
})();
