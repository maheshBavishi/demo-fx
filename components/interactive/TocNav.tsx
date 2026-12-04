'use client';
// Terms of Service table of contents: smooth-scrolls to a section and highlights the section being read.
import { useEffect, useState } from 'react';

interface Item { id: string; number: string; title: string }

export default function TocNav({ className, cls, items }: { className: string; cls: Record<string, string>; items: Item[] }) {
  const [active, setActive] = useState(items[0]?.id);
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY + 200;
      for (let i = items.length - 1; i >= 0; i--) {
        const el = document.getElementById(items[i].id);
        if (el && el.offsetTop <= y) { setActive(items[i].id); break; }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [items]);
  const go = (id: string) => {
    const el = document.getElementById(id); if (!el) return;
    el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    setActive(id);
  };
  return (
    <ul className={className}>
      {items.map((it) => (
        <li key={it.id}>
          <button type="button" className={active === it.id ? cls.active : ''} aria-current={active === it.id ? 'location' : undefined} onClick={() => go(it.id)}>
            <span className={cls.num}>{it.number}</span>
            <span>{it.title}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
