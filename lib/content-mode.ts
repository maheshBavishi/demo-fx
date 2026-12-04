// Which content a build publishes. Read at build time (pages are static), so each mode is its own build.
//
//   release  (default)  content that is not approved is WITHHELD: what may be deployed. Safe by default.
//   review              everything shown; withheld parts outlined and labelled with their register ID,
//                       for the business and counsel (docs/FXLYF-COMPLIANCE-MATRIX.md).
//   original            everything shown exactly as captured (design-parity and functional tests).
//
// Set with NEXT_PUBLIC_CONTENT_MODE (NEXT_PUBLIC_ so client components see the same value).
export type ContentMode = 'release' | 'review' | 'original';

const raw = process.env.NEXT_PUBLIC_CONTENT_MODE;
export const CONTENT_MODE: ContentMode = raw === 'review' || raw === 'original' ? raw : 'release';
export const IS_RELEASE = CONTENT_MODE === 'release';

/** Legal documents that are withheld as a whole in release builds (placeholders, drafting notes, other brand). */
export const WITHHELD_DOCUMENT_ROUTES: readonly string[] = [
  '/terms', '/client-agreement', '/kyc-policy', '/kyc', '/privacy-policy', '/privacy', '/restricted-countries', '/restricted',
  '/risk-disclosure',
];

/** Compliance-register IDs (docs/FXLYF-COMPLIANCE-MATRIX.md) with the reason shown in review mode. */
export const REGISTER = {
  A1: 'Describes another brand ("Alphine")',
  A2: 'Income-scheme / automatic-profit / USDT plan promotion',
  A3: 'Regulatory claim without regulator or licence (Saint Lucia FSRA does not license forex)',
  A4: 'Legal-entity placeholders',
  A5: 'Internal drafting notes / incomplete legal document',
  A6: 'Client-fund protection claim contradicts the client agreement',
  A7: 'Leverage figure without an approved product table',
  A8: 'Unverified brand / contact details',
  B1: 'Partner (IB) earnings claim without approved terms',
  B2: 'Operational / market statistic without evidence',
  B3: 'Profit-oriented promotional wording pending review',
  B4: 'Business address not verified for the operating entity',
  B5: 'Restricted countries list not confirmed across legal documents',
  B6: 'Security statement not verified on a deployed HTTPS site',
  B10: 'Unverified "verified" / live badge or support-desk service claim',
  B11: 'Negative-balance protection claim conflicts with the Risk Disclosure',
  D1: 'Payment rail / market that needs a jurisdiction decision (India)',
} as const;
export type RegisterId = keyof typeof REGISTER;
