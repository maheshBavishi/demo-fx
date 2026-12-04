# FXLYF — Integration status

Last verified: 2026-11-21. "Mock" = a local test receiver (`tests/e2e/mock-webhook.mjs`); nothing real was sent anywhere.

| Integration | Implemented in code | Real service verified | Status | What is needed |
|---|---|---|---|---|
| Client portal / sign-in | Config slot `site.portal.login` (`lib/site-config.ts`); header "Sign in" and "Start Trading" buttons become links when set | No. `portal.fxlyf.com` → **NXDOMAIN** on 8.8.8.8 and 1.1.1.1 (re-checked 2026-11-21); `fxlyf.com` gives no HTTPS response | **BLOCKED** | The business must confirm the brokerage platform / CRM and its portal URL |
| Live account registration | `site.portal.register` → all "Open Live Account / Register Now / Open an Account / Get Started / Open Standard/Plus/Pro Account" CTAs (`lib/cta.ts`) | No | **BLOCKED** (honest "not available yet" dialog) | Registration URL (or API + sandbox) from the brokerage platform |
| Demo account | `site.portal.demo` → "Try Demo Free", "Open a Free Demo Account" | No | **BLOCKED** (dialog) | Demo sign-up URL |
| Introducing Broker sign-up | `site.portal.ib` → "Become an Introducing Broker" | No | **BLOCKED** (dialog, points to contact page) | Partner portal URL |
| Deposit ("Confirm Deposit" illustration) | Always a dialog: no payment is taken on this website | n/a | **NOT APPLICABLE** by design | Deposits belong in the regulated client portal |
| Contact form | `POST /api/contact` → signed JSON webhook (`CONTACT_WEBHOOK_URL`, optional HMAC `CONTACT_WEBHOOK_SECRET`) | Mock only (e2e: delivered, signature present, success shown only after HTTP 2xx) | **PARTIAL** — code complete; no real receiver chosen | Business chooses receiver (help desk / CRM / automation) and sets the URL; then one authorised live test |
| Newsletter (footer + blog) | `POST /api/newsletter` → webhook (`NEWSLETTER_WEBHOOK_URL`); consent recorded; supports provider answers `pendingConfirmation` (double opt-in) and HTTP 409 (already subscribed) | Mock only | **PARTIAL** — code complete; no mailing provider | Mailing-list provider (it must run double opt-in and unsubscribe links) |
| Phone | `site.phone` (null → shown as "Not yet available", no `tel:` link) | — | **BLOCKED** | Real published number |
| Live chat | `site.liveChat` (null → "Not yet available") | — | **BLOCKED** | A chat service, if one is wanted |
| Social profiles (Telegram, YouTube, Facebook, X, Instagram) | `site.social.*` (null → icon shown without a link, marked unavailable) | — | **BLOCKED** | Official profile URLs |
| E-mail addresses | `site.emails` — currently the captured ones: support@fxlyf.com, support@yumeprime.com, marketing@yumeprime.com, account@fxlyf.com | Not verified (mixed fxlyf.com / yumeprime.com domains) | **BLOCKED** | Confirm the mailboxes the business operates |
| F-logo 3D scene | `components/interactive/FLogo.tsx` (pause off screen, pointer, ready handshake); loads `/fx-scene/index.html` or `NEXT_PUBLIC_FX_SCENE_ORIGIN`. **Off by default** (`NEXT_PUBLIC_FX_SCENE=on` enables it) | Goes live in ~2.1 s only when the original site's page data is supplied (tested locally by injection, not published) | **BLOCKED** | Decision on third-party scene/data (compliance A9), or an FXLYF-owned scene |

## How to switch an integration on

1. Put the value in `lib/site-config.ts` (portal, phone, chat, social, e-mails) or in the deployment's environment (webhooks — see `.env.example`).
2. `npm run build && npm run test:e2e` — the unit test "never invents a destination while no portal is configured" will then fail on purpose: update it to assert the new, verified URL.
3. Test the journey end-to-end against the provider's **sandbox** before production.

The webhook contract (for whoever builds the receiver): `POST` JSON `{ type: "contact"|"newsletter", receivedAt, ...fields }`, header `X-Fxlyf-Signature: t=<unix>,v1=<hex HMAC-SHA256 of "<t>.<body>">` when a secret is set. Answer 2xx to accept (optionally `{"pendingConfirmation": true}` for newsletters), 409 for "already subscribed", anything else = failure shown to the visitor.
