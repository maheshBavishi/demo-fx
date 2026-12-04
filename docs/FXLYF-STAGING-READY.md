# FXLYF — Private staging

**Status (2026-11-22): DEPLOYED and PROTECTED** — separate Vercel project `fxlyf-staging` in the owner's account
(`princesenjaliya003-8840s-projects`). The live site `fxlyf-webapp` is **not in this account** and was not touched.

| Item | Value |
|---|---|
| Project | `fxlyf-staging` (new, not connected to Git; `vercel.json` also disables Git deployments) |
| Staging URL — **exact copy of localhost:4173** (owner decision 2026-11-22: "same to same" as localhost) | https://fxlyf-staging.vercel.app (requires Vercel login) → deployment `fxlyf-staging-dgvmm89qu-…`: the captured site's own files (the same ones `hashgraphvc-local/server.mjs` serves; 368 files, 45 MB, backups and project files excluded), built by `scripts/staging-exact-copy.mjs` into a folder outside both projects and deployed with plain `vercel deploy` (preview, protected). Its routing reproduces server.mjs: `/` = `fxlyf-home.html`, `/_payload.json`, in-app page data (RSC) for link clicks, "no content" for prefetches, the 404 page, canonical links; `X-Robots-Tag: noindex` and `robots.txt Disallow: /` added because staging is private. Vercel reserves `/_next/static/immutable/`, so those files are stored as `/_fx_immutable/` and answered at the original addresses. **Verified:** all 29 pages, the scene page, the site scripts/styles and `_payload.json` are byte-identical to localhost (35/35, canonical link aside); in-app navigation switches pages without reload as on localhost; carousel, F-logo and animations are the original code. The Vercel toolbar is switched off for the project (`enablePreviewFeedback=false`). This copy is **not** the editable rebuild in GitHub and must never be pointed at a public/production URL (third-party Hashgraph scene, unapproved claims). Redeploy: `node scripts/staging-exact-copy.mjs ../hashgraphvc-local <outside-dir> https://fxlyf-staging.vercel.app`, copy `.vercel/project.json` into `<outside-dir>/.vercel/`, `vercel deploy --yes` there, then `vercel alias set <url> fxlyf-staging.vercel.app` |
| Rebuild (editable Next.js code from GitHub), original content + F-logo | https://fxlyf-staging-gk2kz71vx-princesenjaliya003-8840s-projects.vercel.app (preview, protected) — previously the main alias; deployment `fxlyf-staging-gk2kz71vx-…` (2026-11-22, commit 9e5dec8: motion parity — laptop scroll animation, replaying entrances, hover lifts incl. nested; all 29 pages animation-checked; previous: `a6tus5d7b`, `7fkgors2p`) built with `NEXT_PUBLIC_CONTENT_MODE=original` and `NEXT_PUBLIC_FX_SCENE=on`. The Hashgraph page data (`public/_payload.json`) was copied in only for this upload: it is in `.gitignore`, not in the GitHub repo, removed from the working folder afterwards, and release builds answer 404 for it. Verified in a browser: F-logo live in 3.4 s, no console errors, no third-party requests |
| Release build (what may become public) | https://fxlyf-staging-l56fe7sc8-princesenjaliya003-8840s-projects.vercel.app — **before any public launch the main alias must point to a release deployment again** (`vercel alias set <release-deployment-url> fxlyf-staging.vercel.app`); new production builds are refused unless they are release builds (`lib/deploy-guard.ts`) |
| Deployment | `dpl_GkxY6AhjgNmGNVJdYdSSdnSUej3v`, built remotely from commit 6f78abf + staging config, **release** content mode |
| Original-content preview (looks like localhost:4173, without the disputed F-logo) | https://fxlyf-staging-frb3m9cab-princesenjaliya003-8840s-projects.vercel.app — preview, `NEXT_PUBLIC_CONTENT_MODE=original` |
| Review preview (everything, withheld parts outlined with their register ID) | https://fxlyf-staging-hab38xag0-princesenjaliya003-8840s-projects.vercel.app — preview, `NEXT_PUBLIC_CONTENT_MODE=review` |
| Parity with localhost (2026-11-22, signed-in browser, 1440×900) | 29/29 pages present, same text; 20 fully loaded pages have identical page heights to localhost:4173; no failed requests, broken images or font errors; F-logo scene assets all 200. Owner decision: **keep the link private** (Vercel login required) |
| Protection | Vercel Authentication, scope **All Deployments** (set via the Vercel API, `ssoProtection.deploymentType = "all"`) |
| Check | `node scripts/staging-check-cli.mjs https://fxlyf-staging.vercel.app` (uses the logged-in CLI's bypass; no secret handled): **39/39 passed** — anonymous GET → 302 to login; 29 routes 200 with 0 blocked content; `X-Robots-Tag: noindex`; CSP; `robots.txt Disallow: /`; scene files 404 |

**Incident, recorded:** the first deployment of a new Vercel project is assigned to production, so the project's
production alias `fxlyf-staging.vercel.app` was reachable **without login for about two minutes** (deploy finished
02:54:51 IST; All-Deployments protection applied shortly after 02:55:28 IST), because the default "Standard
Protection" does not cover production domains. It served the release build only (no withheld content,
`noindex`, `robots.txt Disallow: /`). Lesson in the steps below: set the protection scope **before** the first deploy.

## What is prepared in the repository

