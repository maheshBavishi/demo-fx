/* FXLYF actions (2026-11-26): makes this site's buttons and forms behave like the Next.js rebuild
   (fxlyf-next-source: lib/cta.ts, components/cta/*, components/forms/*, components/interactive/ShareButton.tsx).
   - Every account / demo / trading / deposit / partner / "Learn More" button opens the rebuild's honest
     "not available yet" notice (no portal is connected yet; nothing is collected).
   - Contact form and newsletter forms: the rebuild's checks and messages; nothing is sent or stored, because no
     message or mailing service is connected (the rebuild answers the same in that case).
   - Terms "Share" / article "Copy Link" copy the page address; "Print Agreement" prints.
   The page's own scripts never see a click or submit handled here (stopped at window level). */
(function () {
  'use strict';
  if (window.__fxActions) return;
  window.__fxActions = true;

  // ---- notices (lib/cta.ts) ----
  var ACCOUNT = ['Account opening is not available yet', 'Online account registration has not been connected to this website yet. No account is created and no personal details are collected here.'];
  var DEMO = ['Demo accounts are not available yet', 'The demo account sign-up has not been connected to this website yet. No account is created here.'];
  var TRADING = ['Trading access is not available yet', 'The trading platform and client portal have not been connected to this website yet.'];
  var DEPOSIT = ['Deposits are not available on this website', 'This is an illustration of the client area. No payment is taken and no deposit is made here.'];
  var IB = ['Partner sign-up is not available yet', 'Introducing Broker registration has not been connected to this website yet. Our partnerships team can be reached through the contact page.'];
  var CONTENT = ['Coming soon', 'This content has not been published yet.'];
  var CTA = {
    'open-live-account': ACCOUNT, 'open-a-live-account': ACCOUNT, 'open-an-account': ACCOUNT, 'open-standard-account': ACCOUNT,
    'open-plus-account': ACCOUNT, 'open-pro-account': ACCOUNT, 'register-now': ACCOUNT, 'get-started': ACCOUNT,
    'open-a-free-demo-account': DEMO, 'try-demo-free': DEMO,
    'start-trading': TRADING, 'start-trading-forex-today': TRADING,
    'start-trading-metals-today': TRADING, 'start-trading-commodities-today': TRADING,
    'start-trading-stock-cfds-today': TRADING, 'start-trading-stocks-today': TRADING,
    'start-trading-indices-today': TRADING, 'start-trading-crypto-today': TRADING,
    'confirm-deposit': DEPOSIT, 'become-an-introducing-broker': IB,
    'learn-more': CONTENT, 'watch-video': CONTENT
  };
  function slug(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function ctaOf(btn) { return CTA[slug(btn.getAttribute('aria-label'))] || CTA[slug(btn.textContent)] || null; }

  var dlg = null, opener = null;
  function dialog(n) {
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'fx-dialog';
      dlg.setAttribute('aria-labelledby', 'fx-dialog-title'); dlg.setAttribute('aria-describedby', 'fx-dialog-text');
      dlg.innerHTML = '<div class="fx-dialog__card"><span class="fx-dialog__badge" aria-hidden="true">Notice</span>' +
        '<h2 id="fx-dialog-title" class="fx-dialog__title"></h2><p id="fx-dialog-text" class="fx-dialog__text"></p>' +
        '<div class="fx-dialog__actions"><a href="/contact" class="fx-dialog__link">Contact our team</a>' +
        '<button type="button" class="fx-dialog__close">Close</button></div></div>';
      dlg.addEventListener('click', function (e) { if (e.target === dlg || (e.target.closest && e.target.closest('.fx-dialog__close'))) dlg.close(); });
      dlg.addEventListener('close', function () { if (opener && opener.isConnected && opener.focus) opener.focus({ preventScroll: true }); opener = null; });
      document.body.appendChild(dlg);
    }
    dlg.querySelector('.fx-dialog__title').textContent = n[0];
    dlg.querySelector('.fx-dialog__text').textContent = n[1];
    if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
    var c = dlg.querySelector('.fx-dialog__close'); if (c) c.focus();
  }

  // ---- forms (lib/validation.ts, components/forms/*) ----
  function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 254; }
  function supportEmail() { return 'support@fxlyf.com'; }   // 2026-11-28 content hold: always the brand's own address (the first mailto on /contact was another brand's)
  function clear(form) {
    var o = form.querySelectorAll('[data-fx-feedback]'); for (var i = 0; i < o.length; i++) o[i].parentNode.removeChild(o[i]);
    var f = form.querySelectorAll('[data-fx-invalid]');
    for (var j = 0; j < f.length; j++) { f[j].removeAttribute('aria-invalid'); var d = f[j].getAttribute('data-fx-desc'); if (d) f[j].setAttribute('aria-describedby', d); else f[j].removeAttribute('aria-describedby'); f[j].removeAttribute('data-fx-invalid'); f[j].removeAttribute('data-fx-desc'); }
  }
  function fieldError(input, text) {
    var s = document.createElement('span'); s.className = 'fx-field-error'; s.setAttribute('data-fx-feedback', ''); s.textContent = text;
    var id = 'fx-err-' + (input.name || Math.random().toString(36).slice(2)); s.id = id;
    input.setAttribute('data-fx-invalid', ''); var d = input.getAttribute('aria-describedby'); if (d) input.setAttribute('data-fx-desc', d);
    input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', id);
    input.insertAdjacentElement('afterend', s);
  }
  function alertBox(form, html) {
    var d = document.createElement('div'); d.className = 'fx-form-alert'; d.setAttribute('role', 'alert'); d.setAttribute('data-fx-feedback', ''); d.innerHTML = html;
    var btn = form.querySelector('button[type="submit"], button:not([type])');
    if (btn && btn.parentNode) btn.parentNode.insertBefore(d, btn); else form.appendChild(d);
  }
  function val(form, name) { var el = form.querySelector('[name="' + name + '"]'); return el ? String(el.value || '').trim() : ''; }
  function onContact(form) {
    clear(form);
    var errs = {}, name = val(form, 'name'), email = val(form, 'email'), subject = val(form, 'subject'), message = val(form, 'message');
    if (!name) errs.name = 'Please enter your name'; else if (name.length > 100) errs.name = 'Please keep your name under 100 characters';
    if (!email) errs.email = 'Please enter your email address'; else if (!isEmail(email)) errs.email = 'Please enter a valid email address';
    if (subject.length > 150) errs.subject = 'Please keep the subject under 150 characters';
    if (!message) errs.message = 'Please enter your message'; else if (message.length < 10) errs.message = 'Message must be at least 10 characters'; else if (message.length > 5000) errs.message = 'Please keep your message under 5000 characters';
    var first = null;
    for (var k in errs) { var el = form.querySelector('[name="' + k + '"]'); if (el) { fieldError(el, errs[k]); if (!first) first = el; } }
    if (first) { first.focus(); return; }
    var mail = supportEmail();
    alertBox(form, 'Online messaging is not connected yet, so this message was not sent. Please e-mail <a href="mailto:' + mail + '">' + mail + '</a> instead.');
  }
  function onNewsletter(form) {
    clear(form);
    var input = form.querySelector('input[type="email"], input[name="email"]'), email = input ? String(input.value || '').trim() : '';
    if (!isEmail(email)) { alertBox(form, 'Please enter a valid email address.'); if (input) input.focus(); return; }
    var tick = form.querySelector('input[type="checkbox"]');
    if (tick && !tick.checked) { alertBox(form, 'Please tick the box to agree to the Privacy Policy.'); tick.focus(); return; }
    alertBox(form, 'Newsletter sign-up is not connected yet, so your address was not saved. Please try again later.');
  }
  function formKind(form) {
    if (form.querySelector('[name="message"]') && form.querySelector('[name="email"]')) return 'contact';
    if (form.querySelector('input[type="email"], input[name="email"]')) return 'newsletter';
    return null;
  }

  // ---- tool buttons (ShareButton / print) ----
  function copyLink(btn, done) {
    var span = btn.querySelector('span') || btn;
    if (!btn.hasAttribute('data-fx-label')) btn.setAttribute('data-fx-label', span.textContent);   // the original label, kept once
    function show(t) { span.textContent = t; clearTimeout(btn.__fxT); btn.__fxT = setTimeout(function () { span.textContent = btn.getAttribute('data-fx-label'); }, 2500); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(location.href).then(function () { show(done); }, function () { show('Copy failed'); });
    else show('Copy failed');
  }

  // ---- one listener for everything (window capture: before the page's own handlers) ----
  addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('.fx-dialog')) return;                          // the notice itself
    var btn = t.closest('button'); if (!btn || btn.disabled) return;
    if (btn.closest('form') && (btn.type === 'submit' || !btn.getAttribute('type'))) return;   // handled on submit
    var label = slug(btn.textContent);
    if (/share-terms$/.test(label) || label === 'copy-link' || slug(btn.getAttribute('aria-label')) === 'copy-link') { e.preventDefault(); e.stopPropagation(); copyLink(btn, /share/.test(label) ? '✓ Link Copied' : 'Copied!'); return; }
    if (/print-agreement$/.test(label)) { e.preventDefault(); e.stopPropagation(); window.print(); return; }
    var n = ctaOf(btn); if (!n) return;
    e.preventDefault(); e.stopPropagation();
    // a button inside the (early) mobile menu: close the menu first, as the rebuild does; focus returns to the menu button
    var inMenu = btn.closest('[class*="mobileDrawer"]');
    opener = inMenu ? document.querySelector('button[aria-label="Toggle navigation menu"]') : btn;
    var menuBtn = inMenu && document.querySelector('button[aria-label="Toggle navigation menu"][aria-expanded="true"]');
    if (menuBtn) menuBtn.click();
    dialog(n);
  }, true);
  addEventListener('submit', function (e) {
    var form = e.target; if (!form || form.tagName !== 'FORM') return;
    var kind = formKind(form); if (!kind) return;
    e.preventDefault(); e.stopPropagation();
    if (kind === 'contact') onContact(form); else onNewsletter(form);
  }, true);
  // the rebuild checks the newsletter address itself (its own messages instead of the browser's pop-up)
  function noNative() { var f = document.querySelectorAll('form'); for (var i = 0; i < f.length; i++) if (formKind(f[i]) === 'newsletter') f[i].noValidate = true; }
  // ---- desktop Markets menu (2026-11-29): Escape returns focus to the Markets button; keyboard focus or a tap outside
  // the menu closes it (it only closed on mouseleave / Escape, so a keyboard or touch user left it open behind them).
  // A synthetic click (detail 0) toggles in the header chunk (0nkfclgm3tqj7-rc3.js), so it closes the open menu.
  function marketsBtn() {
    var b = document.querySelectorAll('header button[aria-expanded="true"]');
    for (var i = 0; i < b.length; i++) if (/^\s*markets\s*$/i.test(b[i].textContent)) return b[i];
    return null;
  }
  function openMarkets() { return marketsBtn(); }
  // the open Markets list's links get tabindex 0, so Enter -> Tab reaches them in Safari's default too (it skips plain
  // links with Tab); checked whenever the menu's state may have changed
  function tabbableMarkets() {
    var b = openMarkets(); if (!b) return;
    var a = b.parentElement.querySelectorAll('a[href]');
    for (var i = 0; i < a.length; i++) if (!a[i].hasAttribute('tabindex')) a[i].tabIndex = 0;
  }
  new MutationObserver(function (recs) {
    for (var i = 0; i < recs.length; i++) {
      var t = recs[i].target;
      if (t && t.closest && t.closest('header')) { tabbableMarkets(); return; }
    }
  }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['aria-expanded'], childList: true });
  addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var b = openMarkets(); if (!b) return;
    var a = document.activeElement;
    if (!a || a === document.body || b.parentElement.contains(a)) setTimeout(function () { if (b.isConnected) b.focus(); }, 0);
  }, true);
  addEventListener('focusin', function (e) { var b = openMarkets(); if (b && !b.parentElement.contains(e.target)) b.click(); }, true);
  addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse') return;   // mouse: closes on mouseleave already
    var b = openMarkets(); if (b && !b.parentElement.contains(e.target)) b.click();
  }, true);

  noNative();   // deferred script: the page is parsed, so the forms exist already
  addEventListener('load', noNative);
  ['pushState', 'replaceState'].forEach(function (k) { var o = history[k]; history[k] = function () { var r = o.apply(this, arguments); setTimeout(noNative, 400); return r; }; });

  // ---- content fixes from the rebuild (FXLYF-FUNCTIONAL-AUDIT.md sections 2 and 5), re-applied after in-app navigation ----
  var SOCIAL = /^https?:\/\/(www\.)?(t\.me|youtube\.com|facebook\.com|x\.com|twitter\.com|instagram\.com|linkedin\.com)\/?$/i;
  // text that React renders is only changed after React has hydrated that element (else React finds unexpected text,
  // reports a mismatch and re-renders the whole page); attributes are safe either way
  var pendingFix = false;
  function hydrated(el) { var k = Object.keys(el); for (var i = 0; i < k.length; i++) if (k[i].indexOf('__reactFiber$') === 0) return true; return false; }
  function fixups() {
    // social icons pointed at the networks' home pages: no FXLYF accounts are confirmed yet
    var a = document.querySelectorAll('a[href]');
    for (var i = 0; i < a.length; i++) {
      var h = a[i].getAttribute('href') || '';
      if (SOCIAL.test(h)) { var l = (a[i].getAttribute('aria-label') || a[i].textContent || 'Social').trim(); a[i].removeAttribute('href'); a[i].removeAttribute('target');
        a[i].setAttribute('aria-label', l.replace(/ \(not available yet\)$/, '') + ' (not available yet)'); a[i].setAttribute('role', 'link'); a[i].setAttribute('aria-disabled', 'true'); a[i].setAttribute('data-fx-unavailable', ''); a[i].title = 'Not available yet'; }
      else if (false && /^tel:\+?97140000000$/.test(h)) {   // 2026-11-30 owner: phone shown again
       if (!hydrated(a[i])) { pendingFix = true; continue; } a[i].removeAttribute('href'); a[i].textContent = 'Not yet available'; a[i].setAttribute('data-fx-unavailable', ''); }
      else if (h === '/forex' && /compare account types/i.test(a[i].textContent)) a[i].setAttribute('href', '/account-type');
      else if (/read more/i.test(a[i].textContent) && /^\/blog\//.test(h) && !a[i].getAttribute('aria-label')) { var t = null; for (var up = a[i].parentElement, n = 0; up && !t && n < 8; up = up.parentElement, n++) t = up.querySelector('h2, h3, h4'); if (t) a[i].setAttribute('aria-label', 'READ MORE: ' + t.textContent.trim()); }
    }
    // live chat was announced as "Available 24/7" with no service behind it
    var sp = document.querySelectorAll('main span, main p');
    for (var j = 0; j < sp.length; j++) if (false && /^Available 24\/7 via website and mobile app$/.test(sp[j].textContent.trim())) {   // 2026-11-30 owner: shown again
       if (hydrated(sp[j])) sp[j].textContent = 'Not yet available'; else pendingFix = true; }
    if (pendingFix) { pendingFix = false; setTimeout(fixups, 300); }   // React has not taken that text over yet: try again shortly
    // accessible names (2026-11-29, axe label-content-name-mismatch): a button / link whose aria-label does not contain
    // its visible text (labels left over from copied CTAs, toggles, blog tags) is named by its visible text instead
    var named = document.querySelectorAll('button[aria-label], a[aria-label]');
    for (var q = 0; q < named.length; q++) {
      var el = named[q], vis = (el.textContent || '').replace(/\s+/g, ' ').trim(), lab = el.getAttribute('aria-label') || '';
      if (vis && vis.length > 1 && lab.toLowerCase().indexOf(vis.toLowerCase()) < 0 && !el.hasAttribute('data-fx-unavailable')) el.setAttribute('aria-label', vis);
    }
    // scrollable tables reachable with the keyboard (axe scrollable-region-focusable)
    var sc = document.querySelectorAll('[class*="__tableUi"], [class*="__tableWrapper"]');
    for (var z = 0; z < sc.length; z++) if (!sc[z].hasAttribute('tabindex')) { sc[z].setAttribute('tabindex', '0'); sc[z].setAttribute('role', 'region'); var cap = sc[z].closest('section'); var hh = cap && cap.querySelector('h2'); sc[z].setAttribute('aria-label', hh ? hh.textContent.trim() : 'Table'); }
    // skip link for keyboard users
    // tabindex 0: Safari's default ("Press Tab to highlight each item" off) skips plain links with Tab; the skip link
    // must still be the first Tab stop there (WebKit check 2026-11-29)
    if (!document.querySelector('.fx-skip')) { var k = document.createElement('a'); k.className = 'fx-skip'; k.href = '#main'; k.tabIndex = 0; k.textContent = 'Skip to content'; document.body.insertBefore(k, document.body.firstChild); }
  }
  addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var un = t.closest('a[data-fx-unavailable]'); if (un) { e.preventDefault(); e.stopPropagation(); return; }
    var sk = t.closest('a.fx-skip'); if (sk) { e.preventDefault(); var m = document.querySelector('main:not([hidden]), [role="main"]'); if (m) { if (!m.hasAttribute('tabindex')) m.setAttribute('tabindex', '-1'); m.focus(); m.scrollIntoView(); } return; }
    var cmp = t.closest('a[href="/account-type"], a[href="/forex"]'); if (cmp && /compare account types/i.test(cmp.textContent) && location.pathname === '/company') { e.preventDefault(); e.stopPropagation(); location.assign('/account-type'); }
  }, true);
  function later() { setTimeout(fixups, 60); setTimeout(fixups, 700); }
  if (document.readyState === 'complete') later(); else addEventListener('load', later);
  addEventListener('popstate', later);
  ['pushState', 'replaceState'].forEach(function (k) { var o = history[k]; history[k] = function () { var r = o.apply(this, arguments); later(); return r; }; });
})();

