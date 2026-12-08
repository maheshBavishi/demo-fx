/* FXLYF home hero — the ORIGINAL local F logo (the one from the old ?logo=1 page).

   1. As soon as the page starts, the live 3D scene (/fx-scene/) is loaded into the hero layer
      [data-fx-flayer] (see fxlyf-f-logo.css). For the hero, the scene is trimmed to download
      and build ONLY the F logo, so it is ready in about 3 seconds instead of 10.
   2. It is loaded from the other local address (127.0.0.1 <-> localhost), so the browser runs
      the 3D engine in its own process and the FXLYF page never waits for it.
   3. When the scene reports it is ready, the live F fades in.
   The live scene is paused while the hero is off screen, holds its frame while the page scrolls, and
   receives mouse / touch movement so the F reacts like before.
   Adaptive frame rate (2026-11-28, owner: "make the website smoother"): the F and the hero's candle chart share
   the graphics card; with both at 60 fps the GPU was ~90 % busy and scrolling dropped frames. The F (a slowly
   moving particle shape) now draws at 30 fps while the page scrolls and for 1.5 s after, and whenever the page
   misses frames (3 frames over 24 ms within a second); it goes back to 60 fps after 3 s of smooth frames.
   Fast computers that never miss frames keep 60 fps except right after scrolling. */
