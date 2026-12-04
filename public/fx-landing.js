(function () {
  'use strict';

  const params = new URLSearchParams(window.location.search);
  if (params.get('logo') !== '1') return;

  document.documentElement.classList.add('fx-brand-mode');
  const BRAND_TITLE = 'FXLYF — Institutional Forex & Prime Liquidity';
  document.title = BRAND_TITLE;
  const titleEl = document.querySelector('title');
  if (titleEl) {
    new MutationObserver(() => {
      if (document.title !== BRAND_TITLE) document.title = BRAND_TITLE;
    }).observe(titleEl, { childList: true });
  }

  // Crisp #C5ED51 brand SVG favicon matching the exact 3-piece FX mark
  const faviconSvg =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 946 1080'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%23ECFFA0'/%3E%3Cstop offset='55%25' stop-color='%23C5ED51'/%3E%3Cstop offset='100%25' stop-color='%2378C432'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cg fill='url(%23g)'%3E%3Cpolygon points='266,0 946,0 740,266 266,266'/%3E%3Cpolygon points='0,266 266,266 266,1080 0,874'/%3E%3Cpolygon points='266,630 477,359 694,359 748,569 537,841 484,630'/%3E%3C/g%3E%3C/svg%3E";
  let iconLink = document.querySelector("link[rel='icon']");
  if (!iconLink) {
    iconLink = document.createElement('link');
    iconLink.rel = 'icon';
    document.head.appendChild(iconLink);
  }
  iconLink.type = 'image/svg+xml';
  iconLink.href = faviconSvg;

  const makeBrandMark = (gradId) => `
    <svg class="fx-brand__mark" viewBox="0 0 946 1080" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="${gradId}" x1="80" y1="40" x2="860" y2="1020" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#EDFFA2"/>
          <stop offset="52%" stop-color="#C5ED51"/>
          <stop offset="100%" stop-color="#87B831"/>
        </linearGradient>
        <linearGradient id="${gradId}_hi" x1="0" y1="0" x2="946" y2="1080" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.48"/>
          <stop offset="100%" stop-color="#C5ED51" stop-opacity="0.10"/>
        </linearGradient>
      </defs>
      <polygon points="266,0 946,0 740,266 266,266" fill="url(#${gradId})" stroke="url(#${gradId}_hi)" stroke-width="14"/>
      <polygon points="0,266 266,266 266,1080 0,874" fill="url(#${gradId})" stroke="url(#${gradId}_hi)" stroke-width="14"/>
      <polygon points="266,630 477,359 694,359 748,569 537,841 484,630" fill="url(#${gradId})" stroke="url(#${gradId}_hi)" stroke-width="14"/>
    </svg>
  `;

  const ARROW_RIGHT = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;
  const ARROW_UP_RIGHT = `<svg class="fx-eco-card__arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>`;
  const SHIELD_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`;
  const LOCK_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;
  const BANK_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18"/><path d="M5 21V10"/><path d="M9 21V10"/><path d="M15 21V10"/><path d="M19 21V10"/><polygon points="12 3 2 8 22 8 12 3"/></svg>`;

  function mountApp() {
    if (document.getElementById('fx-app')) return;

    const scrim = document.createElement('div');
    scrim.id = 'fx-scroll-scrim';
    document.body.appendChild(scrim);

    const app = document.createElement('div');
    app.id = 'fx-app';
    app.innerHTML = `
      <!-- Sovereign Institutional Navigation -->
      <header class="fx-nav" id="fx-nav">
        <div class="fx-wrap fx-nav__inner">
          <a href="#overview" class="fx-brand">
            ${makeBrandMark('fxBrandNav')}
            <span class="fx-brand__name">FXLYF</span>
            <span class="fx-brand__sep"></span>
            <span class="fx-brand__edition">Prime FX</span>
          </a>

          <ul class="fx-nav__links">
            <li><a href="#trust">Trust</a></li>
            <li><a href="#architecture">Execution</a></li>
            <li><a href="#telemetry">Markets</a></li>
            <li><a href="#ecosystem">Solutions</a></li>
          </ul>

          <div class="fx-nav__actions">
            <div class="fx-live-tag">
              <span class="fx-pulse-dot fx-pulse-dot--teal"></span>
              <span>LDN · NYC Live</span>
            </div>
            <a href="#connect" class="fx-btn fx-btn--primary fx-btn--sm">Open Desk</a>
            <button class="fx-menu-btn" id="fx-menu-btn" type="button" aria-label="Toggle navigation menu" aria-expanded="false">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>
            </button>
          </div>
        </div>
      </header>

      <!-- Responsive Mobile / Tablet Navigation Drawer -->
      <nav class="fx-mobile-drawer" id="fx-mobile-drawer" aria-label="Mobile navigation">
        <a href="#trust">01 · Institutional Trust</a>
        <a href="#architecture">02 · FX Execution</a>
        <a href="#telemetry">03 · Live Markets</a>
        <a href="#ecosystem">04 · Institutional Suite</a>
        <a href="#connect">05 · Open Institutional Desk</a>
      </nav>

      <!-- HERO — Sovereign Institutional Forex Showcase -->
      <section class="fx-hero" id="overview">
        <div class="fx-wrap fx-hero__grid">
          <div class="fx-hero__content">
            <div class="fx-kicker-pill fx-enter" style="--fx-delay: 100ms;">
              <span class="fx-pulse-dot"></span>
              <span><strong>Institutional Forex</strong> · Tier-1 Interbank Liquidity</span>
            </div>

            <h1 class="fx-hero__title">
              <span class="fx-line-mask"><span style="--fx-delay: 180ms;">Global Forex,</span></span>
              <span class="fx-line-mask"><span class="fx-muted" style="--fx-delay: 265ms;">engineered for</span></span>
              <span class="fx-line-mask"><span class="fx-lime" style="--fx-delay: 350ms;">absolute trust.</span></span>
            </h1>

            <p class="fx-hero__desc fx-enter" style="--fx-delay: 440ms;">
              Deep interbank liquidity, raw zero-pip spreads, and deterministic sub-millisecond execution built for institutional desks, funds, and disciplined currency traders.
            </p>

            <div class="fx-hero__actions fx-enter" style="--fx-delay: 530ms;">
              <a href="#architecture" class="fx-btn fx-btn--primary">
                <span>Explore Execution</span>
                ${ARROW_RIGHT}
              </a>
              <a href="#telemetry" class="fx-btn fx-btn--ghost">Live Market Desk</a>
            </div>

            <div class="fx-trust-strip fx-enter" style="--fx-delay: 620ms;">
              <span class="fx-trust-item">${BANK_ICON}Tier-1 Prime Banks</span>
              <span class="fx-trust-item">${LOCK_ICON}Segregated Custody</span>
              <span class="fx-trust-item">${SHIELD_ICON}ISO 27001 Audited</span>
            </div>
          </div>

          <!-- Completely clear, interactive right stage for the Pinned 3D WebGPU FX Logo -->
          <div class="fx-hero__stage" aria-hidden="true"></div>
        </div>

        <div class="fx-wrap fx-enter" style="--fx-delay: 700ms;">
          <div class="fx-hero__rail">
            <div class="fx-ticker-strip fx-tabular" id="fx-ticker-strip" aria-label="Live institutional forex rates"></div>

            <div class="fx-sculpture-badge">
              <span><strong>0.0 PIP</strong> Raw ECN</span>
              <span class="fx-sculpture-badge__sep">/</span>
              <span>Equinix LD4 · NY4</span>
            </div>
          </div>
        </div>
      </section>

      <!-- MAIN EDITORIAL CONTENT -->
      <main class="fx-main">
        <!-- 01 // Institutional Trust & Track Record -->
        <section class="fx-section" id="trust">
          <div class="fx-wrap fx-manifesto">
            <div data-fx-reveal>
              <div class="fx-section__eyebrow">01 // Institutional Trust</div>
              <h2 class="fx-section__title">Confidence is earned in every millisecond of execution.</h2>
              <p class="fx-section__lead fx-manifesto__copy">
                Global currency markets demand transparency, deep bank-grade liquidity, and unshakable custody. FXLYF unifies direct Tier-1 pricing, segregated accounts, and audited non-dealing-desk clearing into one trusted Forex architecture.
              </p>
            </div>

            <div class="fx-figures" data-fx-reveal style="--fx-stagger: 100ms;">
              <div class="fx-figure">
                <div class="fx-figure__idx">VERIFIED METRIC 01</div>
                <div class="fx-figure__val fx-tabular" data-fx-count="42.8" data-fx-prefix="$" data-fx-suffix="B+" data-fx-decimals="1">$42.8<span>B+</span></div>
                <div class="fx-figure__label">Monthly FX Volume</div>
                <div class="fx-figure__note">Cleared across Tier-1 prime venues</div>
              </div>
              <div class="fx-figure">
                <div class="fx-figure__idx">VERIFIED METRIC 02</div>
                <div class="fx-figure__val fx-tabular" data-fx-count="0.38" data-fx-prefix="" data-fx-suffix="ms" data-fx-decimals="2">0.38<span>ms</span></div>
                <div class="fx-figure__label">Median Order Execution</div>
                <div class="fx-figure__note">Cross-connected Equinix LD4 &amp; NY4</div>
              </div>
              <div class="fx-figure">
                <div class="fx-figure__idx">VERIFIED METRIC 03</div>
                <div class="fx-figure__val fx-tabular" data-fx-count="0.0" data-fx-prefix="" data-fx-suffix=" pips" data-fx-decimals="1">0.0<span> pips</span></div>
                <div class="fx-figure__label">Raw Interbank Spreads</div>
                <div class="fx-figure__note">True ECN depth on EUR/USD &amp; majors</div>
              </div>
              <div class="fx-figure">
                <div class="fx-figure__idx">VERIFIED METRIC 04</div>
                <div class="fx-figure__val fx-tabular" data-fx-count="99.999" data-fx-prefix="" data-fx-suffix="%" data-fx-decimals="3">99.999<span>%</span></div>
                <div class="fx-figure__label">Audited Desk Continuity</div>
                <div class="fx-figure__note">100% segregated client capital</div>
              </div>
            </div>
          </div>
        </section>

        <!-- 02 // Asymmetric 12-Column Forex Execution Architecture -->
        <section class="fx-section" id="architecture">
          <div class="fx-wrap">
            <div class="fx-section-head" data-fx-reveal>
              <div class="fx-section-head__left">
                <div class="fx-section__eyebrow">02 // FX Execution Architecture</div>
                <h2 class="fx-section__title">Four institutional pillars built for transparent global trading.</h2>
              </div>
              <div class="fx-section-head__right">
                <p class="fx-section__lead">
                  Every quote, fill, and settlement passes through audited prime infrastructure with zero conflict of interest and verifiable best execution.
                </p>
              </div>
            </div>

            <div class="fx-bento">
              <!-- Card 1 (7 Cols): Live 60fps EUR/USD Forex Candlestick + Liquidity Curve -->
              <article class="fx-card fx-span-7" data-fx-reveal style="--fx-stagger: 0ms;">
                <div>
                  <div class="fx-card__meta">
                    <span class="fx-card__tag">Pillar 01 · True ECN Pricing</span>
                    <span class="fx-card__pill fx-tabular">EUR/USD LIVE STREAM</span>
                  </div>
                  <h3 class="fx-card__title">Institutional Order-Book &amp; Raw Depth</h3>
                  <p class="fx-card__copy">
                    Direct multi-bank market depth paired with predictive smart order routing preserves tight institutional spreads even during central-bank volatility.
                  </p>
                </div>
                <div class="fx-visual-box">
                  <canvas class="fx-wave-canvas" id="fx-wave-canvas"></canvas>
                </div>
              </article>

              <!-- Card 2 (5 Cols): Segregated Custody & Multi-Tier Audit Mesh -->
              <article class="fx-card fx-span-5" data-fx-reveal style="--fx-stagger: 100ms;">
                <div>
                  <div class="fx-card__meta">
                    <span class="fx-card__tag">Pillar 02 · Client Protection</span>
                    <span class="fx-card__pill">AUDITED CUSTODY</span>
                  </div>
                  <h3 class="fx-card__title">Segregated Multi-Bank Safeguards</h3>
                  <p class="fx-card__copy">
                    Client capital is ring-fenced in Tier-1 custodian accounts with continuous real-time reconciliation and negative-balance protection.
                  </p>
                </div>
                <div class="fx-visual-box">
                  <svg class="fx-topo-svg" viewBox="0 0 420 178" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <defs>
                      <radialGradient id="fxNodeGlow" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stop-color="#C5ED51" stop-opacity="0.52"/>
                        <stop offset="100%" stop-color="#C5ED51" stop-opacity="0"/>
                      </radialGradient>
                    </defs>
                    <path d="M58 89 L152 40 L268 48 L362 89" stroke="rgba(197,237,81,0.18)" stroke-width="1.2"/>
                    <path d="M58 89 L152 138 L268 130 L362 89" stroke="rgba(44,214,165,0.20)" stroke-width="1.2"/>
                    <path d="M152 40 L210 89 L268 130" stroke="rgba(216,185,110,0.22)" stroke-width="1.2"/>
                    <path d="M152 138 L210 89 L268 48" stroke="rgba(44,214,165,0.22)" stroke-width="1.2"/>
                    <path class="fx-flow-path" d="M58 89 L152 40 L210 89 L268 48 L362 89" stroke="#C5ED51" stroke-width="1.5"/>
                    <path class="fx-flow-path--slow" d="M58 89 L152 138 L210 89 L268 130 L362 89" stroke="#2CD6A5" stroke-width="1.35"/>
                    <circle cx="210" cy="89" r="30" fill="url(#fxNodeGlow)"/>
                    <circle cx="58" cy="89" r="5" fill="#061420" stroke="#C5ED51" stroke-width="1.6"/>
                    <circle cx="152" cy="40" r="5" fill="#061420" stroke="#D8B96E" stroke-width="1.6"/>
                    <circle cx="152" cy="138" r="5" fill="#061420" stroke="#2CD6A5" stroke-width="1.6"/>
                    <circle cx="210" cy="89" r="8.5" fill="#C5ED51"/>
                    <circle cx="268" cy="48" r="5" fill="#061420" stroke="#D8B96E" stroke-width="1.6"/>
                    <circle cx="268" cy="130" r="5" fill="#061420" stroke="#2CD6A5" stroke-width="1.6"/>
                    <circle cx="362" cy="89" r="5" fill="#061420" stroke="#C5ED51" stroke-width="1.6"/>
                    <text x="210" y="158" fill="#9FB4BE" font-family="JetBrains Mono, monospace" font-size="9.5" text-anchor="middle" letter-spacing="1.4">RING-FENCED TIER-1 AUDIT MESH</text>
                  </svg>
                </div>
              </article>

              <!-- Card 3 (5 Cols): Global Equinix FX Corridors -->
              <article class="fx-card fx-span-5" data-fx-reveal style="--fx-stagger: 80ms;">
                <div>
                  <div class="fx-card__meta">
                    <span class="fx-card__tag">Pillar 03 · Global Corridors</span>
                    <span class="fx-card__pill">EQUINIX FIBER</span>
                  </div>
                  <h3 class="fx-card__title">Low-Latency FX Matching Centers</h3>
                  <p class="fx-card__copy">
                    Co-located matching engines across the world’s premier currency centers deliver consistent fills across London, New York, and Asian sessions.
                  </p>
                </div>
                <div class="fx-visual-box">
                  <div class="fx-latency-list fx-tabular" id="fx-latency-list"></div>
                </div>
              </article>

              <!-- Card 4 (7 Cols): Tier-1 Prime Liquidity Aggregation -->
              <article class="fx-card fx-span-7" data-fx-reveal style="--fx-stagger: 160ms;">
                <div>
                  <div class="fx-card__meta">
                    <span class="fx-card__tag">Pillar 04 · Liquidity Aggregation</span>
                    <span class="fx-card__pill">24+ PRIME BANKS</span>
                  </div>
                  <h3 class="fx-card__title">Sovereign Multi-Bank Routing</h3>
                  <p class="fx-card__copy">
                    Normalized Tier-1 bank and ECN streams converge into a single deterministic clearing core, delivering deep liquidity with zero last-look surprises.
                  </p>
                </div>
                <div class="fx-visual-box">
                  <svg class="fx-topo-svg" viewBox="0 0 600 178" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M44 34 C 170 34, 210 89, 330 89" stroke="rgba(197,237,81,0.18)" stroke-width="1.4"/>
                    <path d="M44 70 C 165 70, 210 89, 330 89" stroke="rgba(216,185,110,0.20)" stroke-width="1.4"/>
                    <path d="M44 108 C 165 108, 210 89, 330 89" stroke="rgba(44,214,165,0.20)" stroke-width="1.4"/>
                    <path d="M44 144 C 170 144, 210 89, 330 89" stroke="rgba(44,214,165,0.18)" stroke-width="1.4"/>
                    <path d="M330 89 L548 89" stroke="rgba(197,237,81,0.28)" stroke-width="2"/>
                    <path class="fx-flow-path" d="M44 34 C 170 34, 210 89, 330 89 L548 89" stroke="#C5ED51" stroke-width="1.5"/>
                    <path class="fx-flow-path--slow" d="M44 108 C 165 108, 210 89, 330 89 L548 89" stroke="#2CD6A5" stroke-width="1.4"/>
                    <rect x="18" y="24" width="76" height="20" rx="10" fill="#071622" stroke="rgba(197,237,81,0.36)"/>
                    <text x="56" y="37" fill="#D9E7EE" font-family="JetBrains Mono, monospace" font-size="8.5" text-anchor="middle">TIER-1 BANKS</text>
                    <rect x="18" y="60" width="76" height="20" rx="10" fill="#071622" stroke="rgba(216,185,110,0.36)"/>
                    <text x="56" y="73" fill="#D9E7EE" font-family="JetBrains Mono, monospace" font-size="8.5" text-anchor="middle">LMAX / ECN</text>
                    <rect x="18" y="98" width="76" height="20" rx="10" fill="#071622" stroke="rgba(44,214,165,0.36)"/>
                    <text x="56" y="111" fill="#D9E7EE" font-family="JetBrains Mono, monospace" font-size="8.5" text-anchor="middle">PRIME LPs</text>
                    <rect x="18" y="134" width="76" height="20" rx="10" fill="#071622" stroke="rgba(44,214,165,0.36)"/>
                    <text x="56" y="147" fill="#D9E7EE" font-family="JetBrains Mono, monospace" font-size="8.5" text-anchor="middle">CLEARING</text>
                    <rect x="288" y="68" width="102" height="42" rx="12" fill="#081C29" stroke="#C5ED51" stroke-width="1.4"/>
                    <text x="339" y="93" fill="#C5ED51" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="600" text-anchor="middle">FXLYF PRIME</text>
                    <rect x="484" y="73" width="94" height="32" rx="16" fill="#C5ED51"/>
                    <text x="531" y="93" fill="#04100B" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" text-anchor="middle">BEST FILL</text>
                  </svg>
                </div>
              </article>
            </div>
          </div>
        </section>

        <!-- 03 // Live Institutional FX Telemetry Workbench -->
        <section class="fx-section" id="telemetry">
          <div class="fx-wrap">
            <div class="fx-section-head" data-fx-reveal>
              <div class="fx-section-head__left">
                <div class="fx-section__eyebrow">03 // Live Markets &amp; Telemetry</div>
                <h2 class="fx-section__title">Radical execution transparency verified down to the pip.</h2>
              </div>
              <div class="fx-section-head__right">
                <p class="fx-section__lead">
                  Inspect live institutional execution quality, aggregated multi-bank FX depth, and real-time compliance attestations.
                </p>
              </div>
            </div>

            <div class="fx-console" data-fx-reveal>
              <div class="fx-console__bar">
                <div class="fx-console__id">
                  <span class="fx-pulse-dot fx-pulse-dot--teal"></span>
                  <span>FXLYF PRIME DESK // EQUINIX LD4 · NY4</span>
                </div>
                <div class="fx-tabs" role="tablist">
                  <button class="fx-tab is-active" data-fx-tab="execution" type="button">FX Execution</button>
                  <button class="fx-tab" data-fx-tab="liquidity" type="button">Liquidity Depth</button>
                  <button class="fx-tab" data-fx-tab="compliance" type="button">Trust &amp; Audit</button>
                </div>
              </div>

              <div class="fx-console__body">
                <div class="fx-console__gauges">
                  <div class="fx-gauge-list fx-tabular" id="fx-gauge-list"></div>
                  <div class="fx-console__kpis fx-tabular" id="fx-console-kpis"></div>
                </div>

                <div class="fx-console__feed">
                  <div class="fx-feed__title">
                    <span>LIVE EXECUTION TAPE</span>
                    <span style="color: var(--fx-lime);">VERIFIED FEED</span>
                  </div>
                  <div class="fx-feed__rows fx-tabular" id="fx-feed-rows"></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- 04 // Institutional Forex Suite -->
        <section class="fx-section" id="ecosystem">
          <div class="fx-wrap">
            <div class="fx-section-head" data-fx-reveal>
              <div class="fx-section-head__left">
                <div class="fx-section__eyebrow">04 // Institutional FX Suite</div>
                <h2 class="fx-section__title">Bank-grade currency infrastructure for funds and active desks.</h2>
              </div>
              <div class="fx-section-head__right">
                <p class="fx-section__lead">
                  Unified prime brokerage, safeguarded multi-currency custody, and FIX 4.4 connectivity engineered for long-term confidence.
                </p>
              </div>
            </div>

            <div class="fx-eco-grid">
              <article class="fx-card fx-eco-card" data-fx-reveal style="--fx-stagger: 0ms;">
                <div>
                  <div class="fx-eco-card__top">
                    <div class="fx-monogram">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5 12 2"/><line x1="12" y1="22" x2="12" y2="12"/></svg>
                    </div>
                    ${ARROW_UP_RIGHT}
                  </div>
                  <h3 class="fx-eco-card__name">Prime ECN Core</h3>
                  <p class="fx-eco-card__desc">No-dealing-desk matching engine aggregating 24+ Tier-1 banks for ultra-tight spreads across 80+ FX &amp; bullion pairs.</p>
                </div>
                <div class="fx-eco-card__foot"><span>Execution</span><span>0.0 Pips</span></div>
              </article>

              <article class="fx-card fx-eco-card" data-fx-reveal style="--fx-stagger: 90ms;">
                <div>
                  <div class="fx-eco-card__top">
                    <div class="fx-monogram">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                    </div>
                    ${ARROW_UP_RIGHT}
                  </div>
                  <h3 class="fx-eco-card__name">Segregated Vaults</h3>
                  <p class="fx-eco-card__desc">Client deposits held strictly in AA-rated segregated banking accounts with daily independent reconciliation.</p>
                </div>
                <div class="fx-eco-card__foot"><span>Custody</span><span>Audited</span></div>
              </article>

              <article class="fx-card fx-eco-card" data-fx-reveal style="--fx-stagger: 180ms;">
                <div>
                  <div class="fx-eco-card__top">
                    <div class="fx-monogram">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="6" cy="12" r="3"/><circle cx="18" cy="12" r="3"/><line x1="9" y1="12" x2="15" y2="12"/><path d="M6 9V5h12v4"/></svg>
                    </div>
                    ${ARROW_UP_RIGHT}
                  </div>
                  <h3 class="fx-eco-card__name">Multi-Currency Clearing</h3>
                  <p class="fx-eco-card__desc">Seamless institutional settlement across USD, EUR, GBP, JPY, CHF, and SGD corridors with automated treasury netting.</p>
                </div>
                <div class="fx-eco-card__foot"><span>Settlement</span><span>T+0 Ready</span></div>
              </article>

              <article class="fx-card fx-eco-card" data-fx-reveal style="--fx-stagger: 0ms;">
                <div>
                  <div class="fx-eco-card__top">
                    <div class="fx-monogram">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                    </div>
                    ${ARROW_UP_RIGHT}
                  </div>
                  <h3 class="fx-eco-card__name">FX Pulse Analytics</h3>
                  <p class="fx-eco-card__desc">Post-trade Transaction Cost Analysis (TCA), slippage heatmaps, and real-time fill-quality audit reports.</p>
                </div>
                <div class="fx-eco-card__foot"><span>Transparency</span><span>Live TCA</span></div>
              </article>

              <article class="fx-card fx-eco-card" data-fx-reveal style="--fx-stagger: 90ms;">
                <div>
                  <div class="fx-eco-card__top">
                    <div class="fx-monogram">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
                    </div>
                    ${ARROW_UP_RIGHT}
                  </div>
                  <h3 class="fx-eco-card__name">Risk &amp; Margin Shield</h3>
                  <p class="fx-eco-card__desc">Real-time portfolio exposure guardrails, pre-trade credit checks, and automated institutional risk controls.</p>
                </div>
                <div class="fx-eco-card__foot"><span>Protection</span><span>Active</span></div>
              </article>

              <article class="fx-card fx-eco-card" data-fx-reveal style="--fx-stagger: 180ms;">
                <div>
                  <div class="fx-eco-card__top">
                    <div class="fx-monogram">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
                    </div>
                    ${ARROW_UP_RIGHT}
                  </div>
                  <h3 class="fx-eco-card__name">FIX 4.4 / Prime API</h3>
                  <p class="fx-eco-card__desc">Dedicated cross-connect FIX 4.4, WebSocket, and REST endpoints engineered for systematic and quant FX desks.</p>
                </div>
                <div class="fx-eco-card__foot"><span>Connectivity</span><span>LD4 / NY4</span></div>
              </article>
            </div>
          </div>
        </section>

        <!-- 05 // Institutional Desk Onboarding Monolith -->
        <section class="fx-cta-wrap" id="connect">
          <div class="fx-wrap">
            <div class="fx-monolith" data-fx-reveal>
              <div class="fx-section__eyebrow" style="justify-content: center;">05 // Institutional Desk Access</div>
              <h2 class="fx-monolith__title">Trade global currencies with sovereign confidence.</h2>
              <p class="fx-monolith__sub">
                Request prime spread schedules, FIX 4.4 sandbox credentials, and dedicated onboarding with our institutional FX liquidity desk.
              </p>

              <form class="fx-pill-form" id="fx-access-form" novalidate>
                <input
                  type="email"
                  id="fx-access-email"
                  name="email"
                  autocomplete="email"
                  placeholder="desk@institution.com"
                  aria-label="Institutional email address"
                  required
                />
                <button type="submit" class="fx-btn fx-btn--primary fx-btn--sm">
                  <span>Request Access</span>
                  ${ARROW_RIGHT}
                </button>
              </form>
              <div class="fx-form-msg" id="fx-form-msg" aria-live="polite"></div>
            </div>
          </div>
        </section>

        <!-- 06 // Swiss Institutional Footer -->
        <footer class="fx-footer">
          <div class="fx-wrap">
            <div class="fx-footer__grid">
              <div>
                <a href="#overview" class="fx-brand">
                  ${makeBrandMark('fxBrandFoot')}
                  <span class="fx-brand__name">FXLYF</span>
                </a>
                <p class="fx-footer__blurb">
                  Institutional Forex liquidity, safeguarded multi-bank custody, and deterministic currency execution engineered for global trust.
                </p>
              </div>

              <div class="fx-footer__col">
                <h4>Execution</h4>
                <ul>
                  <li><a href="#trust">Institutional Trust</a></li>
                  <li><a href="#architecture">Prime ECN Core</a></li>
                  <li><a href="#telemetry">Live Market Desk</a></li>
                  <li><a href="#ecosystem">FX Suite</a></li>
                </ul>
              </div>

              <div class="fx-footer__col">
                <h4>Connectivity</h4>
                <ul>
                  <li><a href="#architecture">Equinix LD4 / NY4</a></li>
                  <li><a href="#telemetry">FIX 4.4 Gateway</a></li>
                  <li><a href="#ecosystem">Post-Trade TCA</a></li>
                  <li><a href="#connect">Audit Disclosures</a></li>
                </ul>
              </div>

              <div class="fx-footer__col">
                <h4>Governance</h4>
                <ul>
                  <li><a href="#connect">Institutional Desk</a></li>
                  <li><a href="#connect">Segregated Custody</a></li>
                  <li><a href="#connect">ISO 27001 Security</a></li>
                  <li><a href="#connect">Contact Liquidity</a></li>
                </ul>
              </div>
            </div>

            <div class="fx-footer__bottom">
              <span>© 2026 FXLYF PRIME MARKETS. ALL RIGHTS RESERVED.</span>
              <span>GLOBAL FX SESSIONS OPERATIONAL · <span class="fx-footer__clock fx-tabular" id="fx-utc-clock">UTC --:--:--</span></span>
            </div>
          </div>
        </footer>
      </main>
    `;

    document.body.appendChild(app);

    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ── 0. Mobile / Tablet Navigation Drawer ────────────────────────────────
    const menuBtn = document.getElementById('fx-menu-btn');
    const mobileDrawer = document.getElementById('fx-mobile-drawer');
    if (menuBtn && mobileDrawer) {
      const closeDrawer = () => {
        mobileDrawer.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      };
      menuBtn.addEventListener('click', () => {
        const open = mobileDrawer.classList.toggle('is-open');
        menuBtn.setAttribute('aria-expanded', String(open));
      });
      mobileDrawer.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeDrawer));
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeDrawer();
      });
    }

    // ── 1. Live Institutional FX Market Ticker Rail ─────────────────────────
    const FX_PAIRS = [
      { sym: 'EUR/USD', rate: 1.08742, decimals: 5, step: 0.00012, chg: '+0.18%' },
      { sym: 'GBP/USD', rate: 1.27415, decimals: 5, step: 0.00016, chg: '+0.24%' },
      { sym: 'USD/JPY', rate: 151.425, decimals: 3, step: 0.018, chg: '-0.09%' },
      { sym: 'USD/CHF', rate: 0.88164, decimals: 5, step: 0.00011, chg: '+0.06%' },
      { sym: 'XAU/USD', rate: 2684.50, decimals: 2, step: 0.35, chg: '+0.42%' }
    ];
    const tickerStrip = document.getElementById('fx-ticker-strip');
    const renderTickerInitial = () => {
      if (!tickerStrip) return;
      tickerStrip.innerHTML = FX_PAIRS.map(
        (p, i) => `
          <div class="fx-ticker-pair" data-fx-pair="${i}">
            <span class="fx-ticker-pair__sym">${p.sym}</span>
            <span class="fx-ticker-pair__rate">${p.rate.toFixed(p.decimals)}</span>
            <span class="fx-ticker-pair__chg ${p.chg.startsWith('-') ? 'is-neg' : ''}">${p.chg}</span>
          </div>
        `
      ).join('');
    };
    renderTickerInitial();

    if (!prefersReducedMotion && tickerStrip) {
      let tickCursor = 0;
      setInterval(() => {
        const idx = tickCursor % FX_PAIRS.length;
        tickCursor += 1;
        const pair = FX_PAIRS[idx];
        const dir = Math.random() > 0.44 ? 1 : -1;
        pair.rate = Math.max(0.01, pair.rate + dir * pair.step * (0.4 + Math.random() * 0.9));
        const row = tickerStrip.querySelector(`[data-fx-pair="${idx}"]`);
        if (row) {
          const rateEl = row.querySelector('.fx-ticker-pair__rate');
          if (rateEl) rateEl.textContent = pair.rate.toFixed(pair.decimals);
          row.classList.remove('tick-up', 'tick-down');
          void row.offsetWidth;
          row.classList.add(dir > 0 ? 'tick-up' : 'tick-down');
          setTimeout(() => row.classList.remove('tick-up', 'tick-down'), 520);
        }
      }, 2100);
    }

    // ── 2. Cursor-Tracking Specular Spotlight Borders ───────────────────────
    app.querySelectorAll('.fx-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
      });
    });

    // ── 3. Scroll Reveal & Tabular Count-Up Choreography ────────────────────
    const animateCount = (el) => {
      const target = parseFloat(el.dataset.fxCount);
      const prefix = el.dataset.fxPrefix || '';
      const suffix = el.dataset.fxSuffix || '';
      const decimals = parseInt(el.dataset.fxDecimals || '0', 10);
      if (prefersReducedMotion) {
        el.innerHTML = `${prefix}${target.toFixed(decimals)}<span>${suffix}</span>`;
        return;
      }
      const duration = 950;
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        const val = (target * eased).toFixed(decimals);
        el.innerHTML = `${prefix}${val}<span>${suffix}</span>`;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            entry.target.querySelectorAll('[data-fx-count]').forEach((numEl) => {
              if (!numEl.dataset.fxDone) {
                numEl.dataset.fxDone = '1';
                animateCount(numEl);
              }
            });
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );

    app.querySelectorAll('[data-fx-reveal]').forEach((el) => revealObserver.observe(el));

    // Active Section Scroll Spy for Navigation Links
    const spySections = ['trust', 'architecture', 'telemetry', 'ecosystem']
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    const navLinkEls = app.querySelectorAll('.fx-nav__links a');
    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            navLinkEls.forEach((a) => {
              a.classList.toggle('is-active', a.getAttribute('href') === `#${id}`);
            });
          }
        });
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );
    spySections.forEach((sec) => spyObserver.observe(sec));

    // ── 4. Live 60fps Institutional EUR/USD Forex Candlestick + EMA Canvas ──
    const waveCanvas = document.getElementById('fx-wave-canvas');
    if (waveCanvas) {
      const ctx = waveCanvas.getContext('2d');
      let chartTime = 1.4;
      let waveVisible = true;
      let waveRaf = null;

      // Deterministic institutional EUR/USD candle dataset with smooth live modulation
      const CANDLES = Array.from({ length: 30 }, (_, i) => {
        const base = 0.62 - (i / 29) * 0.34 + Math.sin(i * 0.45) * 0.08 + Math.cos(i * 0.88) * 0.04;
        const delta = Math.sin(i * 1.37 + 0.5) * 0.065;
        return {
          open: base,
          close: base - delta,
          wickUp: 0.03 + ((i * 19) % 7) * 0.008,
          wickDown: 0.025 + ((i * 13) % 6) * 0.008
        };
      });

      const resizeWave = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = waveCanvas.clientWidth || 560;
        const h = waveCanvas.clientHeight || 178;
        waveCanvas.width = w * dpr;
        waveCanvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resizeWave();
      window.addEventListener('resize', resizeWave);

      const renderWaveFrame = () => {
        const w = waveCanvas.clientWidth || 560;
        const h = waveCanvas.clientHeight || 178;
        if (!prefersReducedMotion) chartTime += 0.015;
        ctx.clearRect(0, 0, w, h);

        const padL = 16;
        const padR = 66;
        const plotW = w - padL - padR;

        // Subtle financial price-level grid & price labels
        ctx.font = '500 9.5px "Cascadia Code", "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        const priceLabels = ['1.0890', '1.0875', '1.0860', '1.0845'];
        for (let i = 0; i < 4; i++) {
          const y = 26 + i * ((h - 46) / 3);
          ctx.strokeStyle = 'rgba(210, 234, 245, 0.055)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(padL, y);
          ctx.lineTo(w - padR + 8, y);
          ctx.stroke();
          ctx.fillStyle = 'rgba(159, 180, 190, 0.52)';
          ctx.fillText(priceLabels[i], w - 10, y + 3);
        }

        // Draw crisp institutional Forex candlesticks
        const stepX = plotW / CANDLES.length;
        const bodyW = Math.max(4.5, Math.min(9, stepX * 0.52));
        const emaPoints = [];

        CANDLES.forEach((c, i) => {
          const cx = padL + stepX * (i + 0.5);
          const breath = Math.sin(chartTime * 1.1 + i * 0.38) * 0.014;
          const oY = (c.open + breath) * (h - 24) + 12;
          const cY = (c.close + breath) * (h - 24) + 12;
          const topY = Math.min(oY, cY);
          const botY = Math.max(oY, cY);
          const bodyH = Math.max(3.5, botY - topY);
          const isBull = cY < oY;

          const highY = topY - c.wickUp * h * 0.72;
          const lowY = botY + c.wickDown * h * 0.72;

          // Wick
          ctx.strokeStyle = isBull ? 'rgba(197, 237, 81, 0.48)' : 'rgba(139, 191, 59, 0.34)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(cx, highY);
          ctx.lineTo(cx, lowY);
          ctx.stroke();

          // Candle Body
          ctx.fillStyle = isBull ? 'rgba(197, 237, 81, 0.62)' : 'rgba(122, 168, 50, 0.34)';
          ctx.fillRect(cx - bodyW / 2, topY, bodyW, bodyH);

          emaPoints.push({ x: cx, y: (oY + cY) * 0.5 - 3 });
        });

        // Smooth EMA Liquidity Trend Curve + soft translucent gradient fill
        if (emaPoints.length > 2) {
          ctx.beginPath();
          ctx.moveTo(emaPoints[0].x, emaPoints[0].y);
          for (let i = 1; i < emaPoints.length - 1; i++) {
            const mx = (emaPoints[i].x + emaPoints[i + 1].x) * 0.5;
            const my = (emaPoints[i].y + emaPoints[i + 1].y) * 0.5;
            ctx.quadraticCurveTo(emaPoints[i].x, emaPoints[i].y, mx, my);
          }
          const last = emaPoints[emaPoints.length - 1];
          ctx.lineTo(last.x, last.y);

          ctx.strokeStyle = '#C5ED51';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Soft fill beneath EMA
          ctx.lineTo(last.x, h);
          ctx.lineTo(emaPoints[0].x, h);
          ctx.closePath();
          const grad = ctx.createLinearGradient(0, 18, 0, h);
          grad.addColorStop(0, 'rgba(197, 237, 81, 0.14)');
          grad.addColorStop(0.65, 'rgba(44, 214, 165, 0.04)');
          grad.addColorStop(1, 'rgba(4, 12, 20, 0.0)');
          ctx.fillStyle = grad;
          ctx.fill();

          // Horizontal live execution reference line & pulsing price badge
          ctx.setLineDash([3, 4]);
          ctx.strokeStyle = 'rgba(197, 237, 81, 0.42)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(padL, last.y);
          ctx.lineTo(w - padR + 4, last.y);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.beginPath();
          ctx.arc(last.x, last.y, 4, 0, Math.PI * 2);
          ctx.fillStyle = '#C5ED51';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(last.x, last.y, 9.5 + Math.sin(chartTime * 2.2) * 2, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(197, 237, 81, 0.22)';
          ctx.fill();

          // Live quote pill on right axis
          const pillY = Math.max(12, Math.min(h - 24, last.y - 9));
          ctx.fillStyle = '#C5ED51';
          ctx.beginPath();
          ctx.roundRect(w - 60, pillY, 52, 18, 5);
          ctx.fill();
          ctx.fillStyle = '#04100B';
          ctx.font = '700 9.5px "Cascadia Code", "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          const liveBid = (1.08742 + Math.sin(chartTime) * 0.00018).toFixed(5);
          ctx.fillText(liveBid.slice(0, 7), w - 34, pillY + 12);
        }

        if (!prefersReducedMotion && waveVisible) {
          waveRaf = requestAnimationFrame(renderWaveFrame);
        } else {
          waveRaf = null;
        }
      };

      const waveObs = new IntersectionObserver(
        (entries) => {
          waveVisible = entries[0]?.isIntersecting ?? false;
          if (waveVisible && !waveRaf) {
            renderWaveFrame();
          }
        },
        { threshold: 0.05 }
      );
      waveObs.observe(waveCanvas);
      renderWaveFrame();
    }

    // ── 5. Global Equinix FX Corridor Latency Matrix (Bento Card 3) ─────────
    const REGIONS = [
      { city: 'LONDON LD4', base: 0.31, pct: 95 },
      { city: 'NEW YORK NY4', base: 0.36, pct: 91 },
      { city: 'ZURICH ZH4', base: 0.39, pct: 88 },
      { city: 'TOKYO TY3', base: 0.43, pct: 84 },
      { city: 'SINGAPORE SG1', base: 0.46, pct: 81 }
    ];
    const latencyList = document.getElementById('fx-latency-list');
    const renderLatency = () => {
      if (!latencyList) return;
      latencyList.innerHTML = REGIONS.map((r) => {
        const jitter = (Math.random() - 0.5) * 0.024;
        const ms = Math.max(0.24, r.base + jitter).toFixed(2);
        return `
          <div class="fx-latency-row">
            <span class="fx-latency-row__city"><span class="fx-pulse-dot fx-pulse-dot--teal"></span>${r.city}</span>
            <div class="fx-latency-row__bar"><div class="fx-latency-row__fill" style="width:${r.pct}%"></div></div>
            <span class="fx-latency-row__ms">${ms}ms</span>
          </div>
        `;
      }).join('');
    };
    renderLatency();
    setInterval(renderLatency, 2600);

    // ── 6. Interactive FX Telemetry Workbench & Live Execution Tape ─────────
    const CONSOLE_MODES = {
      execution: {
        gauges: [
          { label: 'Equinix LD4 Fill Latency (P50)', val: '0.38 ms', pct: 96 },
          { label: 'Positive / Zero Slippage Ratio', val: '99.42 %', pct: 99 },
          { label: 'No-Requote Execution Rate', val: '99.96 %', pct: 100 },
          { label: 'FIX 4.4 Session Stability', val: '99.999 %', pct: 99 }
        ],
        kpis: [
          { val: '0.38ms', lbl: 'Median Fill' },
          { val: '0.0 pip', lbl: 'EUR/USD Raw' },
          { val: '80+', lbl: 'FX & Metals' }
        ],
        logs: [
          { msg: 'EUR/USD 5.0M -> LD4-PRIME · 0.34ms', tag: 'FILLED' },
          { msg: 'GBP/USD 2.5M -> NY4-ECN · 0.38ms', tag: 'VERIFIED' },
          { msg: 'XAU/USD 1,200oz -> ZH4-LP · 0.41ms', tag: 'FILLED' },
          { msg: 'USD/JPY 4.0M -> TY3-CORE · 0.42ms', tag: 'SETTLED' },
          { msg: 'TCA AUDIT · 0.00 PIP SLIPPAGE', tag: 'OPTIMAL' }
        ]
      },
      liquidity: {
        gauges: [
          { label: 'Top-of-Book EUR/USD Depth', val: '$185 M', pct: 95 },
          { label: 'Tier-1 Bank Feed Consensus', val: '24 / 24', pct: 100 },
          { label: 'Average Spread Tightness', val: '0.08 pips', pct: 97 },
          { label: 'Cross-Session Depth Continuity', val: '99.84 %', pct: 99 }
        ],
        kpis: [
          { val: '24+', lbl: 'Prime Banks' },
          { val: '$42.8B', lbl: 'Monthly Vol' },
          { val: '0.08p', lbl: 'Avg Spread' }
        ],
        logs: [
          { msg: 'AGGREGATOR · 24 PRIME FEEDS LOCKED', tag: 'SYNCED' },
          { msg: 'EUR/USD SPREAD · 0.0 PIPS ACHIEVED', tag: 'RAW ECN' },
          { msg: 'LDN/NYC OVERLAP · PEAK DEPTH LIVE', tag: 'ACTIVE' },
          { msg: 'NETTING ENGINE · $18.4M CLEARED', tag: 'SETTLED' },
          { msg: 'ZERO LAST-LOOK FILTER VERIFIED', tag: 'CLEAN' }
        ]
      },
      compliance: {
        gauges: [
          { label: 'Segregated Client Capital Ratio', val: '100.0 %', pct: 100 },
          { label: 'ISO 27001 Security Controls', val: 'CERTIFIED', pct: 100 },
          { label: 'Daily Custodian Reconciliation', val: 'PASSED', pct: 99 },
          { label: 'Negative Balance Safeguard', val: 'ARMED', pct: 98 }
        ],
        kpis: [
          { val: '100%', lbl: 'Segregated' },
          { val: 'AA+', lbl: 'Custodians' },
          { val: '24/5', lbl: 'Desk Support' }
        ],
        logs: [
          { msg: 'CUSTODY VAULT · DAILY AUDIT PASSED', tag: 'AUDITED' },
          { msg: 'CLIENT SEGREGATION · 100% VERIFIED', tag: 'LOCKED' },
          { msg: 'ISO 27001 TELEMETRY HEARTBEAT', tag: 'COMPLIANT' },
          { msg: 'PRE-TRADE RISK GUARDRAIL ACTIVE', tag: 'SECURED' },
          { msg: 'BEST-EXECUTION TCA REPORT SIGNED', tag: 'VALID' }
        ]
      }
    };

    const gaugeList = document.getElementById('fx-gauge-list');
    const kpiList = document.getElementById('fx-console-kpis');
    const feedRows = document.getElementById('fx-feed-rows');

    const utcShort = () => new Date().toISOString().substring(11, 19);

    const renderConsole = (mode) => {
      const d = CONSOLE_MODES[mode] || CONSOLE_MODES.execution;
      if (gaugeList) {
        gaugeList.innerHTML = d.gauges
          .map(
            (g) => `
          <div>
            <div class="fx-gauge__top"><span>${g.label}</span><span>${g.val}</span></div>
            <div class="fx-gauge__track"><div class="fx-gauge__fill" data-target-w="${g.pct}"></div></div>
          </div>
        `
          )
          .join('');
        requestAnimationFrame(() => {
          gaugeList.querySelectorAll('.fx-gauge__fill').forEach((bar) => {
            bar.style.width = `${bar.dataset.targetW}%`;
          });
        });
      }
      if (kpiList) {
        kpiList.innerHTML = d.kpis
          .map(
            (k) => `
          <div>
            <div class="fx-kpi__val">${k.val}</div>
            <div class="fx-kpi__lbl">${k.lbl}</div>
          </div>
        `
          )
          .join('');
      }
      if (feedRows) {
        const now = utcShort();
        feedRows.innerHTML = d.logs
          .map(
            (l, idx) => `
          <div class="fx-feed__row" style="--fx-row-delay: ${idx * 55}ms;">
            <span class="fx-feed__time">${now}</span>
            <span class="fx-feed__msg">${l.msg}</span>
            <span class="fx-feed__ok">${l.tag}</span>
          </div>
        `
          )
          .join('');
      }
    };

    renderConsole('execution');

    app.querySelectorAll('[data-fx-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        app.querySelectorAll('[data-fx-tab]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        renderConsole(btn.getAttribute('data-fx-tab'));
      });
    });

    // ── 7. Institutional Desk Onboarding Form ───────────────────────────────
    const form = document.getElementById('fx-access-form');
    const emailInput = document.getElementById('fx-access-email');
    const formMsg = document.getElementById('fx-form-msg');

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = (emailInput.value || '').trim();
        if (!val || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
          formMsg.textContent = 'Enter a valid institutional email address to proceed.';
          emailInput.focus();
          return;
        }
        formMsg.textContent = `✓ Desk access queued for ${val} — Prime FX spread schedule dispatched.`;
        emailInput.value = '';
      });
    }

    // ── 8. Live UTC Market Clock & Scroll Choreography ──────────────────────
    const clockEl = document.getElementById('fx-utc-clock');
    const updateClock = () => {
      if (clockEl) clockEl.textContent = `UTC ${utcShort()}`;
    };
    updateClock();
    setInterval(updateClock, 1000);

    const nav = document.getElementById('fx-nav');
    const onScroll = () => {
      const y = window.scrollY || window.pageYOffset || 0;
      nav.classList.toggle('is-scrolled', y > 28);
      const t = Math.min(1, Math.max(0, (y - 90) / 420));
      scrim.style.opacity = (t * 0.92).toFixed(3);
      const blurPx = (t * 8).toFixed(1);
      scrim.style.backdropFilter = `blur(${blurPx}px)`;
      scrim.style.webkitBackdropFilter = `blur(${blurPx}px)`;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountApp);
  } else {
    mountApp();
  }
})();
