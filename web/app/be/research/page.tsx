import { withMessages } from '@/lib/pageMessages';
import { publicationFacts } from '@/lib/publicationFacts';
import type { Metadata } from 'next';
import { altFor } from '@/lib/seo';
import ResearchIndex from '@/components/ResearchIndex';

const facts = publicationFacts('be');
export const metadata: Metadata = {
  title: 'Даследаванні — Насельніцтва Беларусі',
  description: `${facts.studies} пра насельніцтва Беларусі. Іерархія гарадоў, старэнне раёнаў, міграцыя і іншыя тэмы.`,
  alternates: altFor('/be/research'),
};

function ResearchPage() {
  return <ResearchIndex />;
}

export default withMessages('/research', ResearchPage);