/* Hero entrance (2026-11-30, restore-hero-entrance.mjs): while the loading gate is closed the hero items wait at their
   start position (html.fx-bg-wait rules in fxlyf-perf.css). Right after the gate opens the page script can block the
   main thread for ~0.5 s, and a fade started at that moment had finished before the next frame was drawn. So the
   items are held one more class (fx-hero-hold) until two animation frames have really run, then the entrance plays. */
(function () {
  var H = document.documentElement;
  if (!H.classList.contains('fx-bg-wait') || H.classList.contains('fx-hero-hold')) return;
  H.classList.add('fx-hero-hold');
  function release() { requestAnimationFrame(function () { requestAnimationFrame(function () { H.classList.remove('fx-hero-hold'); }); }); }
  var mo = new MutationObserver(function () { if (!H.classList.contains('fx-bg-wait')) { mo.disconnect(); release(); } });
  mo.observe(H, { attributes: true, attributeFilter: ['class'] });
  setTimeout(function () { mo.disconnect(); H.classList.remove('fx-hero-hold'); }, 20000);   // never keep the hero hidden
})();

/* Premium header (2026-11-30, styles: fxlyf-header-premium.css -> fxlyf-perf.css). Scroll down past the hero area:
   the header glides away (html.fx-hdr-hide); scroll up: it glides back.
   It stays while a menu is open or keyboard focus is inside it. Page load: one entrance (html.fx-hdr-in), held paused
   while the loading gate hides the page so it plays where it can be seen. */
