import { afterEach, describe, expect, it, vi } from 'vitest';
import rules from '@/content/release-rules.json';

const blocks = (text: string) => rules.block.filter((r) => new RegExp(r.pattern, r.flags).test(text)).map((r) => r.id);

describe('release rules', () => {
  it.each([
    ['Alphine unifies AI trading', 'A1'],
    ['Eight Powerful Ways To Earn', 'A2'],
    ['Direct Income and Residual Income', 'A2'],
    ['Fxlyf Financial Ltd is a registered and authorised international financial brokerage', 'A3'],
    ['[Insert Registered Address], [City, Country]', 'A4'],
    ['incorporated under the laws of [Jurisdiction]', 'A4'],
    ['details should be inserted before publication.', 'A5'],
    ['Client funds are held in segregated tier-1 accounts', 'A6'],
    ['hold client funds separately from company capital', 'A6'],
    ['support@yumeprime.com', 'A8'],
    ['Maximum leverage 1:500', 'A7'],
    ['Earn up to 80% of the commission', 'B1'],
    ['$2.8T+ daily volume', 'B2'],
    ['Profit when stocks fall', 'B3'],
    // speed claims in all formats (B2)
    ['< 18ms', 'B2'],
    ['Latency: 9.4ms (Equinix NY4)', 'B2'],
    ['sub-30ms execution', 'B2'],
    ['orders filled in under 10 milliseconds', 'B2'],
    ['single-digit ms routing', 'B2'],
    ['Single-Digit Latency', 'B2'],
    ['sub-millisecond matching', 'B2'],
    ['Execute With Microsecond Speed', 'B2'],
    ['LD4 data centre', 'B2'],
    // legacy brand variants (A8)
    ['Why Yume Prime', 'A8'],
    ['Yume-Prime Markets', 'A8'],
    ['Licence YP-000000', 'A8'],
    ['+971 4 000 0000', 'A8'],
    // unfinished approval / signature blocks and internal notes (A5)
    ['Approved By: ______', 'A5'],
    ['Signature: __________', 'A5'],
    ['Next Review Date: [date]', 'A5'],
    ['Document Classification: Internal', 'A5'],
    ['Fxlyf must confirm whether it accepts clients from', 'A5'],
    ['Fxlyf must verify the current statutory retention period', 'A5'],
    // jurisdiction conflicts (A4)
    ['incorporated in Saint Vincent and the Grenadines', 'A4'],
    ['regulated by the Financial Services Commission', 'A4'],
    ['client money is held in trust', 'A4'],
    // unverified live / verification badges and service claims (B10)
    ['Verified Condition', 'B10'],
    ['24/5 Live Desk', 'B10'],
    ['24-Hour Multi-Language Desk', 'B10'],
    ['Our senior trader desk has received your ticket', 'B10'],
    // negative balance protection (B11, conflicts with Risk Disclosure s.5)
    ['Negative Balance Protection', 'B11'],
    // unapproved platform / fee / restriction claims (A7, B5)
    ['Zero Hidden Fees', 'A7'],
    ['cTrader', 'A7'],
    ['These may include, but are not limited to, the United States, sanctioned countries, and other restricted regions.', 'B5'],
  ])('blocks "%s" (%s)', (text, id) => expect(blocks(text)).toContain(id));

  it('has every agreed rule id', () => {
    const ids = new Set(rules.block.map((r) => r.id));
    for (const id of ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B10', 'B11', 'D1']) expect(ids.has(id), id).toBe(true);
  });

  it.each([
    'Trading Forex, CFDs, and other leveraged financial instruments involves a high level of risk.',
    'Low Spreads — trade with tight, competitive spreads.',
    'support@fxlyf.com',
    'filter x="-40%" width="180%"',
    'self.__next_f.push([1,"21:300\n"])',
    'This document is being finalised and has not been published yet.',
    'Not yet available',
    'Not published yet',
    'Execution speed is not published yet.',
    'transition: opacity 300ms ease',
    'Standard Account',
  ])('does not block ordinary text: "%s"', (text) => expect(blocks(text)).toEqual([]));

  it('every rule compiles', () => {
    for (const r of [...rules.block, ...rules.review]) expect(() => new RegExp(r.pattern, r.flags)).not.toThrow();
  });
});

describe('content mode', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
  const load = async (mode?: string) => {
    vi.resetModules();
    if (mode) vi.stubEnv('NEXT_PUBLIC_CONTENT_MODE', mode);
    return import('@/lib/content-mode');
  };
  it('defaults to release (safe by default)', async () => expect((await load()).CONTENT_MODE).toBe('release'));
  it('ignores unknown values', async () => expect((await load('everything')).CONTENT_MODE).toBe('release'));
  it('accepts review and original', async () => {
    expect((await load('review')).CONTENT_MODE).toBe('review');
    expect((await load('original')).IS_RELEASE).toBe(false);
  });
  it('release builds show only the fxlyf.com support address', async () => {
    vi.resetModules();
    const { site } = await import('@/lib/site-config');
    expect(Object.values(site.emails).join(' ')).not.toMatch(/yumeprime/i);
  });
});

