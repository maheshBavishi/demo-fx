# FXLYF — Owner decisions and facts required (consolidated, 2026-11-22)

Nothing below can be produced by engineering. Please send documents through a secure channel; put secrets
(webhook secrets, API keys) only into the hosting provider's environment settings — never in chat or e-mail.

## 1. Must have before anything public (launch blockers)

| # | Needed | Why | Register |
|---|---|---|---|
| 1 | The legal entity that operates FXLYF: exact name, jurisdiction, registration number, registered address (certificate) | Footer placeholders; Saint Lucia address unverified | A4, B4 |
| 2 | The licence that allows it to offer forex/CFD brokerage: regulator, licence number, link to the regulator's register entry — **or written confirmation there is none** | The site claims "registered and authorised". The Saint Lucia FSRA's notice of 15 Apr 2025 states "forex business is not licensed in Saint Lucia" | A3 |
| 3 | Countries the entity may market to and onboard from (per regulator) | Restricted-country texts conflict; India needs RBI-compliant authorisation | B5, D1 |
| 4 | Client-money arrangement (segregation, bank, protection scheme) and approved wording | Marketing and Risk Disclosure claim segregated accounts; client agreement forbids unsupported claims | A6 |
| 5 | Approved product table: account types, leverage per instrument/client type/country, spreads, commissions, minimum deposits, deposit/withdrawal methods | Leverage figures conflict (1:20 … 1:2000) | A7, D1 |
| 6 | Counsel review and approval of: Terms, Client Agreement, KYC/AML policy, Privacy Policy, Restricted Countries, Risk Disclosure | All withheld as drafts | A5 |
| 7 | Decision on the home-page sections describing "Alphine" / income streams | Not FXLYF products on any evidence | A1, A2 |

## 2. Needed to make the website functional

| # | Needed | Code status |
|---|---|---|
| 8 | Brokerage platform: client portal, live registration, demo registration and IB sign-up URLs (+ sandbox) | Buttons wired to `lib/site-config.ts`; portal.fxlyf.com does not resolve |
| 9 | Contact-form receiver (help desk/CRM/automation) URL + signing secret | Webhook adapter built and tested with a local mock |
| 10 | Mailing-list provider with double opt-in and unsubscribe | Adapter built and tested with a local mock |
| 11 | Verified mailboxes (support@fxlyf.com?), phone, live chat (if any), official social profiles | Shown as "not yet available" |
| 12 | Evidence for statistics (execution speed, uptime, countries, traders) or a decision to drop them | Withheld |
| 13 | IB programme terms (rebate share, caps, withdrawal) | Withheld |
| 14 | Rights to site images, logo and the GeneralSans font; decision on a new FXLYF-owned 3D logo | Hashgraph scene off and unreachable |

## 3. Authorisations

15. Create the separate protected Vercel staging project (`docs/FXLYF-STAGING-READY.md`).
16. Choose a shared rate-limit store for multi-instance hosting (optional, may have a cost).
17. Final production domain and, later, explicit production authorisation.

## 4. Manual checks no tool here could complete

* **RBI Alert List PDF** (https://rbi.org.in/scripts/bs_viewcontent.aspx?Id=4235, list "updated as on November 19, 2025"): blocked by a bot check — open in a browser and search "fxlyf", "fx lyf", "yumeprime", "yume prime". Absence does not mean authorised.
* **FCA Warning List** (https://www.fca.org.uk/consumers/warning-list-unauthorised-firms): returned HTTP 403 to tools — search manually.
* IOSCO I-SCAN (checked 2026-11-22): no warnings for "fxlyf", "yumeprime", "yume".
* A manual screen-reader pass (procedure in `docs/FXLYF-ACCESSIBILITY-REPORT.md`).

**First action:** item 2 — the licence answer decides whether the site may solicit clients at all.
