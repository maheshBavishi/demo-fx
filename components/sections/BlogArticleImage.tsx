/* eslint-disable @next/next/no-img-element -- responsive, pre-encoded local WebP files; no runtime optimizer. */
import assets from '@/content/blog-image-assets.json';
import '@/styles/blog-article-images.css';

type Artwork = keyof typeof assets;

export default function BlogArticleImage({
  artwork,
  alt,
  className,
  hero = false,
}: {
  artwork: Artwork;
  alt: string;
  className: string;
  hero?: boolean;
}) {
  const image = assets[artwork];
  return (
    <img
      src={image.src}
      srcSet={image.srcSet}
      sizes={hero ? '(max-width: 1222px) 90vw, 1100px' : '(max-width: 767px) 90vw, (max-width: 1024px) 45vw, 400px'}
      width={1200}
      height={568}
      alt={alt}
      className={className}
      loading={hero ? 'eager' : 'lazy'}
      fetchPriority={hero ? 'high' : 'auto'}
      decoding="async"
    />
  );
}
