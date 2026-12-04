// Content that may not be published until the business / counsel approve it (lib/content-mode.ts).
// release: renders nothing (or `fallback`). review: original content, outlined and labelled. original: as captured.
import type { ReactNode } from 'react';
import { CONTENT_MODE, REGISTER, type RegisterId } from '@/lib/content-mode';

export default function Withheld({ id, children, inline = false, bare = false, fallback = null }: {
  id: RegisterId | RegisterId[]; children: ReactNode; inline?: boolean;
  /** review mode without a wrapper element (where a wrapper would be invalid HTML: table rows/cells, list items) */
  bare?: boolean; fallback?: ReactNode;
}) {
  if (CONTENT_MODE === 'original') return <>{children}</>;
  if (CONTENT_MODE === 'release') return <>{fallback}</>;
  if (bare) return <>{children}</>;
  const ids = Array.isArray(id) ? id : [id];
  const label = ids.map((i) => `${i}: ${REGISTER[i]}`).join(' · ');
  const Tag = inline ? 'span' : 'div';
  return (
    <Tag className="fx-withheld" data-withheld={ids.join(' ')} title={`Withheld from release — ${label}`}>
      <span className="fx-withheld__label" aria-hidden="true">Withheld from release — {label}</span>
      {children}
    </Tag>
  );
}
