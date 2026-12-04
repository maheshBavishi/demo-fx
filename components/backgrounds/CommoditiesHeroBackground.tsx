// Commodities page hero background: the owner's copper-contour artwork (fxlyf-commodities-background-8k.zip,
// 2026-11-24; design/fx-bg-commodities/), images built by scripts/build-commodities-background.mjs, with a premium
// animation layer (styles/fx-commodities-hero.css), fading in softly over the still picture:
// - light on the real copper lines only (masked by com-lines.webp): energy pulses expanding through the oval rings,
//   a light orbiting the rings, comets running along the straight copper lines of the sky
// - the 8 copper glow points pulsing with flare streaks, star glints on the lines
// - the blue smoke drifting (com-haze.webp), a soft glow now and then in the clouds, meteors crossing the sky
// - rising embers, a breathing glow on the copper plain, a slow camera drift
// - (2026-11-25) stars twinkling in the sky, a water-like shimmer on the copper plain, a light passing over the dunes. No pointer parallax: the owner wants the
//   background to stay put when the mouse moves (2026-11-25).
// Rendered inside the hero on the server, so the picture is in the first HTML. Values that look random come from a
// fixed seed: server and client render the same markup.
// The local reference site has the same layer as fx-bg/commodities/commodities-hero.js + .css; keep both in step.
import type { CSSProperties } from 'react';
import '@/styles/fx-commodities-hero.css';

const W = 1672, H = 941;
// the copper glow points of the artwork (measured on the source)
const POINTS = [[717, 511], [745, 649], [791, 755], [1258, 456], [1608, 360], [1554, 586], [1483, 784], [1097, 866]] as const;
// straight copper lines of the sky (measured on the artwork): a comet runs along each [x1, y1, x2, y2, seconds, delay]
const COMETS = [[1030, 497, 1690, 380, 9, 2], [610, 441, 975, 371, 11, 5.5], [660, 509, 830, 521, 8, 3.8], [1470, 582, 1645, 591, 10, 7], [860, 516, 995, 481, 12, 9]] as const;
// meteors: start point (% of the artwork), path length (% of its width), angle, seconds, delay
const METEORS = [[96, 6, 24, -18, 14, 4], [84, 15, 20, -22, 21, 11], [71, 3, 26, -15, 27, 19]] as const;
// star glints: bright spots on the copper lines (picked from com-lines.webp)
const GLINTS = [[689, 656], [775, 542], [869, 814], [884, 639], [963, 559], [1054, 835], [1244, 891], [1505, 864], [1586, 764], [1648, 640], [1400, 431], [880, 386]] as const;

function seeded(seed: number) {
  return (a: number, b: number) => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return a + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (b - a);
  };
}
const rnd = seeded(20261124);
const css = (o: Record<string, string>) => o as CSSProperties;
const pc = (v: number) => v.toFixed(3) + '%';
// same draw order as the local script, so both get the same "random" values
const POINT_DATA = POINTS.map(([x, y]) => ({ x, y, pd: rnd(2.6, 4.8).toFixed(2) + 's', pl: (-rnd(0, 5)).toFixed(2) + 's', fd: rnd(6, 11).toFixed(2) + 's', fl: (-rnd(0, 11)).toFixed(2) + 's' }));
const COMET_DATA = COMETS.map(([x1, y1, x2, y2, d, l]) => {
  const len = Math.hypot(x2 - x1, y2 - y1), head = 140;
  return css({ '--x': pc(x1 / W * 100), '--y': pc(y1 / H * 100), '--w': pc(len / W * 100), '--a': (Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI).toFixed(2) + 'deg',
    '--hw': pc(head / len * 100), '--tr': pc(len / head * 100), '--d': d + 's', '--l': l + 's' });
});
const METEOR_DATA = METEORS.map(([x, y, w, a, d, l]) => css({ '--x': (x - w) + '%', '--y': y + '%', '--w': w + '%', '--a': a + 'deg', '--d': d + 's', '--l': l + 's' }));
const GLINT_DATA = GLINTS.map(([x, y]) => css({ '--x': pc(x / W * 100), '--y': pc(y / H * 100), '--gd': rnd(5, 9.5).toFixed(2) + 's', '--gl': (-rnd(0, 9)).toFixed(2) + 's' }));
const EMBERS = Array.from({ length: 22 }, () => css({
  '--x': rnd(44, 98).toFixed(1) + '%', '--y': rnd(58, 98).toFixed(1) + '%', '--s': rnd(2, 4.6).toFixed(1) + 'px', '--eo': rnd(.35, .85).toFixed(2),
  '--ex': rnd(-30, 50).toFixed(0) + 'px', '--ey': (-rnd(90, 220)).toFixed(0) + 'px', '--ed': rnd(7, 14).toFixed(1) + 's', '--el': (-rnd(0, 14)).toFixed(1) + 's',
}));
// stars in the dark sky, top right (drawn after the embers so the earlier values stay the same)
const STARS = Array.from({ length: 18 }, () => css({
  '--x': rnd(56, 98).toFixed(1) + '%', '--y': rnd(2, 36).toFixed(1) + '%', '--s': rnd(1.6, 3.4).toFixed(1) + 'px', '--so': rnd(.35, .9).toFixed(2),
  '--sd': rnd(3, 7).toFixed(1) + 's', '--sl': (-rnd(0, 7)).toFixed(1) + 's',
}));
// the backdrop: AVIF + WebP from 960 to 7680 px wide (scripts/build-commodities-background.mjs); the stage covers the
// hero (as wide as the hero, or 1.78 x its height), so phones pick by about 1.8 x the screen height
const COM_WIDTHS = [960, 1672, 2560, 3344, 5120, 7680];
const srcset = (ext: string) => COM_WIDTHS.map((w) => `/fx-bg/commodities/com-bg-${w}.${ext} ${w}w`).join(', ');
const SIZES = '(min-aspect-ratio: 1672/941) 100vw, 178vh';

