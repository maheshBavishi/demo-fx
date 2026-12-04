# FXLYF — Functional audit (every interactive control)

Reconstruction `fxlyf-next-source`, 2026-11-21. CTA behaviour is defined once in `lib/cta.ts`; destinations come only from `lib/site-config.ts`.

## 1. Account / trading CTAs

The previous audit of the captured site found 16 distinct registration/trading buttons that did nothing. In the reconstruction **every one of them has a defined behaviour**. There are 99 page-level CTA instances on 28 routes (none on `/terms`), plus the header CTA (desktop + mobile drawer) on all 29 pages.

| CTA id (`lib/cta.ts`) | Visible label(s) | Instances | Intended action | Current behaviour | Destination status | Verified by |
|---|---|---|---|---|---|---|
| `open-live-account`, `open-a-live-account`, `open-an-account`, `open-standard/plus/pro-account`, `get-started` | Open Live Account / Open Live account / Open a Live Account / Open an Account | 9 + 27 + 1 + 1 (+ header ×2 per page) | Live registration | Dialog "Account opening is not available yet … No account is created and no personal details are collected here." Becomes a link when `site.portal.register` is set | BLOCKED (no verified portal) | e2e "account buttons explain honestly", "every page-level CTA opens the dialog"; unit "never invents a destination" |
| `register-now` | Register Now | 27 | Live registration | Same as above | BLOCKED | same |
| `try-demo-free`, `open-a-free-demo-account` | Try Demo Free / Open a Free Demo Account | 12 + 2 | Demo registration | Dialog "Demo accounts are not available yet"; link when `site.portal.demo` set | BLOCKED | same |
| `start-trading`, `start-trading-forex-today` | Start Trading / Start Trading Forex Today | 6 + 6 | Portal / platform login | Dialog "Trading access is not available yet"; link when `site.portal.login` (or register) set | BLOCKED | same |
| `become-an-introducing-broker` | Become an Introducing Broker | 1 | Partner sign-up | Dialog, points to contact page; link when `site.portal.ib` set | BLOCKED | same |
| `confirm-deposit` | Confirm Deposit (client-area illustration) | in illustration | none (illustration) | Dialog: no payment is taken on this website | NOT APPLICABLE | unit |
| `explore-account-plans` | Explore Account Plans | 1 (`/account-type`) | Scroll to plans | Smooth-scrolls to `#account-plans` | COMPLETE | e2e "Explore Account Plans scrolls to the plans" |
| `learn-more`, `watch-video` | Learn More / Watch Video | 6 | Content not published in the capture | Dialog "Coming soon" | BLOCKED (content) | unit |

The dialog is an accessible modal (`role="dialog"`, labelled, focus moved in and returned to the button, Escape closes).

## 2. Navigation

| Control | Behaviour | Status |
|---|---|---|
| Header links (Account Types, Partners, Company, Blog, Contact) | `next/link` client navigation, `aria-current` on the active page | COMPLETE (e2e) |
| Markets dropdown (desktop) | Opens on hover and on click; keyboard toggles; Escape closes; closes on navigation. **Fixed 2026-11-21:** a mouse click after the hover had opened it used to toggle it shut again | COMPLETE (e2e) |
| Mobile drawer | Toggle, Escape returns focus to the toggle, closes on navigation and when widened | COMPLETE (e2e) |
| Link prefetching | All internal links use `components/navigation/IntentLink.tsx`: prefetch on hover / focus / touch instead of on visibility (viewport prefetch downloaded the linked pages' hero images on every page, ~560 KB on `/forex`). Measured after the change: hover → click → Company heading 136–164 ms | COMPLETE |
| Back / forward | Works; earlier pages are restored with their state (Cache Components) | COMPLETE (e2e) |
| Skip to content | **Fixed:** focuses the *visible* `<main>` (hidden preserved pages also contain `<main id="main">`) | COMPLETE |
| Company "Compare Account Types" link | **Fixed:** captured site linked it to `/forex`; now `/account-type` | COMPLETE |
| Blog list, category filter, article links | Client-side filter with `aria-pressed`; "8 Insights" count | COMPLETE (e2e) |
| Terms: contents navigation, Print, Share | Scrolls to section; `window.print()`; Share copies the page link (reports honestly if the clipboard is unavailable) | COMPLETE (e2e for TOC + print) |

## 3. Interactive sections

FAQ accordion (one open at a time, keyboard), How-to-start step selector, account comparison (cards ↔ matrix table), platform tabs, counters (real values server-rendered, animated on view), scroll-in entrances (now also revealed when skipped by a fast fling — **fixed 2026-11-21**), click ripple, F-logo 3D scene (loads after first paint, pauses off screen; **fixed:** no messages are sent to the scene before it reports ready). All COMPLETE, covered by e2e.

## 4. Forms

| Form | Behaviour | Status |
|---|---|---|
| Contact (`/contact`) | Client + server validation with the original messages; honeypot + timing; 5 per 10 min; loading state; success **only after the receiver answers 2xx**; otherwise an alert that the message was *not* sent, typed text kept for retry. Before: fake "Message Sent!" after 800 ms | PARTIAL — real receiver not configured (see integration status) |
| Newsletter footer | Required consent tick-box; same honesty rules | PARTIAL — no mailing provider |
| Newsletter blog | Consent by notice (original design); double opt-in message when provider confirms | PARTIAL — no mailing provider |

## 5. Business contact details

All in `lib/site-config.ts`:

| Item | Captured site | Now |
|---|---|---|
| Phone | "+971 4 000 0000" (placeholder) with `tel:` link; footer "[Insert Contact Number]" | "Not yet available", no link (`site.phone = null`) |
| Live chat | "Available 24/7" with no service | "Not yet available" (`site.liveChat = null`) |
| Social icons | Linked to the networks' home pages | Icons kept, no link, marked unavailable |
| E-mails | support@fxlyf.com, support@yumeprime.com, marketing@yumeprime.com, account@fxlyf.com | Unchanged but centralised; **unverified** (compliance register A8) |
| Registered address / registration number | Template placeholders in footer | Left visible (legal text; see compliance register A4) |
