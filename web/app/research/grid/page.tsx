import type { Metadata } from 'next';
import GridView from '@/components/GridView';
import ResearchShell from '@/components/ResearchShell';
import { releaseFor } from '@/lib/releases';
import { authors, altFor } from '@/lib/seo';

export const metadata: Metadata = {
  alternates: altFor('/research/grid'),
  authors,
  title: 'Полотно: карта расселения Беларуси по сетке 1 км, 1975–2050 — Население Беларуси',
  description:
    'Страна без административных границ: сетка в один километр, население по клеткам с 1975 по 2050 год из GHS-POP, откалиброванного под официальную статистику. Люди концентрируются быстрее, чем пустеет территория — но перекрёстная проверка с ночными огнями не подтвердила направление изменений, поэтому вывод подаётся как открытый вопрос.',
};

export default function GridPage() {
  const current = releaseFor('grid');
  return (
    <ResearchShell
      code="INF-15"
      version={`пакет v${current.version}`}
      title="Полотно: карта расселения Беларуси по сетке 1 км, 1975–2050"
      lead="Обычно страну показывают районами: 118 пятен, каждое одним цветом. Но люди живут не районами. Здесь Беларусь разбита на квадраты по одному километру — больше двухсот тысяч клеток, для каждой известно, сколько в ней людей, с 1975 по 2020 год и по модели до 2050-го. Границ на карте нет: видно только то, где на самом деле есть люди, а где их почти не осталось."
    >
      <GridView />
    </ResearchShell>
  );
}
