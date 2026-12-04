// Build-time guard (called from next.config.ts): a build that could become public must be a correctly
// configured RELEASE build. It throws — failing the build — instead of shipping review/original content,
// third-party assets, a test rate limit, or personal data over plain HTTP.
//
// "Could become public" = SITE_INDEXABLE=true (the approved production domain) or a Vercel production
// deployment (VERCEL_ENV=production — also the case for a separate staging project's own production URL,
// which is why staging must run in release mode too).

import { factById, isPublishable } from './business-facts';

const REQUIRED_INDEXABLE_FACTS = [
  'entity.name', 'entity.jurisdiction', 'entity.registrationNumber', 'entity.registeredAddress',
  'regulation.regulator', 'regulation.countries', 'legal.governingLaw', 'legal.documentDates',
  'contact.supportEmail', 'product.maxLeverage', 'product.spreadsCommissions',
];

export type Env = Record<string, string | undefined>;

export function deployProblems(env: Env): string[] {
  const problems: string[] = [];
  const mode = env.NEXT_PUBLIC_CONTENT_MODE || 'release';
  const indexable = env.SITE_INDEXABLE === 'true';
  const publicBuild = indexable || env.VERCEL_ENV === 'production';
  const https = (v?: string) => { try { return !!v && new URL(v).protocol === 'https:'; } catch { return false; } };

  if (publicBuild && mode !== 'release') problems.push(`NEXT_PUBLIC_CONTENT_MODE=${mode}: only release builds may be deployed publicly`);
  if (publicBuild && env.NEXT_PUBLIC_FX_SCENE === 'on') problems.push('NEXT_PUBLIC_FX_SCENE=on: the third-party F-logo scene must stay off (compliance A9)');
  if (publicBuild && env.FORM_RATE_LIMIT) problems.push('FORM_RATE_LIMIT is a test setting and must be unset');
  if (indexable && !https(env.SITE_URL)) problems.push('SITE_INDEXABLE=true needs SITE_URL set to the approved https:// production domain');
  if (indexable) {
    const missing = REQUIRED_INDEXABLE_FACTS.filter(id => {
      const fact = factById(id);
      return !fact || !isPublishable(fact);
    });
    if (missing.length) problems.push('Missing documented approvals for indexing: ' + missing.join(', '));
  }
  for (const key of ['CONTACT_WEBHOOK_URL', 'NEWSLETTER_WEBHOOK_URL']) {
    if (publicBuild && env[key] && !https(env[key])) problems.push(`${key} must be an https:// URL`);
  }
  if (env.SITE_URL && !/^https?:\/\/[^/]+$/.test(env.SITE_URL.replace(/\/+$/, ''))) problems.push('SITE_URL must be an origin without a path, e.g. https://www.example.com');
  return problems;
}

export function assertDeployable(env: Env): void {
  const problems = deployProblems(env);
  if (problems.length) throw new Error(`FXLYF deploy guard refused this build:\n - ${problems.join('\n - ')}`);
}
