// Blog article hero background animation (2026-12-02, owner: "coming perfect background now; in the background add
// animation"). Adds .fxa (styles in article-motion.css) into the article hero after React has hydrated it. All
// positions are picture pixels (1536x1024) MEASURED from each article's picture (sharp luminance analysis):
// highlights [x,y,r], floor band [top,bottom], object boxes, lit lines (glint paths). Nothing follows the mouse.
// SOURCE file: article-motion.js is generated from this by build-article-motion.mjs (it fills in THEMES).
(function () {
  if (window.__fxArticleMotion) return; window.__fxArticleMotion = 1;
  var THEMES = {"institutional":{"acc":"197 237 81","hl":[[80,404,46],[222,512,29],[22,118,34],[1410,242,33],[1368,612,22],[1240,760,18]],"floor":[770,1000],"obj":[[0,0,376,775],[1177,0,1535,830]],"paths":[[[1521,92],[1502,132],[1466,162],[1430,194],[1387,236]],[[0,85],[138,184],[284,291]],[[1190,613],[1211,585],[1349,534],[1418,520],[1520,498]]]},"liquidity":{"acc":"130 222 196","hl":[[166,220,35],[36,474,34],[110,356,16],[1310,734,27],[1336,394,22],[1494,444,51]],"floor":[805,965],"obj":[[0,0,332,810],[1211,0,1535,830]],"paths":[[[4,303],[96,337],[177,437],[206,571]],[[1296,527],[1380,456],[1476,418],[1520,403]],[[1278,803],[1317,680],[1456,633],[1520,616]]]},"risk":{"acc":"236 198 122","hl":[[284,356,34],[204,718,38],[122,492,30],[1382,342,38],[1290,540,29],[1440,476,19]],"floor":[880,1024],"obj":[[0,0,305,900],[1238,0,1535,900]],"paths":[[[145,32],[205,124],[260,242],[286,341],[293,422],[280,608],[226,821],[162,902]],[[1529,229],[1471,292],[1394,346],[1388,388],[1361,538],[1361,708],[1361,854]]]},"platforms":{"acc":"176 204 236","hl":[[168,254,16],[204,722,19],[98,828,28],[1402,690,28],[1330,816,22],[1382,278,26]],"floor":[840,1000],"obj":[[0,130,214,845],[1226,200,1535,845]],"paths":[[[0,127],[189,265],[212,489],[206,723]],[[1520,212],[1375,279],[1322,336],[1279,485],[1228,672]],[[1228,672],[1392,692],[1526,688]]]},"metals":{"acc":"236 198 122","hl":[[56,122,35],[202,508,46],[102,322,48],[1514,158,49],[1344,348,33],[1490,278,51]],"floor":[775,1000],"obj":[[0,84,393,800],[1181,102,1535,790]],"paths":[[[144,141],[171,148],[212,281]],[[244,510],[301,554],[326,644]],[[1389,148],[1337,276]],[[1334,348],[1316,398],[1298,486]]]},"automation":{"acc":"197 237 81","hl":[[1298,474,33],[1460,190,15],[1342,294,19],[138,330,13],[138,450,13],[8,342,14]],"floor":[765,965],"obj":[[0,0,168,720],[1148,40,1535,860]],"paths":[[[1242,526],[1340,552],[1428,581],[1508,607]],[[1268,854],[1268,789],[1280,772],[1300,727],[1341,717]],[[96,312],[95,392],[94,438],[94,532],[94,588]]]},"candlesticks":{"acc":"236 198 122","hl":[[1484,352,47],[1484,602,26],[1382,686,17],[174,418,33],[172,676,20],[90,154,21]],"floor":[765,990],"obj":[[0,22,271,770],[1276,74,1535,770]],"paths":[[[1523,77],[1524,196],[1477,208],[1487,384],[1480,604]],[[142,312],[142,395],[168,403],[179,524],[169,678]],[[1382,364],[1374,504],[1380,688]]]},"macro":{"acc":"130 222 196","hl":[[90,502,30],[94,802,18],[202,660,14],[1314,424,32],[1360,228,18],[1402,332,43]],"floor":[830,1010],"obj":[[0,21,253,840],[1254,90,1535,910]],"paths":[[[1494,113],[1396,189],[1329,264],[1275,380],[1258,549],[1283,651],[1322,794]],[[16,247],[102,296],[184,363],[231,441],[251,549]],[[16,419],[84,469],[157,532],[242,597]]]}};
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
