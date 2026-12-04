import Link from 'next/link';

const destinations = [
  { label: 'Forex', href: '/forex' },
  { label: 'Metals', href: '/metals' },
  { label: 'Indices', href: '/indices' },
  { label: 'Commodities', href: '/commodities' },
  { label: 'Stock', href: '/stock' },
  { label: 'Account Types', href: '/account-type' },
  { label: 'Company', href: '/company' },
];

export default function BlogHero() {
  return (
    <section className="blogHero-module-scss-module__TTXdiG__blogBanner fx-journal" aria-labelledby="journal-title">
      <div className="fx-journal-inner">
        <div className="fx-journal-copy">
          <p className="fx-journal-eyebrow">FXLYF Blog</p>
          <h1 id="journal-title">Markets in <em>focus.</em></h1>
          <p className="fx-journal-description">Explore market analysis, trading guides, and the events shaping global markets.</p>
          <a className="fx-journal-button" href="#insights">Browse articles <span aria-hidden="true">↓</span></a>
        </div>
        <nav className="fx-journal-directory" aria-label="Explore FXLYF">
          <h2>Explore FXLYF</h2>
          <ul>
            {destinations.map(({ label, href }) => (
              <li key={href}>
                <Link href={href} prefetch={false}>
                  {label}<span aria-hidden="true">↗</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}
