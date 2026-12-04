/*
  FXLYF trading background · plain SVG + JavaScript
  Open index.html, then press Space or click to preview. R restores the still.
  All coordinates are artboard pixels. Each candle and bar has its own SVG node.

  Examples to run in the browser console:
    FXLYF.seek(0.45)                   // scrub the included chart reveal
    FXLYF.play()                       // resume from that frame
    FXLYF.reset()                      // return to the reference composition
    FXLYF.candles[24].animate(
      [{ transform: "scaleY(1)" }, { transform: "scaleY(1.35)" }],
      { duration: 650, direction: "alternate", iterations: 2 }
    )
    FXLYF.useVectorColors(true)        // use editable SVG colors for the marks
  Use FXLYF.volumeBars, FXLYF.channelLines, FXLYF.waves or FXLYF.grid to
  animate those layers directly. The demo plays once per activation.
*/
(() => {
  "use strict";

  // Edit these settings or the growthCurve() below to customize the animation.
  const SETTINGS = {
    durationMs: 6500,
    growthFraction: 0.065,  // Fraction of the timeline each mark takes to appear.
    autoplay: false,        // The default opening frame matches the supplied image.
    vectorColors: false     // true uses the SVG fills declared in the HTML's CSS.
  };

  function initialize() {
    const svg = document.getElementById("market-scene");
    const candles = [...svg.querySelectorAll("#candles .candle")];
    const volumeBars = [...svg.querySelectorAll("#volume .volume-bar")];
    const channelLines = [...svg.querySelectorAll("#channels .channel-line")];
    const channelWindow = document.getElementById("channel-window");
    const width = svg.viewBox.baseVal.width;
    const params = new URLSearchParams(window.location.search);
    const stage = document.getElementById("stage");
    const controller = document.getElementById("playback");
    // fit=cover fills the frame; anchor=bottom keeps the volume bars on the bottom edge and crops the top instead
    if (params.get("fit") === "cover") svg.setAttribute("preserveAspectRatio",
      params.get("anchor") === "bottom" ? "xMidYMax slice" : "xMidYMid slice");

    // Each chart mark grows around its open. Volume marks grow from their baseline.
    const marks = [...candles, ...volumeBars].map(element => ({
      wrapper: element.parentElement,
      anchorY: Number(element.dataset.open ?? element.dataset.baseline),
      start: Number(element.dataset.x) / width * (1 - SETTINGS.growthFraction),
      scale: 1
    }));
    let progress = 1;
    let running = false;
    let frameRequest = 0;
    let startedAt = 0;

    const clamp = n => Math.max(0, Math.min(1, n));
    const growthCurve = t => t * t * (3 - 2 * t);

    function drawFrame(value) {
      progress = clamp(value);
      for (const mark of marks) {
        const local = clamp((progress - mark.start) / SETTINGS.growthFraction);
        const scale = growthCurve(local);
        if (scale === mark.scale) continue;
        mark.scale = scale;
        // Explicit SVG coordinates keep every mark on its baseline, even inside
        // a resized hero. The inner candle/bar is free for your own animations.
        if (scale === 1) mark.wrapper.removeAttribute("transform");
        else {
          const rise = mark.anchorY * (1 - scale);
          mark.wrapper.setAttribute("transform", "matrix(1 0 0 " + scale + " 0 " + rise + ")");
        }
        if (scale === 0) mark.wrapper.setAttribute("visibility", "hidden");
        else mark.wrapper.removeAttribute("visibility");
      }
      const sweep = Math.min(width, width * progress / (1 - SETTINGS.growthFraction));
      channelWindow.setAttribute("width", String(sweep));
    }

    function updateControl() {
      controller.setAttribute("aria-label", running ? "Pause chart animation" :
        progress < 1 ? "Resume chart animation" : "Replay chart animation");
    }

    function pause() {
      running = false;
      cancelAnimationFrame(frameRequest);
      frameRequest = 0;
      updateControl();
    }

    function tick(now) {
      if (!running) return;
      drawFrame((now - startedAt) / SETTINGS.durationMs);
      if (progress >= 1) pause();
      else frameRequest = requestAnimationFrame(tick);
    }

    function play() {
      if (running) return;
      if (progress >= 1) drawFrame(0);
      running = true;
      startedAt = performance.now() - progress * SETTINGS.durationMs;
      updateControl();
      frameRequest = requestAnimationFrame(tick);
    }

    function seek(fraction) {
      if (!Number.isFinite(fraction)) throw new TypeError("Use a finite number between 0 and 1.");
      pause();
      drawFrame(fraction);
      updateControl();
    }

    function reset() { seek(1); }
    function toggle() { if (running) pause(); else play(); }
    function useVectorColors(enabled = true) {
      svg.classList.toggle("vector-colors", Boolean(enabled));
    }

    controller.addEventListener("click", toggle);
    document.addEventListener("keydown", event => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
          event.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
      if (event.code === "Space") {
        event.preventDefault();
        if (!event.repeat) toggle();
      } else if (event.key.toLowerCase() === "r" && !event.repeat) reset();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && running) pause();
    });

    window.FXLYF = Object.freeze({
      svg, candles, volumeBars, channelLines,
      waves: document.getElementById("graphite-waves"),
      grid: document.getElementById("grid"),
      play, pause, seek, reset, useVectorColors,
      get progress() { return progress; },
      get playing() { return running; }
    });
    useVectorColors(SETTINGS.vectorColors);
    updateControl();
    stage.dataset.ready = "true";
    const allowAutoplay = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (allowAutoplay && (SETTINGS.autoplay || params.get("play") === "1")) play();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else initialize();
})();