(function () {
  if (window.__fxHdrPremium) return; window.__fxHdrPremium = 1;
  var H = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function hdr() { return document.querySelector('header[class*="header-module-scss-module__ME5lHG__header"]'); }
  if (!reduce.matches && H.classList.contains('fx-bg-wait')) {
    H.classList.add('fx-hdr-in');   // paused by CSS while the gate hides the page
    setTimeout(function () { H.classList.remove('fx-hdr-in'); }, 20000);
    var mo = new MutationObserver(function () {
      if (H.classList.contains('fx-bg-wait') || H.classList.contains('fx-hero-hold')) return;
      mo.disconnect(); setTimeout(function () { H.classList.remove('fx-hdr-in'); }, 2200);
    });
    mo.observe(H, { attributes: true, attributeFilter: ['class'] });
  }
  var anchor = Math.max(0, window.scrollY), hidden = false, raf = 0, TOP = 160;
  function busy() {
    var h = hdr(); if (!h) return false;
    if (h.querySelector('[aria-expanded="true"]')) return true;
    var a = document.activeElement; return !!(a && a !== document.body && h.contains(a) && a.matches(':focus-visible'));
  }
  function setHidden(v) { if (v === hidden) return; hidden = v; H.classList.toggle('fx-hdr-hide', v); }
  function tick() {
    raf = 0;
    var y = Math.max(0, window.scrollY);
    if (reduce.matches || y < TOP || busy()) { setHidden(false); anchor = y; return; }
    // Measure reversals from the last high or low point so small trackpad movements can't flicker the header.
    anchor = hidden ? Math.max(anchor, y) : Math.min(anchor, y);
    if (hidden ? anchor - y >= 10 : y - anchor >= 16) { setHidden(!hidden); anchor = y; }
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(tick); }
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('pageshow', function (e) {
    if (e.persisted) { anchor = Math.max(0, window.scrollY); setHidden(false); }
  });
  reduce.addEventListener('change', schedule);
  addEventListener('focusin', function (e) {
    var h = hdr();
    if (h && h.contains(e.target)) { anchor = Math.max(0, window.scrollY); setHidden(false); }
  }, true);
})();

