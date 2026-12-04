// Canonical URLs, robots policy and the list of indexable pages.
//
// SITE_URL      the public origin of THIS deployment (e.g. https://www.example.com). Set it per environment;
//               it is never guessed. Without it, localhost is used and the site is not indexable.
// SITE_INDEXABLE "true" only on the approved production domain. Anything else (local, preview, staging)
//               answers robots.txt with "Disallow: /" and every page carries <meta name="robots" noindex>.

export const SITE_URL = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');
// review/original content builds are never indexable, whatever SITE_INDEXABLE says
export const INDEXABLE = process.env.SITE_INDEXABLE === 'true' && !!process.env.SITE_URL
  && (process.env.NEXT_PUBLIC_CONTENT_MODE || 'release') === 'release';

/** Alias routes that show the same document as another route; search engines are pointed at the main one. */
export const CANONICAL_ALIAS: Readonly<Record<string, string>> = {
  '/kyc': '/kyc-policy',
  '/privacy': '/privacy-policy',
  '/restricted': '/restricted-countries',
};

/** Canonical path for a route (resolved against metadataBase = SITE_URL in the root layout). */
export function canonicalFor(route: string): string {
  return CANONICAL_ALIAS[route] ?? route;
}
