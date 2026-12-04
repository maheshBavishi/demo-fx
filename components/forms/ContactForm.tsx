// Contact page form. SERVER wrapper: decides here which texts this build may publish and passes them to the
// interactive form (ContactFormClient.tsx) as props, so a release build's browser JavaScript contains neither
// the withheld texts nor the captured other-brand mailboxes (A8, lib/site-config.ts).
//   - "Message Sent!" note: B10 unverified "senior trader desk" service claim -> release shows only the thank-you
//   - "Online" status pill: B10, no live service exists (site.liveChat is null) -> release shows it only once one is configured
//   - security notice: B6 "256-bit SSL" statement -> shown only once verified on the deployed HTTPS site
// Review / original builds pass the captured texts unchanged.
import { site } from '@/lib/site-config';
import { IS_RELEASE } from '@/lib/content-mode';
import { releasable } from '@/lib/claims';
import ContactFormClient, { type SentNote } from './ContactFormClient';

type Cls = Record<string, string>;

const SENT_NOTE = { before: 'Our senior trader desk has received your ticket and will respond via', after: 'shortly.' };
const SECURITY_NOTICE = '256-bit SSL Encrypted • Direct Platform Desk';

export default function ContactForm({ cls, inputCls }: { cls: Cls; inputCls: Cls }) {
  const sentNote: SentNote = releasable(`${SENT_NOTE.before} ${SENT_NOTE.after}`) ? SENT_NOTE : null;
  const securityNotice = releasable(SECURITY_NOTICE) ? SECURITY_NOTICE : null;
  return <ContactFormClient cls={cls} inputCls={inputCls} contactEmail={site.emails.contactSupport} sentNote={sentNote} securityNotice={securityNotice} showOnline={!IS_RELEASE || !!site.liveChat} />;
}
