/* FXLYF site fixes (fxlyf-site.js).
   1) Accessibility fixes (no visual change), re-applied after in-app navigation.
   - pages without a <main> landmark: the page-content wrapper (between header and footer) gets
     role="main"; removed again on pages that have their own <main> (never two)
   - heading levels must not skip (e.g. footer <h4> straight after an <h2>): the skipping heading
     gets aria-level so screen readers announce the right level; its look is unchanged */
(function () {
  'use strict';
  if (window.__fxA11y) return;
  window.__fxA11y = true;

  function fix() {
    var added = document.querySelector('[data-fx-main]');
    var real = document.querySelector('main');
    if (real && added) { added.removeAttribute('role'); added.removeAttribute('data-fx-main'); }
    if (!real && !added) {
      var n = document.querySelector('body > header');
      n = n && n.nextElementSibling;
      while (n && n.tagName !== 'DIV') n = n.nextElementSibling;
      if (n) { n.setAttribute('role', 'main'); n.setAttribute('data-fx-main', ''); }
    }
    var heads = document.querySelectorAll('h1,h2,h3,h4,h5,h6'), prev = 0;
    for (var i = 0; i < heads.length; i++) {
      var h = heads[i], own = +h.tagName.charAt(1);
      if (h.hasAttribute('data-fx-level')) { h.removeAttribute('aria-level'); h.removeAttribute('data-fx-level'); }
      var level = own;
      if (prev && own > prev + 1) { level = prev + 1; h.setAttribute('aria-level', String(level)); h.setAttribute('data-fx-level', ''); }
      prev = level;
    }
  }
  function soon() { setTimeout(fix, 50); setTimeout(fix, 600); }
  ['pushState', 'replaceState'].forEach(function (k) {
    var orig = history[k];
    history[k] = function () { var r = orig.apply(this, arguments); soon(); return r; };
  });
  window.addEventListener('popstate', soon);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', soon); else soon();
  window.addEventListener('load', soon);
})();

/* Hero entrance on Safari/WebKit: handled ONLY by the small inline script <script id="fx-hero-guard">
   in each page's <head> (it gives the duplicate script fade of the 62 hero elements a zero duration).
   The former "settle" loop that ran here every frame for 4 s (getAnimations() on the hero elements)
   was removed on 21 Nov 2026: measured redundant (0 opacity dips in 48 WebKit + 32 Firefox page loads
   without it) and it cost main-thread time on slow phones. Previous version:
   backup-before-final-fixes/fxlyf-site.js */

/* 2) Page backgrounds that are linked only from their own page's HTML (e.g. metals/index.html) are also loaded
   when that page is reached by in-app navigation (no full page load, so its <link>/<script> never run).
   One row per page: a selector that exists only on that page's hero, and its stylesheet + module script.
   Added 2026-11-24 for the Metals hero (fx-bg/metals/); Forex hero (fx-bg/forex/) added the same day. */
(function () {
  'use strict';
  if (window.__fxPageBg) return;
  window.__fxPageBg = true;
  var PAGES = [
    { hero: '[class*="__marketHeroSection"] img[src*="/metals-img"]', css: '/fx-bg/metals/metals-hero.css', js: '/fx-bg/metals/metals-hero.js' },
    { hero: '.forexBanner-module-scss-module__IBHMtW__forexsection', css: '/fx-bg/forex/forex-hero.css', js: '/fx-bg/forex/forex-hero.js' },
    { hero: '[class*="__marketHeroSection"] img[src*="/commodities-img"]', css: '/fx-bg/commodities/commodities-hero.css', js: '/fx-bg/commodities/commodities-hero.js' },
    { hero: '[class*="__marketHeroSection"] img[src*="/indices_3d"]', css: '/fx-bg/indices/indices-hero.css?v=pc4', js: '/fx-bg/indices/indices-hero.js' },
    { hero: '[class*="__marketHeroSection"] img[src*="/stock_3d"]', css: '/fx-bg/stock/stock-hero.css', js: '/fx-bg/stock/stock-hero.js' },
    { hero: '[class*="__marketHeroSection"] img[src*="/crypto_3d"]', css: '/fx-bg/crypto/crypto-hero.css', js: '/fx-bg/crypto/crypto-hero.js' },
    { hero: '.companyHero-module-scss-module__I514Ca__companyHero', css: '/fx-bg/company/company-hero.css', js: '/fx-bg/company/company-hero.js' },
    { hero: '.contactHero-module-scss-module__kCjsEG__contactHero', css: '/fx-bg/contact/contact-hero.css?v=glass7-smooth', js: '/fx-bg/contact/contact-hero.js?v=glass7-smooth' },
    { hero: '.blogHero-module-scss-module__TTXdiG__blogBanner', css: '/fx-bg/blog/blog-motion.css', js: '/fx-bg/blog/blog-motion.js' },
    { hero: '.introducingHero-module-scss-module__DQ8N8G__introducingHero', css: '/fx-bg/partner/partner-hero.css', js: '/fx-bg/partner/partner-hero.js' },
    { hero: '.introducingHero-module-scss-module__DQ8N8G__introducingHero', css: '/fx-bg/partner-bg/partner-bg.css', js: '/fx-bg/partner-bg/partner-bg.js' },
    { hero: '.accountTypeBanner-module-scss-module__C_a4yW__accountTypeBanner', css: '/fx-bg/account/account-hero.css', js: '/fx-bg/account/account-hero.js' },
    { hero: '.herobanner-module-scss-module__Xvyr4a__herobanner', css: '/fx-bg/home/home-motion.css?v=7', js: '/fx-bg/home/home-motion.js?v=c8e3c70f2c36' }
  ];
  function has(sel, attr, url) {
    var els = document.querySelectorAll(sel + '[' + attr + ']');
    for (var i = 0; i < els.length; i++) {
      var v = els[i].getAttribute(attr);
      if (v === url || (v && v.split('?')[0] === url)) return true;
    }
    return false;
  }
  function check() {
    for (var i = 0; i < PAGES.length; i++) {
      var p = PAGES[i];
      // the invisible probe copies (fxlyf-bg-ready: another page's picture made ready) are not this page's hero
      var hs = document.querySelectorAll(p.hero), real = false; for (var k = 0; k < hs.length; k++) if (!hs[k].closest('[data-fx-warm],[data-fx-bg-probe]')) { real = true; break; }
      if (!real) continue;
      if (!has('link', 'href', p.css)) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = p.css; document.head.appendChild(l); }
      if (p.js && !has('script', 'src', p.js)) { var s = document.createElement('script'); s.type = 'module'; s.src = p.js; document.head.appendChild(s); }
    }
  }
  var t = 0;
  function soonBg() { clearTimeout(t); t = setTimeout(check, 60); }
  function start() {
    check();
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var nodes = list[i].addedNodes;
        for (var j = 0; j < nodes.length; j++) if (nodes[j].nodeType === 1 && !nodes[j].closest('[data-fx-warm],[data-fx-bg-probe]')) { soonBg(); return; }
      }
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})();
