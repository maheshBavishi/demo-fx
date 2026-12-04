// POST /api/newsletter - newsletter sign-ups (footer and blog).
// Consent is recorded with the sign-up ("checkbox" = ticked box, "notice" = accepted the notice under the
// blog form). Double opt-in, duplicates and unsubscribe links are handled by the mailing-list service behind
// NEWSLETTER_WEBHOOK_URL: it may answer {"pendingConfirmation": true} (a confirmation e-mail was sent) or
// HTTP 409 (already subscribed). Success is reported only after that service accepted the address.
import { formRateLimit, guardJson, rateLimit } from '@/lib/server/guard';
import { newsletterSchema } from '@/lib/server/schemas';
import { deliver } from '@/lib/server/deliver';

const json = (status: number, data: Record<string, unknown>, headers: Record<string, string> = {}) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

export async function POST(req: Request) {
  const g = await guardJson(req);
  if (!g.ok) return json(g.status, { ok: false, message: g.message });

  const wait = rateLimit(`newsletter:${g.clientKey}`, formRateLimit(), 10 * 60_000);
  if (wait) return json(429, { ok: false, message: 'Too many sign-up attempts from this connection. Please try again later.' }, { 'Retry-After': String(wait) });

  const parsed = newsletterSchema.safeParse(g.body);
  if (!parsed.success) {
    const fields = new Set(parsed.error.issues.map(issue => issue.path[0]));
    let message = 'The sign-up could not be validated. Please reload the page and try again.';
    if (fields.has('email')) message = 'Please enter a valid email address.';
    else if (fields.has('consent')) message = 'Please confirm that you agree to receive newsletter emails.';
    return json(400, { ok: false, message });
  }
  const { website, ...signup } = parsed.data;
  if (website) return json(400, { ok: false, message: 'The sign-up did not go through. Please try again.' });

  const result = await deliver('newsletter', { ...signup, consentAt: new Date().toISOString() });
  if (result.ok) return json(200, { ok: true, pendingConfirmation: !!result.pendingConfirmation });
  if (result.reason === 'duplicate') return json(409, { ok: false, message: 'This e-mail address is already subscribed.' });
  if (result.reason === 'not-configured') return json(503, { ok: false, message: 'Newsletter sign-up is not connected yet, so your address was not saved. Please try again later.' });
  console.error('[newsletter] delivery failed:', result.reason);
  return json(502, { ok: false, message: 'Our mailing service did not accept the sign-up. Please try again in a few minutes.' });
}
