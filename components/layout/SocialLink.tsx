// Social profile link. The captured site linked to the networks' home pages (https://t.me, https://x.com ...),
// not to an Fxlyf profile. Until an official profile URL is set in lib/site-config.ts the icon keeps its look
// but is shown as unavailable instead of sending visitors somewhere misleading.
import type { ReactNode } from 'react';
import { site, type SocialNetwork } from '@/lib/site-config';

const NAMES: Record<SocialNetwork, string> = { telegram: 'Telegram', youtube: 'YouTube', facebook: 'Facebook', x: 'X', instagram: 'Instagram' };

export default function SocialLink({ network, className, ariaLabel, children }: { network: SocialNetwork; className?: string; ariaLabel?: string; children?: ReactNode }) {
  const url = site.social[network];
  const name = ariaLabel ?? `Fxlyf on ${NAMES[network]}`;
  if (url) return <a href={url} target="_blank" rel="noopener noreferrer" className={className} aria-label={ariaLabel}>{children}</a>;
  return (
    <a className={className} aria-disabled="true" role="link" title={`${NAMES[network]}: not available yet`} aria-label={`${name} (not available yet)`} data-unavailable="">
      {children}
    </a>
  );
}
