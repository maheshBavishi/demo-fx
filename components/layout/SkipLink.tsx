'use client';
// "Skip to content". With Cache Components, pages visited earlier stay in the document hidden
// (React <Activity>, display:none), each with its own <main id="main">, so a plain #main jump can land on
// a hidden copy. This moves focus to the visible main landmark instead. Without JavaScript the plain
// anchor still works (only one page is in the document then).
import type { MouseEvent } from 'react';

export default function SkipLink() {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    const main = [...document.querySelectorAll<HTMLElement>('main')].find((m) => m.getClientRects().length > 0);
    if (!main) return;
    e.preventDefault();
    if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
    main.focus({ preventScroll: true });
    main.scrollIntoView({ block: 'start' });
  };
  return <a href="#main" className="fx-skip" onClick={onClick}>Skip to content</a>;
}
