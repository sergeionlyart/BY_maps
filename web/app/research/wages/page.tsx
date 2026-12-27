import type { Metadata } from 'next';
import WagesView from '@/components/WagesView';
import ResearchShell from '@/components/ResearchShell';
import { releaseFor } from '@/lib/releases';
import { authors, altFor } from '@/lib/seo';

export const metadata: Metadata = {
  alternates: altFor('/research/wages'),
  authors,
  title: 'Зарплата × динамика населения — Население Беларуси',
  description:
    'Следует ли население за деньгами: биваритная карта зарплатного дифференциала к Минску и десятилетней динамики 118 районов, регрессионная эластичность и аномалии.',
};

export default function WagesPage() {
  const current = releaseFor('wages');
  return (
    <ResearchShell
      code="INF-03"
      version={`пакет v${current.version}`}
      title="Зарплата × динамика: следует ли население за деньгами"
      lead="Медианный район платит чуть больше половины минской зарплаты — и именно туда, где платят больше, население и стекается: связь зарплатного дифференциала с десятилетней динамикой района положительна и значима во всех спецификациях. Но половину силы связи создают пригороды Минска, а самые интересные истории — в исключениях: Солигорский район в среднем за десятилетие платил больше Минска (калий), а Островецкий взлетел на стройке АЭС."
    >
      <WagesView />
    </ResearchShell>
  );
}
