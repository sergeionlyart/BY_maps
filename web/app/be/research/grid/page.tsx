import type { Metadata } from 'next';
import GridView from '@/components/GridView';
import ResearchShell from '@/components/ResearchShell';
import { releaseFor } from '@/lib/releases';
import { authors, altFor } from '@/lib/seo';

export const metadata: Metadata = {
  authors,
  title: 'Палатно: карта расселення Беларусі па сетцы 1 км, 1975–2050 — Насельніцтва Беларусі',
  description:
    'Краіна без адміністрацыйных межаў: сетка ў адзін кіламетр, насельніцтва па клетках з 1975 па 2050 год з GHS-POP, каліброванага пад афіцыйную статыстыку. Людзі канцэнтруюцца хутчэй, чым пустее тэрыторыя — але крыжаваная праверка з начнымі агнямі не пацвердзіла напрамак змен, таму вывад падаецца як адкрытае пытанне.',
  alternates: altFor('/be/research/grid'),
};

export default function GridPageBe() {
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