/* Page changes appear complete at once (2026-11-30): the hero fade-in plays only on the first page opened. A link
   click / Back / Forward sets html.fx-nav-instant (rules written by restore-hero-entrance.mjs) so the next page shows
   picture, text and buttons in the same frame; it is removed again 1.5 s after that page is shown, so hover effects
   of the same items (e.g. the Terms summary cards) work normally. */
(function () {
  var H = document.documentElement, offT = 0;
  function off() { clearTimeout(offT); offT = setTimeout(function () { if (!H.classList.contains('fx-bg-wait')) H.classList.remove('fx-nav-instant'); else off(); }, 1500); }
  function on() { H.classList.add('fx-nav-instant'); var from = location.pathname, t0 = Date.now();
    (function wait() { if ((location.pathname !== from && !H.classList.contains('fx-bg-wait')) || Date.now() - t0 > 6000) return off(); setTimeout(wait, 50); })(); }
  addEventListener('click', function (e) { var a = e.target && e.target.closest && e.target.closest('a[href]'); if (a && a.origin === location.origin && a.pathname !== location.pathname) on(); }, true);
  addEventListener('popstate', on, true);
})();

/* Smooth page changes (2026-11-30, owner: "go deeply and solve the glitch"): the loading gate hides a page that has a
   moving WebGL background (Company, Contact, Home, ...) until that background has drawn, so between two pages the screen
   showed one plain black frame. Each in-site router change now runs inside a View Transition: the browser keeps
   showing the OLD page until the new one is complete (gate open), then cross-fades in ~0.3 s. Nothing else changes;
   browsers without View Transitions, and reduced motion, keep the old behaviour. */
