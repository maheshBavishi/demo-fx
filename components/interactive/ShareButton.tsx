'use client';
// Copies the page address (terms "Share Terms", blog "Copy Link"). Shows the confirmation only when the copy
// really succeeded; if the clipboard is unavailable it says so instead of pretending.
import { useState, type ReactNode } from 'react';

export default function ShareButton({ className, label, doneLabel, ariaLabel, title, icon }: { className?: string; label: string; doneLabel: string; ariaLabel?: string; title?: string; icon?: ReactNode }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setState('done');
    } catch {
      setState('failed');
    }
    setTimeout(() => setState('idle'), 2500);
  }
  const text = state === 'done' ? doneLabel : state === 'failed' ? 'Copy failed' : label;
  return (
    <button type="button" className={className} onClick={copy} aria-label={state === 'idle' ? ariaLabel : undefined} title={title}>
      {icon}
      {icon ? <span>{text}</span> : text}
      <span className="fx-sr-only" role="status">{state === 'done' ? 'Link copied to clipboard' : state === 'failed' ? 'Could not copy the link' : ''}</span>
    </button>
  );
}
