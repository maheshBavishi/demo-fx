'use client';
// Framer-motion behaviours of the original site that RevealObserver / CSS do not cover (inventory of the
// captured JS chunks, 2026-11-22: 8 replaying entrances, 1 scroll-linked animation, 10 hover lifts):
// 1. Replaying entrances (original: whileInView with viewport {once:false}): "Why Choose Us" header + cards
//    and the "Simple 3-Step Setup" header, step rows and connectors play their entrance every time they come
//    into view and reset only after they have cleared the viewport.
// 2. "Institutional Terminal" laptop (original: useScroll offset ["start 85%","center center"] + useSpring
//    stiffness 90 / damping 22): it tilts up from rotateX 48deg, grows from 0.86 and rises 50px while the
//    section scrolls in; the screen glare fades out and the shadow widens.
// Reduced motion: everything in its final state, as in the original.
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

const M = (mod: string, key: string) => `.${mod}-module-scss-module__${key}`;
const REPEAT = [
  M('whyFxlyf', 'ZVQp3a__header'),
  M('whyFxlyf', 'ZVQp3a__card'),
  M('stepsToAutomated', 'RdRPFq__header'),
  M('stepsToAutomated', 'RdRPFq__stepRow'),
  M('stepsToAutomated', 'RdRPFq__connectorRow'),
].join(', ');
const PT = 'poweredTrading-module-scss-module__WFhPBa__';

