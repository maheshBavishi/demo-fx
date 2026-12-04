/* Runs in the head, before any route content can paint. The visible artwork is always the page's own markup. */
(() => {
  const root = document.documentElement;
  const pending = 'data-fx-art-pending';
  const routes = /^\/(?:$|forex$|metals$|crypto$|stock$|indices$|commodities$|company$|blog(?:\/|$)|account-type$|contact$|introducing-broker$)/;
  const imageBackedRoutes = new Set(['/forex', '/metals', '/stock', '/indices', '/commodities', '/company', '/account-type', '/contact', '/introducing-broker']);
  const normalize = pathname => pathname.replace(/\/+$/, '') || '/';
  const heroSources = /* HERO_SOURCES */ null;
  const previews = new Map();
  const prepared = new Map();
  const cacheKey = url => normalize(url.pathname) + '|' + innerWidth + '|' + devicePixelRatio;
  const activeRoute = () => normalize(location.pathname);
  const warmRoute = url => {
    try { window.__fxWarmRoute?.(url.pathname + url.search); } catch {}
  };
  function hero(doc) {
    if (doc !== document) return doc.querySelector('main > :first-child');
    // React can keep an earlier route mounted in a hidden Activity boundary.
    return Array.from(doc.querySelectorAll('main > :first-child')).find(section =>
      !section.closest('[hidden]') && section.getClientRects().length);
  }
  const mark = (phase, path) => performance.mark('fx-art-' + phase + ':' + path);
  let currentHero;
  let currentPath;
  let navigation = 0;
  let attempt = 0;
  let retry;
  let replay;
  if (routes.test(activeRoute())) {
    root.setAttribute('data-fx-art-managed', '');
    root.setAttribute(pending, '');
  }

  function notice(callback) {
    retry = callback;
    const box = document.getElementById('fx-art-retry');
    if (box) box.hidden = !callback;
  }

  function withDeadline(promise) {
    let timer;
    const failure = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Artwork did not finish loading')), 20000);
    });
    return Promise.race([promise, failure]).finally(() => clearTimeout(timer));
  }

  // Copy just the picture's responsive descriptors into a detached browser picture.
  // The browser chooses the same format, media query and density as the eventual destination.
  function decodePicture(picture, img, src) {
    // Connected picture elements participate in responsive source selection.
    picture.hidden = true;
    picture.setAttribute('aria-hidden', 'true');
    document.body.append(picture);
    img.decoding = 'sync';
    img.src = src;
    return img.decode().then(() => ({ image: img, url: img.currentSrc })).finally(() => picture.remove());
  }

  function prepareImage(original) {
    const picture = document.createElement('picture');
    if (original.parentElement?.localName === 'picture') {
      for (const src of original.parentElement.querySelectorAll('source')) picture.append(src.cloneNode());
    }
    const img = new Image();
    picture.append(img);
    for (const name of ['sizes','srcset']) {
      const value = original.getAttribute(name);
      if (value) img.setAttribute(name, value);
    }
    return decodePicture(picture, img, original.getAttribute('src') || '');
  }

  async function artwork(doc, path, live) {
    const section = hero(doc);
    if (!section) throw new Error('Missing destination content');
    const tasks = [];
    if (path === '/') {
      const img = new Image();
      img.src = matchMedia('(max-width: 540px)').matches ? '/fx-bg/hero/hero-base-portrait.webp' : '/fx-bg/hero/hero-base.webp';
      tasks.push(img.decode().then(() => ({ image: img, url: img.currentSrc })));
    }
    for (const img of section.querySelectorAll('img[src],img[srcset]')) {
      if (live && !img.getClientRects().length) continue;
      if (!live && img.closest('.fx-market-panel') && !img.closest('.fx-market-panel').previousElementSibling?.previousElementSibling?.hasAttribute('checked')) continue;
      tasks.push(live ? img.decode() : prepareImage(img));
    }
    if (live && section.matches('[data-fx-scene-required]')) {
      tasks.push(sceneReady(section));
    }
    return Promise.all(tasks);
  }

  function sceneReady(section) {
    return new Promise((resolve, reject) => {
      const observer = new MutationObserver(check);
      const timer = setTimeout(() => finish(false), 20000);
      function finish(ok) { observer.disconnect(); clearTimeout(timer); if(ok) resolve(); else reject(new Error('Scene unavailable')); }
      function check() {
        const layer = section.querySelector(':scope > .fx-bg');
        if (layer?.hasAttribute('data-first-frame') || (layer && getComputedStyle(layer).display === 'none')) finish(true);
        else if (layer?.classList.contains('fx-bg--fallback')) finish(false);
      }
      observer.observe(section,{subtree:true,childList:true,attributes:true,attributeFilter:['class','data-first-frame']});
      check();
    });
  }

  function prepareSpec(spec) {
    const picture = document.createElement('picture');
    for (const descriptor of spec.sources || []) {
      const source = document.createElement('source');
      if (descriptor.type) source.type = descriptor.type;
      if (descriptor.media) source.media = descriptor.media;
      if (descriptor.sizes) source.sizes = descriptor.sizes;
      source.srcset = descriptor.srcSet;
      picture.append(source);
    }
    const img = new Image();
    if (spec.sizes) img.sizes = spec.sizes;
    if (spec.srcSet) img.srcset = spec.srcSet;
    picture.append(img);
    return decodePicture(picture, img, spec.fallback);
  }

  function prepare(url) {
    const key = cacheKey(url);
    if (!previews.has(key)) {
      const path = normalize(url.pathname);
      const job = withDeadline((async () => {
        const specs = heroSources && Object.prototype.hasOwnProperty.call(heroSources, path) ? heroSources[path] : null;
        if (specs) return Promise.all(specs.map(prepareSpec));
        const response = await fetch(url.pathname,{credentials:'same-origin',signal:AbortSignal.timeout(18000)});
        if (!response.ok) throw new Error('Destination unavailable');
        // Template contents stay inert, so unrelated page images and scripts never execute.
        const tpl = document.createElement('template');
        tpl.innerHTML = await response.text();
        return artwork(tpl.content, path, false);
      })());
      previews.set(key, job);
      job.then(pictures => {
        prepared.set(key, {
          urls: new Set(pictures.map(picture => picture.url)),
          refs: pictures.map(picture => picture.image),
        });
        mark('prepared', path);
      }, () => {});
      job.catch(() => { if (previews.get(key) === job) previews.delete(key); });
    }
    return previews.get(key);
  }

  function check(force = false) {
    const path = activeRoute();
    if (document.readyState === 'loading') {
      if (!imageBackedRoutes.has(path)) return;
      // A following sibling proves that the HTML parser closed the hero.
      const parsedHero = document.querySelector('main > :first-child:has(+ *)');
      if (!parsedHero?.querySelector('img[src],img[srcset]') || parsedHero.hasAttribute('data-fx-scene-required')) return;
    }
    const section = hero(document);
    if (!force && currentHero === section && currentPath === path) return;
    currentHero = section; currentPath = path;
    root.toggleAttribute('data-fx-art-managed', !!section && routes.test(path));
    const id = ++attempt;
    notice(null);
    if (!routes.test(path)) { root.removeAttribute(pending); return; }
    if (!section) return;
    mark('commit', path);
    const key = cacheKey(location);
    const warmed = prepared.get(key);
    const visibleImages = [...section.querySelectorAll('img[src],img[srcset]')].filter(img => img.getClientRects().length);
    // A prepared route or a same-route hydration replacement can reuse the exact decoded artwork.
    if (warmed && visibleImages.length && !section.hasAttribute('data-fx-scene-required') && visibleImages.every(img => img.complete && img.naturalWidth > 0 && warmed.urls.has(img.currentSrc))) {
      root.removeAttribute(pending);
      performance.mark('fx-art-reveal');
      return;
    }
    root.setAttribute(pending, '');
    withDeadline(artwork(document,path,true)).then(() => {
      if (id !== attempt || hero(document) !== section || activeRoute() !== path) return;
      if (key === cacheKey(location)) {
        const readyImgs = visibleImages.filter(img => img.complete && img.naturalWidth > 0);
        if (readyImgs.length) {
          prepared.set(key, {
            urls: new Set(readyImgs.map(img => img.currentSrc)),
            refs: readyImgs.map(img => { const copy = new Image(); copy.src = img.currentSrc; return copy; }),
          });
        }
      }
      root.removeAttribute(pending);
      performance.mark('fx-art-reveal');
    }).catch(() => {
      if (id === attempt) notice(() => location.reload());
    });
  }

  function destination(event) {
    const anchor = event.target.closest?.('a[href]');
    if (!anchor || anchor.hasAttribute('download') || (anchor.target && anchor.target !== '_self')) return;
    const url = new URL(anchor.href);
    if (url.origin !== location.origin || !routes.test(normalize(url.pathname)) || normalize(url.pathname) === activeRoute()) return;
    return {anchor,url};
  }
  function warm(event) {
    const dest = destination(event);
    if (dest) { warmRoute(dest.url); prepare(dest.url).catch(() => {}); }
  }
  document.addEventListener('pointerover',warm,{passive:true});
  document.addEventListener('focusin',warm);
  document.addEventListener('touchstart',warm,{passive:true});
  window.addEventListener('click',event => {
    if (event.target.closest?.('#fx-art-retry button')) { retry?.(); return; }
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    const anchor = event.target.closest?.('a[href]');
    if (!anchor || anchor === replay) return;
    const id = ++navigation, dest = destination(event);
    notice(null);
    if (!dest) return;
    mark('click', normalize(dest.url.pathname));
    event.preventDefault(); event.stopImmediatePropagation();
    warmRoute(dest.url);
    const go = () => {
      notice(null);
      prepare(dest.url).then(() => {
        if (id !== navigation) return;
        if (!anchor.isConnected) { location.assign(dest.url.href); return; }
        mark('replay', normalize(dest.url.pathname));
        replay = anchor;
        try { anchor.click(); } finally { replay = undefined; }
      }).catch(() => { if (id === navigation) notice(go); });
    };
    go();
  },true);
  window.addEventListener('popstate',() => { navigation++; });
  window.addEventListener('pageshow',event => check(event.persisted));
  document.addEventListener('readystatechange',() => check());
  new MutationObserver(() => check()).observe(root,{subtree:true,childList:true});
})();
