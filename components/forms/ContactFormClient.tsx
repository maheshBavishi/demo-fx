'use client';
// Contact page form. Same fields, look and validation messages as the original, but it now really submits:
// POST /api/contact -> server-side validation, spam checks and rate limit -> the configured delivery
// service. "Message Sent!" is shown ONLY when the server confirms the message was accepted. Any failure
// shows an error with the typed text kept, so the visitor can retry or use e-mail instead.
// (The original waited 800 ms and showed "Message Sent!" without sending anything.)
// The e-mail address and the texts a release build may withhold come from the server wrapper (ContactForm.tsx)
// as props, so withheld texts and other-brand addresses never reach the browser JavaScript.
import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { validateContact, type ContactInput, type FieldErrors } from '@/lib/validation';

type Cls = Record<string, string>;
const EMPTY: ContactInput = { name: '', email: '', accountId: '', subject: '', message: '' };
type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'sent'; name: string; email: string } | { kind: 'error'; message: string };

function Field({ inputCls, label, name, type = 'text', placeholder, value, onChange, error, required }: {
  inputCls: Cls; label: string; name: keyof ContactInput; type?: string; placeholder: string; value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void; error?: string; required?: boolean;
}) {
  return (
    <div className={`${inputCls.input} ${inputCls.dark}`}>
      <label htmlFor={name}>{label}{required && <span className={inputCls.req}>*</span>}</label>
      <input
        id={name} name={name} type={type} placeholder={placeholder} value={value} onChange={onChange}
        className={error ? inputCls.inputError : ''} aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${name}-error` : undefined} aria-required={required || undefined}
        autoComplete={name === 'name' ? 'name' : name === 'email' ? 'email' : 'off'}
      />
      {error && <span id={`${name}-error`} className={inputCls.errorText}>{error}</span>}
    </div>
  );
}

/** Text around the visitor's e-mail in the "Message Sent!" note; null = withheld (only the thank-you is shown). */
export type SentNote = { before: string; after: string } | null;

export default function ContactFormClient({ cls, inputCls, contactEmail, sentNote, securityNotice, showOnline }: {
  cls: Cls; inputCls: Cls; contactEmail: string; sentNote: SentNote; securityNotice: string | null; showOnline: boolean;
}) {
  const [form, setForm] = useState<ContactInput>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const startedAt = useRef(0);
  const honeypot = useRef<HTMLInputElement>(null);

  // the page stays mounted (hidden) after navigating away: don't show a stale result when coming back
  useLayoutEffect(() => () => { setStatus((s) => (s.kind === 'sent' || s.kind === 'error' ? { kind: 'idle' } : s)); }, []);
  useEffect(() => { startedAt.current = Date.now(); }, []);

  const change = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name as keyof ContactInput]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (status.kind === 'sending') return;
    // Read what is really in the fields: text typed before the page finished loading (hydration) is in the
    // inputs but not yet in React state.
    const fd = new FormData(e.currentTarget as HTMLFormElement);
    const current = { ...form };
    for (const k of Object.keys(form) as (keyof ContactInput)[]) { const v = fd.get(k); if (typeof v === 'string') current[k] = v; }
    setForm(current);
    const found = validateContact(current);
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(Object.keys(found)[0] === 'message' ? 'contact-message' : Object.keys(found)[0])?.focus();
      return;
    }
    setStatus({ kind: 'sending' });
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...current, website: honeypot.current?.value ?? '', startedAt: startedAt.current }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; fieldErrors?: FieldErrors };
      if (res.ok && data.ok === true) { setStatus({ kind: 'sent', name: current.name.trim(), email: current.email.trim() }); return; }
      if (data.fieldErrors) setErrors(data.fieldErrors);
      setStatus({ kind: 'error', message: data.message || 'Your message could not be sent. Please try again.' });
    } catch {
      setStatus({ kind: 'error', message: 'Your message could not be sent because the connection failed. Please check your connection and try again.' });
    }
  }

  const reset = () => { setForm(EMPTY); setErrors({}); setStatus({ kind: 'idle' }); startedAt.current = Date.now(); };

  if (status.kind === 'sent') {
    return (
      <div className={`${cls.successBox} fx-pop`} role="status">
        <div className={cls.successIcon}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
        </div>
        <h3>Message Sent!</h3>
        <p>Thank you, <strong>{status.name}</strong>.{sentNote && <> {sentNote.before} <strong>{status.email}</strong> {sentNote.after}</>}</p>
        <button type="button" className={cls.resetBtn} onClick={reset}>Send another inquiry</button>
      </div>
    );
  }

  const sending = status.kind === 'sending';
  const reveal = { ['--reveal-transform' as string]: 'translateY(16px)' };
  return (
    <form noValidate onSubmit={submit} aria-busy={sending}>
      <div className={cls.formHeader}>
        <h2>Send a Direct Message</h2>
        {showOnline && <div className={cls.livePill}><span className={cls.pulsingDot} /><span>Online</span></div>}
      </div>
      <div className={cls.col}>
        <div data-reveal="" style={reveal}><Field inputCls={inputCls} label="Name" name="name" placeholder="Enter your name" value={form.name} onChange={change} error={errors.name} required /></div>
        <div data-reveal="" style={reveal}><Field inputCls={inputCls} label="Email" name="email" type="email" placeholder="you@email.com" value={form.email} onChange={change} error={errors.email} required /></div>
        <div data-reveal="" style={reveal}><Field inputCls={inputCls} label="Account ID (optional)" name="accountId" placeholder="Your trading account ID" value={form.accountId} onChange={change} error={errors.accountId} /></div>
        <div data-reveal="" style={reveal}><Field inputCls={inputCls} label="Subject" name="subject" placeholder="General inquiry" value={form.subject} onChange={change} error={errors.subject} /></div>
      </div>
      <div className={cls.textarea} data-reveal="" style={reveal}>
        <label htmlFor="contact-message">Message<span className={cls.req}>*</span></label>
        <textarea
          id="contact-message" name="message" placeholder="How can we help you?" value={form.message} onChange={change}
          className={errors.message ? cls.textareaError : ''} aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? 'contact-message-error' : undefined} aria-required
        />
        {errors.message && <span id="contact-message-error" className={cls.errorText}>{errors.message}</span>}
      </div>
      {/* spam trap: invisible to people, filled in by bots */}
      <div className="fx-hp" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input ref={honeypot} id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>
      {status.kind === 'error' && (
        <div className="fx-form-alert" role="alert">
          <strong>Message not sent.</strong> {status.message}{' '}
          You can also e-mail <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.
        </div>
      )}
      <div className={cls.submitBtn} data-reveal="" style={reveal}>
        <button type="submit" disabled={sending}>
          {sending ? <span>Transmitting...</span> : <span>{status.kind === 'error' ? 'Try again' : 'Send a Message'}</span>}
        </button>
        {/* B6: the security statement is shown only once verified on the deployed HTTPS site and approved */}
        {securityNotice !== null && (
        <div className={cls.securityNotice}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
          <span>{securityNotice}</span>
        </div>
        )}
      </div>
    </form>
  );
}
