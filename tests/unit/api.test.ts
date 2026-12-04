// Integration tests of the form endpoints: the real route handlers with real Request objects; the external
// delivery endpoint is replaced by a mocked fetch. No real message or subscription is ever sent.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as contact } from '@/app/api/contact/route';
import { POST as newsletter } from '@/app/api/newsletter/route';
import { resetRateLimits } from '@/lib/server/guard';

const HOST = 'fxlyf.test';
let ip = 0;
function req(path: string, body: unknown, headers: Record<string, string> = {}) {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  return new Request(`http://${HOST}${path}`, {
    method: 'POST', body: text,
    headers: { 'content-type': 'application/json', origin: `http://${HOST}`, host: HOST, 'x-forwarded-for': `10.0.0.${++ip}`, ...headers },
  });
}
const goodContact = () => ({ name: 'Asha Rao', email: 'asha@example.com', accountId: '', subject: 'Hello', message: 'Please call me back about accounts.', website: '', startedAt: Date.now() - 10_000 });

beforeEach(() => { resetRateLimits(); vi.unstubAllEnvs(); });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('POST /api/contact', () => {
  it('answers 503 (never success) when no delivery endpoint is configured', async () => {
    const res = await contact(req('/api/contact', goodContact()));
    expect(res.status).toBe(503);
    const data = await res.json();
    expect(data.ok).toBe(false);
    expect(data.message).toMatch(/not connected yet/);
    expect(data.message).not.toContain('@');
  });

  it('reports success only after the endpoint accepted the message', async () => {
    vi.stubEnv('CONTACT_WEBHOOK_URL', 'https://hooks.example.com/contact');
    vi.stubEnv('CONTACT_WEBHOOK_SECRET', 'test-secret');
    const fetchMock = vi.fn(async () => new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const res = await contact(req('/api/contact', goodContact()));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://hooks.example.com/contact');
    const sent = JSON.parse(String(init.body));
    expect(sent).toMatchObject({ type: 'contact', name: 'Asha Rao', email: 'asha@example.com' });
    expect(sent.website).toBeUndefined();
    expect((init.headers as Record<string, string>)['X-Fxlyf-Signature']).toMatch(/^t=\d+,v1=[0-9a-f]{64}$/);
  });

  it('reports failure when the endpoint rejects or is unreachable', async () => {
    vi.stubEnv('CONTACT_WEBHOOK_URL', 'https://hooks.example.com/contact');
    vi.stubGlobal('fetch', vi.fn(async () => new Response('no', { status: 500 })));
    expect((await contact(req('/api/contact', goodContact()))).status).toBe(502);
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('ECONNREFUSED'); }));
    const res = await contact(req('/api/contact', goodContact()));
    expect(res.status).toBe(502);
    expect((await res.json()).ok).toBe(false);
  });

  it('refuses to send personal data to a plain-HTTP endpoint', async () => {
    vi.stubEnv('CONTACT_WEBHOOK_URL', 'http://hooks.example.com/contact');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    expect((await contact(req('/api/contact', goodContact()))).status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns field errors for invalid input', async () => {
    const res = await contact(req('/api/contact', { ...goodContact(), email: 'nope', message: 'short' }));
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.fieldErrors).toEqual({ email: 'Please enter a valid email address', message: 'Message must be at least 10 characters' });
  });

  it('rejects bots (honeypot filled / sent too fast) without pretending success', async () => {
    expect((await contact(req('/api/contact', { ...goodContact(), website: 'http://spam' }))).status).toBe(400);
    expect((await contact(req('/api/contact', { ...goodContact(), startedAt: Date.now() }))).status).toBe(400);
  });

  it('rejects other sites, non-JSON and oversized bodies', async () => {
    expect((await contact(req('/api/contact', goodContact(), { origin: 'https://evil.example' }))).status).toBe(403);
    expect((await contact(req('/api/contact', goodContact(), { 'content-type': 'text/plain' }))).status).toBe(415);
    expect((await contact(req('/api/contact', { ...goodContact(), message: 'x'.repeat(20_000) }))).status).toBe(413);
    expect((await contact(req('/api/contact', '{not json'))).status).toBe(400);
  });

  it('rate-limits a single client to 5 messages per 10 minutes', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await contact(req('/api/contact', goodContact(), { 'x-forwarded-for': '10.9.9.9' }))).status);
    expect(statuses.slice(0, 5).every((s) => s === 503)).toBe(true);
    expect(statuses[5]).toBe(429);
  });
});

describe('POST /api/newsletter', () => {
  const good = { email: 'reader@example.com', consent: 'checkbox', source: 'footer', website: '' };
  it('answers 503 when no mailing service is configured', async () => {
    const res = await newsletter(req('/api/newsletter', good));
    expect(res.status).toBe(503);
    expect((await res.json()).ok).toBe(false);
  });
  it('passes on double opt-in and duplicates from the mailing service', async () => {
    vi.stubEnv('NEWSLETTER_WEBHOOK_URL', 'https://lists.example.com/subscribe');
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ pendingConfirmation: true })));
    const res = await newsletter(req('/api/newsletter', good));
    expect(await res.json()).toEqual({ ok: true, pendingConfirmation: true });
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 409 })));
    expect((await newsletter(req('/api/newsletter', good))).status).toBe(409);
  });
  it('records how consent was given', async () => {
    vi.stubEnv('NEWSLETTER_WEBHOOK_URL', 'https://lists.example.com/subscribe');
    const fetchMock = vi.fn(async () => new Response('{}'));
    vi.stubGlobal('fetch', fetchMock);
    await newsletter(req('/api/newsletter', { ...good, consent: 'notice', source: 'blog' }));
    const sent = JSON.parse(String((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(sent).toMatchObject({ email: 'reader@example.com', consent: 'notice', source: 'blog' });
    expect(sent.consentAt).toMatch(/^\d{4}-/);
  });
  it('validates input', async () => {
    const invalidEmail = await newsletter(req('/api/newsletter', { ...good, email: 'x' }));
    expect(invalidEmail.status).toBe(400);
    expect(await invalidEmail.json()).toMatchObject({ ok: false, message: 'Please enter a valid email address.' });

    for (const consent of [undefined, 'yes']) {
      const invalidConsent = await newsletter(req('/api/newsletter', { ...good, consent }));
      expect(invalidConsent.status).toBe(400);
      expect(await invalidConsent.json()).toMatchObject({
        ok: false, message: 'Please confirm that you agree to receive newsletter emails.',
      });
    }

    const invalidSource = await newsletter(req('/api/newsletter', { ...good, source: 'unknown' }));
    expect(invalidSource.status).toBe(400);
    expect(await invalidSource.json()).toMatchObject({
      ok: false, message: 'The sign-up could not be validated. Please reload the page and try again.',
    });
    expect((await newsletter(req('/api/newsletter', { ...good, website: 'bot' }))).status).toBe(400);
  });
});
