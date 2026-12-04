'use client';
// A call-to-action button with the site's button look. What it does comes from lib/cta.ts:
// a verified link, a scroll to a section of the same page, or an honest "not available yet" dialog.
import { useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { resolveCta } from '@/lib/cta';
import { button_Z2k9va as btn } from '@/components/sections/class-maps';
import CtaDialog from './CtaDialog';

interface Props {
  /** CTA id: the slug of the button text, e.g. "open-live-account". */
  cta: string;
  label: string;
  variant?: 'white' | 'dark';
  /** Bare = the original rendered a plain <button> with its own class instead of the shared Button look. */
  bare?: boolean;
  className?: string;
  ariaLabel?: string;
  children?: ReactNode;
  /** Runs before a link / scroll action (not before the dialog). */
  onAction?: () => void;
}

export default function CtaButton({ cta, label, variant, bare, className, ariaLabel, children, onAction }: Props) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogUsed, setDialogUsed] = useState(false);   // the dialog is only created after the first click
  const opener = useRef<HTMLButtonElement>(null);
  const target = resolveCta(cta);

  function activate() {
    if (target.kind !== 'unavailable') onAction?.();   // e.g. close the mobile menu (it would also remove the dialog)
    if (target.kind === 'link') {
      if (target.external) window.open(target.href, '_blank', 'noopener,noreferrer');
      else router.push(target.href);
    } else if (target.kind === 'scroll') {
      const el = document.getElementById(target.targetId);
      if (el) el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    } else { setDialogUsed(true); setDialogOpen(true); }
  }

  const buttonEl = (
    <button
      ref={opener}
      type="button"
      className={bare ? className : undefined}
      aria-label={ariaLabel ?? (bare ? undefined : label)}
      aria-haspopup={target.kind === 'unavailable' ? 'dialog' : undefined}
      data-cta={cta}
      onClick={activate}
    >
      {children ?? label}
    </button>
  );

  return (
    <>
      {bare ? buttonEl : <div className={[btn.button, variant ? btn[variant] : ''].filter(Boolean).join(' ')}>{buttonEl}</div>}
      {target.kind === 'unavailable' && dialogUsed && (
        <CtaDialog
          open={dialogOpen}
          title={target.title}
          message={target.message}
          onClose={() => { setDialogOpen(false); opener.current?.focus(); }}
        />
      )}
    </>
  );
}
