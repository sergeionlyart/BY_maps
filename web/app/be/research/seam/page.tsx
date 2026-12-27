import type { Metadata } from 'next';
import SeamView from '@/components/SeamView';
import ResearchShell from '@/components/ResearchShell';
import { SEAM_DESCRIPTION, SEAM_LEAD } from '@/lib/seam';
import { releaseFor } from '@/lib/releases';
import { authors, altFor } from '@/lib/seo';

export const metadata: Metadata = {
  authors,
  title: 'Шво на карце: Беларусь і суседзі па абодва бакі мяжы — Насельніцтва Беларусі',
  description: SEAM_DESCRIPTION.be,
  alternates: altFor('/be/research/seam'),
};

export default function SeamPageBe() {
  const current = releaseFor('seam');
  return (
    <ResearchShell
      code="INF-20"
      version={`пакет v${current.version}`}
      title="Шов на карте: Беларусь и соседи по обе стороны границы"
      lead={SEAM_LEAD.ru}
    >
      <SeamView />
    </ResearchShell>
  );
}
