// FAQ accordion (home page). SERVER wrapper: reads content/faq.json here and passes only the items this build
// may publish to the interactive client part (FaqAccordionClient.tsx). Release builds leave out every item whose
// question or answer a release-gate rule blocks (and blocked tags), so the withheld text is neither rendered nor
// shipped in the browser JavaScript. Review / original builds pass every item unchanged.
import faq from '@/content/faq.json';
import { releasable } from '@/lib/claims';
import FaqAccordionClient, { type FaqItem } from './FaqAccordionClient';

type Cls = Record<string, string>;

const items: FaqItem[] = (faq as FaqItem[])
  .filter((item) => releasable(item.question) && releasable(item.answer))
  .map((item) => (item.tags ? { ...item, tags: item.tags.filter(releasable) } : item));

export default function FaqAccordion({ cls }: { cls: Cls }) {
  return <FaqAccordionClient cls={cls} items={items} />;
}
