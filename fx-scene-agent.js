/* Runs INSIDE /fx-scene/ (the original local F logo scene) when it is shown in the FXLYF
   home hero. The home page talks to it with postMessage:
     {fx:'pause'} / {fx:'resume'}      stop / restart all drawing (hero off screen)
     {fx:'scroll', on:true|false}      hold the last frame while the page scrolls (the GPU goes to the
                                       scroll), back to 60 fps when it stops
     {fx:'rate', fps:30|60}            frame-rate cap (2026-11-28): the page asks for 30 fps while it scrolls
                                       or misses frames, 60 when it is smooth again (see fxlyf-old-f-logo.js)
     {fx:'pointer', type, x, y, ...}   mouse / touch position, so the F reacts like before
   Loaded as the first script of the page, before the scene starts. */
(function () {
  'use strict';
  if (window.self === window.top) return;               // opened directly: change nothing
  // Messages are accepted only from the page that embeds this scene: a local preview address, this
  // scene's own origin (scene served by the site itself), or the embedding page's origin (scene on its
  // own subdomain; taken from the referrer, which is the parent page).
  var LOCAL = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/, parentOrigin = '';
  try { parentOrigin = document.referrer ? new URL(document.referrer).origin : ''; } catch (e) {}
  var OK = { test: function (o) { return LOCAL.test(o) || o === location.origin || (!!parentOrigin && o === parentOrigin); } };
  // never play the old site's sounds inside the hero
  try {
    var mp = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { this.muted = true; this.volume = 0; return mp.apply(this, arguments); };
    ['AudioContext', 'webkitAudioContext'].forEach(function (k) {
      var A = window[k]; if (!A) return;
      var W = function () { var c = new (Function.prototype.bind.apply(A, [null].concat([].slice.call(arguments))))();
        try { c.suspend(); c.resume = function () { return Promise.resolve(); }; } catch (e) {} return c; };
      W.prototype = A.prototype; window[k] = W;
    });
  } catch (e) {}
  // the old site's code sets a "sanity-preview" cookie, which is a third-party cookie inside the
  // hero: don't store it (nothing in the F logo needs it)
  try {
    var cd = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie');
    Object.defineProperty(document, 'cookie', { configurable: true,
      get: function () { return cd.get.call(document); },
      set: function (v) { if (!/^\s*sanity-preview/i.test(String(v))) cd.set.call(document, v); } });
  } catch (e) {}
  var origRAF = window.requestAnimationFrame.bind(window);
  var paused = false, queue = [], scrolling = false, lastT = -1, lastAllowed = -1, allowed = true, minGap = 15.5;

  window.requestAnimationFrame = function (cb) {
    if (paused || scrolling) { queue.push(cb); return 0; }
    return origRAF(function tick(t) {
      if (paused || scrolling) { queue.push(cb); return; }
      if (t !== lastT) {                                 // one decision per display frame (max 60 fps)
        lastT = t;
        allowed = (t - lastAllowed) >= minGap;
        if (allowed) { lastAllowed = t; drawn++; holdAtF(); checkFormed(t); }
      }
      if (allowed) cb(t); else origRAF(tick);
    });
  };

  // Tell the page the F is ready only once it has actually formed. When the scene finishes compiling it is still at
  // the start of its particle sequence; it then jumps to the F ("outro" snap point) and the particles travel into the
  // F shape. Shown before that, the F looks melted/broken (seen on busy computers, where that moment lasts longer).
  // So: wait until the scene sits at the F position and has drawn FORM_FRAMES frames over at least FORM_MS there.
  // Do not also wait for introAnimationComplete: holdAtF already pins the scene to the final snap point, and that
  // separate flag can arrive several seconds late on a cold GPU even though the complete F is already being drawn.
  // Since the scene is now held at the F position from its very first frame (holdAtF), the particles are already
  // in the F while it compiles hidden, so only a few frames are needed (owner: show the F faster).
  // (frames, not only time: on a slow computer the particles need the same number of drawn frames). Fallback: show it
  // anyway FALLBACK_MS after compiling, so the F can never stay hidden.
  // Measured: the particles gather into the F over ~1-1.5 s at the F position (longer on a slow PC, hence frames
  // too); 4 frames was not enough once the browser's graphics caches are warm (the F showed half-formed).
  var FORM_FRAMES = 36, FORM_MS = 1200, FALLBACK_MS = 7000;
  // Hold the (hidden) scene at the F ('outro' snap point) from its first frame, instead of at the start of its
  // particle sequence: it builds and warms up there, so there is no travel into the F to wait for.
  function holdAtF() {
    var h = window.homeView; if (!h || h.introAnimationComplete || !h.scroll || !h.getSnapPoint) return;
    var sp = h.getSnapPoint('outro'); if (!sp) return;
    h.scroll.currentY = h.scroll.targetY = sp.value;
  }
  var drawn = 0, compiled = false, readySent = false, atFrame = -1, atTime = 0;
  function sendReady() {
    if (readySent) return;
    readySent = true;
    try { window.parent.postMessage({ fx: 'ready' }, '*'); } catch (e) {}
  }
  function checkFormed(t) {
    if (!compiled || readySent) return;
    var h = window.homeView, sp = h && h.getSnapPoint && h.getSnapPoint('outro');
    var at = !!(h && sp && h.scroll && Math.abs(h.scroll.currentY - sp.value) < 0.01);
    if (!at) { atFrame = -1; return; }
    if (atFrame < 0) { atFrame = drawn; atTime = t; return; }
    if (drawn - atFrame >= FORM_FRAMES && t - atTime >= FORM_MS) sendReady();
  }
  window.addEventListener('fx-scene-compiled', function () {
    if (window.self === window.top) return;
    compiled = true;
    setTimeout(sendReady, FALLBACK_MS);
  });
  function flush() { var q = queue; queue = []; for (var i = 0; i < q.length; i++) window.requestAnimationFrame(q[i]); }
  function setPaused(p) {
    if (p === paused) return;
    paused = p;
    if (!p && !scrolling) flush();
  }

  var target = null;
  function sceneTarget() {
    if (target && target.isConnected) return target;
    target = document.querySelector('#gl-canvas canvas') || document.querySelector('canvas') || document.body;
    return target;
  }
  function send(type, m) {
    var t = sceneTarget(); if (!t) return;
    var init = { bubbles: true, cancelable: true, composed: true, view: window, clientX: m.x, clientY: m.y,
      screenX: m.x, screenY: m.y, buttons: 0, button: 0, pointerId: m.touch ? 2 : 1,
      pointerType: m.touch ? 'touch' : 'mouse', isPrimary: true };
    try {
      var C = type.indexOf('pointer') === 0 ? (window.PointerEvent || window.MouseEvent) : window.MouseEvent;
      t.dispatchEvent(new C(type, init));
    } catch (e) {}
  }

  window.addEventListener('message', function (e) {
    if (e.source !== window.parent || !OK.test(e.origin)) return;
    var m = e.data; if (!m || typeof m !== 'object') return;
    if (m.fx === 'pause') setPaused(true);
    else if (m.fx === 'resume') setPaused(false);
    else if (m.fx === 'scroll') { scrolling = !!m.on; if (!scrolling && !paused) flush(); }
    else if (m.fx === 'rate') minGap = m.fps >= 60 ? 15.5 : 1000 / Math.max(10, m.fps) - 1.5;
    else if (m.fx === 'pointer' && !paused) {
      if (m.type === 'enter') { send('pointerover', m); send('mouseover', m); }
      else if (m.type === 'leave') { send('pointerout', m); send('pointerleave', m); send('mouseout', m); send('mouseleave', m); }
      else { send('pointermove', m); send('mousemove', m); }
    }
  });
})();
