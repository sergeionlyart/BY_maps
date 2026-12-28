import { withMessages } from '@/lib/pageMessages';
import type { Metadata } from 'next';
import ChernobylView from '@/components/ChernobylView';
import ResearchShell from '@/components/ResearchShell';
import { authors, altFor } from '@/lib/seo';

export const metadata: Metadata = {
  authors,
  title: 'Чарнобыльскі след — Насельніцтва Беларусі',
  description:
    'Як эвакуацыя і адсяленне змянілі траекторыі паўднёва-ўсходніх раёнаў: афіцыйны рэестр зон (НПА з рэквізітамі) і параўнанне з дэмаграфічна падобнымі кантрольнымі раёнамі.',
  alternates: altFor('/be/research/chernobyl'),
};

function ChernobylPage() {
  return (
    <ResearchShell
      code="INF-07"
      slug="chernobyl"
      title="Чернобыльский след: траектории отселённых районов"
      lead="Катастрофа 1986 года вырезала из карты юго-востока страны целый пласт: только из трёх наиболее пострадавших районов в 1986 году эвакуировано 22 тыс. человек, всего государство навсегда отселило ~138 тыс., ещё ~200 тыс. уехали сами; 479 населённых пунктов прекратили существование. Но районы теряли население и без Чернобыля. Чтобы отделить эффект катастрофы от общего сельского оттока, каждому пострадавшему району подобран «двойник» — демографически схожий район вне зон загрязнения. Разрыв траекторий после 1986 года — мера чернобыльского следа."
    >
      <ChernobylView />
    </ResearchShell>
  );
}

export default withMessages('/research/chernobyl', ChernobylPage);
