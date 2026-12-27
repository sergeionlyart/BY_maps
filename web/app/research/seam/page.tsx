import type { Metadata } from 'next';
import SeamView from '@/components/SeamView';
import ResearchShell from '@/components/ResearchShell';
import { SEAM_DESCRIPTION, SEAM_LEAD } from '@/lib/seam';
import { authors, altFor } from '@/lib/seo';

export const metadata: Metadata = {
  alternates: altFor('/research/seam'),
  authors,
  title: 'Шов на карте: Беларусь и соседи по обе стороны границы — Население Беларуси',
  description: SEAM_DESCRIPTION.ru,
};

export default function SeamPage() {
  return (
    <ResearchShell
      code="INF-20"
      slug="seam"
      title="Шов на карте: Беларусь и соседи по обе стороны границы"
      lead={SEAM_LEAD.ru}
    >
      <SeamView />
    </ResearchShell>
  );
}