export default function CommoditiesHeroBackground() {
  return (
    <div className="cmf" aria-hidden="true">
      <div className="cmf__par">
        <div className="cmf__stage">
          {/* the stage covers the hero: as wide as the hero, or as wide as 1.78 x its height on tall screens */}
          <picture>
            <source type="image/avif" srcSet={srcset('avif')} sizes={SIZES} />
            <img className="cmf__img" alt="" width={W * 2} height={H * 2} decoding="sync" fetchPriority="high"
              src="/fx-bg/commodities/com-bg-1672.webp" srcSet={srcset('webp')} sizes={SIZES} />
          </picture>
          <div className="cmf__fx">
            <div className="cmf__sky">
              <div className="cmf__haze cmf__haze--a" />
              <div className="cmf__haze cmf__haze--b" />
              <div className="cmf__storm" />
              {STARS.map((style, i) => <div key={i} className="cmf__star" style={style} />)}
            </div>
            {METEOR_DATA.map((style, i) => <div key={i} className="cmf__meteor" style={style}><i /></div>)}
            <div className="cmf__glow" />
            <div className="cmf__dunes"><i /></div>
            <div className="cmf__plain"><i /><i /></div>
            <div className="cmf__flow">
              <div className="cmf__flow-base" />
              <div className="cmf__pulse" />
              <div className="cmf__pulse cmf__pulse--2" />
              <div className="cmf__orbit"><div className="cmf__orbit-arm" /></div>
              {COMET_DATA.map((style, i) => <div key={i} className="cmf__comet" style={style}><i /></div>)}
            </div>
            <svg className="cmf__svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" focusable="false">
              <defs>
                <radialGradient id="cmf-pt">
                  <stop offset="0" stopColor="#ffe2b0" stopOpacity=".95" />
                  <stop offset=".3" stopColor="#ff9a48" stopOpacity=".45" />
                  <stop offset="1" stopColor="#ff7a2a" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="cmf-flare">
                  <stop offset="0" stopColor="#fff6e6" stopOpacity="1" />
                  <stop offset=".35" stopColor="#ffc27a" stopOpacity=".55" />
                  <stop offset="1" stopColor="#ff8a3a" stopOpacity="0" />
                </radialGradient>
              </defs>
              {POINT_DATA.map((p) => (
                <g key={`${p.x}-${p.y}`}>
                  <circle className="cmf__pt-glow" cx={p.x} cy={p.y} r={16} style={css({ '--pd': p.pd, '--pl': p.pl })} />
                  <ellipse className="cmf__pt-flare" cx={p.x} cy={p.y} rx={70} ry={2.2} style={css({ '--fd': p.fd, '--fl': p.fl })} />
                  <circle className="cmf__pt-core" cx={p.x} cy={p.y} r={1.6} />
                </g>
              ))}
            </svg>
            {GLINT_DATA.map((style, i) => <div key={i} className="cmf__glint" style={style} />)}
            {EMBERS.map((style, i) => <div key={i} className="cmf__ember" style={style} />)}
          </div>
        </div>
      </div>
      <div className="cmf__shade" />
    </div>
  );
}
