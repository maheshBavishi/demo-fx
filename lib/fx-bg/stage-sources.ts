import { STOCK_ART, STOCK_BG_WIDTHS } from './stock-art-data';
import { IS_RELEASE } from '@/lib/content-mode';

const tiers = [
  { media: '(max-width: 768px)', suffix: '-m', sizes: [[720,1],[1440,2],[2160,3]] },
  { media: '(min-width: 3841px)', suffix: '', sizes: [[7680,1]] },
  { media: '(min-width: 2561px)', suffix: '', sizes: [[3840,1],[5120,1.4],[7680,1.8]] },
  { media: '(min-width: 1921px)', suffix: '', sizes: [[2560,1],[3840,1.5],[5120,2],[7680,2.6]] },
  { media: undefined, suffix: '', sizes: [[1920,1],[2560,1.3],[3840,2],[5120,2.6]] },
];

export const METALS_STAGE = '/fx-bg/metals/metals-8k';
export const METALS_EMBLEM = '/assets/images/metals-img.png.webp';
export const METALS_EMBLEM_MOBILE = '/assets/images/metals-img.png-m.avif';

export interface HeroSourceDescriptor {
  media?: string;
  type?: string;
  srcSet: string;
  sizes?: string;
}

export interface HeroPictureSpec {
  sources?: readonly HeroSourceDescriptor[];
  srcSet?: string;
  sizes?: string;
  fallback: string;
}

export function stageSources(prefix: string) {
  return tiers.flatMap(tier => ['avif', 'webp'].map(format => ({
    media: tier.media,
    type: 'image/' + format,
    srcSet: tier.sizes.map(([width, density]) => prefix + tier.suffix + '-' + width + '.' + format + ' ' + density + 'x').join(', '),
  })));
}

const emblem = (webp: string, avifMobile: string): HeroPictureSpec => ({
  sources: [{ media: '(max-width: 540px)', type: 'image/avif', srcSet: avifMobile }],
  fallback: webp,
});

const responsiveBg = (dir: string, name: string, widths: readonly number[], sizes: string): HeroPictureSpec => {
  const set = (ext: string) => widths.map((w) => `${dir}/${name}-${w}.${ext} ${w}w`).join(', ');
  return {
    sources: [
      { type: 'image/avif', srcSet: set('avif'), sizes },
    ],
    srcSet: set('webp'),
    sizes,
    fallback: `${dir}/${name}-1672.webp`,
  };
};

const FOREX_NARROW = '(max-width: 430px)';
const FOREX_PORTRAIT = '(max-width: 540px)';
const FOREX_8K = '(min-width: 3600px), (min-width: 1800px) and (min-resolution: 2dppx), (min-width: 2400px) and (min-resolution: 1.5dppx)';
const FOREX_4K = '(min-width: 2001px), (min-resolution: 1.5dppx)';

