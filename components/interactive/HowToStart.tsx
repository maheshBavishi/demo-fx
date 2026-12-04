// Draft onboarding is shown only in review and original builds.
import type { ReactNode } from 'react';
import steps from '@/content/how-to-start.json';
import { IS_RELEASE } from '@/lib/content-mode';
import HowToStartClient, { type StepView, type Variant } from './HowToStartClient';

type Cls = Record<string, string>;

export default function HowToStart({ variant, cls, header }: { variant: Variant; cls: Cls; header: ReactNode }) {
  if (IS_RELEASE) {
    return (
      <section className={cls.cardSection} aria-labelledby="onboarding-title">
        <div className={cls.container}>
          <div className={cls.sectionHeader}>
            <h2 id="onboarding-title">Account onboarding</h2>
            <p>Registration, verification, and funding details are pending confirmation.</p>
          </div>
        </div>
      </section>
    );
  }

  return <HowToStartClient variant={variant} cls={cls} header={header} steps={(steps satisfies Record<Variant, StepView[]>)[variant]} />;
}
