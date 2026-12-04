'use client';
// Account comparison (account types page): Cards / Matrix view switch, rebuilt from the original component.
// The cards are the server-rendered markup passed in; the matrix rows (content/comparison-matrix.json) are
// filtered by the server wrapper (FullComparison.tsx) and passed in as `rows`.
import { useState, type ReactNode } from 'react';

type Cls = Record<string, string>;
export interface MatrixRow { label: string; standard: string; plus: string; pro: string }

export default function FullComparisonClient({ cls, title, cards, rows, starred }: { cls: Cls; title: ReactNode; cards: ReactNode; rows: MatrixRow[]; starred: string }) {
  const star = (plan: string) => (plan === starred ? ' ★' : '');
  const [view, setView] = useState<'cards' | 'matrix'>('cards');
  return (
    <div className={cls.container}>
      <div className={cls.titleSection}>
        {title}
        <div className={cls.viewToggle} role="group" aria-label="Comparison view">
          <button type="button" className={view === 'cards' ? cls.activeToggle : ''} onClick={() => setView('cards')} aria-pressed={view === 'cards'}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /></svg>
            <span>Cards</span>
          </button>
          <button type="button" className={view === 'matrix' ? cls.activeToggle : ''} onClick={() => setView('matrix')} aria-pressed={view === 'matrix'}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" /></svg>
            <span>Matrix</span>
          </button>
        </div>
      </div>
      {view === 'cards' ? (
        cards
      ) : (
        <div key="matrix" className={`${cls.tableContainer} fx-view-in`}>
          <table className={cls.matrixTable}>
            <thead>
              <tr><th scope="col">Specification</th><th scope="col">Standard</th><th scope="col">Plus Account{star('plus')}</th><th scope="col" className={cls.proCol}>Pro Account{star('pro')}</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label}><td className={cls.labelCol}>{r.label}</td><td>{r.standard}</td><td>{r.plus}</td><td className={cls.proCol}>{r.pro}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