(function () {
  var D = document, H = D.documentElement;
  if (window.__fxVtPatched || typeof D.startViewTransition !== 'function') return; window.__fxVtPatched = 1;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  // the DOM of the new page is in: end the frozen "update" phase quickly (the page must keep drawing - the gate waits
  // for the new page's WebGL background to draw a frame, which cannot happen while the update phase freezes rendering)
  function domMoved(from, done) {
    var t0 = Date.now(), seen = 0;
    (function poll() {
      seen = location.pathname !== from ? seen + 1 : 0;
      if (seen >= 1 || Date.now() - t0 > 1500) return done();
      setTimeout(poll, 20);
    })();
  }
  // the old page stays on top as a still picture (the cross-fade paused at its start) while the new page draws below
  // it; when the gate shows the new page (complete, with its background), the cross-fade plays
  function gateOpen(done) {
    var t0 = Date.now();
    (function poll() {
      if (!H.classList.contains('fx-bg-wait') || Date.now() - t0 > 3000) return requestAnimationFrame(done);
      setTimeout(poll, 16);
    })();
  }
  function patch() {
    var r = window.next && window.next.router; if (!r || r.__fxVt || typeof r.push !== 'function') return;
    var push = r.push.bind(r); r.__fxVt = 1;
    r.push = function () {
      var args = arguments, from = location.pathname, vt;
      try { vt = D.startViewTransition(function () { return new Promise(function (res) { push.apply(null, args); domMoved(from, res); }); }); }
      catch (e) { return push.apply(null, args); }
      vt.ready.then(function () {
        var list = H.getAnimations({ subtree: true }).filter(function (an) { return an.effect && /view-transition/.test(an.effect.pseudoElement || ''); });
        list.forEach(function (an) { an.pause(); });
        gateOpen(function () { list.forEach(function (an) { an.play(); }); });
      }).catch(function () {});
    };
  }
  addEventListener('click', patch, true);
  addEventListener('pointerdown', patch, true);
})();

