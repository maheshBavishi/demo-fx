# FXLYF — Compliance matrix and content review register

**Status of this document:** findings from an engineering review of the website text (21 Nov 2026). It is **not legal advice and does not declare the website compliant** with any law or regulator. No lawyer, regulator or business owner has approved anything listed here. Every item needs a decision by the business and a qualified lawyer / compliance officer before public launch.

No legally significant text was rewritten. Unapproved content is **withheld from release builds** (not reworded) and kept intact for review: build with `npm run build:review` to see every withheld part outlined and labelled with its ID below.

## Status matrix (engineering outcome vs. approval — two separate things)

Release mechanism: `lib/content-mode.ts`, `components/release/Withheld.tsx`, `WithheldDocument.tsx`. Gate: `content/release-rules.json` (every rule block-level since Phase 6), checked by `scripts/content-scan.mjs` and `tests/e2e/release.spec.ts` (all 29 routes of the release build: **0 blocked items**). Evidence: `fxlyf-perf-reports\reconstruction\content-scan-release.json`.

| ID | Issue | Engineering outcome in the release build | Engineering | Approval |
|---|---|---|---|---|
| A1 | "Alphine" brand on home + terms + FAQ | Home sections OneEcosystem, StepsToAutomated, PoweredTrading, EightPowerful, FAQ withheld; Terms withheld as a document. Gate rule blocks "Alphine" | COMPLETE | PENDING BUSINESS APPROVAL (replacement copy) |
| A2 | Income streams, automatic profits, USDT plans, licences | Same sections withheld; gate blocks the scheme wording | COMPLETE | PENDING LEGAL APPROVAL |
| A3 | "Registered and authorised" with no regulator; "regulated broker"; "Tier-1 Compliance" | Company RegulatoryStatement withheld; crypto "regulated broker" card withheld; "Tier-1 Compliance" badge withheld. **Saint Lucia FSRA warning notices state the FSRA does not license forex business** (sources below) | COMPLETE | BLOCKED — needs entity + licence evidence |
| A4 | Footer / document placeholders | Footer address, registration, phone placeholder rows and the "[Jurisdiction]" legal notice withheld; Client Agreement, KYC policy, Restricted Countries withheld as documents (noindex, out of sitemap) | COMPLETE | BLOCKED — needs legal-entity details |
| A5 | Drafting notes in Privacy / Restricted Countries | Both documents (and aliases) withheld; drafts kept in source | COMPLETE | PENDING LEGAL APPROVAL |
| A6 | Segregated / tier-1 fund claims vs. client agreement 4.5 | Company hero stat + card, Our Values card, Why-Fxlyf item 03, Our Story paragraph, step badge, meta description phrase withheld. Risk Disclosure's "segregated client account" sentences kept (legal document) and listed for review | COMPLETE (Risk Disclosure withheld as a document in Phase 6) | PENDING LEGAL APPROVAL |
| A7 | Conflicting leverage (1:2000 / 1:1000 / 1:500 …) | Withheld everywhere in release builds: banner stat rows, market cards, home leverage pills, plan-card leverage rows, comparison rows; pricing-table cells show "—"; page descriptions drop the leverage clause. Captured values kept in `lib/business-facts.ts` (status *conflicting*) | COMPLETE | PENDING BUSINESS APPROVAL — needs approved product table |
| A8 | FXLYF / YumePrime mix | Release builds show only support@fxlyf.com; "yp-000000" placeholder replaced by neutral text; gate blocks "yumeprime". fxlyf.com mailbox itself unverified | COMPLETE | PENDING BUSINESS APPROVAL (verify mailbox) |
| A9 | Hashgraph Ventures F-logo scene | Off (owner decision 21 Nov); release test proves 0 scene requests and 0 third-party requests on all 29 routes; the scene files, its fonts (incl. commercial PP Neue Montreal) and 3D model answer 404 (`docs/FXLYF-ASSET-RIGHTS.md`) | COMPLETE | — (decision taken) |
| B1 | IB "up to 80%", instant withdrawal, no caps | `/introducing-broker` shows "programme terms being finalised" in release builds; neutral page metadata | COMPLETE | PENDING LEGAL APPROVAL |
| B2 | Unsourced statistics ($2.8T+, 180+, 15M+, < 20 ms, 99.98%, Equinix…) | Withheld in release builds (hero/market/contact stat rows, stat grids, latency badges and cards, comparison rows, step texts) | COMPLETE | PENDING BUSINESS APPROVAL (evidence) |
| B3 | Profit language on stock/crypto/indices | Affected cards and the stocks overview heading withheld in release builds | COMPLETE | PENDING LEGAL APPROVAL |
| B4 | Saint Lucia address (contact page, company card) | Both withheld in release builds (Phase 6) | COMPLETE | BLOCKED — needs entity record |
| B5 | Inconsistent restricted countries | Restricted Countries page withheld; footer generic statement kept; no country matrix exists | PARTIAL | BLOCKED — needs approved eligibility matrix |
| B6 | "256-bit SSL" statements (contact form, step badges/subtext) | Withheld in release builds until verified on the deployed HTTPS site (Phase 6) | COMPLETE | PENDING (verify on staging) |
| B7 | Newsletter consent | Footer: explicit tick-box; blog: notice-based; consent method recorded with each sign-up; double opt-in/unsubscribe delegated to provider | COMPLETE (code) | PENDING LEGAL APPROVAL (notice consent) |
| B8 | Unverified portal | portal.fxlyf.com NXDOMAIN (re-checked 21 Nov); no link anywhere | COMPLETE (not linked) | BLOCKED — needs real portal |
| B9 | Cookies / tracking | Release test: 0 cookies, 0 third-party requests on all 29 routes; no consent banner needed while that holds | COMPLETE | — |
| D1 | India: "Local UPI" deposit method | Funding row withheld in release builds (Phase 6); country matrix prepared | COMPLETE (code) | PENDING LEGAL APPROVAL — geo-restriction decision |

