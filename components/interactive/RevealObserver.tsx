'use client';
// Scroll-in entrance for every element marked data-reveal (the original used framer-motion "whileInView",
// once). Elements are visible until this script starts; it then hides (without a fade) only what is below the
// viewport, which fades/slides in when it enters. Elements that enter together are staggered slightly. New content
// (client-side navigation) is picked up automatically.
// A fast fling can carry an element from below the viewport to above it between two frames; the
// IntersectionObserver never reports it then, so on scroll anything the viewport has already passed over
// (above the lowest point reached so far) is shown too.
// Without JavaScript a <noscript> rule in the layout shows everything.
import { useEffect } from 'react';

export default function RevealObserver() {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Timing as in the original (start 8% inside the viewport, up to 420 ms stagger). Tried 2026-11-25: starting before
    // the viewport made every entrance (some with a blur) play on screen during fast scrolls - 20-40 dropped frames per
    // 10 s scroll instead of 0-2 - and did not help the elements still hidden at very high speed (replaying entrances).
    const show = (el: Element, i = 0) => {
      (el as HTMLElement).style.setProperty('--fx-delay', `${Math.min(i, 3) * 55}ms`);
      el.setAttribute('data-shown', '');
    };
    const pending = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      let i = 0;
      for (const e of entries) {
        const repeat = e.target.hasAttribute('data-reveal-repeat');
        if (!repeat && !e.isIntersecting) continue;
        if (!repeat) show(e.target, i++);
        io.unobserve(e.target);
        pending.delete(e.target);
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    // Elements are visible until this script arms them (see styles/reconstruction.css). Arming reads every position in one
    // batch, then writes: what is on or above the screen stays visible (it has been seen; no late entrance), what is
    // below is hidden WITHOUT a fade (data-reveal-arming switches transitions off for that one style change) and plays
    // its entrance when it scrolls in. Elements without a box yet (a hidden preserved page) are hidden and observed.
    const arm = (els: Element[]) => {
      if (!els.length) return;
      if (reduce) { els.forEach((el) => show(el)); return; }
      const vh = window.innerHeight, rects = els.map((el) => el.getBoundingClientRect());
      const html = document.documentElement;
      html.setAttribute('data-reveal-arming', '');
      const waiting: Element[] = [];
      els.forEach((el, i) => {
        const r = rects[i], boxed = r.width > 0 || r.height > 0;
        if (boxed && r.top < vh) el.setAttribute('data-shown', '');
        else { el.setAttribute('data-reveal-wait', ''); waiting.push(el); }
      });
      if (waiting.length) void getComputedStyle(waiting[0]).opacity;   // apply the hidden state while transitions are off
      html.removeAttribute('data-reveal-arming');
      for (const el of waiting) { pending.add(el); io.observe(el); }
    };
    const scan = (root: ParentNode) => {
      arm([...root.querySelectorAll('[data-reveal=""]:not([data-shown]):not([data-reveal-wait])')]);
    };
    // At most ~4 checks a second (2026-11-25, smoother scrolling): measuring every waiting element on every scroll
    // frame forced a page layout per frame. The IntersectionObserver reveals what comes into view; this only catches
    // what a fast fling skipped (already above the viewport), so a short delay is invisible.
    let frame = 0, timer = 0, reached = 0;
    const check = () => {
      if (frame || timer || !pending.size) return;
      timer = window.setTimeout(() => { timer = 0; frame = requestAnimationFrame(() => {
        frame = 0;
        for (const el of pending) {
          if (!el.isConnected || el.hasAttribute('data-reveal-repeat')) { pending.delete(el); io.unobserve(el); continue; }
          const r = el.getBoundingClientRect();
          if (!r.width && !r.height) continue;   // hidden (e.g. a preserved page that is not shown)
          if (r.top + window.scrollY < reached) { show(el); io.unobserve(el); pending.delete(el); }
        }
      }); }, 250);
    };
    const onScroll = () => { reached = Math.max(reached, window.scrollY + window.innerHeight * 0.92); check(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    // offscreen footer artwork: loaded once the footer comes within ~2 screens (CSS: styles/reconstruction.css)
    const near = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.setAttribute('data-fx-near', ''); near.unobserve(e.target); }
    }, { rootMargin: '1600px 0px 1600px 0px' });
    document.querySelectorAll('footer').forEach((f) => near.observe(f));
    scan(document);
    let path = location.pathname;
    const mo = new MutationObserver((records) => {
      // a new page (client navigation): what the visitor scrolled past belonged to the previous page. Keyed on
      // the address, not on a <main> being inserted: streaming can insert the same page's <main> late.
      if (location.pathname !== path) { path = location.pathname; reached = window.scrollY + window.innerHeight * 0.92; }
      const added: Element[] = [];
      for (const r of records) r.addedNodes.forEach((n) => {
        if (n.nodeType !== 1) return;
        const el = n as Element;
        if (el.matches('[data-reveal=""]:not([data-shown]):not([data-reveal-wait])')) added.push(el);
        added.push(...el.querySelectorAll('[data-reveal=""]:not([data-shown]):not([data-reveal-wait])'));
      });
      arm(added);
      check();   // content added after the visitor already scrolled past its position (client re-render)
    });
    mo.observe(document.body, { childList: true, subtree: true });
    document.documentElement.setAttribute('data-reveal-ready', '');   // lets automated tests wait for this
    return () => { io.disconnect(); near.disconnect(); mo.disconnect(); window.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame); clearTimeout(timer); };
  }, []);
  return null;
}