describe('business facts register', () => {
  it('approves nothing without evidence and a named reviewer', async () => {
    const { FACTS, isPublishable } = await import('@/lib/business-facts');
    for (const f of FACTS) {
      if (f.status === 'approved') expect(f.approval?.evidence && f.approval.by && f.approval.date, f.id).toBeTruthy();
      expect(isPublishable(f) ? f.status : 'not-publishable').not.toBe('captured');
    }
  });
  it('has unique ids and covers the launch blockers', async () => {
    const { FACTS } = await import('@/lib/business-facts');
    expect(new Set(FACTS.map((f) => f.id)).size).toBe(FACTS.length);
    const ids = new Set(FACTS.flatMap((f) => f.register));
    for (const id of ['A3', 'A4', 'A6', 'A7', 'A8', 'B1', 'B2', 'B5', 'B8']) expect(ids.has(id), id).toBe(true);
  });
  it('nothing is approved yet (no approvals have been received)', async () => {
    const { FACTS } = await import('@/lib/business-facts');
    expect(FACTS.filter((f) => f.status === 'approved')).toEqual([]);
  });
});

describe('deploy guard', () => {
  it('accepts local and review builds that cannot become public', async () => {
    const { deployProblems } = await import('@/lib/deploy-guard');
    expect(deployProblems({})).toEqual([]);
    expect(deployProblems({ NEXT_PUBLIC_CONTENT_MODE: 'review' })).toEqual([]);
    expect(deployProblems({ NEXT_PUBLIC_CONTENT_MODE: 'original', FORM_RATE_LIMIT: '200' })).toEqual([]);
  });
  it('refuses review/original content, the scene and test settings on public builds', async () => {
    const { deployProblems } = await import('@/lib/deploy-guard');
    expect(deployProblems({ VERCEL_ENV: 'production', NEXT_PUBLIC_CONTENT_MODE: 'review' }).join()).toMatch(/only release builds/);
    expect(deployProblems({ VERCEL_ENV: 'production', NEXT_PUBLIC_CONTENT_MODE: 'original' }).join()).toMatch(/only release builds/);
    expect(deployProblems({ VERCEL_ENV: 'production', NEXT_PUBLIC_FX_SCENE: 'on' }).join()).toMatch(/A9/);
    expect(deployProblems({ VERCEL_ENV: 'production', FORM_RATE_LIMIT: '200' }).join()).toMatch(/test setting/);
    expect(deployProblems({ VERCEL_ENV: 'production', CONTACT_WEBHOOK_URL: 'http://example.com/hook' }).join()).toMatch(/https/);
  });
  it('requires an https production origin before indexing', async () => {
    const { deployProblems } = await import('@/lib/deploy-guard');
    expect(deployProblems({ SITE_INDEXABLE: 'true' }).join()).toMatch(/SITE_URL/);
    const problems = deployProblems({ SITE_INDEXABLE: 'true', SITE_URL: 'https://www.example.com' });
    expect(problems.join()).toMatch(/Missing documented approvals.*entity.name.*regulation.regulator.*product.spreadsCommissions/);
    expect(problems.join()).not.toMatch(/SITE_URL set/);
    expect(deployProblems({ SITE_URL: 'https://www.example.com/path' }).join()).toMatch(/origin/);
  });
  it('review builds are never indexable', async () => {
    vi.resetModules();
    vi.stubEnv('SITE_INDEXABLE', 'true'); vi.stubEnv('SITE_URL', 'https://www.example.com'); vi.stubEnv('NEXT_PUBLIC_CONTENT_MODE', 'review');
    expect((await import('@/lib/seo')).INDEXABLE).toBe(false);
    vi.resetModules(); vi.stubEnv('NEXT_PUBLIC_CONTENT_MODE', 'release');
    expect((await import('@/lib/seo')).INDEXABLE).toBe(true);
    vi.unstubAllEnvs();
  });
});

