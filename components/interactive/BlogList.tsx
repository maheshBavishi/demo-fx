// Blog index list (server part): reads the posts from content/blog-posts.json, keeps only what the list needs
// (the article bodies stay on the server) and hands them to the interactive list.
import data from '@/content/blog-posts.json';
import optimized from '@/content/optimized-images.json';
import artwork from '@/content/blog-image-assets.json';
import { IS_RELEASE } from '@/lib/content-mode';
import BlogListClient, { type ListPost } from './BlogListClient';

const RELEASE_SUMMARY: Readonly<Record<string, string>> = {
  'algorithmic-execution-api-webhooks-retail-traders': 'Explore how traders structure automated TradingView alerts, Python scripts, and risk filters with webhook workflows.',
};
const artByFile: Record<string, keyof typeof artwork> = { 'forex.png':'forex', 'Indices.png':'liquidity', 'laptop.png':'risk', 'Stocks.png':'platforms', 'Metals.png':'metals', 'Crypto.png':'automation', 'Commodities.png':'commodities' };

export default function BlogList({ cls }: { cls: Record<string, string> }) {
  const images = optimized as Record<string, string>;
  const posts: ListPost[] = data.posts.map((p) => ({
    id: p.id, slug: p.slug, title: p.title, category: p.category, date: p.date, readTime: p.readTime,
    image: artwork[artByFile[p.image.split('/').at(-1) || '']]?.src ?? images[p.image] ?? p.image,
    imageSrcSet: artwork[artByFile[p.image.split('/').at(-1) || '']]?.srcSet,
    summary: IS_RELEASE && RELEASE_SUMMARY[p.slug] ? RELEASE_SUMMARY[p.slug] : p.summary,
  }));
  return <BlogListClient cls={cls} posts={posts} categories={data.categories} />;
}
