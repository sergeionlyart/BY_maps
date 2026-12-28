import ArtifactPage from './ArtifactPage';
import { translateFor } from '@/lib/pageMessages';

export default function ChernobylArtifactBody({ lang = 'ru' }: { lang?: 'ru' | 'be' }) {
  const t = translateFor(lang);
  return (
    <ArtifactPage
      slug="chernobyl"
      code="INF-07"
      title={t('Пакет: Чернобыльский след')}
      lead={t('Реестр зон радиоактивного загрязнения по официальным НПА (оба постановления завендорены как PDF), классификация районов, матчинг контролей и сравнение траекторий 1970–2026. Суммы НП по зонам сходятся с итогами актов до единицы.')}
      current={{
        date: '2026-07-11',
        note: t('Первый релиз. Перечни: пост. СМ РБ № 75/2021 (2022 НП) и № 9/2016 (2193 НП); класс 1 (Брагинский, Хойникский, Наровлянский) отстал от контролей на 14–20 п.п. индекса к 2019 г. 10 контрольных метрик.'),
      }}
      verification={{
        runtime: 'только стандартная библиотека Python >= 3.10',
        output: `# == 1/3 Реестр зон, классификация, матчинг контролей ==
# == 2/3 Инварианты ==
# == 3/3 Сверка с заявленными результатами ==
# Все 10 контрольных метрик воспроизведены в допусках.`,
      }}
      contents={`├── README.md · AGENT.md · LIMITATIONS.md · PROVENANCE.md · CHANGELOG.md
├── manifest.json                    машиночитаемое описание (sha256, допуски)
├── sources/registry.csv             реестр первоисточников (НПА, МЧС)
├── data/raw/chernobyl/pravo_75.pdf          пост. № 75/2021, официальный PDF
├── data/raw/chernobyl/pravo_2016_9.pdf      пост. № 9/2016, официальный PDF
├── data/raw/chernobyl/belarus_chernobyl_36.txt   брошюра МЧС (табл. 12)
├── data/raw/chernobyl/districts_zones.json  агрегат: район -> НП по зонам
├── web/public/data/data.json        ряды населения районов (база проекта)
├── etl/chernobyl.py                 классификация, матчинг, выгрузка
├── params/assumptions.yaml          допущения матчинга с обоснованиями
├── code/run.sh                      единственная точка входа (~2 секунды)
├── web/public/data/chernobyl.json · data/curated/chernobyl_zones.csv   итоги
└── checks/                          инварианты, ожидаемые результаты, chksums`}
    />
  );
}
