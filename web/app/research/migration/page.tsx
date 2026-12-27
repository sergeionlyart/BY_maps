import { publicationFacts } from '@/lib/publicationFacts';
import type { Metadata } from 'next';
import MigrationView from '@/components/MigrationView';
import ResearchShell from '@/components/ResearchShell';
import { releaseFor } from '@/lib/releases';
import { authors, altFor } from '@/lib/seo';

export const metadata: Metadata = {
  alternates: altFor('/research/migration'),
  authors,
  title: 'Внутренняя и внешняя миграция — Население Беларуси',
  description:
    'Миграционная лестница село → райцентр → облцентр → Минск за 1959–2026, сальдо районов, межобластные потоки переписи-2019 и внешняя волна 2020+ в интервальных оценках зеркальной статистики.',
};

export default function MigrationPage() {
  const current = releaseFor('migration');
  return (
    <ResearchShell
      code="INF-05"
      version={`пакет v${current.version}`}
      title="Миграция в Беларуси с 1959 года и отъезд за рубеж после 2020 года"
      lead={publicationFacts('ru').migrationLead}
    >
      <MigrationView />
    </ResearchShell>
  );
}
