'use client';
// Newsletter sign-up: footer (every page) and the blog page. Same look as the original; it now really
// submits to POST /api/newsletter. Success is shown only when the server confirms. Footer: the Privacy
// Policy box must be ticked (explicit consent). Blog: the original relies on the notice under the form
// ("When you sign up ... you accept our Privacy Policy"); that choice is listed for legal review.
// (The original footer form did nothing; the blog form showed "Thank you for subscribing!" without sending.)
import Link from '@/components/navigation/IntentLink';
import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { isEmail } from '@/lib/validation';
import { button_Z2k9va as btn } from '@/components/sections/class-maps';

type Cls = Record<string, string>;
type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'done'; pending: boolean } | { kind: 'error'; message: string };

export default function NewsletterForm({ variant, cls }: { variant: 'footer' | 'blog'; cls: Cls }) {
  const [email, setEmail] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const honeypot = useRef<HTMLInputElement>(null);
  const id = variant === 'footer' ? 'fx-news-footer' : 'fx-news-blog';

  useLayoutEffect(() => () => { setStatus((s) => (s.kind === 'sending' ? s : { kind: 'idle' })); }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (status.kind === 'sending') return;
    // Read the real field values: text typed (or a box ticked) before the page finished loading (hydration)
    // is in the inputs but not yet in React state.
    const fd = new FormData(e.currentTarget as HTMLFormElement);
    const typed = fd.get('email'), ticked = fd.get('consent') === 'on';
    const value = (typeof typed === 'string' ? typed : email).trim();
    if (typeof typed === 'string' && typed !== email) setEmail(typed);
    if (variant === 'footer' && ticked !== agreed) setAgreed(ticked);
    if (!isEmail(value)) { setStatus({ kind: 'error', message: 'Please enter a valid email address.' }); return; }
    if (variant === 'footer' && !ticked) { setStatus({ kind: 'error', message: 'Please tick the box to agree to the Privacy Policy.' }); return; }
    setStatus({ kind: 'sending' });
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: value, consent: variant === 'footer' ? 'checkbox' : 'notice', source: variant, website: honeypot.current?.value ?? '' }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; pendingConfirmation?: boolean; message?: string };
      if (res.ok && data.ok === true) { setStatus({ kind: 'done', pending: !!data.pendingConfirmation }); setEmail(''); setAgreed(false); return; }
      setStatus({ kind: 'error', message: data.message || 'The sign-up did not go through. Please try again.' });
    } catch {
      setStatus({ kind: 'error', message: 'The sign-up did not go through because the connection failed. Please try again.' });
    }
  }

  const sending = status.kind === 'sending';
  const doneText = status.kind === 'done'
    ? (status.pending ? 'Almost done: please confirm your subscription from the e-mail we just sent you.' : 'Thank you for subscribing! Check your inbox soon for market briefings.')
    : '';
  const trap = (
    <span className="fx-hp" aria-hidden="true">
      <label htmlFor={`${id}-website`}>Website</label>
      <input ref={honeypot} id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
    </span>
  );

  if (variant === 'blog') {
    if (status.kind === 'done') {
      return (
        <div className={`${cls.successMessage} fx-pop`} role="status">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#C5ED51" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
          <span>{doneText}</span>
        </div>
      );
    }
    return (
      <>
        <form className={cls.inputGrid} onSubmit={submit} noValidate aria-busy={sending}>
          <div className={cls.inputWrapper}>
            <input
              type="email" name="email" placeholder="Enter your email address" required className={cls.emailInput} aria-label="Email Address"
              value={email} onChange={(e) => { setEmail(e.target.value); if (status.kind === 'error') setStatus({ kind: 'idle' }); }}
              autoComplete="email" aria-invalid={status.kind === 'error' || undefined} aria-describedby={`${id}-status`}
            />
          </div>
          <div className={cls.btnWrapper}>
            <div className={btn.button}><button type="submit" disabled={sending}>{sending ? 'Subscribing…' : 'Subscribe'}</button></div>
          </div>
          {trap}
        </form>
        <p id={`${id}-status`} className="fx-form-status" role={status.kind === 'error' ? 'alert' : 'status'} data-kind={status.kind}>
          {status.kind === 'error' ? status.message : ''}
        </p>
      </>
    );
  }

  return (
    <form className={cls.subscribeForm} onSubmit={submit} noValidate aria-busy={sending}>
      <div className={cls.inputWrap}>
        <input
          type="email" name="email" placeholder="Enter your Email" className={cls.emailInput} required aria-label="Email address for the newsletter"
          value={email} onChange={(e) => { setEmail(e.target.value); if (status.kind !== 'sending') setStatus({ kind: 'idle' }); }}
          autoComplete="email" aria-invalid={status.kind === 'error' || undefined} aria-describedby={`${id}-status`}
        />
        <button type="submit" className={cls.submitBtn} disabled={sending}>{sending ? '…' : 'Submit'}</button>
      </div>
      <label className={cls.checkboxLabel}>
        <input type="checkbox" name="consent" className={cls.checkbox} checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        <span />
        <span className={cls.checkboxText}>I agree to the <Link href="/privacy-policy" style={{ color: '#C5ED51', textDecoration: 'underline' }}>Privacy Policy</Link></span>
      </label>
      {trap}
      <p id={`${id}-status`} className="fx-form-status" role={status.kind === 'error' ? 'alert' : 'status'} data-kind={status.kind}>
        {status.kind === 'error' ? status.message : status.kind === 'done' ? doneText : ''}
      </p>
    </form>
  );
}
