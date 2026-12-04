import type { MetadataRoute } from 'next';
import { CANONICAL_ALIAS, SITE_URL } from '@/lib/seo';
import { ROUTES } from '@/lib/routes';
import { IS_RELEASE, WITHHELD_DOCUMENT_ROUTES } from '@/lib/content-mode';

// The 26 canonical pages (the three alias routes point at their main page and are left out); in release
// builds also without the legal documents that are not published yet (21 pages).
export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.filter((r) => !(r in CANONICAL_ALIAS) && !(IS_RELEASE && WITHHELD_DOCUMENT_ROUTES.includes(r))).map((r) => ({
    url: SITE_URL + (r === '/' ? '/' : r),
    changeFrequency: r.startsWith('/blog/') ? 'monthly' : 'weekly',
    priority: r === '/' ? 1 : r.split('/').length > 2 ? 0.6 : 0.8,
  }));
}
