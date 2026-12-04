import '@/styles/alphine-chain-card.css';
import { HERO_SOURCES, type HeroPictureSpec } from '@/lib/fx-bg/stage-sources';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import blogPosts from '@/content/blog-posts.json';
import optimizedImages from '@/content/optimized-images.json';
import blogImageAssets from '@/content/blog-image-assets.json';
import type { Metadata, Viewport } from 'next';
import { preload } from 'react-dom';
import '@/styles/shared-imports';
import '@/styles/fxlyf-enhancements.css';
import '@/styles/reconstruction.css';
import '@/styles/site-image-quality.css';
import '@/styles/premium-motion.css';
import '@/styles/footer-reference.css';
import SiteHeader from '@/components/layout/SiteHeader';
import SiteFooter from '@/components/layout/SiteFooter';
import SkipLink from '@/components/layout/SkipLink';
import ClickRipple from '@/components/interactive/ClickRipple';
import RevealObserver from '@/components/interactive/RevealObserver';
import MotionExtras from '@/components/interactive/MotionExtras';
import FxBackgrounds from '@/components/backgrounds/FxBackgrounds';
import AnimationSaver from '@/components/interactive/AnimationSaver';
import { INDEXABLE, SITE_URL } from '@/lib/seo';
import { IS_RELEASE } from '@/lib/content-mode';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // release: neutral (the captured "automated fintech ecosystem" wording belongs to the withheld A1/A2 home sections)
  title: IS_RELEASE ? 'Fxlyf - Trade Forex and CFDs' : 'Fxlyf - Next-Gen Algorithmic Trading Ecosystem',
  description: IS_RELEASE ? 'Fxlyf offers trading in forex and CFDs on metals, indices, commodities, stocks and crypto.' : 'Fxlyf is a next-generation automated fintech and algorithmic trading ecosystem.',
  icons: {
    icon: [{ url: '/favicon.ico', sizes: '256x256', type: 'image/x-icon' }, { url: '/favicon.svg', type: 'image/svg+xml' }],
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
  // previews, staging and local builds are never indexed (see lib/seo.ts)
  robots: INDEXABLE ? { index: true, follow: true } : { index: false, follow: false },
};

const blogList = Array.isArray(blogPosts)
  ? blogPosts
  : (blogPosts as { posts?: Array<{ slug: string; coverImage?: string; image?: string; bannerImage?: string }> }).posts || [];
const optImages = optimizedImages as Record<string, string>;
const blogArtworkByFile: Record<string, keyof typeof blogImageAssets> = {
  'forex.png': 'forex', 'Indices.png': 'liquidity', 'laptop.png': 'risk',
  'Stocks.png': 'platforms', 'Metals.png': 'metals', 'Crypto.png': 'automation', 'Commodities.png': 'commodities',
};
const BLOG_HERO_SOURCES: Record<string, readonly HeroPictureSpec[]> = Object.fromEntries(
  blogList.map((post) => {
    const raw = post.coverImage || post.image || post.bannerImage || '';
    const artwork = blogArtworkByFile[raw.split('/').at(-1) || ''];
    if (artwork) {
      const image = blogImageAssets[artwork];
      // Warm the same responsive candidate that the article displays before navigation reveals it.
      return [`/blog/${post.slug}`, [{ fallback: image.src, srcSet: image.srcSet, sizes: '(max-width: 1222px) 90vw, 1100px' }]];
    }
    const src = optImages[raw] || raw;
    return [`/blog/${post.slug}`, src ? [{ fallback: src }] : []];
  }),
);
const ARTWORK_GATE = readFileSync(join(process.cwd(), 'scripts/hero-navigation.js'), 'utf8')
  .replace('/* HERO_SOURCES */ null', JSON.stringify({ ...HERO_SOURCES, ...BLOG_HERO_SOURCES }));

export const viewport: Viewport = { width: 'device-width', initialScale: 1, maximumScale: 5 };

// the captured site's own font (Stardos Stencil via next/font, kept as captured CSS) sets this class
const FONT_VARIABLE = 'stardos_stencil_6749052a-module__3_c_ka__variable';

// A tap on a button before the page's scripts have loaded used to do nothing (measured 2026-11-25 on a throttled phone:
// the menu button is on screen ~3 s before React starts). Links work without scripts; buttons do not. This remembers
// the last button tapped in that window and, once that button's own handler is attached, clicks it once (dropped after
// 8 s). It stands down as soon as React's root exists (document.__reactContainer$…): React then replays early events
// itself, so nothing ever runs twice. Form submit buttons are left to the browser.
const EARLY_TAP = `(function(){var d=document,q=null,t=0,w=0;
function react(n,p){var k=Object.keys(n);for(var i=0;i<k.length;i++)if(k[i].indexOf(p)===0)return true;return false}
d.addEventListener('click',function(e){if(react(d,'__reactContainer$'))return;
var b=e.target&&e.target.closest&&e.target.closest('button:not([type=submit]):not([disabled])');if(!b)return;q=b;t=Date.now();
if(!w)w=setInterval(function(){if(!q||Date.now()-t>8000){clearInterval(w);w=0;q=null;return}
if(react(q,'__reactProps$')){var x=q;q=null;clearInterval(w);w=0;x.click()}},100)},true)})();`;

export default function RootLayout({ children }: LayoutProps<'/'>) {
  for (const w of ['Regular', 'Medium', 'Semibold', 'Bold']) preload(`/assets/font/GeneralSans-${w}.otf`, { as: 'font', type: 'font/otf', crossOrigin: '' });
  preload('/fonts/2accfd223eb11211-s.p.221lx_bummhmn.woff2', { as: 'font', type: 'font/woff2', crossOrigin: '' });
  return (
    <html suppressHydrationWarning lang="en" className={FONT_VARIABLE}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: ARTWORK_GATE }} />
        <script dangerouslySetInnerHTML={{ __html: EARLY_TAP }} />
        <noscript>
          <style>{'[data-reveal]{opacity:1!important;transform:none!important;filter:none!important}.footer-module-scss-module__BKh3Zq__footer{background-image:url(/assets/images/footer.png.webp)!important}'}</style>
        </noscript>
      </head>
      <body>
        <SkipLink />
        <aside id="fx-art-retry" role="alert" hidden>Page artwork could not be loaded. <button type="button">Try again</button></aside>
        <ClickRipple />
        <SiteHeader />
        {children}
        <SiteFooter />
        <RevealObserver />
        <MotionExtras />
        <FxBackgrounds />
        <AnimationSaver />

      </body>
    </html>
  );
}
