// Central business and contact details. Every page reads them from here, so a correction is made once.
//
// IMPORTANT: none of these values has been confirmed by the business. The e-mail addresses are the ones the
// captured site shows (note the mix of fxlyf.com and yumeprime.com domains). Values the captured site only
// showed as placeholders ("[Insert Contact Number]", "+971 4 000 0000", bare https://t.me etc.) are null:
// the pages then show the item as "not yet available" instead of a misleading link.
// See docs/FXLYF-FUNCTIONAL-AUDIT.md -> "Business contact details".

export type SocialNetwork = 'telegram' | 'youtube' | 'facebook' | 'x' | 'instagram';

export interface SiteConfig {
  name: string;
  emails: { support: string; contactSupport: string; partnerships: string; privacy: string };
  /** Published phone number, e.g. "+971 4 123 4567". null = not published (the captured site had a placeholder). */
  phone: string | null;
  /** URL of a live-chat service. null = no live chat exists (the captured site claimed one). */
  liveChat: string | null;
  /** Official social profiles. null = not configured (the captured site linked to the networks' home pages). */
  social: Record<SocialNetwork, string | null>;
  /**
   * Verified client-portal URLs. While these are null every account / demo / deposit / IB button opens an
   * honest "not available yet" dialog (components/cta). A portal URL appears in the captured privacy policy
   * text (portal.fxlyf.com) but has not been verified, so it is not used.
   */
  portal: { register: string | null; demo: string | null; login: string | null; ib: string | null };
}

import { IS_RELEASE } from './content-mode';

// A8: the contact page used yumeprime.com mailboxes (another brand). Release builds show the brand's own
// support address instead (the one every footer already shows); review/original builds keep the captured ones.
// None of these mailboxes is verified yet.
// This module is also bundled into browser JavaScript (lib/cta.ts -> CtaButton), where the content mode is not a
// build-time constant (NEXT_PUBLIC_CONTENT_MODE is unset in release builds, so Next cannot inline it). The captured
// addresses are therefore only defined on the server: Next replaces process.env.NEXT_RUNTIME with "" in browser
// bundles, so the minifier drops this branch from every client chunk. Client components get e-mail addresses as
// props from server components (components/forms/ContactForm.tsx). Checked by the client-chunk scan of the gate.
const SUPPORT = 'support@fxlyf.com';
const CAPTURED = process.env.NEXT_RUNTIME && !IS_RELEASE
  ? { contactSupport: 'support@yumeprime.com', partnerships: 'marketing@yumeprime.com' }
  : null;

export const site: SiteConfig = {
  name: 'Fxlyf',
  emails: {
    support: SUPPORT,                        // footer, all pages
    contactSupport: CAPTURED ? CAPTURED.contactSupport : SUPPORT, // contact page "Support" card
    partnerships: CAPTURED ? CAPTURED.partnerships : SUPPORT,     // contact page "Partnerships / IB" card
    privacy: 'account@fxlyf.com',            // privacy policy
  },
  phone: null,
  liveChat: null,
  social: { telegram: null, youtube: null, facebook: null, x: null, instagram: null },
  portal: { register: null, demo: null, login: null, ib: null },
};
