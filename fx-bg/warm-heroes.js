/* FXLYF: other pages' backgrounds ready before they are opened (2026-11-26).
   After this page has loaded and the browser is idle, every other page's hero background is fetched in the exact
   version the browser will use on this screen (1x/2x, AVIF/WebP, phone/desktop): an invisible, off-screen copy of
   each page's hero section is added for a few seconds, so the browser resolves the real CSS (fx-bg/all-heroes.css)
   and downloads that artwork into its cache. The pages' background scripts are pre-loaded (not run).
   Result: after a click to another page, its background is painted together with its content. */
(function () {
  'use strict';
  if (window.__fxWarmHeroes) return;
  window.__fxWarmHeroes = true;
  var P = 'marketHeroBanner-module-scss-module__3M-mGG__marketHeroSection';
  var HEROES = [
    { cls: P, img: '/assets/images/metals-img.png' },
    { cls: P, img: '/assets/images/stock_3d_transparent.png' },
    { cls: P, img: '/assets/images/commodities-img.png' },
    { cls: P, img: '/assets/images/indices_3d_transparent.png' },
    { cls: 'forexBanner-module-scss-module__IBHMtW__forexsection' },
    { cls: 'companyHero-module-scss-module__I514Ca__companyHero' },
    { cls: 'contactHero-module-scss-module__kCjsEG__contactHero' },
    { cls: 'accountTypeBanner-module-scss-module__C_a4yW__accountTypeBanner' },
    { cls: 'introducingHero-module-scss-module__DQ8N8G__introducingHero' },
    { cls: 'herobanner-module-scss-module__Xvyr4a__herobanner' }
  ];
  var MODULES = ['/fx-bg/metals/metals-hero.js', '/fx-bg/stock/stock-hero.js', '/fx-bg/forex/forex-hero.js', '/fx-bg/commodities/commodities-hero.js',
    '/fx-bg/indices/indices-hero.js', '/fx-bg/company/company-hero.js', '/fx-bg/contact/contact-hero.js', '/fx-bg/account/account-hero.js'];
  function present(h) {   // this page already has that hero: nothing to warm
    var list = document.getElementsByClassName(h.cls);
    for (var i = 0; i < list.length; i++) { if (list[i].closest('[data-fx-warm]')) continue; if (!h.img || list[i].querySelector('img[src*="' + h.img.split('/').pop().split('.')[0] + '"]')) return true; }
    return false;
  }
  function warm() {
    if (document.querySelector('[data-fx-warm]')) return;
    var box = document.createElement('div');
    box.setAttribute('aria-hidden', 'true'); box.setAttribute('data-fx-warm', '');
    box.style.cssText = 'position:fixed;left:-300vw;top:0;width:100vw;height:100vh;overflow:hidden;visibility:hidden;pointer-events:none;contain:strict;z-index:-1';
    for (var i = 0; i < HEROES.length; i++) {
      var h = HEROES[i]; if (present(h)) continue;
      var s = document.createElement('section'); s.className = h.cls; s.style.cssText = 'position:absolute;left:0;top:0;width:100vw;height:100vh';
      if (h.img) { var im = document.createElement('img'); im.alt = ''; im.src = h.img; s.appendChild(im); }
      box.appendChild(s);
    }
    document.body.appendChild(box);
    for (var j = 0; j < MODULES.length; j++) {
      if (document.querySelector('script[src="' + MODULES[j] + '"], link[href="' + MODULES[j] + '"]')) continue;
      var l = document.createElement('link'); l.rel = 'modulepreload'; l.href = MODULES[j]; document.head.appendChild(l);
    }
    // the artwork is in the browser's cache once requested; the invisible copies are removed again
    setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 12000);
  }
  // data saver or a 2G connection: nothing is downloaded ahead
  var c = navigator.connection; if (c && (c.saveData || /2g/.test(c.effectiveType || ''))) return;
  function later() { setTimeout(function () { (window.requestIdleCallback || setTimeout)(warm, { timeout: 3000 }); }, 1200); }
  if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true });
})();
