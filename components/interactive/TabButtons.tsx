'use client';
// Platform tabs on the market pages (MetaTrader 5 / WebTrader / Mobile App / cTrader). As in the original,
// the tabs only mark the chosen platform; the checklist beside them is the same for every platform.
import { useState } from 'react';

export default function TabButtons({ className, tabClass, activeClass, labels }: { className: string; tabClass: string; activeClass: string; labels: string[] }) {
  const [active, setActive] = useState(labels[0]);
  return (
    <div className={className} role="group" aria-label="Trading platforms">
      {labels.map((l) => (
        <button key={l} type="button" className={`${tabClass} ${active === l ? activeClass : ''}`} aria-pressed={active === l} onClick={() => setActive(l)}>{l}</button>
      ))}
    </div>
  );
}
