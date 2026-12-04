# FXLYF — Review of the claims that were still visible (Phase 6, 2026-11-22)

Before this phase the release gate allowed 8 claim phrases (review level) plus one it mis-reported as withheld.
Each was checked in its rendered context. **None has supporting evidence, so all are now withheld from
release builds** and every rule in `content/release-rules.json` is block-level (the review list is empty).
Originals are unchanged in source and visible in `npm run build:review` (outlined, with the register ID).

| # | Exact wording (as rendered) | Page · source | Why the gate allowed it | Evidence | Approval needed | Disposition |
|---|---|---|---|---|---|---|
| 1 | "As all deposits lodged with us are held in a segregated client account or accounts…" | `/risk-disclosure` · `components/sections/RiskDisclosure.tsx` | Legal-document wording was review-level (A6-legal) | None — contradicts client agreement 4.5 until the safeguarding arrangement is confirmed | Legal | **Withheld**: Risk Disclosure page → "being finalised" (noindex, out of sitemap); footer risk warning stays on every page |
| 2 | "…keeping your funds in a segregated client account does not offer or guarantee absolute protection…" | same | same | None | Legal | Withheld (same page) |
| 3 | "…a deficit in the segregated client account" | same | same | None | Legal | Withheld (same page) |
| 4 | "Headquartered in St. Lucia, serving traders across multiple regions…" | `/company` · `WhyYumePrime.tsx` (item 06) | B4 was review-level | None for the entity; FSRA: forex business is not licensed in Saint Lucia (notice 15 Apr 2025) | Business (entity record) | **Withheld** (card) |
| 5 | "Registered Office — Unit 1, La Place Creole, Rodney Bay Village, Gros Islet, Saint Lucia." | `/contact` · `OtherWays.tsx` | B4 review-level | None; must not be presented as an established FXLYF address | Business | **Withheld** (card) |
| 6 | "256-bit Security" (badge) | step selector on `/account-type`, market pages · `content/how-to-start.json` | B6 review-level | Not verifiable before a deployed HTTPS site exists | Business (after staging TLS check) | **Withheld** (`lib/claims.ts` filter) |
| 7 | "…our swift, 256-bit SSL encrypted onboarding process." | `/account-type` step 01 · `content/how-to-start.json` | B6 review-level | No onboarding exists (no portal) | Business | **Withheld** (step subtext) |
| 8 | "256-bit SSL Encrypted • Direct Platform Desk" | `/contact` form footer · `components/forms/ContactForm.tsx` | B6 review-level | TLS unverified; no "platform desk" service exists | Business | **Withheld** |
| 9 | "Crypto & Local Payment Rails — USDT (TRC20/BEP20), BTC, ETH & Local UPI" | `/account-type` funding table · `Block.tsx` | D1 review-level; the generated matrix wrongly reported it withheld (sentence-window comparison — fixed: now compares the claim's own words per page) | No payment integration, no India authorisation (RBI: forex via authorised persons only) | Business + legal | **Withheld** (table row) |

Scanner changes: all review rules promoted to block; the release scan and e2e gate read raw HTML **and** decoded
visible text; the claims matrix now reports a claim as shown when its own words remain on that page.
Result: release scan 0 blocked items on 29 routes; claims matrix — see `FXLYF-CLAIMS-EVIDENCE-MATRIX.md`.
