// A legal document that is not ready to publish (placeholders or internal drafting notes, register A4/A5,
// or content of another brand, A1/A2). In release builds the page keeps the site's layout but says the
// document is being finalised; nothing of the draft is sent. Review/original builds show the draft.
import type { ReactNode } from 'react';
import Withheld from './Withheld';
import Link from '@/components/navigation/IntentLink';
import type { RegisterId } from '@/lib/content-mode';

export default function WithheldDocument({ id, title, children, notice = 'This document is being finalised and has not been published yet.' }: {
  id: RegisterId[]; title: string; children: ReactNode; notice?: string;
}) {
  return (
    <Withheld
      id={id}
      fallback={
        <main id="main" className="fx-doc-pending">
          <section>
            <h1>{title}</h1>
            <h2 className="fx-doc-pending__status">Not published yet</h2>
            <p>{notice}</p>
            <p>For questions in the meantime, please use the <Link href="/contact">contact page</Link>.</p>
          </section>
        </main>
      }
    >
      {children}
    </Withheld>
  );
}
