import { describe, expect, it } from 'vitest';
import { resolveCta } from '@/lib/cta';
import { canonicalFor, CANONICAL_ALIAS } from '@/lib/seo';
import { parseCount } from '@/components/interactive/CountUp';
import { ROUTES } from '@/lib/routes';
import { site } from '@/lib/site-config';

describe('CTA registry', () => {
  // every CTA id the importer can generate from the captured buttons
  const ids = ['open-live-account', 'open-a-live-account', 'open-an-account', 'open-standard-account', 'open-plus-account', 'open-pro-account',
    'register-now', 'get-started', 'open-a-free-demo-account', 'try-demo-free', 'start-trading', 'start-trading-forex-today',
    'start-trading-metals-today', 'start-trading-commodities-today', 'start-trading-stock-cfds-today', 'start-trading-stocks-today',
    'start-trading-indices-today', 'start-trading-crypto-today',
    'confirm-deposit', 'become-an-introducing-broker', 'learn-more', 'watch-video'];
  it('never invents a destination while no portal is configured', () => {
    expect(Object.values(site.portal).every((v) => v === null)).toBe(true);
    for (const id of ids) expect(resolveCta(id).kind).toBe('unavailable');
  });
  it('explains account buttons honestly', () => {
    const t = resolveCta('open-live-account');
    expect(t.kind === 'unavailable' && t.message).toMatch(/No account is created/);
  });
  it('scrolls to the plans for "Explore Account Plans"', () => expect(resolveCta('explore-account-plans')).toEqual({ kind: 'scroll', targetId: 'account-plans' }));
  it('treats unknown ids as unavailable', () => expect(resolveCta('something-new').kind).toBe('unavailable'));
});

describe('SEO helpers', () => {
  it('points alias routes at their main page', () => {
    expect(canonicalFor('/kyc')).toBe('/kyc-policy');
    expect(canonicalFor('/privacy')).toBe('/privacy-policy');
    expect(canonicalFor('/restricted')).toBe('/restricted-countries');
    expect(canonicalFor('/forex')).toBe('/forex');
  });
  it('has 29 routes, 26 canonical', () => {
    expect(ROUTES).toHaveLength(29);
    expect(ROUTES.filter((r) => !(r in CANONICAL_ALIAS))).toHaveLength(26);
  });
});

describe('parseCount', () => {
  it.each([
    ['$9.6T+', { prefix: '$', target: 9.6, decimals: 1, suffix: 'T+' }],
    ['1:2000', { prefix: '1:', target: 2000, decimals: 0, suffix: '' }],
    ['< 12', { prefix: '< ', target: 12, decimals: 0, suffix: '' }],
    ['99.98%', { prefix: '', target: 99.98, decimals: 2, suffix: '%' }],
    ['24/7', { prefix: '', target: 24, decimals: 0, suffix: '/7' }],
  ])('%s', (v, expected) => expect(parseCount(v)).toEqual(expected));
  it('does not animate zero or text', () => { expect(parseCount('0.0')).toBeNull(); expect(parseCount('$0')).toBeNull(); expect(parseCount('Live')).toBeNull(); });
});
