import ArtifactPage from './ArtifactPage';
import { translateFor } from '@/lib/pageMessages';

export default function AccessArtifactBody({ lang = 'ru' }: { lang?: 'ru' | 'be' }) {
  const t = translateFor(lang);
  return (
    <ArtifactPage
      slug="access"
      code="INF-04"
      title={t('Пакет: Транспортная доступность и «тень Минска»')}
      lead={t('Травел-таймы 118 райцентров до Минска, облцентров и переходов с ЕС по дорожному графу OSM (выгрузка 2026-07-10, md5 в реестре), пояса доступности, немонотонный профиль динамики 2015–2025 и регрессия с зарплатным контролем INF-03. Конвейер стартует с завендоренного графа; Дейкстра и OLS детерминированы.')}
      current={{
        date: '2026-07-11',
        note: t('Первый релиз. «Тень Минска» в сырых медианах: кольцо 1,5–2,5 ч — дно (−14,2%), дальняя периферия — −12,5%; после контроля зарплаты пояса статистически слабы. Граница: 13 легковых переходов (2019) → 4 (надир 2024–2025) → 6 (июль 2026). 17 контрольных метрик.'),
      }}
      verification={{
        runtime: 'только стандартная библиотека Python >= 3.10',
        output: `# == 1/3 Травел-таймы (Дейкстра), пояса, профиль, регрессия ==
# == 2/3 Инварианты ==
# == 3/3 Сверка с заявленными результатами ==
# Все 17 контрольных метрик воспроизведены в допусках.`,
      }}
      contents={`├── README.md · AGENT.md · LIMITATIONS.md · PROVENANCE.md · CHANGELOG.md
├── manifest.json                    машиночитаемое описание (sha256, допуски)
├── sources/registry.csv             OSM: версия PBF, md5, параметры графа
├── sources/registry_border.csv      источники статусов погранпереходов
├── data/raw/osm/graph_edges.csv.gz  дорожный граф: 833 438 рёбер (ODbL)
├── data/raw/border/ · data/curated/border_crossings.csv   переходы с ЕС
├── data/raw/wages/                  зарплатный контроль (сырьё INF-03)
├── etl/access.py                    весь расчёт: Дейкстра, пояса, OLS+HC1
├── etl/osm_graph.py                 документация шага извлечения из PBF
├── params/assumptions.yaml          допущения с обоснованиями
├── code/run.sh                      единственная точка входа (~1–2 мин)
├── web/public/data/access.json · data/curated/travel_times.csv   итоги
└── checks/                          инварианты, ожидаемые результаты, chksums`}
    />
  );
}