/* Partners stats count-in, as on Account Types (2026-11-30, owner: "mark part up and add animation like account types
   page type"). Account Types' row fades up and its figures count to their value (0.8 -> 0.0 PIPS, 1:0 -> 1:2000, ...)
   over ~1.5 s, with the unit as a small lime accent. Partners' row already fades up (the page's own motion); this adds
   the rest: "80%" counts 0 -> 80, "0s" counts 10 -> 0, the words "Instant" / "Unlimited" settle letter by letter in the
   same time; "%" and "s" become the lime accent (CSS in fx-bg/partner/partner-hero.css). Starts when the row is on
   screen and starting to fade in; only after React owns the row (editing earlier = React #418). Text nodes are kept
   (only their value changes), and every figure ends on the page's own text. Reduced motion: final values at once. */
(function () {
  'use strict';
  if (window.__fxIbStats) return;
  window.__fxIbStats = true;
  var D = document, STRIP = '[class*="introducingHero-module-scss-module__DQ8N8G__statsStrip"]', NUM = '[class*="__statNumber"]';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DUR = 1600, UP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', LO = 'abcdefghijklmnopqrstuvwxyz';
  var ease = function (t) { return 1 - Math.pow(1 - t, 4); };
  var owned = function (n) { if (!n) return false; for (var k in n) if (k.indexOf('__reactFiber$') === 0) return true; return false; };
  function plan(el) {
    var node = el.firstChild;
    if (!node || node.nodeType !== 3) return null;
    var text = node.nodeValue, m = /^(\d+(?:\.\d+)?)(\D*)$/.exec(text);
    if (m) {
      var to = parseFloat(m[1]), dec = (m[1].split('.')[1] || '').length, from = to === 0 ? 10 : 0;
      if (m[2] && !el.querySelector('.fx-ib-acc')) {
        node.nodeValue = m[1];
        var acc = D.createElement('span'); acc.className = 'fx-ib-acc'; acc.textContent = m[2]; el.appendChild(acc);
      }
      return { num: true, node: node, end: m[1], draw: function (p) { node.nodeValue = (from + (to - from) * ease(p)).toFixed(dec); } };
    }
    var last = -1;
    return { node: node, end: text, draw: function (p) {
      var f = Math.floor(p * 18); if (f === last && p < 1) return; last = f;   // letters change ~11x/s, not every frame
      var k = Math.floor(ease(p) * text.length), s = text.slice(0, k);
      for (var i = k; i < text.length; i++) { var c = text[i]; s += c === ' ' ? c : (c === c.toLowerCase() ? LO : UP)[(Math.random() * 26) | 0]; }
      node.nodeValue = s;
    } };
  }
  function run(strip) {
    strip.setAttribute('data-fx-count', '1');
    var items = [].map.call(strip.querySelectorAll(NUM), plan).filter(Boolean);
    var finish = function () { items.forEach(function (it) { it.node.nodeValue = it.end; }); };
    if (reduce || !items.length) return finish();
    items.forEach(function (it) { if (it.num) it.draw(0); });   // figures wait at their start; words stay readable until the count
    var go = function () {
      var t0 = 0, waited = performance.now();
      (function frame() {
        if (!strip.isConnected) return;
        var now = performance.now();   // one clock (a rAF timestamp can be earlier than performance.now())
        if (!t0) {   // wait for the row's own fade-in to begin (at most 3 s)
          if (parseFloat(getComputedStyle(strip).opacity) < 0.05 && now - waited < 3000) return requestAnimationFrame(frame);
          t0 = now;
        }
        var p = Math.max(0, Math.min(1, (now - t0) / DUR));
        items.forEach(function (it) { it.draw(p); });
        if (p < 1) requestAnimationFrame(frame); else finish();
      })();
    };
    if (!window.IntersectionObserver) return go();
    var io = new IntersectionObserver(function (es) {   // play it where it is seen (phones: the row is below the picture)
      if (es.some(function (e) { return e.intersectionRatio >= 0.6; })) { io.disconnect(); go(); }
    }, { threshold: [0, 0.6, 1] });
    io.observe(strip);
  }
  var tries = 0, timer = 0;
  function scan() {
    timer = 0;
    var s = D.querySelector(STRIP);
    if (!s || s.hasAttribute('data-fx-count')) { tries = 0; return; }
    var n = s.querySelector(NUM);
    if (n && owned(s) && owned(n)) { tries = 0; return run(s); }
    if (++tries < 500) timer = setTimeout(scan, 30);   // hydration attaches React without a DOM change: poll (15 s max)
  }
  var soon = function () { if (!timer) timer = setTimeout(scan, 30); };
  var start = function () { scan(); new MutationObserver(soon).observe(D.body, { childList: true, subtree: true }); };
  if (D.readyState !== 'loading') start(); else D.addEventListener('DOMContentLoaded', start, { once: true });
})();

