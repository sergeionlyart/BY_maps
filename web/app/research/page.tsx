import { publicationFacts } from '@/lib/publicationFacts';
import type { Metadata } from 'next';
import { altFor } from '@/lib/seo';
import ResearchIndex from '@/components/ResearchIndex';

const facts = publicationFacts('ru');
export const metadata: Metadata = {
  alternates: altFor('/research'),
  title: 'Исследования — Население Беларуси',
  description: `${facts.studies} о населении Беларуси. Иерархия городов, старение районов, миграция и другие темы.`,
};

export default function ResearchPage() {
  return <ResearchIndex />;
}