### Primary sources opened 2026-11-22

* Saint Lucia FSRA warning notice, **15 April 2025** (signed by the Executive Director): "forex business is not licensed in Saint Lucia"; documents claiming such a company is "registered, licensed or in any way affiliated with the Authority are false and misleading" — https://fsrastlucia.org/images/04152025_Warning_Notices_Updated.pdf (linked from https://fsrastlucia.org/index.php/our-media/in-the-spotlight-articles/166-warning-notice-forex-business). Same wording in the notice of 31 July 2024: https://fsrastlucia.org/images/WARNING_NOTICES.pdf. Neither names Fxlyf or YumePrime.
* IOSCO I-SCAN: no warnings for "fxlyf", "yumeprime", "yume" (https://www.iosco.org/i-scan/).
* RBI Alert List page shows "Updated as on November 19, 2025"; the PDF and the FCA Warning List could not be opened by tools (bot check / HTTP 403) — manual check listed in `FXLYF-OWNER-DECISIONS-REQUIRED.md`.

### Earlier sources (2026-11-21, search snippets)

* Saint Lucia FSRA — "Warning Notice – Forex Business": https://fsrastlucia.org/index.php/our-media/in-the-spotlight-articles/166-warning-notice-forex-business ; "Warning Notice – Forex": https://fsrastlucia.org/index.php/our-media/in-the-spotlight-articles/174-warning-notice-forex ; FSRA 2024 annual report (IBCs conducting forex business; FSRA does not regulate or license forex/CFD brokerage): https://fsrastlucia.org/images/FSRA2024v6.5Final.pdf ; regulated-entity lists (no forex category): https://www.fsrastlucia.org/index.php/registered-agents-trustees/regulated-entities
* India RBI — caution on unauthorised forex trading (3 Feb 2022): https://www.rbi.org.in/commonman/Upload/English/PressRelease/PDFs/PR166003022022.pdf ; Alert List page: https://rbi.org.in/scripts/bs_viewcontent.aspx?Id=4235 (latest version seen: 19 Nov 2025; RBI: not exhaustive, absence ≠ authorised) ; FEMA s.10 FAQ: https://www.rbi.org.in/commonman/english/scripts/FAQs.aspx?Id=3347
* Web searches for "Fxlyf", "Fxlyf Financial", "YumePrime" found no regulator listing — **not** the same as checking the regulators' own tools: FCA Warning List https://www.fca.org.uk/consumers/warning-list-unauthorised-firms , IOSCO I-SCAN https://www.iosco.org/i-scan/ (manual check required).

---

# Detailed register (original findings)

Classification used: **Verified factual issue** · **Possible compliance issue** · **Information missing** · **Legal review required** · **Approved** · **Blocked**.

## A. Launch blockers

| # | Finding | Where | Classification | Recommended action (for the business / counsel) |
|---|---|---|---|---|
| A1 | The home page describes a different brand, **"Alphine"** ("Alphine unifies AI trading, blockchain infrastructure … and passive income systems", "Alphine Chain", "Select the ideal Alphine AI trading plan", "Deposit USDT securely into the Alphine ecosystem"). | `/` sections *oneEcosystem*, *stepsToAutomated*, *eightPowerful* (9 mentions) | Verified factual issue | Confirm the relationship between Fxlyf and Alphine. If unrelated, the copy must be replaced before launch. |
| A2 | **Income-scheme wording**: "Eight Powerful Ways To Earn", "multiple earning channels", "Direct Income", "Residual Income", "Reward Income", "Global Pool Income", "Generate trading profits, referral rewards, residual income … automatically", "Choose Your License" (purchasable plans). Also repeated in the home FAQ ("How do the Eight Powerful Earning Channels operate together?"). | `/` *eightPowerful*, *stepsToAutomated*, FAQ (`content/faq.json`) | Possible compliance issue · **Blocked** | Multi-level / pooled income and "automatic profits" language is a recognised warning sign for unregistered investment schemes in many jurisdictions. Requires legal review; consider removing until approved. |
| A3 | **Unverified regulatory claim**: "Fxlyf Financial Ltd is a registered and authorised international financial brokerage. We operate under strict regulatory standards…" — no regulator, licence number or register link is given anywhere. | `/company` *regulatoryStatement* | Legal review required · **Blocked** | Publish the regulator name, licence number and register link, or remove the claim. |
| A4 | **Template placeholders shown to the public on every page** (footer): "[Insert Registered Address], [City, Country]", "[Insert Office Address]", "[Insert Registration Number]", "[Insert Contact Number]"; legal notice "Fxlyf is incorporated under the laws of [Jurisdiction]". | Footer (all 29 pages) | Information missing · **Blocked** | Provide the legal entity details. They are kept visible (not hidden) so the gap is obvious; the phone line is wired to `lib/site-config.ts`. |
| A5 | **Internal drafting notes published**: privacy policy "Registered office, company registration details, regulatory information and the applicable data protection contact details should be inserted before publication."; restricted countries "[Legal Entity Name], operating as Fxlyf…", "This list must be built from Fxlyf's actual regulatory license … not copied from another broker", "This must be confirmed against F…". | `/privacy-policy` (= `/privacy`), `/restricted-countries` (= `/restricted`) | Verified factual issue · **Blocked** | Complete the documents with counsel; remove drafting notes. |
| A6 | **Client-fund claims contradict the site's own policy**: terms "100% of client deposits are held in segregated, ring-fenced accounts in Tier-1 global banks", "Tier-1 Segregated", "Full KYC / AML Compliant"; company "Client funds are held in segregated tier-1 accounts"; versus client agreement 4.5 "The Company will not describe client funds as guaranteed, insured, segregated or protected … unless the relevant protection genuinely [applies]". | `/terms`, `/company`, `/client-agreement` | Possible compliance issue | Confirm the actual safeguarding arrangement and align all pages. |
| A7 | **Inconsistent leverage figures**: account-type banner counter "1:2000"; Standard account "Up to 1:1000"; forex banner "1:500" vs forex text "Up to 1:1000 on major currency pairs"; terms "dynamic leverage up to 1:1000". | `/account-type`, `/forex`, `/terms` | Verified factual issue | Decide the real maximum per account / instrument and align. High leverage limits are regulated differently per jurisdiction. |
| A8 | **Brand / domain inconsistency in contact details**: support@fxlyf.com (footer), support@yumeprime.com and marketing@yumeprime.com (contact page), account@fxlyf.com (privacy), a "WhyYumePrime" section, account-ID placeholder "yp-000000". | Footer, `/contact`, `/company`, `/privacy-policy` | Verified factual issue | Confirm which domain/mailboxes the business operates. All addresses are in `lib/site-config.ts`. |
| A9 | **Third-party asset ownership — the home-page 3D "F" logo scene** (`public/fx-scene/`, `public/_nuxt/`, `public/gl/`) is a prebuilt page of another company's website, **Hashgraph Ventures** (its title "Tokenized Asset Settlement \| Hashgraph Ventures"; it loads that site's CMS data: portfolio companies, team members). It only runs with that site's page data (`/_payload.json`), which the reconstruction deliberately does **not** publish (found 2026-11-21). | `/` hero | Possible compliance issue (IP / licence) · **Blocked** | Confirm FXLYF holds the rights to the scene, or commission an FXLYF-owned F-logo scene. **Owner decision 2026-11-21: keep it off.** The scene stays switched off (`NEXT_PUBLIC_FX_SCENE` unset): nothing is downloaded and the rest of the hero is unaffected. If switched on without the data, the scene's calls to the third-party CMS are blocked by CSP. |