describe('client JavaScript stays clean (release gate on /_next/static chunks)', () => {
  const g = rules.block.map((r) => ({ ...r, re: new RegExp(r.pattern, r.flags + 'g') }));
  it('finds every chunk a page references, incl. inline page data', async () => {
    const { chunkRefs } = await import('@/scripts/client-chunks.mjs');
    const html = '<script src="/_next/static/chunks/0a-b.js" async></script><script>self.__next_f.push([1,"2:I[1,[\\"/_next/static/chunks/1c_d.js\\"],\\"default\\"]"])</script>';
    expect(chunkRefs(html).sort()).toEqual(['/_next/static/chunks/0a-b.js', '/_next/static/chunks/1c_d.js']);
  });
  it('flags withheld content in a chunk, but not CSS-module names or minified code', async () => {
    const { scanChunk, cssModuleNames } = await import('@/scripts/client-chunks.mjs');
    const names = cssModuleNames('<div class="whyYumePrime-module-scss-module__MV_Sga__grid">');
    expect(scanChunk('a("whyYumePrime","MV_Sga__box");switch(x){case 1:84===d}e?1:100:2', g, names)).toEqual([]);
    expect(scanChunk('badges:["Segregated Bank Vaults"],x:"Up to 1:500",y:"< 18ms",q:"What is Alphine Chain?"', g, names).map((h: { id: string }) => h.id).sort())
      .toEqual(['A1', 'A6', 'A7', 'B2', 'B2']);
  });
  it('client components do not import withheld data, the block list or the claims filter', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const root = path.resolve(import.meta.dirname, '../..');
    const forbidden = /from '@\/(?:lib\/claims|content\/(?:faq|comparison-matrix|how-to-start|release-rules)\.json|lib\/business-facts)'/;
    const offenders: string[] = [];
    for (const dir of ['components', 'app', 'lib']) {
      for (const f of fs.readdirSync(path.join(root, dir), { recursive: true }) as string[]) {
        if (!/\.tsx?$/.test(f)) continue;
        const src = fs.readFileSync(path.join(root, dir, f), 'utf8');
        if (/^\s*['"]use client['"]/.test(src) && forbidden.test(src)) offenders.push(`${dir}/${f}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe('server-side release filtering (lib/claims.ts)', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
  it('release builds withhold texts any block rule matches; other modes keep them', async () => {
    vi.resetModules();
    const rel = await import('@/lib/claims');
    expect(rel.releasable('Negative Balance Protection')).toBe(false);
    expect(rel.releasableOrNull('Execute With Microsecond Speed')).toBeNull();
    expect(rel.releasable('Register')).toBe(true);
    vi.resetModules(); vi.stubEnv('NEXT_PUBLIC_CONTENT_MODE', 'original');
    const orig = await import('@/lib/claims');
    expect(orig.releasable('Negative Balance Protection')).toBe(true);
  });
});
