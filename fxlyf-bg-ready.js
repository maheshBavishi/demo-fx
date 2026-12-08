(function () {
  'use strict';
  if (window.__fxBg) return;
  var W = window, D = document, H = D.documentElement, STALL = 30000;
  function norm(p) { p = (p || '/').replace(/\/index\.html$/, '/').replace(/\.html$/, ''); return p.length > 1 ? p.replace(/\/+$/, '') : '/'; }
  var HOLD_ROUTES = { '/terms': 1, '/client-agreement': 1, '/privacy': 1, '/privacy-policy': 1, '/kyc': 1, '/kyc-policy': 1, '/risk-disclosure': 1, '/restricted': 1, '/restricted-countries': 1, '/introducing-broker': 1 };
  function markPage() {
    var p = norm(location.pathname);
    if (H.getAttribute('data-fx-route') !== p) H.setAttribute('data-fx-route', p);
    if (HOLD_ROUTES[p]) { if (H.getAttribute('data-fx-hold-page') !== p) H.setAttribute('data-fx-hold-page', p); }
    else if (H.hasAttribute('data-fx-hold-page')) H.removeAttribute('data-fx-hold-page');
  }
  markPage();
  try {
    var navEnt = W.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (navEnt && navEnt.type === 'reload' && W.sessionStorage && sessionStorage.getItem('fxTop:' + norm(location.pathname)) !== '0') {
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      W.scrollTo(0, 0);
    }
  } catch (e) {}
  var M = 'marketHeroBanner-module-scss-module__3M-mGG__marketHeroSection';
  var ROUTES = {
    '/': { cls: 'herobanner-module-scss-module__Xvyr4a__herobanner' },
    '/metals': { cls: M, css: '/fx-bg/metals/metals-hero.css', img: '/assets/images/metals-img.png', pic: '/assets/images/metals-img.png' },
    '/stock': { cls: M, css: '/fx-bg/stock/stock-hero.css', img: '/assets/images/stock_3d_transparent.png', critical: true },
    '/commodities': { cls: M, css: '/fx-bg/commodities/commodities-hero.css', img: '/assets/images/commodities-img.png', pic: '/assets/images/commodities-img.png' },
    '/indices': { cls: M, css: '/fx-bg/indices/indices-hero.css?v=pc4', img: '/assets/images/indices_3d_transparent.png', pic: ['globe', 'card-1', 'card-2', 'card-3'].map(function (n) { return '/fx-bg/indices/indices-' + n + '.webp'; }).concat('/fx-bg/indices/indices-arrow-mask.png') },
    '/forex': { cls: 'forexBanner-module-scss-module__IBHMtW__forexsection', css: '/fx-bg/forex/forex-hero.css', pic: '/assets/images/forex_3d_transparent.png' },
    '/company': { cls: 'companyHero-module-scss-module__I514Ca__companyHero', css: '/fx-bg/company/company-hero.css', pic: '/assets/images/company/hero-phoenix-3d-transparent.png' },
    '/crypto': { cls: M, css: '/fx-bg/crypto/crypto-hero.css', img: '/assets/images/crypto_3d_transparent.png', pic: '/assets/images/crypto_3d_transparent.png' },
    '/contact': { cls: 'contactHero-module-scss-module__kCjsEG__contactHero', css: '/fx-bg/contact/contact-hero.css?v=glass7-smooth' },
    '/account-type': { cls: 'accountTypeBanner-module-scss-module__C_a4yW__accountTypeBanner', css: '/fx-bg/account/account-hero.css', pic: '/assets/images/execution-coin.png' },
    '/introducing-broker': { cls: 'introducingHero-module-scss-module__DQ8N8G__introducingHero', css: ['/fx-bg/partner/partner-hero.css', '/fx-bg/partner-bg/partner-bg.css'] },
    '/blog': { cls: 'blogHero-module-scss-module__TTXdiG__blogBanner', css: ['/fx-bg/blog/blog-hero.css', '/fx-bg/blog/blog-motion.css'], pic: '/assets/images/blog-f-emblem-cut2.png' }
  };
  var GL_PAGES = /^\/(blog\/[^/]+)$/;
  var GL_BLOCKS = ['herobanner', 'marketHeroSection', 'accountTypeBanner', 'contactHero', 'introducingHero', 'blogBanner', 'detailsHero'];
  var GLR = {};
  var SCENES = {
    '/metals': ['metals/metals-hero.js','metals/metals-canvas.js','metals/metals-geometry.js'],
    '/stock': ['stock/stock-hero.js','stock/stock-art-data.js'],
    '/indices': ['indices/indices-hero.js','indices/indices-scene.js'],
    '/forex': ['forex/forex-hero.js','forex/forex-canvas.js','forex/forex-art-data.js'],
    '/company': ['company/company-hero.js','company/company-canvas.js'],
    '/contact': ['contact/contact-hero.js'],
    '/account-type': ['account/account-hero.js','account/account-canvas.js'],
    '/commodities': ['commodities/commodities-hero.js'],
    '/crypto': ['crypto/crypto-hero.js','crypto/crypto-canvas.js'],
    '/introducing-broker': ['partner-bg/partner-bg.js','partner-bg/partner-canvas.js','partner-bg/partner-geometry.js','partner-bg/partner-ribbons.js','partner-bg/glow-kit.js'],
    '/blog': ['blog/blog-hero.js','blog/blog-motion.js']
  };
  var scenePromises = {}, cssPromises = {};
  function ensureCss(r, preloadOnly) {
    if (!r || !r.css) return Promise.resolve(true);
    var urls = [].concat(r.css);
    return Promise.all(urls.map(function (href) {
      var existing = D.querySelector('link[rel="stylesheet"][href="' + href + '"]');
      if (existing) {
        if (existing.sheet) return (cssPromises[href] = Promise.resolve(true));
        if (preloadOnly) return Promise.resolve(false);
        return (cssPromises[href] || (cssPromises[href] = new Promise(function (res) {
          var t = setTimeout(function () { res(true); }, STALL);
          function ok() { clearTimeout(t); res(true); }
          existing.addEventListener('load', ok, { once: true });
          existing.addEventListener('error', function () { clearTimeout(t); res(false); }, { once: true });
        })));
      }
      if (preloadOnly) {
        if (!D.querySelector('link[rel="preload"][as="style"][href="' + href + '"]')) {
          var pl = D.createElement('link'); pl.rel = 'preload'; pl.as = 'style'; pl.href = href;
          D.head.appendChild(pl);
        }
        return Promise.resolve(false);
      }
      if (cssPromises[href]) return cssPromises[href];
      return (cssPromises[href] = new Promise(function (res) {
        var l = D.createElement('link'); l.rel = 'stylesheet'; l.href = href;
        var t = setTimeout(function () { res(true); }, STALL), poll = 0;
        function done(v) { clearTimeout(t); clearInterval(poll); res(v); }
        l.onload = function () { done(true); };
        l.onerror = function () { clearTimeout(t); clearInterval(poll); delete cssPromises[href]; res(false); };
        D.head.appendChild(l);
        if (l.sheet) done(true);
        else poll = setInterval(function () { if (l.sheet) done(true); }, 16);
      }));
    })).then(function (a) { return a.every(Boolean); });
  }
  function primeScene(path, preloadOnly) {
    var p = norm(path), files = SCENES[p] ? SCENES[p].slice() : [], r = routeOf(p);
    if (r && r.gl) files.push('fx-bg.js');
    if (!files.length) return Promise.resolve(true);
    files.forEach(function (f) { var u = '/fx-bg/' + f; if (!D.querySelector('link[rel="modulepreload"][href="'+u+'"]')) { var l=D.createElement('link');l.rel='modulepreload';l.href=u;D.head.appendChild(l); } });
    if (preloadOnly) return Promise.resolve(true);
    if (scenePromises[p]) return scenePromises[p];
    var first = files.map(function (f) {
      var url = '/fx-bg/' + f;
      if (f !== 'fx-bg.js' && f !== files[0]) return Promise.resolve(true);
      if (D.querySelector('script[src="' + url + '"],script[src^="' + url + '?"]')) return Promise.resolve(true);
      return new Promise(function (resolve) {
        var s = D.createElement('script'), timer = setTimeout(function () { resolve(false); }, STALL);
        s.type = 'module'; s.src = url;
        s.onload = function () { clearTimeout(timer); resolve(true); };
        s.onerror = function () { clearTimeout(timer); delete scenePromises[p]; resolve(false); };
        D.head.appendChild(s);
      });
    });
    scenePromises[p] = Promise.all(first).then(function (a) { return a.every(Boolean); });
    return scenePromises[p];
  }
  function routeOf(path) {
    var p = norm(path), r = ROUTES[p] || null;
    if (GL_PAGES.test(p)) { if (!r) r = GLR[p] || (GLR[p] = {}); r.gl = true; r.critical = true; }
    if (!r && EXTRA[p]) r = GLR[p] || (GLR[p] = {});
    if (r) r.path = p;
    return r;
  }

  var seen = {}, waiters = [];
  try { performance.setResourceTimingBufferSize(1500); } catch (e) {}
  function note(list) {
    var hit = false;
    for (var i = 0; i < list.length; i++) { var n = list[i].name; if (n.indexOf('/fx-bg/') > -1) { seen[n] = list[i].startTime || 0; hit = true; } }
    if (hit) { var w = waiters.slice(); for (var j = 0; j < w.length; j++) w[j](); }
  }
  try { new PerformanceObserver(function (l) { note(l.getEntries()); }).observe({ type: 'resource', buffered: true }); }
  catch (e) { try { note(performance.getEntriesByType('resource')); } catch (e2) {} }

  function groups(el) {
    var bg = '';
    try { bg = getComputedStyle(el, '::before').backgroundImage || ''; } catch (e) {}
    if (!bg || bg === 'none') return [];
    var parts = [], depth = 0, cur = '';
    for (var i = 0; i < bg.length; i++) {
      var c = bg.charAt(i);
      if (c === '(') depth++; else if (c === ')') depth--;
      if (c === ',' && depth === 0) { parts.push(cur); cur = ''; } else cur += c;
    }
    parts.push(cur);
    var out = [];
    for (var k = 0; k < parts.length; k++) {
      var u = [], re = /url\("?([^")]+)"?\)([^,]*)/g, m;
      while ((m = re.exec(parts[k]))) {
        var x = /([\d.]+)(dppx|x)\b/.exec(m[2]), t = /type\("([^"]+)"\)/.exec(m[2]);
        u.push({ u: new URL(m[1], location.href).href, x: x ? +x[1] : 1, t: t ? t[1] : '' });
      }
      if (u.length) out.push(u);
    }
    return out;
  }
  var TYPES = { 'image/avif': true, 'image/webp': true, 'image/png': true, 'image/jpeg': true };
  function pick(g, since) {
    if (g.length === 1) return g[0].u;
    var best = null, t = -1, i;
    for (i = 0; i < g.length; i++) { var s = seen[g[i].u]; if (s != null && s >= since && s > t && (!g[i].t || TYPES[g[i].t] !== false)) { t = s; best = g[i].u; } }
    if (best) return best;
    var ok = g.filter(function (c) { return !c.t || TYPES[c.t]; }).map(function (c, k) { c.k = k; return c; })
      .sort(function (a, b) { return a.x - b.x || a.k - b.k; });
    if (!ok.length) return null;
    var dpr = W.devicePixelRatio || 1;
    for (i = 0; i < ok.length; i++) if (ok[i].x >= dpr - 0.001) return ok[i].u;
    var top = ok[ok.length - 1].x;   // none dense enough: the densest, first of those in the stylesheet's order
    for (i = 0; i < ok.length; i++) if (ok[i].x === top) return ok[i].u;
    return null;
  }
  var vpW = 0, vpDpr = 1, vpPhone = false, vpNarrow = false, vpTablet = false, vpLoDpr = false, vpReady = false;
  function readVp() {
    if (vpReady) return;
    if (D.readyState === 'loading' && !D.querySelector('meta[name="viewport"]')) return;
    vpReady = true;
    vpW = W.innerWidth || 0;
    vpDpr = W.devicePixelRatio || 1;
    vpPhone = W.matchMedia('(max-width:540px)').matches;
    vpNarrow = W.matchMedia('(max-width:430px)').matches;
    vpTablet = W.matchMedia('(max-width:1024px)').matches;
    vpLoDpr = !vpPhone && vpW <= 1920 && vpDpr < 1.3;
  }
  function sig() { readVp(); return vpW + '@' + vpDpr; }
  function isOk(r) { return !!r.ok && r.okSig === sig(); }   // ready for THIS width and pixel ratio
  function setOk(r) { r.ok = true; r.okSig = sig(); }
  var sigNow = sig(), sigAt = 0, rszRaf = 0;
  W.addEventListener('resize', function () {
    if (D.readyState === 'loading' || (H && H.classList.contains('fx-bg-wait') && W.visualViewport && Math.round(W.visualViewport.width) === vpW)) return;
    vpReady = false;
    if (rszRaf) return;
    rszRaf = requestAnimationFrame(function () {
      rszRaf = 0;
      if (H && H.classList.contains('fx-bg-wait')) return;
      var s = sig();
      if (s !== sigNow) { sigNow = s; sigAt = performance.now(); }
    });
  });

  var decoded = {}, keep = [];
  function decode(url) {
    if (decoded[url]) return decoded[url];
    var img = new Image();
    try { img.fetchPriority = 'high'; } catch (e) {}   // the picture the visitor is waiting for (was Low, 2026-11-29 trace)
    keep.push(img);   // held, so the decoded picture stays in memory until it is painted
    if (keep.length > 40) keep.shift();
    decoded[url] = new Promise(function (res) {
      img.onerror = function () { res(false); };
      setTimeout(function () { res(false); }, STALL);
      img.src = url;
      (img.decode ? img.decode() : new Promise(function (r, j) { img.onload = r; img.onerror = j; }))
        .then(function () { res(true); }, function () { res(img.complete && img.naturalWidth > 0); });
    });
    decoded[url].then(function (ok) { if (!ok) delete decoded[url]; });
    return decoded[url];
  }

  function ready(el, since) {
    since = Math.max(since || 0, sigAt);
    return new Promise(function (resolve) {
      var done = false, timer = 0, w;
      function end(ok) {
        if (done) return; done = true; clearTimeout(timer);
        var i = waiters.indexOf(w); if (i > -1) waiters.splice(i, 1);
        resolve(ok);
      }
      function chosen() {
        var gs = groups(el), urls = [];
        for (var i = 0; i < gs.length; i++) { var u = pick(gs[i], since); if (!u) return null; urls.push(u); }
        return urls;
      }
      w = function () {
        if (done) return;
        if (!el.isConnected) return end(false);   // the page changed meanwhile: nothing to vouch for
        var urls = chosen(); if (!urls) return;
        Promise.all(urls.map(decode)).then(function (r) {
          requestAnimationFrame(function () {
            if (!el.isConnected) return end(false);
            var now = chosen();
            if (now && now.join() !== urls.join()) { w(); return; }
            if (r.indexOf(false) > -1 && TYPES['image/avif'] && urls.some(function (u, i) { return !r[i] && /\.avif(\?|$)/i.test(u); })) { TYPES['image/avif'] = false; w(); return; }
            end(r.indexOf(false) < 0);
          });
        });
      };
      waiters.push(w);
      timer = setTimeout(function () { end(false); }, STALL);   // no answer at all: never leave the page hidden
      w();
    });
  }

  function heroOf(r) {
    var list = D.getElementsByClassName(r.cls);
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (s.closest('[data-fx-bg-probe]')) continue;
      if (!r.img || s.querySelector('img[src*="' + r.img.split('/').pop().split('.')[0] + '"]')) return s;
    }
    return null;
  }

  function sheetsReady(all) {
    var links = D.querySelectorAll('link[rel="stylesheet"]'), wait = [];
    for (var i = 0; i < links.length; i++) {
      var l = links[i], h = l.getAttribute('href') || '';
      if (!/\/fx-bg\//.test(h)) continue;
      if (!all && l.media === 'print') continue;   // the bundle of other pages' rules (fx-bg/all-heroes.css), loaded async
      if (all && l.media === 'print') { l.media = 'all'; if (l.sheet) continue; }
      if (l.sheet && l.media !== 'print') continue;
      try { if (!l.sheet && performance.getEntriesByName(l.href).length) continue; } catch (x) {}
      wait.push(new Promise(function (res) {
        var t = setTimeout(res, STALL);
        function go() { clearTimeout(t); setTimeout(res, 0); }   // after its onload switched media to "all"
        l.addEventListener('load', go, { once: true }); l.addEventListener('error', go, { once: true });
      }));
    }
    return Promise.all(wait);
  }

  var st = D.createElement('style');
  st.textContent = 'html.fx-bg-wait body{opacity:0!important;pointer-events:none!important}' +
    'html .fx-bg.fx-bg--fallback{background:none!important}' +
    'html .fx-bg.fx-bg--now{transition:none!important}';
  (D.head || H).appendChild(st);
  var navPauseRaf = 0, navActiveOn = false, holdOn = false;
  function ensureBar() { return null; }
  function syncNavPause(deferPause) {
    var paused = !!(navActiveOn || holdOn);
    if (W.__fxNavPaused === paused) return;
    if (paused && deferPause) {
      if (!navPauseRaf) navPauseRaf = requestAnimationFrame(function () { navPauseRaf = 0; W.__fxNavPaused = !!(navActiveOn || holdOn); W.dispatchEvent(new Event('fx:navgate')); });
    } else {
      if (navPauseRaf) { cancelAnimationFrame(navPauseRaf); navPauseRaf = 0; }
      W.__fxNavPaused = paused;
      W.dispatchEvent(new Event('fx:navgate'));
    }
  }
  function updateBar() {}
  var retryBox;
  function failure(retry) {
    hold(false);
    if (!retryBox) {
      retryBox = D.createElement('aside'); retryBox.setAttribute('role', 'alert');
      retryBox.style.cssText = 'visibility:visible;position:fixed;z-index:2147483647;bottom:24px;left:50%;transform:translateX(-50%);padding:14px 18px;background:#171b15;color:white;border-radius:12px';
      retryBox.appendChild(D.createTextNode('Page artwork could not be loaded. '));
      var button = D.createElement('button'); button.type = 'button'; button.textContent = 'Try again'; retryBox.appendChild(button);
      H.appendChild(retryBox);   // on <html>: the waiting body is opacity 0, the retry box must stay visible
    }
    retryBox.hidden = false; retryBox.lastChild.onclick = function () { retryBox.hidden = true; retry(); };
  }
  function mark(n) { try { performance.mark(n); } catch (e) {} }
  function hide() { H.classList.add('fx-bg-wait'); mark('fx-bg-hide'); W.dispatchEvent(new Event('fx:navgate')); }
  function syncFirstScreen() {
    try { var im = D.querySelectorAll('main img'); for (var i = 0; i < im.length; i++) { var q = im[i].getBoundingClientRect(); if (q.top < innerHeight && q.bottom > 0 && im[i].decoding !== 'sync') im[i].decoding = 'sync'; } } catch (e) {}
  }
  function show() { syncFirstScreen(); try { if (W.__fxInviewFlush) W.__fxInviewFlush(); } catch (e) {} if (retryBox) retryBox.hidden = true; if (H.classList.contains('fx-bg-wait')) mark('fx-bg-show'); H.classList.remove('fx-bg-wait'); clearFeedback(); W.dispatchEvent(new Event('fx:navgate')); setTimeout(function () { try { if ('scrollRestoration' in history) history.scrollRestoration = 'auto'; } catch (e) {} }, 400); }

  var HAS_AVIF = !!(W.CSS && CSS.supports && CSS.supports('background-image', 'image-set(url("/x.avif") type("image/avif") 1x)'));
  function phoneLayer(u) {
    readVp();
    var phone = vpReady ? vpPhone : W.matchMedia('(max-width: 540px)').matches;
    if (/\/stock-emblem\.webp$/.test(u)) return HAS_AVIF ? u.replace(/\.webp$/, phone ? '-mobile.avif' : '.avif') : (phone ? u.replace(/\.webp$/, '-mobile.webp') : u);
    if (phone && /\/stock-(floor|panels|candles)\.webp$/.test(u)) return u.replace(/\.webp$/, '.mobile.webp');
    if (/\/stock-screen-[A-Za-z]+\.webp$/.test(u) && phone) return u.replace(/\.webp$/, HAS_AVIF ? '-1x.avif' : '-1x.webp');
    if (/\/fx-bg\/indices\/indices-(?:globe|card-\d)\.webp$/.test(u) && HAS_AVIF) return u.replace(/\.webp$/, phone ? '-1x.avif' : '.avif');
    return u;
  }
  function loadPic(r) {
    if (r.picSig !== sig()) { r.picP = null; r.picDone = false; r.picSig = sig(); }
    if (r.picP) return r.picP;
    var phone = vpReady ? vpPhone : W.matchMedia('(max-width: 540px)').matches;
    var list = [].concat(r.pic).map(function (u) {
      if (phone && /\/(metals-img|commodities-img|forex_3d_transparent|crypto_3d_transparent|hero-phoenix-3d-transparent|execution-coin|blog-f-emblem-cut2)\.png$/.test(u)) {
        return u.replace(/\.png$/, HAS_AVIF ? '.mobile.avif' : '.mobile.webp');
      }
      return phoneLayer(u);
    });
    var pictureSig = r.picSig;
    r.picP = Promise.all(list.map(function (u) { return decode(new URL(u, location.href).href); })).then(function (a) {
      if (r.picSig !== pictureSig) return false;
      var ok = a.indexOf(false) < 0;
      r.picDone = ok; if (!ok) r.picP = null; return ok;
    });
    return r.picP;
  }
  function allReady(r) { return (!r.cls || isOk(r)) && (!r.pic || (!!r.picDone && r.picSig === sig())); }
  function prepareAll(r, preloadOnly) { return Promise.all([r.cls ? prepare(r) : r.pic ? loadPic(r) : ensureCss(r), primeScene(r.path, preloadOnly)]).then(function(a){return a.every(Boolean);}); }
  function extraIn(p) { return !EXTRA[p] || !!D.querySelector(EXTRA[p]); }
  var BG_HINTS = {
    '/': function (phone, loDpr) { return phone ? '/fx-bg/hero/hero-mobile.avif' : (loDpr ? '/fx-bg/hero/hero-desktop.avif' : '/fx-bg/hero/hero-base.webp'); },
    '/metals': function (phone, loDpr) { return phone ? '/fx-bg/metals/metals-mobile.avif' : (loDpr ? '/fx-bg/metals/metals-8k-1920.avif' : null); },
    '/stock': function (phone, loDpr) { return phone ? '/fx-bg/stock/stock-bg-7680.avif' : (loDpr ? '/fx-bg/stock/stock-bg-1672.avif' : null); },
    '/indices': function (phone, loDpr) { return phone ? '/fx-bg/indices/indices-bg.avif' : (loDpr ? '/fx-bg/indices/indices-bg-1x.avif' : null); },
    '/commodities': function (phone, loDpr) { return phone ? '/fx-bg/commodities/com-bg-7680.avif' : (loDpr ? '/fx-bg/commodities/com-bg-1672.avif' : null); },
    '/forex': function (phone, loDpr) { return vpNarrow ? '/fx-bg/forex/forex-bg-portrait-narrow.avif' : phone ? '/fx-bg/forex/forex-bg-portrait.avif' : (loDpr ? '/fx-bg/forex/forex-bg-1920.avif' : null); },
    '/company': function (phone, loDpr) { return phone ? '/fx-bg/company/company-bg-portrait.avif' : (loDpr ? '/fx-bg/company/company-bg-1920.avif' : null); },
    '/contact': function (phone, loDpr) { return phone ? '/fx-bg/contact/contact-premium-v4-portrait-941.avif?v=glass4' : loDpr ? '/fx-bg/contact/contact-premium-v4-1672.avif?v=glass4' : null; },
    '/account-type': function (phone, loDpr) { return phone ? (vpDpr >= 2 ? '/fx-bg/account/account-8k-m-1440.avif' : '/fx-bg/account/account-8k-m-720.avif') : (loDpr ? '/fx-bg/account/account-8k-1920.avif' : null); },
    '/introducing-broker': function (phone, loDpr) { return phone ? (vpDpr >= 2 ? '/fx-bg/partner-bg/partner-8k-m-1440.avif' : '/fx-bg/partner-bg/partner-8k-m-720.avif') : (loDpr ? '/fx-bg/partner-bg/partner-8k-1920.avif' : null); },
    '/blog': function (phone) { return phone ? '/fx-bg/blog/blog-bg2-mobile.avif' : (vpDpr < 1.5 && vpW <= 1920 ? '/fx-bg/blog/blog-bg2-1920.avif' : null); }
  };
  function bgHint(r) {
    if (!HAS_AVIF || !r || !BG_HINTS[r.path]) return null;
    readVp();
    if (!vpReady) return null;
    return BG_HINTS[r.path](vpPhone, vpLoDpr);
  }
  function prepare(r) {
    var pic = r.pic && !r.picDone ? loadPic(r) : null;
    if (isOk(r)) return pic || Promise.resolve(true);
    if (r.p) return pic ? Promise.all([r.p, pic]).then(function (a) { return a.every(Boolean); }) : r.p;
    var hint = bgHint(r);
    if (hint) {
      r.p = Promise.all([ensureCss(r), decode(new URL(hint, location.href).href)]).then(function (a) {
        var ok = a[0] && a[1];
        if (ok) setOk(r);
        r.p = null;
        return ok;
      });
    } else {
      r.p = ensureCss(r).then(function () {
        if (!H) return false;
        var box = D.createElement('div');
        box.setAttribute('aria-hidden', 'true'); box.setAttribute('data-fx-bg-probe', '');
        box.style.cssText = 'position:fixed;left:-300vw;top:0;width:100vw;height:100vh;overflow:hidden;visibility:hidden;pointer-events:none;contain:strict;z-index:-1';
        var s = D.createElement('section'); s.className = r.cls; s.style.cssText = 'position:absolute;left:0;top:0;width:100vw;height:100vh';
        if (r.img) { var im = D.createElement('img'); im.alt = ''; im.src = 'data:,' + r.img; s.appendChild(im); }
        var since = performance.now();
        box.appendChild(s); H.appendChild(box);
        return ready(s, since).then(function (ok) {
          if (!groups(s).length) ok = false;
          if (box.parentNode) box.parentNode.removeChild(box);
          if (ok) setOk(r);
          r.p = null;
          return ok;
        });
      });
    }
    if (!pic) return r.p;
    return Promise.all([r.p, pic]).then(function (a) { return a[0] && a[1]; });
  }

  var GL_RE = new RegExp('__(?:' + GL_BLOCKS.join('|') + ')(?:\\s|$)'), GL_SEL = GL_BLOCKS.map(function (b) { return '[class*="__' + b + '"]'; }).join(',');
  function glHost() {
    var secs = D.getElementsByTagName('section'), firstMain = null;
    for (var i = 0; i < secs.length; i++) {
      var se = secs[i], sc = se.className;
      if (typeof sc !== 'string' || !GL_RE.test(sc)) continue;
      if (!firstMain && se.parentElement && se.parentElement.tagName === 'MAIN') { firstMain = se; return se; }
      if (se.closest('header, footer, [data-fx-bg-probe]')) continue;
      if (se.getBoundingClientRect().top < (W.innerHeight || 900)) return se;
    }
    var list = (D.querySelector('main') || D).querySelectorAll(GL_SEL);
    for (var k = 0; k < list.length; k++) {
      var el = list[k], c = el.className;
      if (typeof c !== 'string' || !GL_RE.test(c) || el.closest('header, footer, [data-fx-bg-probe]')) continue;
      if (el.getBoundingClientRect().top < (W.innerHeight || 900)) return el;
    }
    return null;
  }
  function glReady(host) {
    return new Promise(function (resolve) {
      if (!D.querySelector('script[src*="/fx-bg/fx-bg.js"]')) return resolve(true);
      var mo, t, queued = false, hideCache = null;
      function check() {
        if (!host.isConnected) { var h = glHost(); if (!h) return false; host = h; hideCache = null; }   // React replaced the section
        var w = host.querySelector(':scope > .fx-bg');
        if (w && w.classList.contains('fx-bg--fallback')) { if (mo) mo.disconnect(); clearTimeout(t); resolve(false); return true; }
        if (w && !w.hasAttribute('data-first-frame')) {
          if (hideCache === null) hideCache = getComputedStyle(w).display === 'none';
          if (hideCache) { if (mo) mo.disconnect(); clearTimeout(t); resolve(true); return true; }
          return false;
        }
        if (!w) return false;
        if (mo) mo.disconnect(); clearTimeout(t); resolve(true); return true;
      }
      if (check()) return;
      mo = new MutationObserver(function () { if (!queued) { queued = true; queueMicrotask(function () { queued = false; check(); }); } });
      mo.observe(D.querySelector('main') || D.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-first-frame'] });
      t = setTimeout(function () { mo.disconnect(); resolve(false); }, STALL);   // the scene never came: never stay hidden
    });
  }

  var EXTRA = { '/blog': '.fx-blog-actions', '/indices': '[data-fx-idx-split]' };
  function appears(sel) {
    return new Promise(function (resolve) {
      if (D.querySelector(sel)) return resolve(true);
      var mo = new MutationObserver(function () { if (D.querySelector(sel)) { mo.disconnect(); clearTimeout(t); resolve(true); } });
      mo.observe(D.documentElement, { childList: true, subtree: true, attributes:true, attributeFilter:['data-first-frame','data-stk-split','data-fx-idx-split'] });
      var t = setTimeout(function () { mo.disconnect(); resolve(false); }, STALL);
    });
  }

  var here = routeOf(location.pathname), seq = 0, lastPath = norm(location.pathname);
  if (here) primeScene(here.path, true);
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', function () { ensureBar(); if (here) primeScene(here.path, false); }, { once: true });
  else { ensureBar(); if (here) primeScene(here.path, false); }
  if (here && !here.critical) hide();
  function hydratedSoon() {
    return new Promise(function (resolve) {
      var t0 = performance.now();
      (function check() {
        var f = D.querySelector('header button'), ok = false;
        if (f) for (var k in f) if (k.indexOf('__reactProps$') === 0 && f[k] && typeof f[k].onClick === 'function') { ok = true; break; }
        if (ok) return requestAnimationFrame(function () { resolve(true); });
        if (performance.now() - t0 > STALL) return resolve(true);   // no React page: do not hold it
        setTimeout(check, 16);
      })();
    });
  }
  function guard(r, nav) {   // nav: after an in-app navigation   // r: the route now shown; shown once its artwork/CSS is ready (never block text-first GL pages on background WebGL)
    var hero = r.cls ? heroOf(r) : null, path = norm(location.pathname), wait = [];
    if (nav) { primeScene(path, false); if (r.css) wait.push(ensureCss(r)); }
    if (r.cls && !(nav && isOk(r))) wait.push(hero ? (r.critical ? Promise.resolve(true) : ensureCss(r).then(function () { return readyWhenGroups(hero); }).then(function (ok) { if (ok) setOk(r); return ok; })) : false);
    if (r.pic) wait.push(loadPic(r));
    if (r.gl && !GL_PAGES.test(path) && !r.cls && !r.pic) { var g = glHost(); if (g) wait.push(glReady(g).then(function (ok) { return ok && (nav ? true : hydratedSoon()); })); else wait.push(false); }
    else if (r.gl && !GL_PAGES.test(path)) { primeScene(path, false); }
    if (EXTRA[path]) wait.push(appears(EXTRA[path]));
    Promise.all(wait).then(function (results) {
      if (norm(location.pathname) !== path) return;
      if (results.every(Boolean)) show(); else failure(function () { location.reload(); });
    });
  }
  function readyWhenGroups(el) {
    return new Promise(function (resolve) {
      var t0 = performance.now(), timer = 0;
      function check() {
        if (!el.isConnected) return resolve(false);
        if (groups(el).length) return ready(el).then(resolve);
        if (performance.now() - t0 > STALL) return resolve(false);
        timer = setTimeout(check, 16);
      }
      check();
    });
  }
  function first() {
    if (!here) return;
    var started = false, mo = null;
    function go() {
      if (started || ((!here.cls || !heroOf(here)) && D.readyState === 'loading')) return;
      started = true; if (mo) mo.disconnect();
      if (here.critical) { show(); ensureCss(here); }
      guard(here);
    }
    if (D.readyState === 'loading') {
      mo = new MutationObserver(go); mo.observe(H, { childList: true, subtree: true });
      D.addEventListener('DOMContentLoaded', go, { once: true });
    }
    go();
  }
  first();

  function isRouterLink(a) {
    for (var k in a) if (k.indexOf('__reactProps$') === 0) return !!(a[k] && typeof a[k].onClick === 'function');
    return false;
  }
  function linkOf(e, routerOnly) {
    var t = e.target; if (!t || !t.closest) return null;
    var a = t.closest('a[href]'); if (!a) return null;
    if ((a.target && a.target !== '_self') || a.hasAttribute('download')) return null;
    if (routerOnly && !isRouterLink(a)) return null;
    var u; try { u = new URL(a.href, location.href); } catch (x) { return null; }
    if (u.origin !== location.origin) return null;
    return u;
  }
  var flight = {}, netFetch = W.fetch;
  function preloadData(path) {
    var p = norm(path), f = flight[p];
    if (!netFetch || (f && Date.now() - f.t < 60000)) return;
    flight[p] = { t: Date.now(), p: netFetch.call(W, p, { headers: { RSC: '1' }, credentials: 'same-origin' }).then(function (r) {
      return r.ok && /text\/x-component/.test(r.headers.get('content-type') || '') ? r.text().catch(function () { return null; }) : null;
    }, function () { return null; }) };   // any failure (request or body) -> null -> the router's own request goes to the network
  }
  if (netFetch) W.fetch = function (input, init) {
    var args = arguments;
    try {
      var isReq = typeof Request !== 'undefined' && input instanceof Request;
      var url = new URL(isReq ? input.url : String(input), location.href);
      var h = (init && init.headers) || (isReq ? input.headers : null);
      var get = function (k) { if (!h) return null; if (typeof h.get === 'function') return h.get(k); for (var x in h) if (x.toLowerCase() === k) return h[x]; return null; };
      var p = norm(url.pathname), f = flight[p];
      if (url.origin === location.origin && (get('next-router-prefetch') || get('next-router-segment-prefetch'))) {
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      if (url.origin === location.origin && String(get('rsc')) === '1' && !get('next-router-prefetch') && f && Date.now() - f.t < 60000) {
        delete flight[p];
        return f.p.then(function (text) {
          if (text == null) return netFetch.apply(W, args);
          var res = new Response(text, { status: 200, headers: { 'content-type': 'text/x-component' } });
          try { Object.defineProperty(res, 'url', { value: url.href }); } catch (x) {}
          return res;
        });
      }
    } catch (x) {}
    return netFetch.apply(this, args);
  };
  var MARKET_PATHS = ['/forex', '/stock', '/metals', '/indices', '/commodities', '/crypto'];
  var pendingControl = null, pendingMenu = null, feedbackT = 0, feedbackAt = 0;
  function clearFeedback() { clearTimeout(feedbackT); navActiveOn = false; updateBar(); syncNavPause(false); if (pendingControl) pendingControl.removeAttribute('data-fx-nav-pending'); if (pendingMenu) pendingMenu.removeAttribute('data-fx-nav-pending'); pendingControl = pendingMenu = null; }
  function feedback(e) {
    if (e.type === 'keydown' && e.key !== 'Enter') return;
    if (e.type === 'pointerdown' && e.button !== 0) return;
    if (e.type === 'pointerdown' && e.pointerType && e.pointerType !== 'mouse') return;
    var u = linkOf(e); if (!u || norm(u.pathname) === lastPath) return;
    clearTimeout(feedbackT);
    if (pendingControl) pendingControl.removeAttribute('data-fx-nav-pending');
    if (pendingMenu) pendingMenu.removeAttribute('data-fx-nav-pending');
    pendingControl = e.target.closest('a[href]');
    pendingControl.setAttribute('data-fx-nav-pending', ''); feedbackAt = performance.now(); mark('fx-nav-feedback');
    if (pendingControl.closest('header,[class*="mobileDrawer"]')) {
      readVp();
      var isTab = vpReady ? vpTablet : W.matchMedia('(max-width: 1024px)').matches;
      pendingMenu = isTab ? D.querySelector('button[aria-label="Toggle navigation menu"]') : Array.prototype.find.call(D.querySelectorAll('header button'),function(b){return /^\s*markets\s*$/i.test(b.textContent||'');});
      if(pendingMenu) pendingMenu.setAttribute('data-fx-nav-pending','');
    }
    navActiveOn = true; updateBar();
    setTimeout(function () { if (navActiveOn) syncNavPause(false); }, 60);
    feedbackT = setTimeout(clearFeedback, STALL);
  }
  W.addEventListener('pointerdown', feedback, true);
  var lastPointer = 'mouse';
  W.addEventListener('pointerdown', function (e) { lastPointer = e.pointerType || 'mouse'; }, true);
  W.addEventListener('click', function (e) { if (lastPointer !== 'mouse' && e.button === 0) feedback(e); }, true);
  W.addEventListener('pointercancel', function () { if (navActiveOn && performance.now() - feedbackAt < 3000) clearFeedback(); }, true);
  W.addEventListener('keydown', feedback, true);
  var intentTimer = 0;
  function intent(e) {
    var u = linkOf(e); if (!u) return;
    if (norm(u.pathname) === lastPath) return;
    var r = routeOf(u.pathname), isRouter = linkOf(e, true), evType = e.type, pType = e.pointerType;
    var run = function () {
      if (isRouter) preloadData(u.pathname);
      if (r && (r.cls || r.pic || r.css)) {
        if (evType === 'pointerdown' || evType === 'touchstart') {
          if (r.css) ensureCss(r, true);
          if (r.pic) loadPic(r);
          primeScene(r.path, true);
          setTimeout(function () { prepareAll(r, true); }, 0);
        } else {
          prepareAll(r, true);
        }
      }
    };
    if (evType === 'pointerdown' || evType === 'touchstart' || (evType === 'pointerover' && pType !== 'mouse')) {
      clearTimeout(intentTimer);
      run();
    } else {
      setTimeout(run, 0);
    }
  }
  W.addEventListener('pointerover', intent, { capture: true, passive: true });
  W.addEventListener('pointerdown', intent, { capture: true, passive: true });
  W.addEventListener('touchstart', intent, { capture: true, passive: true });
  W.addEventListener('focusin', intent, true);

  var holdT = 0;
  function hold(on) {
    clearTimeout(holdT);
    holdOn = !!on;
    updateBar();
    syncNavPause(false);
    if (holdOn) holdT = setTimeout(function () { hold(false); }, 2 * STALL + 5000);
  }
  W.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var u = linkOf(e); if (!u) return;
    var cancelledPop = !!pendingPop;
    if (pendingPop) pendingPop = null;
    var my = ++seq;
    var p = norm(u.pathname);
    if ((p === lastPath && !cancelledPop) || !linkOf(e, true)) { hold(false); return; }
    var r = routeOf(u.pathname), router = W.next && W.next.router;
    if ((!r || allReady(r)) && router && typeof router.push === 'function' && performance.now() - feedbackAt < 24) {
      e.preventDefault();
      requestAnimationFrame(function () {
        if (my !== seq) return;
        mark('fx-bg-push');
        if (r) primeScene(r.path, false);
        try { router.push(u.pathname + u.search + u.hash); } catch (x) { location.assign(u.href); }
      });
      return;
    }
    if (!r || allReady(r) || !router || typeof router.push !== 'function') { hold(false); if (r) primeScene(r.path, false); return; }
    hold(true);
    e.preventDefault(); mark('fx-bg-hold');
    prepareAll(r, true).then(function (ok) {
      if (my !== seq) return;
      if (!ok) { failure(function () { if (my === seq) location.assign(u.href); }); return; }
      mark('fx-bg-push');
      primeScene(r.path, false);
      try { router.push(u.pathname + u.search + u.hash); } catch (x) { location.assign(u.href); }
    });
  }, true);

  var pendingPop = null;
  W.addEventListener('popstate', function (e) {
    ++seq;
    pendingPop = null;
    hold(false);
    var r = routeOf(location.pathname);
    if (r && norm(location.pathname) !== lastPath) { setTimeout(function () { if (norm(location.pathname) !== lastPath) location.reload(); }, 120); return; }
    if (r && !allReady(r)) prepareAll(r).catch(function () {});
  });

  function watch() {
    var queued = false;
    new MutationObserver(function () { if (!queued) { queued = true; queueMicrotask(function () { queued = false; check(); }); } }).observe(D.body, { childList: true, subtree: true });
    function check() {
      if (pendingPop) return;   // a held Back/Forward: the page on screen is still the old one (review 2026-11-29)
      var p = norm(location.pathname);
      if (p === lastPath) return;
      var r = routeOf(p);
      if (!r || ((!r.gl || GL_PAGES.test(p) || r.cls || r.pic) && allReady(r) && extraIn(p))) { lastPath = p; markPage(); hold(false); show(); return; }
      if (r.cls && !heroOf(r)) return;   // not rendered yet (or a held Back/Forward): look again at the next change
      lastPath = p; markPage(); hold(false); hide(); guard(r, true);
    }
  }
  if (D.body) watch(); else D.addEventListener('DOMContentLoaded', watch, { once: true });

  W.addEventListener('pagehide', function () {
    ++seq; hold(false);
    try { if (W.sessionStorage) sessionStorage.setItem('fxTop:' + norm(location.pathname), W.scrollY >= 4 ? '0' : '1'); } catch (e) {}
  });
  W.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    hold(false); var restored = routeOf(location.pathname); if (restored) { hide(); guard(restored); } else show();
    if (pendingPop) { pendingPop = null; if (norm(location.pathname) !== lastPath) location.reload(); }
  });

  window.__fxBg = {
    art: function (el, re) {
      var gs = groups(el);
      for (var i = 0; i < gs.length; i++) if (!re || re.test(gs[i][0].u)) { var u = pick(gs[i], sigAt); if (u) return u; }
      return null;
    },
    pictures: function(path) { var r=routeOf(path); return r&&r.pic?loadPic(r):Promise.resolve(true); },
    ready: ready, prepare: function (path) { var r = routeOf(path); return r ? prepareAll(r) : Promise.resolve(true); }
  };
})();

