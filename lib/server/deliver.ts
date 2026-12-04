// Where accepted form submissions go. No delivery service has been chosen or paid for, so the site ships with
// a provider-neutral webhook: set CONTACT_WEBHOOK_URL / NEWSLETTER_WEBHOOK_URL to an HTTPS endpoint that the
// business controls (its CRM, help desk, mailing-list service or automation tool). The request is JSON and,
// when *_WEBHOOK_SECRET is set, signed with HMAC-SHA256 (header X-Fxlyf-Signature: t=<unix>,v1=<hex> over
// "<t>.<body>") so the receiver can reject forgeries.
//
// Without a configured endpoint the forms answer honestly that online sending is not available yet.
// A submission counts as delivered ONLY when the endpoint answers 2xx.
import 'server-only';
import { createHmac } from 'node:crypto';

export type Delivery = { ok: true; pendingConfirmation?: boolean } | { ok: false; reason: 'not-configured' | 'rejected' | 'unreachable' | 'duplicate' };

function endpoint(kind: 'contact' | 'newsletter'): { url: string; secret?: string } | null {
  const url = kind === 'contact' ? process.env.CONTACT_WEBHOOK_URL : process.env.NEWSLETTER_WEBHOOK_URL;
  const secret = kind === 'contact' ? process.env.CONTACT_WEBHOOK_SECRET : process.env.NEWSLETTER_WEBHOOK_SECRET;
  if (!url) return null;
  try {
    const u = new URL(url);
    const local = u.hostname === 'localhost' || u.hostname === '127.0.0.1';
    if (u.protocol !== 'https:' && !(local && u.protocol === 'http:')) return null;   // never send personal data over plain HTTP
  } catch { return null; }
  return { url, secret: secret || undefined };
}

export function isConfigured(kind: 'contact' | 'newsletter'): boolean { return endpoint(kind) !== null; }

export async function deliver(kind: 'contact' | 'newsletter', payload: Record<string, unknown>): Promise<Delivery> {
  const ep = endpoint(kind);
  if (!ep) return { ok: false, reason: 'not-configured' };
  const body = JSON.stringify({ type: kind, receivedAt: new Date().toISOString(), ...payload });
  const headers: Record<string, string> = { 'Content-Type': 'application/json', 'User-Agent': 'fxlyf-website-forms/1' };
  if (ep.secret) {
    const t = Math.floor(Date.now() / 1000);
    headers['X-Fxlyf-Signature'] = `t=${t},v1=${createHmac('sha256', ep.secret).update(`${t}.${body}`).digest('hex')}`;
  }
  try {
    const res = await fetch(ep.url, { method: 'POST', headers, body, signal: AbortSignal.timeout(8000), cache: 'no-store' });
    if (res.status === 409) return { ok: false, reason: 'duplicate' };
    if (!res.ok) return { ok: false, reason: 'rejected' };
    let pendingConfirmation: boolean | undefined;
    try { const j = (await res.json()) as { pendingConfirmation?: unknown }; pendingConfirmation = j.pendingConfirmation === true; } catch { /* no JSON body */ }
    return { ok: true, pendingConfirmation };
  } catch {
    return { ok: false, reason: 'unreachable' };
  }
}