/* Blog stats row up + count-in, as on Account Types (2026-11-30, owner: "same for Blog page"). The row (built by
   fx-bg/blog/blog-hero.js under the whole hero) sat ~100 px under the buttons because the F emblem column is taller than
   the text; Account Types has it 54 px under the buttons. Desktop: the row alone is moved up to 54 px under the buttons
   (CSS `translate`, so the headline, picture and tags do not move; never above the picture's box), measured again when
   the hero changes size. Then, as on Account Types, the row fades up when it is on screen and its figures count in
   (8 -> 0..8, 5 -> 0..5, 5–8 min, Oct 1..16); units stay. Reduced motion: placed, no motion. */
(function () {
  'use strict';
  if (window.__fxBlogStats) return;
  window.__fxBlogStats = true;
  var D = document, H = D.documentElement, P = 'blogHero-module-scss-module__TTXdiG__';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desk = window.matchMedia ? matchMedia('(min-width: 1025px)') : { matches: true };
  var DUR = 1200, ease = function (t) { return 1 - Math.pow(1 - t, 3); };
  function place(row) {
    var hero = row.closest('[class*="' + P + 'blogBanner"]');
    var btns = hero && hero.querySelector('.fx-blog-actions'), img = hero && hero.querySelector('[class*="' + P + 'imageWrapper"]');
    var off = 0;
    if (desk.matches && btns && btns.offsetParent) {
      // layout positions (offsetTop ignores transforms), so the entrance motions of the row, the buttons or the picture
      // never change the result
      var top = function (n) { var y = 0; for (; n; n = n.offsetParent) y += n.offsetTop; return y; };
      var line = top(row);
      off = Math.min(0, top(btns) + btns.offsetHeight + 54 - line);
      if (img) off = Math.max(off, top(img) + img.offsetHeight - line);   // never over the picture
      off = Math.round(Math.min(0, off));
    }
    row.setAttribute('data-fx-off', off);
    row.style.translate = off ? '0 ' + off + 'px' : '';
  }
  function count(row) {
    var parts = [].map.call(row.querySelectorAll('.fx-blog-stat__value'), function (v) {
      var node = v.firstChild; if (!node || node.nodeType !== 3) return null;
      var text = node.nodeValue, toks = text.split(/(\d+)/), dated = false; if (/[A-Za-z\u2013-]/.test(text)) return null; // dates / ranges only fade in with the row
      if (toks.length < 2) return null;
      return { node: node, end: text, draw: function (p) {
        node.nodeValue = toks.map(function (t, i) { if (i % 2 === 0) return t; var to = +t, from = dated ? 1 : 0; return String(Math.round(from + (to - from) * ease(p))); }).join('');
      } };
    }).filter(Boolean);
    parts.forEach(function (it) { it.draw(0); });
    var t0 = performance.now();
    (function frame() {
      if (!row.isConnected) return;
      var p = Math.max(0, Math.min(1, (performance.now() - t0) / DUR));
      parts.forEach(function (it) { it.draw(p); });
      if (p < 1) requestAnimationFrame(frame); else parts.forEach(function (it) { it.node.nodeValue = it.end; });
    })();
  }
  // the row's own entrance, in Account Types' order (owner: "blog page add proper animation"): the row waits hidden
  // 30 px low until the headline has faded in, then slides up and fades in while the figures count. Set as inline
  // !important, because the site's hero entrance (fxlyf-perf.css, opacity/transform/transition !important) would
  // otherwise show the row together with - and before - the headline. Released when done (same end values).
  var imp = function (s, k, v) { if (v === '') s.removeProperty(k); else s.setProperty(k, v, 'important'); };
  function enter(row) {
    var s = row.style, hero = row.closest('[class*="' + P + 'blogBanner"]'), h1 = hero && hero.querySelector('h1');
    imp(s, 'transition', 'none'); imp(s, 'opacity', '0'); imp(s, 'transform', 'translateY(30px)');
    var go = function () {
      if (!row.isConnected) return;
      var t0 = performance.now();
      (function wait() {   // background gate open, then the headline in (at most 2.5 s)
        if (!row.isConnected) return;
        var held = H.classList.contains('fx-bg-wait'), shown = !h1 || parseFloat(getComputedStyle(h1).opacity) > 0.95;
        if ((held || !shown) && performance.now() - t0 < 2500) return setTimeout(wait, 40);
        imp(s, 'transition', 'opacity .6s cubic-bezier(.25, .46, .45, .94), transform .9s cubic-bezier(.22, 1, .36, 1)');
        void row.offsetWidth;   // start from the hidden state
        imp(s, 'opacity', '1'); imp(s, 'transform', 'none');
        count(row);
        setTimeout(function () { imp(s, 'transition', ''); imp(s, 'opacity', ''); imp(s, 'transform', ''); }, 1000);
      })();
    };
    if (!window.IntersectionObserver) return go();
    var io = new IntersectionObserver(function (es) {   // play it where it is seen (phones: the row is below the picture)
      if (es.some(function (e) { return e.intersectionRatio >= 0.6; })) { io.disconnect(); go(); }
    }, { threshold: [0, 0.6, 1] });
    io.observe(row);
  }
  function take(row) {
    row.setAttribute('data-fx-count', '1');
    place(row);
    if (window.ResizeObserver) {
      var hero = row.closest('[class*="' + P + 'blogBanner"]'), raf = 0;
      var ro = new ResizeObserver(function () { if (!row.isConnected) return ro.disconnect(); if (!raf) raf = requestAnimationFrame(function () { raf = 0; place(row); }); });
      ro.observe(hero || row); var g = hero && hero.querySelector('[class*="' + P + 'grid"]'); if (g) ro.observe(g);
    }
    if (!reduce) enter(row);
  }
  // the row is inserted by blog-hero.js; take it in the same task (before it is painted), so it never shows low first
  function scan() { var r = D.querySelector('.fx-blog-stats:not([data-fx-count])'); if (r) take(r); }
  var start = function () { scan(); new MutationObserver(scan).observe(D.body, { childList: true, subtree: true }); };
  if (D.readyState !== 'loading') start(); else D.addEventListener('DOMContentLoaded', start, { once: true });
})();
