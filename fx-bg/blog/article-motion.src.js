// Blog article hero background animation (2026-12-02, owner: "coming perfect background now; in the background add
// animation"). Adds .fxa (styles in article-motion.css) into the article hero after React has hydrated it. All
// positions are picture pixels (1536x1024) MEASURED from each article's picture (sharp luminance analysis):
// highlights [x,y,r], floor band [top,bottom], object boxes, lit lines (glint paths). Nothing follows the mouse.
// SOURCE file: article-motion.js is generated from this by build-article-motion.mjs (it fills in THEMES).
(function () {
  if (window.__fxArticleMotion) return; window.__fxArticleMotion = 1;
  var THEMES = /*THEMES*/{};
  var HERO = '[class$="__detailsHero"]';
  function hasFiber(n) { if (!n) return false; for (var k in n) if (k.indexOf('__reactFiber$') === 0) return true; return false; }
  function el(cls, parent, vars) { var d = document.createElement('div'); d.className = cls; if (vars) for (var k in vars) d.style.setProperty(k, vars[k]); parent.appendChild(d); return d; }
  var made = {};
  // a glint path: Catmull-Rom curve through the measured points, sampled by length, sine in-out over 34 % of the cycle
  function glintKf(name, pts) {
    if (made[name]) return; made[name] = 1;
    var P = [pts[0]].concat(pts, [pts[pts.length - 1]]), dense = [], i, k;
    for (i = 1; i < P.length - 2; i++) for (k = 0; k < 8; k++) {
      var t = k / 8, t2 = t * t, t3 = t2 * t, p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
      dense.push([0, 1].map(function (j) { return 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3); }));
    }
    dense.push(pts[pts.length - 1]);
    var cum = [0]; for (i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
    var L = cum[cum.length - 1] || 1;
    function at(d) { var i = 1; while (i < cum.length - 1 && cum[i] < d) i++; var f = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1);
      return [dense[i - 1][0] + (dense[i][0] - dense[i - 1][0]) * f, dense[i - 1][1] + (dense[i][1] - dense[i - 1][1]) * f]; }
    var fr = [], N = 24;
    for (var n = 0; n <= N; n++) {
      var tau = n / N, e = 0.5 - 0.5 * Math.cos(Math.PI * tau), d = e * L, p = at(d), a = at(Math.max(0, d - 5)), b = at(Math.min(L, d + 5));
      var ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
      var op = tau < .14 ? Math.sin(tau / .14 * Math.PI / 2) : tau > .82 ? Math.cos((tau - .82) / .18 * Math.PI / 2) : 1;
      fr.push((tau * 34).toFixed(2) + '%{transform:translate(calc(var(--u) * ' + p[0].toFixed(1) + '),calc(var(--u) * ' + p[1].toFixed(1) + ')) rotate(' + ang.toFixed(1) + 'deg);opacity:' + Math.max(0, op).toFixed(3) + '}');
    }
    var last = pts[pts.length - 1];
    fr.push('100%{transform:translate(calc(var(--u) * ' + last[0] + '),calc(var(--u) * ' + last[1] + '));opacity:0}');
    var st = document.createElement('style'); st.textContent = '@keyframes ' + name + '{' + fr.join('') + '}'; document.head.appendChild(st);
  }
  function build(main, hero) {
    var name = main.getAttribute('data-fx-article-theme'), T = THEMES[name]; if (!T) return;
    var fxa = document.createElement('div'); fxa.className = 'fxa'; fxa.setAttribute('aria-hidden', 'true');
    fxa.style.setProperty('--fxa-acc', T.acc);
    var art = el('fxa__art', fxa), inn = el('fxa__in', art);
    // 1) light sweep over the metal / glass
    var sheen = el('fxa__sheen', inn);
    el('fxa__band', sheen, { '--sx0': -700, '--sx1': 1700, '--fxa-d1': '1.5s' });
    // 2) glints along the lit lines, taking turns over a 12 s cycle
    var paths = T.paths.filter(function (p) { return p.length > 1; }), cyc = 12;
    paths.forEach(function (pts, i) { var kf = 'fxa-g-' + name + '-' + i; glintKf(kf, pts);
      el('fxa__glint', inn, { '--kf': kf, '--gc': cyc + 's', '--gd': (0.8 + i * cyc / Math.max(1, paths.length)).toFixed(2) + 's' }); });
    // 3) breathing highlights
    T.hl.forEach(function (h, i) { el('fxa__spec', inn, { '--x': h[0], '--y': h[1], '--r': Math.max(26, Math.min(90, h[2] * 1.6)).toFixed(0), '--sd': (i * 1.37 % 9).toFixed(2) + 's' }); });
    // 4) floor shimmer under each object
    var fy = Math.round(T.floor[0] + (T.floor[1] - T.floor[0]) * 0.28);
    T.obj.forEach(function (o, i) { var cx = Math.round((o[0] + o[2]) / 2), w = Math.max(160, o[2] - o[0]);
      el('fxa__floor', inn, { '--x': cx, '--y': fy, '--f0': -Math.round(w * .35), '--f1': Math.round(w * .35), '--fc': (15 + i * 5) + 's', '--fd': (2.5 + i * 6) + 's' }); });
    // 5) slow dust near the objects (never in the title area)
    for (var m = 0; m < 10; m++) {
      var o = T.obj[m % T.obj.length], top = Math.max(60, o[1]), bot = Math.min(T.floor[0], o[3]);
      var x = o[0] + ((m * 0.618034) % 1) * (o[2] - o[0]), y = top + ((m * 0.41421 + .2) % 1) * Math.max(40, bot - top);
      el('fxa__mote', inn, { '--x': x.toFixed(0), '--y': y.toFixed(0), '--md': (17 + (m % 5) * 2.6).toFixed(1) + 's', '--ml': (-(m * 2.3) % 19).toFixed(1) + 's',
        '--mx': ((m % 2 ? 1 : -1) * (8 + (m % 4) * 5)) + 'px', '--my': (-(30 + (m % 3) * 20)) + 'px', '--ms': (1.6 + (m % 3) * .7).toFixed(1) + 'px' });
    }
    hero.insertBefore(fxa, hero.firstChild);
    requestAnimationFrame(function () { requestAnimationFrame(function () { fxa.classList.add('fxa--on'); }); });
  }
  var t0 = 0;
  function tryStart() {
    var main = document.querySelector('main.fx-article-premium[data-fx-article-theme]'); if (!main) { t0 = 0; return; }
    var hero = main.querySelector(HERO); if (!hero || hero.querySelector(':scope > .fxa')) return;
    if (!t0) t0 = performance.now();
    if (hasFiber(hero) || performance.now() - t0 > 12000) { build(main, hero); return; }
    setTimeout(tryStart, 200);
  }
  function start() { tryStart(); var mt = 0; new MutationObserver(function () { clearTimeout(mt); mt = setTimeout(tryStart, 120); }).observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})();