export default function MotionExtras() {
  const router = useRouter();
  useEffect(() => {
    const win = window as Window & { __fxWarmRoute?: (path: string) => void };
    win.__fxWarmRoute = (path: string) => { router.prefetch(path); };
    return () => { delete win.__fxWarmRoute; };
  }, [router]);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cleanups: (() => void)[] = [];

    // ---- 1. replaying entrances ----
    const groups = new Map<Element, HTMLElement[]>();
    const repeatObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const targets = groups.get(entry.target) ?? [];
        targets.forEach((target, i) => {
          target.style.setProperty('--fx-delay', entry.isIntersecting ? `${Math.min(i, 3) * 55}ms` : '0ms');
          target.toggleAttribute('data-shown', entry.isIntersecting);
          target.toggleAttribute('data-seen', entry.isIntersecting);
        });
      }
    }, { rootMargin: '64px 0px' });
    const scan = () => {
      if (reduce) return;
      for (const el of groups.keys()) {
        if (!el.isConnected) { repeatObserver.unobserve(el); groups.delete(el); }
      }
      document.querySelectorAll<HTMLElement>(REPEAT).forEach((el) => {
        if (groups.has(el)) return;
        const targets = [...el.querySelectorAll<HTMLElement>('[data-reveal=""]')];
        if (el.matches('[data-reveal=""]')) targets.unshift(el);
        targets.forEach((target) => target.setAttribute('data-reveal-repeat', ''));
        groups.set(el, targets);
        repeatObserver.observe(el);
      });
    };

    // ---- 2. scroll-linked laptop ----
    type Laptop = { section: HTMLElement; box: HTMLElement; glare: HTMLElement | null; shadow: HTMLElement | null; v: number; vel: number; top: number; h: number };
    const laptops: Laptop[] = [];
    function measure(l: Laptop) { const r = l.section.getBoundingClientRect(); l.top = r.top + window.scrollY; l.h = r.height; }
    // page height or section size changed (images, fonts, content above): offsets are stale -> measure once, after layout
    const remeasure = new ResizeObserver(() => { for (const l of laptops) if (l.section.isConnected) measure(l); kick(); });
    remeasure.observe(document.documentElement);
    const findLaptops = () => {
      document.querySelectorAll<HTMLElement>(`.${PT}poweredTrading`).forEach((section) => {
        if (laptops.some((l) => l.section === section)) return;
        const box = section.querySelector<HTMLElement>(`.${PT}laptopContainer`);
        if (!box) return;
        const l: Laptop = { section, box, glare: section.querySelector(`.${PT}screenGlareOverlay`), shadow: section.querySelector(`.${PT}laptopShadow`), v: -1, vel: 0, top: 0, h: 0 };
        measure(l); laptops.push(l); remeasure.observe(section);
      });
    };
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const apply = (l: Laptop, p: number) => {
      // springs on rotateX / scale / y / glare; shadow follows progress directly (as in the original)
      l.box.style.transform = `translateY(${lerp(50, 0, l.v)}px) scale(${lerp(0.86, 1, l.v)}) rotateX(${lerp(48, 0, l.v)}deg)`;
      if (l.glare) l.glare.style.opacity = String(l.v < 0.7 ? lerp(0.55, 0.2, l.v / 0.7) : lerp(0.2, 0, (l.v - 0.7) / 0.3));
      if (l.shadow) { l.shadow.style.transform = `scaleX(${lerp(0.75, 1, p)})`; l.shadow.style.opacity = String(lerp(0.2, 0.55, p)); }
    };
    // Position from a cached page offset (2026-11-25, smoother scrolling): measuring the section every frame forced a
    // full page layout per frame while the home chart's labels change. Re-measured when the page or window resizes.
    const progress = (l: Laptop) => {
      const vh = window.innerHeight, top = l.top - window.scrollY;
      const start = 0.85 * vh, end = 0.5 * vh - l.h / 2;          // section top at 85% → section centre at viewport centre
      return Math.min(1, Math.max(0, (start - top) / (start - end)));
    };
    let raf = 0, last = 0;
    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
      let moving = false;
      for (const l of laptops) {
        if (!l.section.isConnected) continue;
        const p = progress(l);
        if (l.v < 0) l.v = p;                                   // first frame: no spring from 0
        const acc = 90 * (p - l.v) - 22 * l.vel;                // spring: stiffness 90, damping 22, mass 1
        l.vel += acc * dt; l.v += l.vel * dt;
        if (Math.abs(p - l.v) > 0.0005 || Math.abs(l.vel) > 0.0005) moving = true; else { l.v = p; l.vel = 0; }
        apply(l, p);
      }
      if (moving) raf = requestAnimationFrame(tick); else last = 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const setupLaptops = () => {
      findLaptops();
      if (reduce) for (const l of laptops) { l.box.style.transform = 'none'; if (l.glare) l.glare.style.opacity = '0'; if (l.shadow) { l.shadow.style.transform = 'none'; l.shadow.style.opacity = '0.55'; } }
      else kick();
    };

    // ---- 3. hover lifts (original: whileHover). Web Animations on the separate `translate` / `scale`
    // properties, so the captured CSS hover transitions (border colour, shadow, transform) stay untouched. ----
    const HOVER: { sel: string; y?: number; scale?: number; ms: number; shadow?: string }[] = [
      { sel: M('contentSection', 'vHfrvG__statItem'), y: -3, ms: 250 },
      { sel: M('whyTradeForex', '1r9vZq__cardItem'), y: -3, ms: 250 },
      { sel: M('ourValues', 'mqaf1G__cardBox'), y: -3, ms: 250 },
      { sel: M('whyFxlyf', 'ZVQp3a__card'), y: -3, ms: 220 },
      { sel: M('contactHero', 'kCjsEG__grid'), y: -3, ms: 250 },
      { sel: M('otherWays', 'gE2xGG__items'), y: -3, ms: 250 },
      { sel: M('whyYumePrime', 'MV_Sga__mainGrid'), y: -4, ms: 300, shadow: '0 16px 36px rgba(11, 22, 56, 0.08)' },
      { sel: M('whyYumePrime', 'MV_Sga__box'), y: -4, ms: 300, shadow: '0 16px 36px rgba(11, 22, 56, 0.08)' },
      { sel: M('marketOverview', '7Ui-Ha__card'), y: -3, ms: 280 },
      { sel: `${M('ourValues', 'mqaf1G__imgWrap')} img`, scale: 1.018, ms: 300 },
    ];
    const canHover = window.matchMedia('(hover: hover)').matches;
    const lift = (el: HTMLElement, h: (typeof HOVER)[number], on: boolean) => {
      const end: Keyframe = h.scale ? { scale: String(on ? h.scale : 1) } : { translate: `0 ${on ? h.y : 0}px` };
      if (h.shadow && on) end.boxShadow = h.shadow;
      const cs = getComputedStyle(el);
      const start: Keyframe = h.scale ? { scale: cs.scale === 'none' ? '1' : cs.scale } : { translate: cs.translate === 'none' ? '0 0' : cs.translate };
      if (h.shadow) start.boxShadow = cs.boxShadow;
      el.getAnimations().forEach((a) => { if ((a as Animation & { id: string }).id === 'fx-lift') a.cancel(); });
      if (!on && h.shadow) { delete start.boxShadow; }
      const a = el.animate([start, end], { duration: h.ms, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: on ? 'forwards' : 'none' });
      a.id = 'fx-lift';
    };
    // every hover element around the pointer reacts, also nested ones (e.g. an image inside a lifting card),
    // as each framer-motion element did on its own
    const hoverOf = (t: EventTarget | null) => {
      const found = new Map<HTMLElement, (typeof HOVER)[number]>();
      if (t instanceof Element) for (const h of HOVER) { const el = t.closest<HTMLElement>(h.sel); if (el) found.set(el, h); }
      return found;
    };
    const onMove = (from: EventTarget | null, to: EventTarget | null) => {
      const before = hoverOf(from), after = hoverOf(to);
      for (const [el, h] of after) if (!before.has(el)) lift(el, h, true);
      for (const [el, h] of before) if (!after.has(el)) lift(el, h, false);
    };
    const onOver = (e: PointerEvent) => { if (e.pointerType === 'mouse') onMove(e.relatedTarget, e.target); };
    const onOut = (e: PointerEvent) => { if (e.pointerType === 'mouse' && !e.relatedTarget) onMove(e.target, null); };   // pointer left the page
    if (canHover && !reduce) {
      document.addEventListener('pointerover', onOver);
      document.addEventListener('pointerout', onOut);
      cleanups.push(() => { document.removeEventListener('pointerover', onOver); document.removeEventListener('pointerout', onOut); });
    }

    scan(); setupLaptops();
    if (!reduce) {
      window.addEventListener('scroll', kick, { passive: true });
      window.addEventListener('resize', kick);
      cleanups.push(() => { window.removeEventListener('scroll', kick); window.removeEventListener('resize', kick); remeasure.disconnect(); });
    }
    // new content after client-side navigation
    let pending = 0;
    const mo = new MutationObserver(() => { if (!pending) pending = window.setTimeout(() => { pending = 0; scan(); setupLaptops(); }, 100); });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { mo.disconnect(); remeasure.disconnect(); clearTimeout(pending); repeatObserver.disconnect(); cancelAnimationFrame(raf); cleanups.forEach((c) => c()); };
  }, []);
  return null;
}
