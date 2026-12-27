import { publicationFacts } from '@/lib/publicationFacts';
import type { Metadata } from 'next';
import MigrationView from '@/components/MigrationView';
import ResearchShell from '@/components/ResearchShell';
import { releaseFor } from '@/lib/releases';
import { authors, altFor } from '@/lib/seo';

export const metadata: Metadata = {
  authors,
  title: 'Унутраная і знешняя міграцыя — Насельніцтва Беларусі',
  description:
    'Міграцыйная лесвіца вёска → райцэнтр → аблцэнтр → Мінск за 1959–2026, сальда раёнаў, міжабласныя патокі перапісу-2019 і знешняя хваля 2020+ у інтэрвальных ацэнках люстранай статыстыкі.',
  alternates: altFor('/be/research/migration'),
};

export default function MigrationPage() {
  const current = releaseFor('migration');
  return (
    <ResearchShell
      code="INF-05"
      version={`пакет v${current.version}`}
      title="Миграция в Беларуси с 1959 года и отъезд за рубеж после 2020 года"
      lead={publicationFacts('be').migrationLead}
    >
      <MigrationView />
    </ResearchShell>
  );
}
