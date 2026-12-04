# FXLYF — Security report (reconstruction `fxlyf-next-source`)

Scope: the Next.js reconstruction, tested locally (production build, `next start`). Only systems owned by the project were tested; no third-party service was probed. Reviewed against OWASP ASVS 4 level-1 topics relevant to a mostly static marketing site with two form endpoints.

## Controls in place (verified)

| Area | Implementation | Verification |
|---|---|---|
| Sensitive file exposure | Only `public/` is served. Source, `.env*`, `package.json`, notes and backups are not in `public/` and cannot be requested. (The old capture server `server.mjs` needed an explicit block list; Next.js does not.) | e2e: unknown paths → 404 |
| Directory traversal | Static serving by Next.js; no file-system access from request input anywhere in app code | Code review |
| Secrets | No secret in the repository. Webhook URLs/secrets are server-only env vars (no `NEXT_PUBLIC_` prefix); `lib/server/*` imports `server-only` so it cannot be bundled into the browser | `.env.example` holds placeholders only; `.gitignore` excludes `.env*` |
| Input validation | Client: `lib/validation.ts`. Server: zod schemas (`lib/server/schemas.ts`) with length limits, control-character stripping, unknown fields dropped, e-mail format | Unit tests (`tests/unit/api.test.ts`, `validation.test.ts`) |
| Output encoding | All user text is rendered by React (escaped). Form data is never rendered back from the server | Code review |
| CSRF / cross-site posting | API accepts only same-origin requests (`Origin` host must equal `Host`, or `Sec-Fetch-Site: same-origin`) and only `application/json` (no simple-form CSRF) | Unit tests: foreign origin → 403, wrong type → 415 |
| Body size | 16 KB max (header and actual length) | Unit test → 413 |
| Rate limiting | 5 submissions / 10 min per client per endpoint (in-memory sliding window) → 429 + `Retry-After` | Unit test |
| Spam | Honeypot field + minimum fill time (2.5 s); bots get the same refusal as a failure (never a fake success) | Unit tests |
| Data in transit to receivers | Webhook must be HTTPS (plain HTTP allowed only to localhost for tests); optional HMAC signature with timestamp | Unit + e2e (signature checked by the mock) |
| Logging / privacy | Failures log only the reason code, never names/e-mails/messages | Code review |
| Error leakage | API answers generic messages; `poweredByHeader: false` | e2e: no `X-Powered-By` |
| Open redirects | No redirect endpoint exists; CTA destinations come only from `lib/site-config.ts` (code-reviewed config), never from request input | Code review |
| Security headers | CSP (below), `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera, mic, geolocation, payment, usb off) | e2e "robots, sitemap, canonical and security headers" |
| Cookies / sessions | None set; no authentication on this site | — |
| Cache of sensitive data | API responses `Cache-Control: no-store` | Code review |
| Third-party scripts | None. No analytics, trackers or external fonts | CSP `default-src 'self'` would block them |
| Dependencies | `npm audit --omit=dev`: **0 vulnerabilities** (2026-11-21). CI runs `npm audit --audit-level=high` | Command output |
| Indexing of non-production | `X-Robots-Tag: noindex, nofollow` + `robots.txt Disallow: /` unless `SITE_INDEXABLE=true` | e2e |

### Content Security Policy (pages)

`default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; frame-src 'self' <local addresses> [scene origin]; media-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'`

`'unsafe-inline'` for scripts is needed because the pages are prerendered static HTML (a per-request nonce is impossible without making every page dynamic) and Next.js streams page data in inline scripts. The risk is limited because the site renders no user-supplied HTML. A nonce-based CSP is possible if pages become dynamic — a performance trade-off for the business to decide. The F-logo scene (`/fx-scene/`) has its own `frame-ancestors` policy and is excluded from the page CSP because its prebuilt engine needs WebGL/WASM features.

## Open items (before production)

0. **Client address for rate limiting** comes from `X-Forwarded-For` (first entry). That is correct behind Vercel or a proxy that overwrites the header; on a server exposed directly to the internet a client could spoof it to dodge the limit — put a proxy in front or change `clientKeyOf()` in `lib/server/guard.ts`. `FORM_RATE_LIMIT` (default 5) must stay unset in real deployments; only the e2e servers raise it. — PARTIAL
1. **Rate limiter is per process.** On serverless hosting (Vercel) with several instances each counts separately. Replace with a shared store (e.g. managed Redis/KV) or the host's firewall rate limiting. — PARTIAL
2. Consider a CAPTCHA-style challenge only if spam appears in practice (would add a third party and a consent question). — not started by design
3. HTTPS + HSTS are provided by the host; add `Strict-Transport-Security` once the production domain is final (do not set it on preview domains). — BLOCKED (domain)
4. The `/fx-scene/` engine is prebuilt third-party code (from the Hashgraph Ventures site — see compliance register A9); it was not audited line by line. It runs in a separate-document iframe. Its own CSP is `connect-src 'self'` so that, without its page data, it cannot query that site's CMS (sanity.io) from visitors' browsers — verified 2026-11-21: 6 of 6 attempts blocked by CSP, 0 reached the network.
5. Error monitoring (see deployment guide) is not configured — needs an approved provider.
