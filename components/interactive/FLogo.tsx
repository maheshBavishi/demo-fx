'use client';
// Home hero: the live 3D F logo (ported from the local site's fxlyf-old-f-logo.js).
//
// The F is a separate prebuilt 3D scene served from /fx-scene/ (public/). It is loaded into an iframe so the
// 3D engine runs in its own process and the page never waits for it; it fades in when the scene reports
// "ready", pauses while the hero is off screen, draws at 30 fps while scrolling, and receives pointer
// movement so the F reacts to the mouse. Messages are exchanged with postMessage and checked by origin.
//
// Scene origin:
// - NEXT_PUBLIC_FX_SCENE_ORIGIN if set (e.g. a scene subdomain), otherwise
// - on localhost / 127.0.0.1 the OTHER local address (separate browser process), otherwise
// - this site's own origin.
import { useEffect, useRef } from 'react';

function sceneOrigin(): string {
  const configured = (process.env.NEXT_PUBLIC_FX_SCENE_ORIGIN || '').replace(/\/+$/, '');
  if (/^https?:\/\/[^/]+$/.test(configured)) return configured;
  const { hostname: hn, protocol, port } = window.location;
  if (hn === 'localhost' || hn === '127.0.0.1') return `${protocol}//${hn === 'localhost' ? '127.0.0.1' : 'localhost'}${port ? ':' + port : ''}`;
  return window.location.origin;
}

export default function FLogo() {
  const layerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Off unless NEXT_PUBLIC_FX_SCENE=on: the prebuilt scene only starts with its original site's page data
    // (/_payload.json, third-party content that is not published — see docs/FXLYF-COMPLIANCE-MATRIX.md
    // A9). Without it, it downloaded ~1.6 MB on every home visit and never appeared.
    if (process.env.NEXT_PUBLIC_FX_SCENE !== 'on') return;
    const layer = layerRef.current, stage = stageRef.current, hero = layer?.parentElement;
    if (!layer || !stage || !hero) return;
    const ORIGIN = sceneOrigin();
    let frame: HTMLIFrameElement | null = null, ready = false, visible = true, paused = false, dead = false;
    let pending: { clientX: number; clientY: number; touch?: boolean } | null = null, inside = false, scrolling = false;
    let scrollT: ReturnType<typeof setTimeout> | undefined, resizeT: ReturnType<typeof setTimeout> | undefined, startT: ReturnType<typeof setTimeout> | undefined;
    let lastScroll = 0;

    const layout = () => {
      const r = hero.getBoundingClientRect(); if (!r.width || !r.height) return;
      const slot = hero.querySelector('[class*="animationWrapper"]'); const sl = slot?.getBoundingClientRect();
      if (!sl || sl.width < 60 || sl.height < 60) return;
      const twoCol = sl.left - r.left > r.width * 0.35;
      const fh = twoCol ? Math.min(r.height * 0.46, r.width * 0.3) : Math.min(300, r.width * 0.62);
      layer.style.setProperty('--cx', `${sl.left - r.left + sl.width / 2}px`);
      layer.style.setProperty('--cy', `${sl.top - r.top + sl.height / 2}px`);
      layer.style.setProperty('--fh', `${fh}px`);
    };
    // only after the scene said "ready": before that the frame may still show about:blank (or a failed load)
    // whose origin differs from ORIGIN, and the browser reports every such message as an error
    const post = (m: object) => { if (ready) frame?.contentWindow?.postMessage(m, ORIGIN); };
    const setPaused = (p: boolean) => { if (p === paused) return; paused = p; post({ fx: p ? 'pause' : 'resume' }); layer.classList.toggle('is-paused', p); };
    const onMessage = (e: MessageEvent) => {
      if (!frame || e.source !== frame.contentWindow || e.origin !== ORIGIN) return;
      if (e.data && e.data.fx === 'ready' && !ready) {
        ready = true; layer.classList.add('is-live');
        if (paused) post({ fx: 'pause' });   // the hero left the screen while the scene was loading
      }
    };
    const flush = () => {
      const e = pending; pending = null;
      if (!e || paused || !frame) return;
      const r = frame.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (x >= 0 && y >= 0 && x <= r.width && y <= r.height) {
        if (!inside) post({ fx: 'pointer', type: 'enter', x, y, touch: !!e.touch });
        post({ fx: 'pointer', type: 'move', x, y, touch: !!e.touch });
        inside = true;
      } else if (inside) { inside = false; post({ fx: 'pointer', type: 'leave', x, y, touch: !!e.touch }); }
    };
    const onMove = (e: { clientX: number; clientY: number; touch?: boolean }) => { if (paused || !frame) return; if (!pending) requestAnimationFrame(flush); pending = e; };
    const onPointer = (e: PointerEvent) => onMove(e);
    const onTouch = (e: TouchEvent) => { const t = e.touches && e.touches[0]; if (t) onMove({ clientX: t.clientX, clientY: t.clientY, touch: true }); };
    const onScroll = () => {
      lastScroll = Date.now();
      if (!scrolling) { scrolling = true; post({ fx: 'scroll', on: true }); }
      clearTimeout(scrollT);
      scrollT = setTimeout(() => { scrolling = false; post({ fx: 'scroll', on: false }); }, 180);
    };
    const onResize = () => { clearTimeout(resizeT); resizeT = setTimeout(layout, 100); };

    // load the scene at a calm moment: hero on screen, page not being scrolled
    const start = () => {
      if (frame || dead) return;
      const calm = visible && !document.hidden && Date.now() - lastScroll > 700;
      if (!calm) { startT = setTimeout(start, 250); return; }
      const go = () => {
        if (frame || dead) return;
        frame = document.createElement('iframe');
        frame.title = 'FXLYF logo';
        frame.setAttribute('aria-hidden', 'true');
        frame.setAttribute('tabindex', '-1');
        // the file itself: Next.js redirects "/fx-scene/" to "/fx-scene" (no trailing slash) and does not serve
        // a folder's index.html, so the directory address would load the site's 404 page into the frame
        frame.src = ORIGIN + '/fx-scene/index.html';
        stage.appendChild(frame);
      };
      go();   // start the F right away (it loads in its own process); was an idle wait of up to 600 ms
    };

    const io = new IntersectionObserver((en) => { visible = en[0].isIntersecting; setPaused(!visible); }, { rootMargin: '80px 0px' });
    io.observe(hero);
    const ro = new ResizeObserver(onResize); ro.observe(hero);
    window.addEventListener('message', onMessage);
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('touchmove', onTouch, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    layout();
    const relayout = setTimeout(layout, 1200);   // after the hero entrance has settled
    start();

    // back/forward cache: a running 3D frame would keep the page out of it; take it down when hidden
    const onPageHide = () => { if (frame) { frame.src = 'about:blank'; frame.remove(); frame = null; ready = false; layer.classList.remove('is-live'); } };
    const onPageShow = (e: PageTransitionEvent) => { if (e.persisted) start(); };
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);

    return () => {
      dead = true;
      clearTimeout(startT); clearTimeout(scrollT); clearTimeout(resizeT); clearTimeout(relayout);
      io.disconnect(); ro.disconnect();
      window.removeEventListener('message', onMessage);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('touchmove', onTouch);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      if (frame) { try { frame.src = 'about:blank'; } catch { /* ignore */ } frame.remove(); }
      layer.classList.remove('is-live', 'is-paused');
    };
  }, []);

  return (
    <div ref={layerRef} data-fx-flayer="" className="fx-flayer" aria-hidden="true">
      <div ref={stageRef} className="fx-fstage" />
    </div>
  );
}
