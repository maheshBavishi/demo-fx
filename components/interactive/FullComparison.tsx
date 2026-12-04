// Account comparison (account types page). SERVER wrapper: reads content/comparison-matrix.json here and
// passes only the rows this build may publish to the interactive Cards / Matrix switch (FullComparisonClient.tsx).
// Release builds leave out every row that a release-gate rule blocks (e.g. A7 leverage, B2 latency, B11), so the
// withheld figures are neither rendered nor shipped in the browser JavaScript. Other modes pass every row.
import type { ReactNode } from 'react';
import allRows from '@/content/comparison-matrix.json';
import { releasable } from '@/lib/claims';
import FullComparisonClient, { type MatrixRow } from './FullComparisonClient';
import { CONTENT_MODE, IS_RELEASE } from '@/lib/content-mode';
import { MOST_POPULAR_PLAN, PENDING_PLAN_TERM, PRODUCT_PLANS, type ProductPlan } from '@/lib/product-plans';

// the matrix star marks the same plan as the "Most Popular" badges (lib/product-plans.ts); the original capture starred Pro
const starred = CONTENT_MODE === 'original' ? 'pro' : MOST_POPULAR_PLAN;

type Cls = Record<string, string>;

const sharedTerms: Readonly<Partial<Record<string, keyof Pick<ProductPlan, 'minimumDeposit' | 'spreadsFrom' | 'commission' | 'execution'>>>> = {
  'Minimum Deposit': 'minimumDeposit',
  'Spreads From': 'spreadsFrom',
  'Commission Per Lot': 'commission',
  'Execution Model': 'execution',
};

const rows: MatrixRow[] = (allRows as MatrixRow[])
  .filter((r) => releasable(`${r.label} ${r.standard} ${r.plus} ${r.pro}`))
  .map(({ label, standard, plus, pro }) => {
    if (IS_RELEASE) return { label, standard: PENDING_PLAN_TERM, plus: PENDING_PLAN_TERM, pro: PENDING_PLAN_TERM };
    const term = sharedTerms[label];
    if (term) return { label, standard: PRODUCT_PLANS.standard[term], plus: PRODUCT_PLANS.plus[term], pro: PRODUCT_PLANS.pro[term] };
    return { label, standard, plus, pro };
  });

export default function FullComparison({ cls, title, cards }: { cls: Cls; title: ReactNode; cards: ReactNode }) {
  return <FullComparisonClient cls={cls} title={title} cards={cards} rows={rows} starred={starred} />;
}
