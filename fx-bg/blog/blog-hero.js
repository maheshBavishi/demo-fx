/* FXLYF Blog hero (2026-11-26): the buttons, stats row and glass tags the other heroes have (see blog-hero.css).
   Everything shown comes from the page itself: the number of articles, the topics, the reading times and the latest
   date of the article list below, so it stays true when articles change. "Browse Insights" scrolls to that list;
   "Open Live Account" gets the site's usual notice (fxlyf-actions.js handles buttons with that label).
   Added once React has committed the hero (adding earlier would break hydration), at once when an in-app navigation
   brings the Blog page (from the mutation callback, so before that frame is painted). Loaded on every page (small),
   so it is ready before the Blog page is opened. fxlyf-bg-ready holds a direct visit until the parts are in. */
(function () {
  'use strict';
  if (window.__fxBlogHero) return;
  window.__fxBlogHero = true;
  var P = 'blogHero-module-scss-module__TTXdiG__', L = 'blogList-module-scss-module__SJJH5G__';
  // badge icons from the owner's spec (fxlyfinsightsheroemblem.tsx): [tile background, icon colour, 24x24 path]
  var ICON = {
    'forex strategies': ['rgba(56, 189, 248, 0.14)', '#7DD3FC', 'M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 14.93V18h-2v-1.07A4.5 4.5 0 0 1 7.5 13h2a2.5 2.5 0 0 0 5 0c0-1.38-1.12-2-2.8-2.45C9.42 10 7.5 9.1 7.5 6.8A4.28 4.28 0 0 1 11 2.93V2h2v.95A4.3 4.3 0 0 1 16.3 6.5h-2a2.3 2.3 0 0 0-4.6 0c0 1.2 1 1.75 2.7 2.2 2.3.6 4.1 1.55 4.1 4.1a4.4 4.4 0 0 1-3.5 4.13Z'],
    'market analysis': ['rgba(197, 237, 81, 0.15)', '#C5ED51', 'M4 19h16v2H2V3h2v16Zm3.5-4.5 3.5-4 3 2.5 4.5-6 1.6 1.2-5.8 7.8-3.1-2.6-2.3 2.6-1.4-1.5Z'],
    'platforms & tools': ['rgba(244, 63, 94, 0.16)', '#FB7185', 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-5v2h3v2H8v-2h3v-2H6a2 2 0 0 1-2-2V6Zm2 0v9h12V6H6Z']
  };
  var ICON_DEFAULT = ICON['market analysis'];
  function icon(topic) {
    var d = ICON[topic.toLowerCase()] || ICON_DEFAULT, NS = 'http://www.w3.org/2000/svg';
    var tile = el('span', 'fx-blog-tag__icon'); tile.style.background = d[0];
    var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('fill', d[1]); svg.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(NS, 'path'); p.setAttribute('d', d[2]); svg.appendChild(p); tile.appendChild(svg);
    return tile;
  }

  // (2026-11-27: the TSX pointer tilt was removed - the emblem moves like the other heroes' pictures, in CSS)

  // a badge opens its topic in the article list below (the list's own topic button), then scrolls there
  function openTopic(topic) {
    var list = document.querySelector('[class*="' + L + 'blogSection"]'); if (!list) return;
    var btns = list.querySelectorAll('[class*="' + L + 'categoryBtn"]');
    var hit = null;
    for (var i = 0; i < btns.length; i++) if (txt(btns[i]).toLowerCase() === topic.toLowerCase()) { hit = btns[i]; break; }
    // a topic already shown stays shown (no second click); keyboard focus moves to that topic button, so Tab carries on
    // into the filtered articles instead of jumping back up to the hero
    if (hit) { if (!/active/i.test(hit.className) && hit.getAttribute('aria-pressed') !== 'true') hit.click(); try { hit.focus({ preventScroll: true }); } catch (e) { hit.focus(); } }
    list.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }

  function committed(el) {   // React's own "mounted" test (see fx-bg-local-director.js)
    var k = Object.keys(el).filter(function (x) { return x.indexOf('__reactFiber$') === 0; })[0]; if (!k) return false;
    var node = el[k], f;
    if (!node.alternate) { for (f = node; f; f = f.return) { if (f.flags & 4098) return false; node = f; } }
    else while (node.return) node = node.return;
    return node.tag === 3;
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function txt(n) { return (n && n.textContent || '').replace(/\s+/g, ' ').trim(); }

  // what the article list says
  function facts(list) {
    var out = { count: 0, topics: [], perTopic: {}, minRead: 0, maxRead: 0, latest: null };
    if (!list) return out;
    var c = list.querySelector('[class*="' + L + 'articlesCount"]');
    var cards = list.querySelectorAll('[class*="' + L + 'leadCard"], [class*="' + L + 'subCard"], [class*="' + L + 'blogCard"]');
    out.count = parseInt(txt(c), 10) || cards.length;
    var btns = list.querySelectorAll('[class*="' + L + 'categoryBtn"]');
    for (var i = 0; i < btns.length; i++) { var t = txt(btns[i]); if (t && !/^all$/i.test(t)) out.topics.push(t); }
    var pills = list.querySelectorAll('[class*="' + L + 'categoryBadge"], [class*="' + L + 'thumbPill"]');
    for (var j = 0; j < pills.length; j++) { var k = txt(pills[j]); out.perTopic[k] = (out.perTopic[k] || 0) + 1; }
    var meta = list.querySelectorAll('[class*="' + L + 'dateMeta"], [class*="' + L + 'cardMeta"]'), best = 0;
    for (var m = 0; m < meta.length; m++) {
      var s = txt(meta[m]), r = /(\d+)\s*min/i.exec(s), d = /([A-Z][a-z]{2})\s+(\d{1,2}),\s*(\d{4})/.exec(s);
      if (r) { var n = +r[1]; out.minRead = out.minRead ? Math.min(out.minRead, n) : n; out.maxRead = Math.max(out.maxRead, n); }
      if (d) { var t2 = Date.parse(d[1] + ' ' + d[2] + ', ' + d[3]); if (t2 > best) { best = t2; out.latest = d; } }
    }
    return out;
  }

  function build(hero) {
    if (hero.querySelector('.fx-blog-actions')) return;
    var col = hero.querySelector('[class*="' + P + 'contentCol"]'), grid = hero.querySelector('[class*="' + P + 'grid"]');
    // badges go next to the picture (siblings, as the other heroes' floating cards), not inside the floating picture
    var pic = hero.querySelector('[class*="' + P + 'imageWrapper"]') || hero.querySelector('[class*="' + P + 'floatingGraphic"]');
    if (!col || !grid) return;
    var list = document.querySelector('[class*="' + L + 'blogSection"]'), f = facts(list);

    var actions = el('div', 'fx-blog-actions'); actions.setAttribute('data-fx-hero-extra', '');
    var browse = el('a', 'fx-blog-btn', 'Browse Insights'); browse.href = '#insights';
    browse.addEventListener('click', function (e) {
      var target = document.querySelector('[class*="' + L + 'blogSection"]'); if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    });
    var open = el('button', 'fx-blog-btn fx-blog-btn--ghost', 'Open Live Account'); open.type = 'button';
    actions.appendChild(browse); actions.appendChild(open);
    col.appendChild(actions);

    var stats = el('ul', 'fx-blog-stats'); stats.setAttribute('aria-label', 'Fxlyf Insights at a glance');
    function stat(value, unit, label) {
      var li = el('li', 'fx-blog-stat'), v = el('span', 'fx-blog-stat__value', value);
      if (unit) v.appendChild(el('span', 'fx-blog-stat__unit', unit));
      li.appendChild(v); li.appendChild(el('span', 'fx-blog-stat__label', label)); stats.appendChild(li);
    }
    if (f.count) stat(String(f.count), '', 'Insights published');
    if (f.topics.length) stat(String(f.topics.length), '', 'Research topics');
    if (f.maxRead) stat(f.minRead === f.maxRead ? String(f.maxRead) : f.minRead + '–' + f.maxRead, 'min', 'Reading time');
    if (f.latest) stat(f.latest[1] + ' ' + f.latest[2], f.latest[3], 'Latest insight');
    // under the whole hero (text and picture), as on Account Types (phones: after the picture)
    if (stats.children.length) grid.parentNode.insertBefore(stats, grid.nextSibling);

    // the article list's headings as on the other pages: the last word in the lime gradient ("Quick links",
    // "Latest Articles"); same text, only that word wrapped
    var heads = list ? list.querySelectorAll('[class*="' + L + 'titleWrap"] h2, [class*="' + L + 'latestHeader"] h3') : [];
    for (var hi = 0; hi < heads.length; hi++) {
      var hd = heads[hi], tn = hd.firstChild;
      if (hd.childNodes.length !== 1 || !tn || tn.nodeType !== 3 || hd.querySelector('.fx-accent')) continue;
      var words = tn.nodeValue.replace(/\s+$/, '').split(' '); if (words.length < 2) continue;
      var last = words.pop(), acc = el('span', 'fx-accent', last);
      tn.nodeValue = words.join(' ') + ' '; hd.appendChild(acc);
    }

    // glass tags: the three topics with the most articles
    if (pic) {
      var top = Object.keys(f.perTopic).sort(function (a, b) { return f.perTopic[b] - f.perTopic[a]; }).slice(0, 3);
      top.forEach(function (topic, i) {
        var sub = f.perTopic[topic] + (f.perTopic[topic] === 1 ? ' Insight' : ' Insights');
        var tag = el('button', 'fx-blog-tag fx-blog-tag--' + 'abc'.charAt(i)); tag.type = 'button';
        tag.setAttribute('aria-label', topic + ' — ' + sub);
        tag.appendChild(icon(topic));
        var tx = el('span', 'fx-blog-tag__text');
        tx.appendChild(el('span', 'fx-blog-tag__title', topic));
        tx.appendChild(el('span', 'fx-blog-tag__sub', sub));
        tag.appendChild(tx);
        tag.addEventListener('click', function () { openTopic(topic); });
        pic.appendChild(tag);
      });
    }
  }

  function hero() {
    var h = document.querySelector('[class*="' + P + 'blogBanner"]');
    return h && !h.closest('[data-fx-bg-probe]') ? h : null;
  }
  var until = 0, t = 0;
  function check() {   // until the hero is committed (15 s at most per page)
    clearTimeout(t);
    var h = hero(); if (!h) return;
    if (h.querySelector('.fx-blog-actions')) return;
    if (committed(h) || performance.now() > until) { build(h); return; }
    t = setTimeout(check, 50);
  }
  var path = location.pathname;
  function start() {
    until = performance.now() + 15000; check();
    new MutationObserver(function () {
      if (location.pathname !== path) { path = location.pathname; until = performance.now() + 15000; }
      var h = hero(); if (h && !h.querySelector('.fx-blog-actions')) check();
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})();
