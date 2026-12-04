import Link from '@/components/navigation/IntentLink';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Page not found - Fxlyf', robots: { index: false } };

export default function NotFound() {
  return (
    <main id="main" className="fx-notfound">
      <p className="fx-notfound__code">404</p>
      <h1 className="fx-notfound__title">This page could not be found.</h1>
      <p className="fx-notfound__text">The address may be mistyped, or the page has moved.</p>
      <Link href="/" className="fx-notfound__link">Back to the home page</Link>
    </main>
  );
}
