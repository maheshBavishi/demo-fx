'use client';
// "How to start" step selector (account types, forex and the five market pages), rebuilt from the original
// component: four step cards; choosing one swaps the terminal-style screen above them.
// Step texts live in content/how-to-start.json; the server wrapper (HowToStart.tsx) passes them in as `steps`,
// with every text a release build must withhold set to null (and withheld badges removed), so withheld texts
// never reach the browser JavaScript. Review / original builds receive every text unchanged.
import { useState, type ReactNode } from 'react';

type Cls = Record<string, string>;
export interface StepView {
  step: number; title: string | null; desc: string | null; headline: string | null; subtext: string | null; badges: string[];
  mockupData: { title: string | null; field1: string | null; field2: string | null; field3: string | null };
}
export type Variant = 'account-type' | 'forex' | 'markets';

const check = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
);

export default function HowToStartClient({ variant, cls, header, steps: list }: { variant: Variant; cls: Cls; header: ReactNode; steps: StepView[] }) {
  const [active, setActive] = useState(0);
  const d = list[active];
  return (
    <section className={cls.cardSection}>
      <div className={cls.topDivider} />
      <div className={cls.glowAmbient} />
      <div className={cls.container}>
        {header}
        <div className={cls.mainBox} data-reveal="" style={{ ['--reveal-transform' as string]: 'translateY(40px)' }}>
          <div className={cls.ambientBackdrop} />
          <div key={d.step} className={`${cls.screenContent} fx-screen-in`} aria-live="polite">
            <div className={cls.screenText}>
              {variant === 'account-type' ? (
                <>
                  <span className={cls.stepCounter}>STEP 0{d.step}</span>
                  {d.headline !== null ? <h3>{d.title}: <span>{d.headline}</span></h3> : d.title !== null && <h3>{d.title}</h3>}
                </>
              ) : (
                d.headline !== null ? <h3>Step 0{d.step}: <span>{d.headline}</span></h3> : <h3>Step 0{d.step}</h3>
              )}
              {d.subtext !== null && <p>{d.subtext}</p>}
              <div className={cls.stepBadges}>
                {d.badges.map((b) => <div key={b} className={cls.badgeItem}>{check}<span>{b}</span></div>)}
              </div>
            </div>
            <div className={cls.screenVisual}>
              <div className={cls.mockupWindow}>
                <div className={cls.windowTop}>
                  <span className={`${cls.dot} ${cls.red}`} />
                  <span className={`${cls.dot} ${cls.yellow}`} />
                  <span className={`${cls.dot} ${cls.green}`} />
                  <span className={cls.windowTitle}>Fxlyf Terminal{d.mockupData.title !== null && <> • {d.mockupData.title}</>}</span>
                </div>
                <div className={cls.mockupCard}>
                  {d.mockupData.field1 !== null && <div className={cls.mockupRow}><span>{d.mockupData.field1}</span><span className={cls.mockupHighlight}>Active</span></div>}
                  {d.mockupData.field2 !== null && <div className={cls.mockupRow}><span>{d.mockupData.field2}</span><span className={cls.mockupHighlight}>Verified</span></div>}
                  {d.mockupData.field3 !== null && <div className={cls.mockupRow}><span>{d.mockupData.field3}</span><span className={cls.mockupHighlight}>Live</span></div>}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className={cls.stepGrid}>
          {list.map((s, i) => (
            <div
              key={s.step}
              className={`${cls.stepItem} ${i === active ? cls.activeStep : ''}`}
              onClick={() => setActive(i)}
              data-reveal=""
              style={{ ['--reveal-transform' as string]: 'translateY(30px)' }}
            >
              <button type="button" className={cls.stepBtn} aria-pressed={i === active}>STEP {s.step}</button>
              {s.title !== null && <h3>{s.title}</h3>}
              {s.desc !== null && <p>{s.desc}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
