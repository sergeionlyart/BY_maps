import type { Metadata } from 'next';
import ShocksView from '@/components/ShocksView';
import ResearchShell from '@/components/ResearchShell';
import { releaseFor } from '@/lib/releases';
import { authors, altFor } from '@/lib/seo';

export const metadata: Metadata = {
  authors,
  title: 'Дэмаграфічныя шокі XX стагоддзя — Насельніцтва Беларусі',
  description:
    'Таймлайн шокаў 1897–2026 з правяральнымі вехамі (бежанства 1915, мяжа 1921, рэпрэсіі, Другая сусветная, Халакост, «неперспектыўныя вёскі», распад СССР) і аблічбоўка перапісу-1897 па роднай мове.',
  alternates: altFor('/be/research/shocks'),
};

export default function ShocksPage() {
  const current = releaseFor('shocks');
  return (
    <ResearchShell
      code="INF-09"
      version={`пакет v${current.version}`}
      title="Демографические шоки XX века"
      lead="Сегодняшняя карта Беларуси — след катастроф XX века. Страна дважды теряла миллионы: Вторая мировая унесла 1,3 млн только между переписями 1940 и 1950 годов, и довоенной численности Беларусь достигла лишь в начале 1970-х. А перепись 1897 года показывает мир, который исчез совсем: в десятках белорусских городов евреи составляли 55–76% жителей — это и было «местечко». Холокост 1941–1943 годов уничтожил это население; города позже отстроились, но уже иными. Мы собрали таймлайн шоков с проверяемыми источниками и оцифровали перепись-1897, чтобы показать, что и когда было утрачено."
    >
      <ShocksView />
    </ResearchShell>
  );
}