export const HERO_SOURCES: Record<string, readonly HeroPictureSpec[]> = {
  '/': [
    { sources: [{ media: '(max-width: 540px)', srcSet: '/fx-bg/hero/hero-base-portrait.webp' }], fallback: '/fx-bg/hero/hero-base.webp' },
  ],
  '/forex': [
    {
      sources: [
        { media: FOREX_NARROW, type: 'image/avif', srcSet: '/fx-bg/forex/forex-bg-portrait-narrow.avif' },
        { media: FOREX_PORTRAIT, type: 'image/avif', srcSet: '/fx-bg/forex/forex-bg-portrait.avif' },
        { media: FOREX_PORTRAIT, srcSet: '/fx-bg/forex/forex-bg-1920.webp' },
        { media: FOREX_8K, type: 'image/avif', srcSet: '/fx-bg/forex/forex-bg-7680.avif' },
        { media: FOREX_8K, srcSet: '/fx-bg/forex/forex-bg-7680.webp' },
        { media: FOREX_4K, type: 'image/avif', srcSet: '/fx-bg/forex/forex-bg-3840.avif' },
        { media: FOREX_4K, srcSet: '/fx-bg/forex/forex-bg-3840.webp' },
        { type: 'image/avif', srcSet: '/fx-bg/forex/forex-bg-1920.avif' },
      ],
      fallback: '/fx-bg/forex/forex-bg-1920.webp',
    },
    emblem('/assets/images/forex_3d_transparent.png.webp', '/assets/images/forex_3d_transparent.png-m.avif'),
  ],
  '/metals': [
    { sources: stageSources(METALS_STAGE), fallback: `${METALS_STAGE}-1920.webp` },
    emblem(METALS_EMBLEM, METALS_EMBLEM_MOBILE),
  ],
  '/crypto': [
    emblem('/assets/images/crypto_3d_transparent.png.webp', '/assets/images/crypto_3d_transparent.png-m.avif'),
  ],
  '/stock': [
    responsiveBg('/fx-bg/stock', 'stock-bg', STOCK_BG_WIDTHS, 'max(100vw, 178vh)'),
    ...['base', ...Object.keys(STOCK_ART)].map((name) =>
      emblem(`/fx-bg/stock/stock-screen-${name}.webp`, `/fx-bg/stock/stock-screen-${name}-1x.avif`)),
  ],
  '/indices': [
    {
      sources: [
        { type: 'image/avif', srcSet: '/fx-bg/indices/indices-bg-1x.avif 1672w, /fx-bg/indices/indices-bg.avif 3344w', sizes: '(max-width: 768px) 180vh, max(100vw, 178vh)' },
      ],
      srcSet: '/fx-bg/indices/indices-bg-1x.webp 1672w, /fx-bg/indices/indices-bg.webp 3344w',
      sizes: '(max-width: 768px) 180vh, max(100vw, 178vh)',
      fallback: '/fx-bg/indices/indices-bg.webp',
    },
    ...['globe', 'card-1', 'card-2', 'card-3'].map((name) => ({
      sources: [
        { media: '(max-width: 540px)', type: 'image/avif', srcSet: `/fx-bg/indices/indices-${name}-1x.avif` },
        { type: 'image/avif', srcSet: `/fx-bg/indices/indices-${name}.avif` },
      ],
      fallback: `/fx-bg/indices/indices-${name}.webp`,
    })),
  ],
  '/commodities': [
    responsiveBg('/fx-bg/commodities', 'com-bg', [960, 1672, 2560, 3344, 5120, 7680], '(min-aspect-ratio: 1672/941) 100vw, 178vh'),
    emblem('/assets/images/commodities-img.png.webp', '/assets/images/commodities-img.png-m.avif'),
  ],
  '/company': [
    {
      sources: [
        { media: FOREX_PORTRAIT, type: 'image/avif', srcSet: '/fx-bg/company/company-bg-portrait.avif' },
        { media: FOREX_PORTRAIT, srcSet: '/fx-bg/company/company-bg-1920.webp' },
        { media: FOREX_8K, type: 'image/avif', srcSet: '/fx-bg/company/company-bg-7680.avif' },
        { media: FOREX_8K, srcSet: '/fx-bg/company/company-bg-7680.webp' },
        { media: FOREX_4K, type: 'image/avif', srcSet: '/fx-bg/company/company-bg-3840.avif' },
        { media: FOREX_4K, srcSet: '/fx-bg/company/company-bg-3840.webp' },
        { type: 'image/avif', srcSet: '/fx-bg/company/company-bg-1920.avif' },
      ],
      fallback: '/fx-bg/company/company-bg-1920.webp',
    },
    emblem('/assets/images/company/hero-phoenix-3d-transparent.png.webp', '/assets/images/company/hero-phoenix-3d-transparent.png-m.avif'),
  ],
  '/account-type': [
    { sources: stageSources('/fx-bg/account/account-8k'), fallback: '/fx-bg/account/account-8k-1920.webp' },
    emblem('/assets/images/execution-coin.png.webp', '/assets/images/execution-coin.png-m.avif'),
  ],
  '/contact': [
    responsiveBg('/fx-bg/contact', 'contact-bg', [960, 1672, 2560, 3344, 5120, 7680], '(min-aspect-ratio: 1672/941) 100vw, 180vh'),
  ],
  '/introducing-broker': IS_RELEASE ? [] : [
    { sources: stageSources('/fx-bg/partner-bg/partner-8k'), fallback: '/fx-bg/partner-bg/partner-8k-1920.webp' },
    emblem('/assets/images/introducingBroker/Rebate-banner.png.webp', '/assets/images/introducingBroker/Rebate-banner.png-m.avif'),
  ],
  '/blog': [],
};
