// Every call-to-action button on the site, in one place.
//
// The captured site's buttons ("Open Live Account", "Register Now", "Try Demo Free", ...) had no action at
// all. No verified registration, demo, deposit or partner portal exists yet, so each of those buttons opens an
// honest "not available yet" dialog. Nothing is collected, nothing is created, and no success is pretended.
// When the business confirms a portal URL, set it in lib/site-config.ts (site.portal) and the buttons become
// real links automatically.
import { site } from './site-config';

export type CtaTarget =
  | { kind: 'link'; href: string; external: boolean }
  | { kind: 'scroll'; targetId: string }
  | { kind: 'unavailable'; title: string; message: string };

const unavailable = (title: string, message: string): CtaTarget => ({ kind: 'unavailable', title, message });
const portalOr = (url: string | null, fallback: CtaTarget): CtaTarget =>
  url ? { kind: 'link', href: url, external: /^https?:\/\//.test(url) } : fallback;

const ACCOUNT = unavailable(
  'Account opening is not available yet',
  'Online account registration has not been connected to this website yet. No account is created and no personal details are collected here.',
);
const DEMO = unavailable(
  'Demo accounts are not available yet',
  'The demo account sign-up has not been connected to this website yet. No account is created here.',
);
const TRADING = unavailable(
  'Trading access is not available yet',
  'The trading platform and client portal have not been connected to this website yet.',
);
const DEPOSIT = unavailable(
  'Deposits are not available on this website',
  'This is an illustration of the client area. No payment is taken and no deposit is made here.',
);
const IB = unavailable(
  'Partner sign-up is not available yet',
  'Introducing Broker registration has not been connected to this website yet. Our partnerships team can be reached through the contact page.',
);
const CONTENT = unavailable('Coming soon', 'This content has not been published yet.');

/** CTA id (slug of the button text) -> what the button does. */
export function resolveCta(id: string): CtaTarget {
  switch (id) {
    case 'open-live-account':
    case 'open-a-live-account':
    case 'open-an-account':
    case 'open-standard-account':
    case 'open-plus-account':
    case 'open-pro-account':
    case 'register-now':
    case 'get-started':
      return portalOr(site.portal.register, ACCOUNT);
    case 'open-a-free-demo-account':
    case 'try-demo-free':
      return portalOr(site.portal.demo, DEMO);
    case 'start-trading':
    case 'start-trading-forex-today':
    case 'start-trading-metals-today':
    case 'start-trading-commodities-today':
    case 'start-trading-stock-cfds-today':
    case 'start-trading-stocks-today':
    case 'start-trading-indices-today':
    case 'start-trading-crypto-today':
      return portalOr(site.portal.login ?? site.portal.register, TRADING);
    case 'confirm-deposit':
      return DEPOSIT;
    case 'become-an-introducing-broker':
      return portalOr(site.portal.ib, IB);
    case 'explore-account-plans':
      return { kind: 'scroll', targetId: 'account-plans' };
    case 'learn-more':
    case 'watch-video':
      return CONTENT;
    default:
      return CONTENT;
  }
}
