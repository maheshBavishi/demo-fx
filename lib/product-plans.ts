// Account plans (Standard / Plus / Pro): the ONE source for the plan values on the account types page
// (plan cards and the comparison cards in components/sections/Block.tsx).
//
// EVERY VALUE HERE IS CAPTURED, NOT APPROVED. They are what the captured site showed (lib/business-facts.ts:
// product.minimumDeposit, product.spreadsCommissions, product.executionModel, product.maxLeverage) and must be
// confirmed or corrected by the business (docs/FXLYF-OWNER-DECISIONS-REQUIRED.md) before launch. Change a value
// here, never in the page markup.
//
// The server-side comparison imports these same values.
//
// Leverage is kept for review/original builds only: it is withheld in release (A7, no approved product table).

export const PENDING_PLAN_TERM = 'Pending confirmation';

export type PlanId = 'standard' | 'plus' | 'pro';

export interface ProductPlan {
  id: PlanId;
  name: string;
  minimumDeposit: string;
  spreadsFrom: string;
  commission: string;
  execution: string;
  bestFor: string;
  /** withheld in release builds (register A7) */
  leverage: { value: string; withhold: 'A7' };
}

export const PRODUCT_PLANS: Readonly<Record<PlanId, ProductPlan>> = {
  standard: {
    id: 'standard',
    name: 'Standard',
    minimumDeposit: '$50',
    spreadsFrom: '1.2 pips',
    commission: 'None',
    execution: 'Market execution',
    bestFor: 'New traders, swing traders, position traders',
    leverage: { value: 'Up to 1:1000', withhold: 'A7' },
  },
  plus: {
    id: 'plus',
    name: 'Plus',
    minimumDeposit: '$250',
    spreadsFrom: '0.6 pips',
    commission: '$3 per lot per side',
    execution: 'STP, no dealing-desk intervention',
    bestFor: 'Active day traders, intermediate strategies',
    leverage: { value: 'Up to 1:500', withhold: 'A7' },
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    minimumDeposit: '$1,000',
    spreadsFrom: '0.0 pips (raw)',
    commission: '$3.50 per lot per side',
    execution: 'ECN, direct market access',
    bestFor: 'Scalpers, algorithmic traders, high-volume professionals',
    leverage: { value: 'Up to 1:200', withhold: 'A7' },
  },
};

/** The plan labelled "Most Popular" everywhere (plan cards and comparison view). */
export const MOST_POPULAR_PLAN: PlanId = 'plus';
