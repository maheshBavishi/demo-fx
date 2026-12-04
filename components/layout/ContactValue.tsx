// Contact-page values that the captured site showed but that do not exist yet: the phone number
// "+971 4 000 0000" (a placeholder with a dial-able tel: link) and "Live Chat — Available 24/7" (no chat
// service exists). They read "Not yet available" until real values are set in lib/site-config.ts.
import { site } from '@/lib/site-config';

export default function ContactValue({ kind, original }: { kind: 'phone' | 'liveChat'; original: string }) {
  if (kind === 'phone' && site.phone) return <a href={`tel:${site.phone.replace(/[^+\d]/g, '')}`}>{site.phone}</a>;
  if (kind === 'liveChat' && site.liveChat) return <a href={site.liveChat} target="_blank" rel="noopener noreferrer">{original}</a>;
  return <span data-unavailable-value="" title={kind === 'phone' ? 'A phone line has not been published yet' : 'Live chat has not been set up yet'}>Not yet available</span>;
}
