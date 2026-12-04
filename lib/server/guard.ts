// Request checks shared by the form endpoints: same-origin only, JSON only, small bodies only, and a simple
// per-client rate limit.
//
// The rate limit is kept in this server process's memory. That is enough for one Node server (local,
// a single VM/container); on serverless hosting with many instances each instance counts separately, so a
// shared store (e.g. a managed Redis) should replace it before launch. See docs/FXLYF-SECURITY-REPORT.md.
import 'server-only';

const MAX_BODY = 16 * 1024;

export type Guarded = { ok: true; body: unknown; clientKey: string } | { ok: false; status: number; message: string };

export function clientKeyOf(req: Request): string {
  // x-forwarded-for is only trustworthy behind a proxy you control (Vercel / a load balancer sets it);
  // the first address is the client.
  const fwd = req.headers.get('x-forwarded-for');
  return (fwd ? fwd.split(',')[0].trim() : req.headers.get('x-real-ip')) || 'unknown';
}

function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return req.headers.get('sec-fetch-site') === 'same-origin';
  try {
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
    return !!host && new URL(origin).host === host;
  } catch { return false; }
}

export async function guardJson(req: Request): Promise<Guarded> {
  if (!sameOrigin(req)) return { ok: false, status: 403, message: 'This form can only be sent from the Fxlyf website.' };
  if (!(req.headers.get('content-type') || '').toLowerCase().startsWith('application/json')) return { ok: false, status: 415, message: 'Unsupported request.' };
  const len = Number(req.headers.get('content-length') || 0);
  if (len > MAX_BODY) return { ok: false, status: 413, message: 'The message is too long.' };
  const text = await req.text();
  if (text.length > MAX_BODY) return { ok: false, status: 413, message: 'The message is too long.' };
  try { return { ok: true, body: JSON.parse(text), clientKey: clientKeyOf(req) }; }
  catch { return { ok: false, status: 400, message: 'The form data could not be read.' }; }
}

/** Submissions allowed per client per window: FORM_RATE_LIMIT (1-1000), default 5. Raised only for automated tests. */
export function formRateLimit(): number {
  const n = Number(process.env.FORM_RATE_LIMIT);
  return Number.isInteger(n) && n >= 1 && n <= 1000 ? n : 5;
}

const buckets = new Map<string, number[]>();
/** Sliding-window limit: at most `max` requests per `windowMs` per key. Returns seconds to wait, or 0. */
export function rateLimit(key: string, max: number, windowMs: number): number {
  const now = Date.now();
  const hits = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (hits.length >= max) { buckets.set(key, hits); return Math.ceil((windowMs - (now - hits[0])) / 1000); }
  hits.push(now); buckets.set(key, hits);
  if (buckets.size > 5000) for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k);
  return 0;
}

/** Test helper. */
export function resetRateLimits(): void { buckets.clear(); }
