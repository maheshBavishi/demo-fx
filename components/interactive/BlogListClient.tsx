'use client';
// Blog index list with category filter and pagination, rebuilt from the original component:
// page 1 of a list with 3+ posts shows a lead card and two side cards, then a grid of 6 per page.
/* eslint-disable @next/next/no-img-element -- images are pre-optimised WebP files with fixed width/height */
import { useMemo, useState } from 'react';
import Link from '@/components/navigation/IntentLink';

export interface ListPost { id: string; slug: string; title: string; category: string; date: string; readTime: string; image: string; imageSrcSet?: string; summary: string }
type Cls = Record<string, string>;
const PER_PAGE = 6;

const arrow = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>
);
const prevIcon = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></svg>
);

export default function BlogListClient({ cls, posts, categories }: { cls: Cls; posts: ListPost[]; categories: string[] }) {
  const [category, setCategory] = useState('All');
  const [page, setPage] = useState(1);
  const filtered = useMemo(() => (category === 'All' ? posts : posts.filter((p) => p.category === category)), [category, posts]);
  const featured = page === 1 && filtered.length >= 3;
  const lead = featured ? filtered[0] : null;
  const side = featured ? [filtered[1], filtered[2]] : [];
  const rest = featured ? filtered.slice(3) : filtered;
  const pages = Math.max(1, Math.ceil(rest.length / PER_PAGE));
  const visible = rest.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const choose = (c: string) => { setCategory(c); setPage(1); };
  const href = (p: ListPost) => `/blog/${p.slug}`;

  return (
    <section id="insights" tabIndex={-1} className={cls.blogSection}>
      <div className={cls.topDivider} />
      <div className={cls.glowAmbient} />
      <div className="container-xl">
        <div className={cls.quickLinks}>
          <div className={cls.titleWrap}><h2 data-reveal="" style={{ ['--reveal-transform' as string]: 'translateY(15px)' }}>Research library</h2></div>
          <div className={cls.categoriesBar} data-reveal="" style={{ ['--reveal-transform' as string]: 'translateY(15px)' }} role="group" aria-label="Filter articles by category">
            {categories.map((c) => (
              <button key={c} type="button" onClick={() => choose(c)} className={`${cls.categoryBtn} ${category === c ? cls.active : ''}`} aria-label={`Filter by ${c}`} aria-pressed={category === c}>
                <span>{c}</span>
                {category === c && <div />}
              </button>
            ))}
          </div>
        </div>

        {featured && lead && (
          <div key={`featured-${category}`} className={`${cls.featuredGrid} fx-view-in`}>
            <article className={cls.leadCard}>
              <div className={cls.leadImageWrap}>
                <Link href={href(lead)} className={cls.imgLink} tabIndex={-1} aria-hidden="true">
                  <img src={lead.image} srcSet={lead.imageSrcSet} sizes="(max-width: 1200px) 90vw, 850px" alt={lead.title} width={800} height={490} loading="lazy" decoding="async" className={cls.leadImg} style={{ color: 'transparent' }} />
                </Link>
              </div>
              <div className={cls.leadDetails}>
                <div className={cls.cardHeaderRow}>
                  <span className={cls.categoryBadge}>{lead.category}</span>
                  <span className={`${cls.dateMeta} fx-blog-date`}>
                    <span>{lead.date}</span>
                    <span className="fx-blog-duration"><span aria-hidden="true">•</span>{lead.readTime}</span>
                  </span>
                </div>
                <h3 className={cls.cardTitle}><Link href={href(lead)}>{lead.title}</Link></h3>
                <p className={cls.cardExcerpt}>{lead.summary}</p>
                <div className={cls.cardDivider} />
                <Link href={href(lead)} className={cls.readMoreLink}><span>READ MORE</span><span className="fx-sr-only">: {lead.title}</span>{arrow}</Link>
              </div>
            </article>
            <div className={cls.subGridCol}>
              {side.map((p) => (
                <article key={p.id} className={cls.subCard}>
                  <div className={cls.subHeader}>
                    <span className={cls.categoryBadge}>{p.category}</span>
                    <span className={cls.dateMeta}>{p.date}</span>
                  </div>
                  <h3 className={cls.subTitle}><Link href={href(p)}>{p.title}</Link></h3>
                  <p className={cls.subExcerpt}>{p.summary}</p>
                  <div className={cls.cardDivider} />
                  <Link href={href(p)} className={cls.readMoreLink}><span>READ MORE</span><span className="fx-sr-only">: {p.title}</span>{arrow}</Link>
                </article>
              ))}
            </div>
          </div>
        )}

        {visible.length > 0 && (
          <div className={cls.latestHeader}>
            <h3>{featured ? 'More to read' : `Articles in ${category}`}</h3>
            <span className={cls.articlesCount}>{filtered.length} Insights</span>
          </div>
        )}

        {visible.length > 0 ? (
          <div key={`grid-${category}-${page}`} className={`${cls.articlesGrid} fx-view-in`}>
            {visible.map((p) => (
              <article key={p.id} className={cls.blogCard}>
                <div className={cls.thumbnailWrapper}>
                  <Link href={href(p)} className={cls.thumbLink} tabIndex={-1} aria-hidden="true">
                    <img src={p.image} srcSet={p.imageSrcSet} sizes="(max-width: 767px) 90vw, 450px" alt={p.title} width={600} height={340} loading="lazy" decoding="async" className={cls.thumbImg} style={{ color: 'transparent' }} />
                  </Link>
                  <span className={cls.thumbPill}>{p.category}</span>
                </div>
                <div className={cls.cardBody}>
                  <div className={`${cls.cardMeta} fx-blog-date`}>
                    <span>{p.date}</span>
                    <span className="fx-blog-duration"><span aria-hidden="true">•</span>{p.readTime}</span>
                  </div>
                  <h4 className={cls.cardHeading}><Link href={href(p)}>{p.title}</Link></h4>
                  <p className={cls.cardDesc}>{p.summary}</p>
                  <div className={cls.cardDivider} />
                  <Link href={href(p)} className={cls.cardAction}><span>READ MORE</span><span className="fx-sr-only">: {p.title}</span>{arrow}</Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          !featured && (
            <div className={cls.emptyState}>
              <p>No articles found for the selected category.</p>
              <button type="button" className={cls.resetBtn} onClick={() => choose('All')}>View All Articles</button>
            </div>
          )
        )}

        {pages > 1 && (
          <nav className={cls.paginationWrap} aria-label="Blog pages">
            <button type="button" className={cls.navBtn} onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} aria-label="Previous page">{prevIcon}<span>PREV</span></button>
            <div className={cls.pageNumbers}>
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <button key={n} type="button" onClick={() => setPage(n)} className={`${cls.pageBtn} ${page === n ? cls.pageActive : ''}`} aria-label={`Page ${n}`} aria-current={page === n ? 'page' : undefined}>{n}</button>
              ))}
            </div>
            <button type="button" className={cls.navBtn} onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page === pages} aria-label="Next page"><span>NEXT</span>{arrow}</button>
          </nav>
        )}
      </div>
    </section>
  );
}
