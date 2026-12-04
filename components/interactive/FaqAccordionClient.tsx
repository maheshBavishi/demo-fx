'use client';
// FAQ accordion (home page), rebuilt from the original component: one question open at a time (the first is
// open initially), click / Enter / Space toggles, the answer opens and closes with a height animation.
// Questions and answers live in content/faq.json; the server wrapper (FaqAccordion.tsx) reads them and passes
// only the items a build may publish, so withheld items never reach the browser JavaScript.
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

type Cls = Record<string, string>;
export interface FaqItem { id: string; question: string; answer: string; tags?: string[] }
type Item = FaqItem;
const EASE = 'cubic-bezier(.16,1,.3,1)';

function Answer({ item, open, cls }: { item: Item; open: boolean; cls: Cls }) {
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  // the server renders closed answers hidden; after that, showing/hiding is done on the element directly so
  // the closing animation can finish before it disappears
  const [initiallyOpen] = useState(open);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (first.current) { first.current = false; return; }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (open) {
      el.style.display = '';
      if (reduce) return;
      const h = el.scrollHeight;
      el.animate([{ height: '0px' }, { height: h + 'px' }], { duration: 350, easing: EASE });
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, delay: 50, fill: 'backwards' });
    } else {
      if (reduce) { el.style.display = 'none'; return; }
      const a = el.animate([{ height: el.scrollHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 300, easing: EASE });
      a.onfinish = () => { if (el.getAttribute('data-open') !== 'true') el.style.display = 'none'; };
    }
  }, [open]);
  return (
    <div
      ref={ref}
      id={`${item.id}-answer`}
      role="region"
      aria-labelledby={`${item.id}-question`}
      className={cls.answerWrap}
      data-open={open ? 'true' : 'false'}
      style={{ overflow: 'hidden', display: initiallyOpen ? undefined : 'none' }}
    >
      <div className={cls.answerContent}>
        <p>{item.answer}</p>
        {item.tags && item.tags.length > 0 && (
          <div className={cls.tagPills}>{item.tags.map((t) => <span key={t} className={cls.tagPill}>#{t}</span>)}</div>
        )}
      </div>
    </div>
  );
}

export default function FaqAccordionClient({ cls, items }: { cls: Cls; items: Item[] }) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);
  const toggle = (id: string) => setOpenId((cur) => (cur === id ? null : id));
  return (
    <div className={cls.accordionList}>
      {items.map((item, i) => {
        const open = openId === item.id;
        return (
          <div key={item.id} className={`${cls.accordionItem} ${open ? cls.itemOpen : ''}`} data-reveal="" style={{ ['--reveal-transform' as string]: 'translateY(20px)' }}>
            <span className={cls.indicatorBar} />
            <div
              className={cls.questionRow}
              role="button"
              tabIndex={0}
              aria-expanded={open}
              aria-controls={`${item.id}-answer`}
              onClick={() => toggle(item.id)}
              onKeyDown={(e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(item.id); } }}
            >
              <div className={cls.questionLeft}>
                <span className={cls.indexBadge}>{String(i + 1).padStart(2, '0')}</span>
                <h3 className={cls.questionText} id={`${item.id}-question`}>{item.question}</h3>
              </div>
              <div className={cls.iconButton} aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
              </div>
            </div>
            <Answer item={item} open={open} cls={cls} />
          </div>
        );
      })}
    </div>
  );
}
