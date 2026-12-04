// Unapproved figures and claims inside data-driven content (comparison table rows, step texts, FAQ items). Uses
// the release gate's own rules (content/release-rules.json), so the components and the gate always agree.
// SERVER ONLY: the filtering happens on the server and client components receive only the allowed values as
// props, so neither the block list nor the withheld texts end up in the browser JavaScript of a release build
// (checked by scripts/content-scan.mjs and tests/e2e/release.spec.ts, which also scan the client chunks).
import 'server-only';
import rules from '@/content/release-rules.json';
import { IS_RELEASE } from './content-mode';

const CLAIM_IDS = new Set(['A7', 'B1', 'B2', 'B3', 'B4', 'B6', 'D1']);
const patterns = rules.block.filter((r) => CLAIM_IDS.has(r.id)).map((r) => new RegExp(r.pattern, r.flags));
const gate = rules.block.map((r) => new RegExp(r.pattern, r.flags));

/** True when the text states a leverage figure, statistic, earnings or profit claim that is not approved. */
export function hasUnapprovedClaim(text: string): boolean {
  return patterns.some((re) => re.test(text));
}

/** True when the text matches ANY release-gate block rule (claims, other brand, placeholders, badges...). */
export function isBlocked(text: string): boolean {
  return gate.some((re) => re.test(text));
}

/** In release builds: false for text that must be withheld. Other modes show everything. */
export function publishable(text: string): boolean {
  return !IS_RELEASE || !hasUnapprovedClaim(text);
}

/** In release builds: false for text that any release-gate rule would block. Other modes show everything. */
export function releasable(text: string): boolean {
  return !IS_RELEASE || !isBlocked(text);
}

/** The text itself, or null when a release build must withhold it. */
export function releasableOrNull(text: string): string | null {
  return releasable(text) ? text : null;
}
