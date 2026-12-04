import type { MetadataRoute } from 'next';
import { INDEXABLE, SITE_URL } from '@/lib/seo';

// Only the approved production deployment (SITE_INDEXABLE=true + SITE_URL) may be crawled.
export default function robots(): MetadataRoute.Robots {
  if (!INDEXABLE) return { rules: { userAgent: '*', disallow: '/' } };
  return { rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/fx-scene/'] }, sitemap: `${SITE_URL}/sitemap.xml`, host: SITE_URL };
}