## B. Further review items

| # | Finding | Where | Classification |
|---|---|---|---|
| B1 | Introducing Broker programme: "Earn up to 80% of the commission", "No cap … on total earnings", "instant withdrawal". Partner remuneration claims need substantiation and may need disclosure to clients. | `/introducing-broker` | Legal review required |
| B2 | Performance / scale claims without a source: "$2.8T+ daily volume", "180+ countries served", "15M+", "< 3 mins average response", "100% direct human support", "< 9.4ms (Equinix NY4)", "99.98%". Market-wide statistics should be labelled as such; company statistics need evidence. | `/`, `/contact`, market pages | Information missing |
| B3 | "Profit when stocks fall as easily as when they rise", "Profit in both market cycles", "Trade in a secure, regulated broker ecosystem" — promotional statements next to leveraged CFDs; the risk warning is only in the footer. Many regulators require a prominent risk warning on promotional pages. | `/stock`, `/crypto`, `/indices` | Legal review required |
| B4 | Registered office "Unit 1, La Place Creole, Rodney Bay Village, Gros Islet, Saint Lucia" (contact page) does not match the footer placeholders. | `/contact` | Information missing |
| B5 | Restricted jurisdictions differ between footer ("United States, sanctioned countries"), terms ("United States, Iran, North Korea, Cuba, Syria …") and the restricted-countries page (placeholder list). | Footer, `/terms`, `/restricted-countries` | Verified factual issue |
| B6 | "256-bit SSL Encrypted • Direct Platform Desk" under the contact form — true only once the site is served over HTTPS with a valid certificate. | `/contact` | Approved once HTTPS is in place |
| B7 | Newsletter consent: the footer form now requires an explicit tick-box; the blog form relies on the notice "When you sign up for Fxlyf, you accept our Privacy Policy" (original design). Both record how consent was given (`consent: checkbox|notice`). Whether notice-based consent is sufficient for marketing e-mail depends on the target markets. | Footer, `/blog` | Legal review required |
| B8 | Privacy policy mentions a client portal "portal.fxlyf.com/signin". It was not verified, so no button links to it. | `/privacy-policy` | Information missing |
| B9 | Cookie / tracking: the reconstruction sets **no cookies and loads no third-party trackers**. If analytics are added later, a consent mechanism is likely needed. | Whole site | Approved (current state) |

