import { withMessages } from '@/lib/pageMessages';
import type { Metadata } from 'next';
import NightlightsV3View from '@/components/nightlights/NightlightsV3View';
import ResearchShell from '@/components/ResearchShell';
import { authors, altFor } from '@/lib/seo';

export const metadata: Metadata = {
  authors,
  title: 'Беларусь з космасу, 1992–2075 — Насельніцтва Беларусі',
  description:
    'Таймлапс начной свяцільнасці: DMSP 1992–2011 і VIIRS 2012–2024 па 118 раёнах і Мінску, гарманізаваны рад, індэкс разыходжання святла і насельніцтва — і мадэльная ілюстрацыя будучыні 2030–2075 па трох сцэнарыях прагнозу.',
  alternates: altFor('/be/research/nightlights'),
};

function NightlightsPage() {
  return (
    <ResearchShell
      code="INF-08"
      slug="nightlights"
      studyVersion="2.1.1"
      title="Беларусь из космоса, 1992–2075: где гаснет свет"
      lead="Ночная светимость — независимый, но непрямой источник о пространственной активности: она отражает сочетание жилья, дорог, услуг, промышленности, энергопотребления и технологии освещения. Ряд охватывает 33 года: реконструкция VIIRS-like с 1992 года, реальные наблюдения VIIRS 2012–2024 и модельная визуализация до 2075-го (три сценария, два стартовых ряда; каждый модельный кадр помечен маркером «МОДЕЛЬ»). Наиболее интересны не годы, когда свет повторяет статистику, а территории, где показатели расходятся: это сигнал, что данные описывают разные процессы или существующего объяснения недостаточно. Три таких кандидата — Минская агломерация, зона Смолевичи–Жодино и Островец — разобраны в блоке «Что здесь не сходится»; расхождение — точка для дополнительного исследования, а не готовый диагноз."
    >
      <NightlightsV3View />
    </ResearchShell>
  );
}

export default withMessages('/research/nightlights', NightlightsPage);
