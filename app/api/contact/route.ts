// POST /api/contact - contact form submissions.
// Order of checks: same-origin JSON body -> rate limit -> schema + field rules -> spam checks -> delivery.
// The response is { ok: true } ONLY after the delivery endpoint accepted the message.
import { formRateLimit, guardJson, rateLimit } from '@/lib/server/guard';
import { checkContact } from '@/lib/server/schemas';
import { deliver } from '@/lib/server/deliver';

const json = (status: number, data: Record<string, unknown>, headers: Record<string, string> = {}) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

export async function POST(req: Request) {
  const g = await guardJson(req);
  if (!g.ok) return json(g.status, { ok: false, message: g.message });

  const wait = rateLimit(`contact:${g.clientKey}`, formRateLimit(), 10 * 60_000);
  if (wait) return json(429, { ok: false, message: `Too many messages from this connection. Please try again in ${Math.ceil(wait / 60)} minute(s).` }, { 'Retry-After': String(wait) });

  const checked = checkContact(g.body);
  if (!checked.ok) return json(400, { ok: false, message: 'Please correct the highlighted fields.', fieldErrors: checked.fieldErrors ?? {} });
  const { website, startedAt, ...message } = checked.data;

  // bots: the hidden field was filled in, or the form was "typed" faster than a person can.
  // They get the same refusal as a real failure, never a fake success.
  if (website || (startedAt && Date.now() - startedAt < 2500)) {
    return json(400, { ok: false, message: 'Your message could not be sent. Please wait a moment and try again.' });
  }

  const result = await deliver('contact', { ...message, page: '/contact' });
  if (result.ok) return json(200, { ok: true });
  if (result.reason === 'not-configured') {
    return json(503, { ok: false, message: 'Online messaging is not connected yet, so this message was not sent. Please try again later.' });
  }
  console.error('[contact] delivery failed:', result.reason);   // no personal data in logs
  return json(502, { ok: false, message: 'Our message service did not accept the message. Please try again in a few minutes.' });
}
