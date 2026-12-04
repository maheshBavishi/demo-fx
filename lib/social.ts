import type { Metadata } from 'next';
import posts from '@/content/blog-posts.json';
import { canonicalFor } from './seo';

const covers: Readonly<Record<string,string>> = {
  '/': 'forex', '/forex': 'forex', '/crypto': 'Crypto', '/stock': 'Stocks',
  '/metals':'Metals', '/indices':'Indices', '/commodities':'Commodities', '/blog':'forex',
};

/** Produce share-card text from the route's release-mode metadata, including unpublished legal notices. */
export function withSocial(route: string, meta: Metadata): Metadata {
  const title = typeof meta.title === 'string' ? meta.title : 'Fxlyf';
  const description = meta.description ?? undefined;
  const article = posts.posts.find(post => route === '/blog/' + post.slug);
  const cover = article?.image ?? (covers[route] ? '/assets/images/' + covers[route] + '.png' : '/assets/logo/social-card.png');
  return {
    ...meta,
    openGraph: { type: article ? 'article' : 'website', siteName: 'Fxlyf', title, description, url: canonicalFor(route), images: [cover] },
    twitter: { card: 'summary_large_image', title, description, images: [cover] },
  };
}
