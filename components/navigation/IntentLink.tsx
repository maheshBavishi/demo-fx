'use client';
// next/link that prefetches on intent (pointer over it, keyboard focus or touch) instead of as soon as it
// is visible. Every page here is fully static, so a viewport prefetch pulls the linked page's whole content
// — including its eager hero image — and the header/footer link to almost every page: measured on /forex,
// ~560 KB of other pages' hero images on every visit. Prefetching on intent still starts the download
// ~100-300 ms before the click. Pattern from the Next.js prefetching guide ("Hover-triggered prefetch").
import Link from 'next/link';
import { useState, type ComponentProps } from 'react';

type Props = ComponentProps<typeof Link>;

export default function IntentLink({ prefetch, onMouseEnter, onFocus, onTouchStart, ...rest }: Props) {
  const [active, setActive] = useState(false);
  const wake = () => { if (!active) setActive(true); };
  return (
    <Link
      {...rest}
      prefetch={prefetch === false ? false : active ? (prefetch ?? true) : false}
      onMouseEnter={(e) => { wake(); onMouseEnter?.(e); }}
      onFocus={(e) => { wake(); onFocus?.(e); }}
      onTouchStart={(e) => { wake(); onTouchStart?.(e); }}
    />
  );
}