| Item | Where |
|---|---|
| Automatic Git deployments off (a push can never deploy) | `vercel.json` → `"git": { "deploymentEnabled": false }` |
| Build refuses anything unsafe for a public URL: review/original content, the third-party scene, test rate limit, plain-HTTP receivers, indexing without an https `SITE_URL` | `lib/deploy-guard.ts`, called from `next.config.ts` (unit-tested) |
| Never indexed: `X-Robots-Tag: noindex`, `robots.txt Disallow: /`, `<meta robots noindex>` unless `SITE_INDEXABLE=true` on a release build | `next.config.ts`, `lib/seo.ts` |
| Security headers / CSP | `next.config.ts` (`docs/FXLYF-SECURITY-REPORT.md`) |
| Post-deploy check through protection (headers, robots, 29 routes, content gate, withheld assets) | `npm run check:staging -- https://<url>` with `VERCEL_AUTOMATION_BYPASS_SECRET` in the environment |

## Protection (from Vercel docs, opened 2026-11-22)

Vercel Authentication is available on all plans, and the **All Deployments** scope (which also protects the
project's own production URL) is available on all plans without a paid add-on. Password protection is a paid
Pro add-on and not needed. Automation (the check script) uses the header `x-vercel-protection-bypass` with the
project's "Protection Bypass for Automation" secret. Hobby plans can grant access to only one external user.
Sources: https://vercel.com/docs/deployment-protection ·
https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication ·
https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation ·
https://vercel.com/docs/project-configuration/git-configuration

## Owner steps (PowerShell, in `C:\Users\Prince\Downloads\FX\fxlyf-next-source`)

1. Repair the Vercel CLI (the installed one is broken): `npm i -g vercel`, then `vercel login`.
2. Create a **new** project — do not choose `fxlyf-webapp`: `vercel project add <name>` then `vercel link --yes --project <name>`. **Set protection to All Deployments before the first deploy** (the first deployment goes to production).
3. In the Vercel dashboard → `fxlyf-staging` → Settings → Deployment Protection: **Vercel Authentication = on, scope = All Deployments**; enable **Protection Bypass for Automation** and keep the secret private.
4. Settings → Environment Variables (Production *and* Preview of `fxlyf-staging`): leave `SITE_INDEXABLE` unset; `NEXT_PUBLIC_CONTENT_MODE` unset (release) in Production; for the counsel walk-through set `NEXT_PUBLIC_CONTENT_MODE=review` in **Preview only** and deploy it with `vercel deploy` (no `--prod`) — the deploy guard refuses review content on any production URL, and the preview is protected by step 3; optional test receivers `CONTACT_WEBHOOK_URL` / `NEWSLETTER_WEBHOOK_URL` (https, staging-only); never set `FORM_RATE_LIMIT` or `NEXT_PUBLIC_FX_SCENE`.
5. Deploy manually: `vercel deploy` (preview) — or `vercel deploy --prod` for the staging project's own URL; both are protected by step 3.
6. Verify: `$env:VERCEL_AUTOMATION_BYPASS_SECRET='<secret>'; npm run check:staging -- https://<staging-url>`; then open it signed in and spot-check desktop and phone.

## Rollback

Staging: Vercel dashboard → Deployments → promote the previous deployment, or delete the `fxlyf-staging`
project (the live site is a different project and is unaffected). Code: `git revert` on branch `reconstruction`.

## Known limitation

The in-memory form rate limit counts per server instance; on Vercel each instance counts separately. A shared
store needs a provider choice (e.g. a managed Redis/KV) — not chosen, no account created (`FXLYF-SECURITY-REPORT.md`).

## Verification run — 2026-11-23 (no redeploy)

| Check | Result |
|---|---|
| Git | branch `reconstruction`, HEAD `01bc374` (8 commits after `c2ea6d8`). Uncommitted: `components/sections/WhyFxlyf.tsx`, `styles/reconstruction.css`, `styles/fxlyf-enhancements.css` (F size `--f-scale: 1.45`, only used when the scene is on) |
| Anonymous access (no cookies, 8 URLs) | `/`, `/robots.txt`, `/_payload.json`, `/api/contact`, `/.env.local`, `/fx-scene/`, `/gl/global/logo.glb` on the main alias, plus the release (`l56fe7sc8`) and review (`hab38xag0`) previews → all **302 to vercel.com/login**, no site content returned |
| Release build (clean copy, Linux, fresh `npm ci`) | `tsc` 0 errors · `eslint` 0 problems · **69/69 unit tests** · `next build` OK · content scan **0 blocked** on 29 routes (review-level items listed, still need approval) · links **77 URLs, 0 broken** · CSP, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Robots-Tag: noindex` present · `/_payload.json` and `/gl/global/logo.glb` 404 |
| Secrets | `.env*` in `.gitignore` and `.vercelignore`; only `.env.example` tracked; `.env.local` holds only a short-lived `VERCEL_OIDC_TOKEN` (not uploaded); full Git history scanned for Vercel/GitHub/AWS/Stripe tokens, bypass secrets and private keys → **0 hits** |
| Incident logs (2026-11-22 02:54:51–~02:55:28 IST) | **Not recoverable.** Runtime logs on Hobby are kept 1 hour (Observability data 12 hours); the window is ~25 h old. No evidence either way about visitors; the content served was the release build (no withheld claims, `noindex`). No credential was part of that build. Residual risk: low; nothing to rotate based on available evidence |
| Not done in this run | Signed-in browser QA of the hosted site (browser pane not signed in to Vercel), Firefox/WebKit Playwright runs, redeploy, manual NVDA test |

**Open decision:** the main alias currently serves the exact copy of localhost:4173 (original, unapproved claims and the Hashgraph scene) by the owner's 2026-11-22 decision. The release gate (163 withheld) is verified on the release build, not on the main alias.