## C. Changes made for honesty (no legal text changed)

| Original behaviour | Now | Why |
|---|---|---|
| Account / demo / deposit / IB / "Start Trading" buttons did nothing | Open a dialog: "… not available yet. No account is created and no personal details are collected here." | No verified portal exists; never pretend a registration. |
| Contact form showed "Message Sent!" after 800 ms without sending anything | Real server submission; success only after the delivery endpoint accepts | Never show success after an unsuccessful operation. |
| Blog newsletter showed "Thank you for subscribing!" without sending | Real submission; success only after the mailing service accepts | Same. |
| Contact page phone "+971 4 000 0000" with a `tel:` link | Shown as "Not yet available" (no link) unless `site.phone` is set | A dial-able fake number is misleading. |
| Contact page "Live Chat — Available 24/7" | Shown as "Not yet available" unless `site.liveChat` is set | No live-chat service exists on the site. |
| Social icons linked to https://t.me, https://x.com, https://facebook.com … (the networks' home pages) | Icons kept, marked "not available yet", no link, until official profile URLs are configured | Generic links are misleading. |

## D. India-specific note (only if Indian residents are a target market)

Reviewed at a general level only; **counsel must confirm**. Under India's Foreign Exchange Management Act, 1999, resident individuals may deal in foreign exchange only through RBI-authorised persons and recognised exchanges, for permitted purposes and currency pairs; the RBI has repeatedly cautioned the public against unauthorised electronic forex trading platforms and publishes an **Alert List** of such entities. Leveraged margin FX / CFD offerings marketed to Indian residents by an entity that is not authorised by the RBI, together with income-scheme language (A2), would carry significant regulatory risk. Recommended: geo-restrict or exclude India until counsel has confirmed the position, and check the entity is not on the RBI Alert List.
