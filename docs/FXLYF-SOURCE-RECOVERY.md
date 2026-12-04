# FXLYF — Source recovery

Status: **original source NOT recovered → controlled reconstruction (this project)**. Last checked 2026-11-21.

## Recovery attempts

| Lead | Result (2026-11-21) |
|---|---|
| Local project `hashgraphvc-local` and capture archives `fxlyf-site.zip`, `fxlyf-site-2.zip` | Built output only (`_next/` chunks, prerendered HTML). No `app/`, `pages/`, `package.json` of the original app. (Earlier round, see `FXLYF-PERFORMANCE-NOTES.md`.) |
| Other Next.js projects on C: (15 found earlier) | Unrelated applications. |
| Git configuration | No git repository in `hashgraphvc-local`; no remotes anywhere for FXLYF. |
| GitHub CLI (logged in) | 4 repositories on the account (`petsaathi-web`, `PetSaathi`, `nexus-AI`, `nullmotion-marketplace`), no organisations. None is FXLYF. |
| Vercel CLI | Installed and has stored credentials, but the installation is broken (`dist/vc.js` missing), so the Vercel project and its linked Git repository could not be queried. Not reinstalled (would change the machine's tooling; the owner can do it — see below). |
| Production bundles | Not reverse-engineered for secrets (rule). Compiled JS was not used as a source. |

## What this project is

`fxlyf-next-source` is **reconstructed code**, not the original source:

* `scripts/import-capture.mjs` converts the 29 captured pages into Next.js App Router pages and one server
  component per section (`components/sections/*`, marked as generated). It is re-runnable.
* The interactive behaviour (navigation, menus, counters, FAQ, tabs, blog list, forms, CTAs, F-logo) was
  re-implemented by hand in `components/interactive`, `components/forms`, `components/cta`, `components/layout`.
* Server code (`app/api/*`, `lib/server/*`), configuration (`lib/site-config.ts`, `lib/cta.ts`, `lib/seo.ts`)
  and tests are new.
* Stylesheets are the captured CSS (`styles/captured/*`), kept to preserve the exact design.

Framework: Next.js 16.4.6, React 19.3.0, TypeScript, App Router (original capture: Next.js 16.3.8).

## Remaining dependency

Ask the original project owner / Vercel account owner for the Git repository linked to the Vercel project
`fxlyf-webapp`. To check yourself: repair the Vercel CLI (`npm i -g vercel`), then `vercel project ls` and
`vercel project inspect fxlyf-webapp` (read-only). If the original source turns up, compare it against this
reconstruction before deciding which one to continue with; the functional work here (forms, CTA registry,
security headers, SEO, tests) is self-contained and can be ported.
