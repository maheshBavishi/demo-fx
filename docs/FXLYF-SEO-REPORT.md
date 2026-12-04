# FXLYF — SEO report (reconstruction)

| Item | Implementation | Verified |
|---|---|---|
| Titles / descriptions | Per-page `metadata` exported from each `app/<route>/page.tsx`, taken from the captured pages (unchanged wording) | e2e: every route has a non-empty title (29 routes × 7 widths) |
| Canonical URLs | `alternates.canonical` per page via `lib/seo.ts` `canonicalFor()`, resolved against `metadataBase = SITE_URL` | e2e: `/kyc` → canonical `/kyc-policy`; unit tests for all 3 aliases |
| Duplicate legal routes | `/kyc`, `/privacy`, `/restricted` are kept (29 routes preserved) and canonicalise to `/kyc-policy`, `/privacy-policy`, `/restricted-countries` | Unit + e2e |
| Sitemap | `app/sitemap.ts` — 26 canonical URLs (aliases excluded) | e2e counts 26 `<url>` |
| robots.txt | `app/robots.ts` — production: allow all, disallow `/api/` and `/fx-scene/`, sitemap link. Every other environment: `Disallow: /` | e2e (non-production) |
| Staging / preview protection | `SITE_INDEXABLE` must be `true` **and** `SITE_URL` set, otherwise `<meta name="robots" content="noindex,nofollow">` on every page + `X-Robots-Tag` header | e2e |
| 404 | `app/not-found.tsx` with site layout, HTTP 404 | e2e |
| Headings / landmarks | One `<main>` per page, one `<h1>` from the capture; skip link targets the visible main | e2e route checks |
| Internal links | All internal links are `next/link`. One wrong captured link fixed: Company "Compare Account Types" pointed to `/forex`, now `/account-type` | e2e navigation tests |
| Images | Captured `alt` texts kept; WebP copies used where smaller (`content/optimized-images.json`) | Visual comparison |

## Not done / needs the production domain

* **Canonical domain**: not known. `SITE_URL` must be set to the domain the business approves; the Vercel preview address is *not* assumed to be it. — BLOCKED
* Open Graph / Twitter card images and structured data (`Organization`, `Article` for blog posts): not added, because they would publish company facts (legal name, address, logo usage, social profiles) that are still unverified (see compliance register A3–A4, A8). — BLOCKED on business data
* Lighthouse SEO on the deployed domain and Search Console verification — after deployment.
