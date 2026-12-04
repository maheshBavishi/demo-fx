'use client';
// Native modal <dialog>: focus is kept inside while open, Escape closes it, the page behind is inert.
import { useEffect, useLayoutEffect, useRef } from 'react';
import Link from '@/components/navigation/IntentLink';
import { createPortal } from 'react-dom';

interface Props { open: boolean; title: string; message: string; onClose: () => void }

export default function CtaDialog({ open, title, message, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // autoFocus runs before the dialog is shown; move focus explicitly (else the first link gets it)
      d.querySelector<HTMLButtonElement>('.fx-dialog__close')?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);

  // Next.js keeps visited pages mounted but hidden (Activity): never leave a dialog open on a hidden page
  useLayoutEffect(() => () => { if (ref.current?.open) ref.current.close(); }, []);

  if (typeof document === 'undefined') return null;
  return createPortal(
    <dialog
      ref={ref}
      className="fx-dialog"
      aria-labelledby="fx-dialog-title"
      aria-describedby="fx-dialog-text"
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
    >
      <div className="fx-dialog__card">
        <span className="fx-dialog__badge" aria-hidden="true">Notice</span>
        <h2 id="fx-dialog-title" className="fx-dialog__title">{title}</h2>
        <p id="fx-dialog-text" className="fx-dialog__text">{message}</p>
        <div className="fx-dialog__actions">
          <Link href="/contact" className="fx-dialog__link" onClick={() => ref.current?.close()}>Contact our team</Link>
          <button type="button" className="fx-dialog__close" onClick={() => ref.current?.close()} autoFocus>Close</button>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
