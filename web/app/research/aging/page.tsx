import type { Metadata } from 'next';
import AgingView from '@/components/AgingView';
import ResearchShell from '@/components/ResearchShell';
import { releaseFor } from '@/lib/releases';
import { authors, altFor } from '@/lib/seo';

export const metadata: Metadata = {
  alternates: altFor('/research/aging'),
  authors,
  title: 'Старение районов — Население Беларуси',
  description:
    'Возрастная структура 118 районов по переписям 2009/2019: медианный возраст, доля 65+, демографическая нагрузка и контрфактная передвижка «при нулевой миграции».',
};

export default function AgingPage() {
  const current = releaseFor('aging');
  return (
    <ResearchShell
      code="INF-02"
      version={`пакет v${current.version}`}
      title="Старение районов: где депопуляция самоподдерживается"
      lead="Десятилетия оттока молодёжи изменили саму возрастную структуру периферийных районов — настолько, что убыль продолжится, даже если миграция полностью остановится: некому рожать и всё больше поколений входит в старшие возраста. Когортная передвижка без миграции показывает: естественная убыль ждёт 117 из 118 районов, а 28 районов в ближайшие 60 лет пересекут порог, за которым 65-летних и старше — почти треть населения."
    >
      <AgingView />
    </ResearchShell>
  );
}
