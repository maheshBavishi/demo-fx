// Single register of the business facts the website states or needs, with their verification state.
// A value here is NOT approval: only status 'approved' (with evidence + reviewer + date) may be published as
// a claim, and nothing is approved yet. Values marked 'captured' are what the old site showed, kept so the
// business can confirm or correct them. Displayed contact values live in lib/site-config.ts; the release
// gate (content/release-rules.json) keeps unapproved claims out of release builds.
//
// statuses: missing (nothing known) · captured (shown on the old site, unverified) · conflicting (the old
// site shows several values) · draft (proposed, not reviewed) · approved · rejected

export type FactStatus = 'missing' | 'captured' | 'conflicting' | 'draft' | 'approved' | 'rejected';
export type Approval = { by: string; role: 'business' | 'legal'; date: string; evidence: string };
export interface Fact {
  id: string;
  group: 'entity' | 'legal' | 'regulation' | 'contact' | 'product' | 'integration' | 'statistic' | 'program';
  label: string;
  status: FactStatus;
  /** what the captured site showed (several values when conflicting) */
  captured?: string[];
  /** compliance register IDs (docs/FXLYF-COMPLIANCE-MATRIX.md) */
  register: string[];
  approval?: Approval;
  note?: string;
}

export const FACTS: readonly Fact[] = [
  // legal entity (A4, B4)
  { id: 'entity.name', group: 'entity', label: 'Legal entity name', status: 'captured', captured: ['Fxlyf Financial Ltd'], register: ['A3', 'A4'] },
  { id: 'entity.jurisdiction', group: 'entity', label: 'Jurisdiction of incorporation', status: 'missing', captured: ['[Jurisdiction]'], register: ['A4'] },
  { id: 'entity.registrationNumber', group: 'entity', label: 'Company registration number', status: 'missing', captured: ['[Insert Registration Number]'], register: ['A4'] },
  { id: 'entity.registeredAddress', group: 'entity', label: 'Registered address', status: 'conflicting', captured: ['[Insert Registered Address], [City, Country]', 'Unit 1, La Place Creole, Rodney Bay Village, Gros Islet, Saint Lucia'], register: ['A4', 'B4'] },
  // regulation (A3, B5, D1)
  { id: 'regulation.regulator', group: 'regulation', label: 'Regulator and licence number', status: 'missing', captured: ['"registered and authorised" — no regulator named'], register: ['A3'], note: 'Saint Lucia FSRA notices state it does not license forex business.' },
  { id: 'regulation.countries', group: 'regulation', label: 'Countries clients may be accepted from', status: 'conflicting', captured: ['Footer: United States, sanctioned countries', 'Terms: United States, Iran, North Korea, Cuba, Syria …', 'Restricted Countries page: placeholder list'], register: ['B5', 'D1'] },
  { id: 'regulation.clientFunds', group: 'regulation', label: 'Client-fund safeguarding arrangement', status: 'conflicting', captured: ['Segregated tier-1 accounts (marketing)', 'Client agreement 4.5: not described as segregated unless it applies'], register: ['A6'] },
  { id: 'regulation.heldInTrust', group: 'regulation', label: 'Profits "held in trust" statement', status: 'conflicting', captured: ['Risk Disclosure: "Net unrealized running profits are also held in trust by us (in excess of our contractual and regulatory requirements)"'], register: ['A4', 'A6'], note: 'No trust arrangement, trustee or regulatory requirement is identified anywhere; conflicts with the client-fund statements above.' },
  // legal documents (A4, A5)
  { id: 'legal.governingLaw', group: 'legal', label: 'Governing law and dispute forum', status: 'conflicting', captured: ['Terms: "international commercial law standards and applicable brokerage regulatory frameworks"; disputes to ICC arbitration after notice to compliance@fxlyf.com', 'Risk Disclosure: "governed by ... the Financial Services Commission - Saint Vincent and the Grenadines"', 'Privacy Policy / KYC Policy: UAE law (UAE PDPL, Federal Decree-Law No. 45 of 2021; UAE AML/CFT framework)', 'Captured registered address: Saint Lucia', 'Footer: "[Jurisdiction]" placeholder'], register: ['A4', 'A5'], note: 'Needs counsel: one governing law, forum and regulator statement consistent with the operating entity.' },
  { id: 'legal.documentDates', group: 'legal', label: 'Legal document approval / effective dates', status: 'conflicting', captured: ['Terms of Service: "Last Updated: October 2026"', 'Risk Disclosure, Privacy Policy, KYC Policy, Client Agreement, Restricted Countries: "Last Updated: October 2025"', 'Client Agreement / KYC: blank "Approved By", "Signature", "Date", "Next Review Date"'], register: ['A5'], note: 'No document has an approver or an effective date; all legal documents are withheld in release.' },
  // contacts (A8)
  { id: 'contact.supportEmail', group: 'contact', label: 'Support e-mail', status: 'captured', captured: ['support@fxlyf.com', 'support@yumeprime.com'], register: ['A8'], note: 'support@fxlyf.com is the only address shown in release; the mailbox has not been verified.' },
  { id: 'contact.complianceEmail', group: 'contact', label: 'Compliance / complaints e-mail', status: 'captured', captured: ['compliance@fxlyf.com (Terms of Service, dispute notices)'], register: ['A8'], note: 'Mailbox not verified; only inside a withheld document.' },
  { id: 'contact.supportHours', group: 'contact', label: 'Support desk hours / languages / staffing', status: 'missing', captured: ['"24/5 Live Desk"', '"Monday – Friday 24-Hour Multi-Language Desk"', '"Online" status badge', '"senior trader desk"', 'meta: "Available 24/5 multi-language desk"'], register: ['B10'], note: 'No live chat or phone service is configured (lib/site-config.ts).' },
  { id: 'contact.partnershipsEmail', group: 'contact', label: 'Partnerships e-mail', status: 'captured', captured: ['marketing@yumeprime.com'], register: ['A8'] },
  { id: 'contact.privacyEmail', group: 'contact', label: 'Privacy e-mail', status: 'captured', captured: ['account@fxlyf.com'], register: ['A8'] },
  { id: 'contact.phone', group: 'contact', label: 'Phone number', status: 'missing', captured: ['+971 4 000 0000 (placeholder)', '[Insert Contact Number]'], register: ['A4', 'A8'] },
  { id: 'contact.liveChat', group: 'contact', label: 'Live chat service', status: 'missing', captured: ['"Available 24/7" — no service'], register: ['A8'] },
  { id: 'contact.social', group: 'contact', label: 'Official social profiles', status: 'missing', captured: ['Links to the networks\' home pages'], register: ['A8'] },
  // products (A7)
  { id: 'product.maxLeverage', group: 'product', label: 'Maximum leverage per account / instrument / country', status: 'conflicting', captured: ['1:2000 (account banner)', '1:1000 (Standard, forex copy, terms)', '1:500 (Plus, forex banner)', '1:200 (Pro, metals, indices)', '1:100 (commodities)', '1:50 (crypto)', '1:20 (stocks)'], register: ['A7'] },
  { id: 'product.spreadsCommissions', group: 'product', label: 'Spreads and commissions per account', status: 'captured', captured: ['Standard 1.2 pips / $0', 'Plus 0.6 pips / $3 per side', 'Pro 0.0 pips / $3.50 per side'], register: ['A7'] },
  { id: 'product.minimumDeposit', group: 'product', label: 'Minimum deposit per account', status: 'captured', captured: ['$50', '$250', '$1,000'], register: ['A7'] },
  { id: 'product.depositMethods', group: 'product', label: 'Deposit methods', status: 'captured', captured: ['Bank wire, cards, e-wallets, USDT/BTC/ETH, local UPI'], register: ['A2', 'D1'] },
  { id: 'product.executionModel', group: 'product', label: 'Execution model per account', status: 'captured', captured: ['Standard: Market execution / "Market / STP" / "STP Market"', 'Plus: STP, no dealing-desk intervention / "STP No-Dealing-Desk"', 'Pro: ECN, direct market access / "ECN Direct Access"'], register: ['A7'], note: 'Shown with one wording from lib/product-plans.ts.' },
  { id: 'product.negativeBalance', group: 'product', label: 'Negative-balance protection', status: 'conflicting', captured: ['Account types: "Negative Balance Protection - Yes" / "Included" on every plan', 'Risk Disclosure s.5 "Refund of Negative Balance": clients must promptly refund a negative balance to Fxlyf'], register: ['B11'], note: 'Withheld in release until the business and counsel decide which statement is true.' },
  { id: 'product.commissionIndices', group: 'product', label: 'Commission on index CFDs', status: 'captured', captured: ['"$0 Commission", "0 commission", "Zero Commission Trading" (Indices page)'], register: ['A7'] },
  { id: 'product.swapFree', group: 'product', label: 'Swap-free (Islamic) accounts', status: 'captured', captured: ['"Swap-Free Shariah Accounts", "Swap-Free Available" (Metals page)'], register: ['A7'], note: 'No swap-free account type exists among the Standard / Plus / Pro plans.' },
  // statistics (B2, B10)
  { id: 'stat.execution', group: 'statistic', label: 'Execution speed / uptime / data centre', status: 'conflicting', captured: ['< 9 ms', '< 9.4 ms', '< 12 ms', '< 14 ms', '< 15 ms', '< 18 ms', '< 20 ms', 'Sub-15ms Fills', 'below 15 milliseconds', 'single-digit ms', 'sub-millisecond', 'T+0 Microsecond', '99.98% uptime', 'Equinix NY4 / LD4'], register: ['B2'] },
  { id: 'stat.verifiedBadges', group: 'statistic', label: '"Verified Condition" and "LIVE" badges', status: 'missing', captured: ['"Verified Condition" on every feature card of Forex, Metals, Indices, Commodities, Stock and Crypto', '"LIVE" / "24/7 LIVE" tags on static spread values'], register: ['B10'], note: 'Nothing has been verified and no value is live; withheld in release.' },
  { id: 'stat.scale', group: 'statistic', label: 'Company scale (countries, traders)', status: 'captured', captured: ['180+ countries', '15M+ active traders'], register: ['B2'], note: 'Market-wide figures ($2.8T daily volume) must be labelled as market data, not company data.' },
  // programs (B1, A2)
  { id: 'program.ib', group: 'program', label: 'Introducing Broker terms', status: 'captured', captured: ['Up to 80% rebate', 'No caps', 'Instant withdrawal'], register: ['B1'] },
  { id: 'program.earnings', group: 'program', label: 'Income / earnings plans', status: 'rejected', captured: ['Eight income streams, licences, USDT plans (Alphine)'], register: ['A1', 'A2'], note: 'Not an FXLYF product on any evidence; withheld.' },
  // integrations (B8)
  { id: 'integration.portal', group: 'integration', label: 'Client portal / registration / demo', status: 'missing', captured: ['portal.fxlyf.com (NXDOMAIN, 21 Nov 2026; named 4 times in the Privacy Policy)'], register: ['B8'] },
  { id: 'integration.contactReceiver', group: 'integration', label: 'Contact-form receiver', status: 'missing', register: [] },
  { id: 'integration.newsletter', group: 'integration', label: 'Mailing-list provider (double opt-in)', status: 'missing', register: ['B7'] },
];

export const factById = (id: string): Fact | undefined => FACTS.find((f) => f.id === id);
/** A fact may be published as a claim only when approved with evidence. */
export const isPublishable = (f: Fact): boolean => f.status === 'approved' && !!f.approval?.evidence && !!f.approval.by;