(function () {
  'use strict';
  if (window.__fxOldFLogo || window.self !== window.top) return;
  window.__fxOldFLogo = true;

  // Where the 3D scene is loaded from.
  // - Local preview (localhost / 127.0.0.1): the OTHER local address, so the browser runs the
  //   engine in its own process and the page never waits for it.
  // - Any other domain: <meta name="fx-scene-origin" content="https://scene.example.com"> when the
  //   page sets one (a separate subdomain keeps that separate process), otherwise this site itself.
  //   (Before 21 Nov 2026 this always pointed at "localhost", which fails on a real domain.)
  var hn = location.hostname, isLocalHost = hn === 'localhost' || hn === '127.0.0.1';
  var originMeta = document.querySelector('meta[name="fx-scene-origin"]');
  var SCENE_ORIGIN = originMeta && /^https?:\/\/[^/]+$/.test((originMeta.content || '').replace(/\/+$/, ''))
    ? originMeta.content.replace(/\/+$/, '')
    : isLocalHost
      ? location.protocol + '//' + (hn === 'localhost' ? '127.0.0.1' : 'localhost') + (location.port ? ':' + location.port : '')
      : location.origin;
  var SCENE = SCENE_ORIGIN + '/fx-scene/';
  var SETTLE_MS = 0;               // fade the live F in as soon as the engine reports it is ready
  var current = null, pageLoaded = document.readyState === 'complete';

  function Live(layer) {
    var self = this;
    this.layer = layer;
    var hero = layer.parentElement;
    var stage = layer.querySelector('.fx-fstage');
    var frame = null, ready = false, visible = true, paused = false;
    var pending = null, inside = false, scrolling = false, scrollT = 0, swapT = 0;
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    // put the F exactly in the middle of the hero's F slot (measure untransformed offsets when possible so entrance scale never causes a 1.2s jump)
    function layout() {
      var r = hero.getBoundingClientRect(); if (!r.width || !r.height) return;
      var slot = hero.querySelector('[class*="animationWrapper"]');
      var s = slot && slot.getBoundingClientRect();
      if (!s || s.width < 60 || s.height < 60) return;
      var twoCol = s.left - r.left > r.width * 0.35;
      var w = slot.offsetWidth || s.width, h = slot.offsetHeight || s.height;
      var cx = (s.left + s.right) / 2 - r.left;
      var cy = (s.top + s.bottom) / 2 - r.top;
      var fh = twoCol ? Math.min(r.height * 0.46, r.width * 0.30) : Math.min(225, w * 0.56, h * 0.80);
      layer.style.setProperty('--cx', cx + 'px');
      layer.style.setProperty('--cy', cy + 'px');
      layer.style.setProperty('--fh', fh + 'px');
    }
    function post(m) { if (frame && frame.contentWindow) frame.contentWindow.postMessage(m, SCENE_ORIGIN); }
    // ---- adaptive frame rate for the F (see the file comment) ----
    var rate = 60, calmUntil = 0, slowAt = [], lastSlow = -1e9, govRaf = 0, govLast = 0, govN = 0, govT = 0;
    function setRate(fps) { if (fps !== rate) { rate = fps; post({ fx: 'rate', fps: fps }); } }
    function govern(t) {
      govRaf = 0;
      if (self.dead || paused || !ready || reduced.matches || document.hidden) { govLast = 0; return; }
      if (govLast && t - govLast > 24 && t - govLast < 150) { slowAt.push(t); lastSlow = t; } // one-off GPU stalls ignored
      govLast = t;
      while (slowAt.length && t - slowAt[0] > 1000) slowAt.shift();
      var now = performance.now();
      if (slowAt.length >= 3 || now < calmUntil) { setRate(30); if (slowAt.length >= 3) lastSlow = t; }
      else if (t - lastSlow > 4000) setRate(60);
      if (++govN < 12) govRaf = requestAnimationFrame(govern);
      else { govN = 0; govLast = 0; govT = setTimeout(function () { govT = 0; if (!self.dead && !paused && ready) govRaf = requestAnimationFrame(govern); }, 800); }
    }
    function startGovernor() { if (!govRaf && !govT && !self.dead) { govLast = 0; govN = 0; govRaf = requestAnimationFrame(govern); } }
    function setPaused(p) {
      if (p === paused) return;
      paused = p;
      // Finish the one-time graphics warm-up even if the visitor scrolls away before readiness.
      // Pausing initialization moved expensive compilation into the return-to-hero frame.
      if (ready) post({ fx: (p || reduced.matches) ? 'pause' : 'resume' });
      if (!p) startGovernor();
      layer.classList.toggle('is-paused', p && ready);
    }
    function revealLive() {
      layout();
      if (frame) void frame.offsetWidth;
      layer.classList.add('is-live');
      try { window.dispatchEvent(new CustomEvent('fx:flive', { detail: { layer: layer, stage: stage } })); } catch (ex) {}
      startGovernor();
    }
    function onMessage(e) {
      if (!frame || e.source !== frame.contentWindow || e.origin !== SCENE_ORIGIN) return;
      if (e.data && e.data.fx === 'ready' && !ready) {
        ready = true;
        if (paused || reduced.matches) post({ fx: 'pause' });
        if (SETTLE_MS > 0) swapT = setTimeout(revealLive, SETTLE_MS);
        else revealLive();
      }
    }
    function flush() {
      var e = pending; pending = null;
      if (!e || paused || !frame) return;
      var r = frame.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (x >= 0 && y >= 0 && x <= r.width && y <= r.height) {
        if (!inside) post({ fx: 'pointer', type: 'enter', x: x, y: y, touch: !!e.touch });
        post({ fx: 'pointer', type: 'move', x: x, y: y, touch: !!e.touch });
        inside = true;
      } else if (inside) { inside = false; post({ fx: 'pointer', type: 'leave', x: x, y: y, touch: !!e.touch }); }
    }
    function onMove(e) { if (paused || !frame) return; if (!pending) requestAnimationFrame(flush); pending = e; }
    function onTouch(e) { var t = e.touches && e.touches[0]; if (t) onMove({ clientX: t.clientX, clientY: t.clientY, touch: true }); }
    function onScroll() {
      if (!scrolling) { scrolling = true; }   // 2026-11-30 owner: "while scrolling down the animations stop" - nothing is paused while the page scrolls any more
      calmUntil = performance.now() + 1700;   // 30 fps for the scroll and 1.5 s after it (180 ms hold + 1.5 s)
      clearTimeout(scrollT);
      scrollT = setTimeout(function () { scrolling = false; }, 180);
    }
    var resizeT = 0;
    // 2026-11-30 glitch fix: lay the F out in the very next frame of a resize (it kept its old place for ~2 frames, over the
    // stats and buttons), then once more after the resize settles
    var resizeRaf = 0;
    function onResize() { if (!resizeRaf) resizeRaf = requestAnimationFrame(function () { resizeRaf = 0; layout(); }); clearTimeout(resizeT); resizeT = setTimeout(layout, 100); }

    // Load the live scene at a calm moment: the hero is on screen, the page is not being scrolled
    // (the engine's one-time graphics set-up would otherwise compete with scrolling for the GPU),
    // and the browser is idle. If the visitor scrolls away first, it waits until they come back.
    var lastScroll = 0, startTimer = 0;
    window.addEventListener('scroll', function () { lastScroll = Date.now(); }, { passive: true });
    this.start = function () {
      if (frame || self.dead || startTimer) return;
      var calm = visible && !document.hidden;   // 2026-11-30: no longer waits for scrolling to stop
      if (!calm) { startTimer = setTimeout(function () { startTimer = 0; self.start(); }, 250); return; }
      var go = function () { startTimer = 0; if (!frame && !self.dead) createFrame(); };
      startTimer = 1;
      go();   // start the F right away (it loads in its own process); was an idle wait of up to 600 ms
    };
    function createFrame() {
      // 2026-11-30 (owner: "the F is still coming late"): adopt the frame the small script in the page <head> started
      // before React took over the hero; moveBefore() moves it into the F stage without reloading it
      var E = window.__fxEarlyF;
      if (E && E.frame && E.origin === SCENE_ORIGIN && stage.moveBefore) {
        var ef = E.frame; E.frame = null;
        try { stage.moveBefore(ef, null); frame = ef; } catch (e) { frame = null; }
        if (E.holder.parentNode) E.holder.parentNode.removeChild(E.holder);
        if (frame) {
          frame.removeAttribute('style');
          if (E.ready) onMessage({ source: frame.contentWindow, origin: SCENE_ORIGIN, data: { fx: 'ready' } });
          return;
        }
      }
      frame = document.createElement('iframe');
      frame.title = 'FXLYF logo';
      frame.setAttribute('aria-hidden', 'true');
      frame.setAttribute('tabindex', '-1');
      frame.src = SCENE;
      stage.appendChild(frame);
    }

    var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting; setPaused(!visible);
    }, { rootMargin: '400px 0px' }) : null;   // 2026-11-30 glitch fix (was 80px): resume well before the hero scrolls back in, so the F has a frame drawn when it appears
    if (io) io.observe(hero);
    var ro = 'ResizeObserver' in window ? new ResizeObserver(onResize) : null;
    var slotEl = hero.querySelector('[class*="animationWrapper"]');
    if (ro) { ro.observe(hero); if (slotEl) ro.observe(slotEl); } else window.addEventListener('resize', onResize);
    function onReducedMotion() {
      if (ready) post({ fx: (paused || reduced.matches) ? 'pause' : 'resume' });
      if (!reduced.matches && !paused) startGovernor();
    }
    function onPageVisibility() {
      setPaused(!visible || document.hidden);
      post({ fx: (document.hidden || (ready && (paused || reduced.matches))) ? 'pause' : 'resume' });
    }
    document.addEventListener('visibilitychange', onPageVisibility);
    reduced.addEventListener('change', onReducedMotion);
    window.addEventListener('message', onMessage);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('touchmove', onTouch, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    var onSlotEnd = function () { layout(); };
    if (slotEl) slotEl.addEventListener('transitionend', onSlotEnd);

    this.destroy = function () {
      self.dead = true; clearTimeout(swapT); clearTimeout(startTimer); clearTimeout(resizeT); clearTimeout(scrollT); cancelAnimationFrame(govRaf); clearTimeout(govT); cancelAnimationFrame(resizeRaf);
      if (io) io.disconnect(); if (ro) ro.disconnect(); else window.removeEventListener('resize', onResize);
      if (slotEl) slotEl.removeEventListener('transitionend', onSlotEnd);
      window.removeEventListener('message', onMessage);
      reduced.removeEventListener('change', onReducedMotion);
      document.removeEventListener('visibilitychange', onPageVisibility);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('touchmove', onTouch);
      window.removeEventListener('scroll', onScroll);
      layer.classList.remove('is-live', 'is-paused');
      if (frame) { try { frame.src = 'about:blank'; } catch (e) {} if (frame.parentNode) frame.parentNode.removeChild(frame); }
    };

    layout();
    requestAnimationFrame(layout);
  }

  // React must finish taking over (hydrating) the hero before anything is added or changed in it
  function hydrated(el) { for (var k in el) if (k.indexOf('__reactFiber') === 0 || k.indexOf('__reactProps') === 0) return true; return false; }
  var bootT0 = Date.now(), checkMo = null, stopMoT = 0;
  function check() {
    var layer = document.querySelector('[data-fx-flayer]');
    if (layer && !hydrated(layer) && Date.now() - bootT0 < 8000) return false;
    if (current && (!layer || current.layer !== layer || !layer.isConnected)) { current.destroy(); current = null; }
    if (layer && !current) { current = new Live(layer); }
    if (current) { current.start(); return true; }
    return false;
  }
  function watchForLayer() {
    if (check() || checkMo || typeof MutationObserver !== 'function' || !document.body) return;
    var queued = false;
    checkMo = new MutationObserver(function () {
      if (queued) return; queued = true;
      queueMicrotask(function () { queued = false; if (check() && checkMo) { checkMo.disconnect(); checkMo = null; clearTimeout(stopMoT); } });
    });
    checkMo.observe(document.body, { childList: true, subtree: true });
    clearTimeout(stopMoT);
    stopMoT = setTimeout(function () { if (checkMo) { checkMo.disconnect(); checkMo = null; } }, 4000);
  }
  var fast = setInterval(function () { if (check() || Date.now() - bootT0 > 8000) clearInterval(fast); }, 50);
  function soon() { setTimeout(watchForLayer, 0); setTimeout(check, 120); setTimeout(check, 400); }
  ['pushState', 'replaceState'].forEach(function (k) {
    var orig = history[k];
    history[k] = function () { var r = orig.apply(this, arguments); soon(); return r; };
  });
  window.addEventListener('popstate', soon);
  window.addEventListener('fx:nav', soon);
  // Back/forward cache: a running 3D frame keeps the page from being kept for an instant "back".
  window.addEventListener('pagehide', function () { if (current) { current.destroy(); current = null; } if (checkMo) { checkMo.disconnect(); checkMo = null; } });
  window.addEventListener('pageshow', function (e) { if (e.persisted) soon(); });
  if (!pageLoaded) window.addEventListener('load', function () { pageLoaded = true; watchForLayer(); }, { once: true });
})();
