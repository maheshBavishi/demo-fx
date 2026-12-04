# FXLYF — Local run, build and deployment guide

Nothing from this project has been deployed. The live site https://fxlyf-webapp.vercel.app/ and the local
capture (http://127.0.0.1:4173/, `hashgraphvc-local`) are untouched.

## Requirements

Node.js 22 (tested 22.23.2), npm 10. Windows PowerShell commands below.

## Local development

```powershell
cd C:\Users\Prince\Downloads\FX\fxlyf-next-source
npm ci
npm run dev            # http://localhost:3000
```

## Checks (same as CI)

```powershell
npm run typecheck; npm run lint; npm test
npm run build; npm run build:original
npx playwright test --workers=2   # starts its own servers on 3100/3101/3102/4999
```

If those ports are busy (a server already listening there would be *reused*, testing a stale build), move them:

```powershell
$env:E2E_PORT='3200'; $env:E2E_WEBHOOK_PORT='3201'; $env:E2E_MOCK_PORT='5099'; $env:E2E_RELEASE_PORT='3202'; npx playwright test --workers=2
```

Visual parity against the capture (capture server on 4173 must be running):

```powershell
npm run build:original; $env:NEXT_DIST_DIR='.next-original'; npx next start -p 3100   # second terminal: original-content build
node scripts/visual-compare.mjs http://127.0.0.1:4173 http://127.0.0.1:3100 ..\fxlyf-perf-reports\reconstruction\visual 1440,390
```

## Content modes (what a build publishes)

`npm run build` = **release** (default, safe): unapproved content withheld, legal drafts replaced by a
"being finalised" notice. Only release builds may ever be deployed.
`npm run build:review` / `npm run start:review` = everything shown, withheld parts outlined and labelled (for
the business and counsel, port 3001). `npm run build:original` = as captured (used by the functional tests).
Gate before any deployment: start the release build and run `npm run scan:content -- http://127.0.0.1:3000`.

## Production-like local run

```powershell
npm run build
npx next start -p 3000
```

## Environment variables

See `.env.example`. Set them in the host's settings per environment — never commit real values.

| Variable | Production | Staging / preview |
|---|---|---|
| `SITE_URL` | approved domain | the staging URL |
| `SITE_INDEXABLE` | `true` | unset / `false` |
| `CONTACT_WEBHOOK_URL` / `_SECRET` | production receiver | staging receiver |
| `NEWSLETTER_WEBHOOK_URL` / `_SECRET` | production list | test list |
| `NEXT_PUBLIC_FX_SCENE_ORIGIN`, `FX_FRAME_ANCESTORS` | only if the F scene is on its own subdomain | same |

## Deployment triggers (read before pushing anywhere)

* This repository has **no remote**. Adding a GitHub remote and pushing will run `.github/workflows/ci.yml` (build + tests only, no deploy).
* If that GitHub repository is connected to a Vercel project, **every push creates a Vercel preview deployment**, and a push to the production branch deploys production. Do not connect it to the existing `fxlyf-webapp` Vercel project without the owner's explicit approval.
* Preview URLs are public by default: turn on Vercel Deployment Protection (Vercel Authentication or password) for staging, and keep `SITE_INDEXABLE` unset there.

## Staging (when authorised)

1. Create a **separate** Vercel project (not `fxlyf-webapp`), protected.
2. Set staging env vars (above); webhooks pointing at test receivers.
3. Deploy, then run the e2e journeys against it (`playwright test --config` with `baseURL` = staging URL) and check headers, robots, noindex, F-logo, mobile.
4. Run PageSpeed Insights / Lighthouse on the staging URL for real-network performance numbers.

## Rollback

* Code: git history in this repository (`git log`, `git revert <commit>`).
* Hosting: Vercel keeps every deployment; "Promote" the previous one.
* The original capture remains in `hashgraphvc-local` with snapshots in `fxlyf-snapshots\` (SHA-256 manifests).

## Monitoring (to configure with an approved provider)

Uptime check on `/` and `/robots.txt`; alert on 5xx from `/api/contact` and `/api/newsletter` (the routes log a reason code on delivery failure); client error tracking; Core Web Vitals from real users (e.g. Vercel Speed Insights) — each requires the business to choose and authorise a service. Logs must not contain form contents (current code complies).
