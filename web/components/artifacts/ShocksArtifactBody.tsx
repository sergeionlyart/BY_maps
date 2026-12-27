'use client';

import ArtifactDownload from './ArtifactDownload';
import Link from 'next/link';
import { useT, useLang } from '@/lib/i18n';
import { releaseFor } from '@/lib/releases';

const current = releaseFor('shocks');

export default function ShocksArtifactBody() {
  const t = useT();
  const be = useLang() === 'be';
  const p = (path: string) => (be ? '/be' + path : path);
  return (
    <div className="page">
      <div className="page-breadcrumb">
        <Link href={p('/artifacts')}>{t('Артефакты')}</Link> · INF-09
      </div>
      <h1>{t('Пакет: Демографические шоки XX века')}</h1>
      <p className="page-lead">
        {t('Национальный ряд населения 1897–2026 с событийными вехами (каждая с источником), оцифровка переписи-1897 по родному языку по 38 городам и данные «города до/после» Холокоста. Расчёт детерминирован, стандартная библиотека.')}
      </p>

      <h2>{t('Версии')}</h2>
      <div className="card">
        <div className="card-code">v{current.version} · 2026-07-12 · {t('git-тег')} artifact-shocks-v{current.version}</div>
        <p>
          {t('Первый релиз. 9 сорсенных вех (беженство 1915 → распад СССР 1991), перепись-1897 (местечки с 55–90% еврейского населения), обрыв ВМВ 9,05→7,71 млн. Холокост подан как исчезновение местечка (доля-1897 как мера утраченного, не оценка жертв города). 8 контрольных метрик.')}
        </p>
        <div className="card-foot">
          <ArtifactDownload release={current} />
        </div>
      </div>

      <h2>{t('Состав')}</h2>
      <pre><code>{`${current.directory}/
├── README.md · AGENT.md · LIMITATIONS.md · PROVENANCE.md · CHANGELOG.md
├── manifest.json                     машиночитаемое описание (sha256, допуски)
├── sources/registry.csv              sha256 сырья + провенанс
├── data/raw/shocks/                  перепись-1897 (язык/религия), события,
│                                     Холокост (все с источниками)
├── etl/shocks.py                     сборка ряда, долей, событий (stdlib)
├── params/assumptions.yaml           допущения с обоснованиями
├── code/run.sh                       единственная точка входа (~2 секунды)
├── web/public/data/shocks.json       итог лендинга
└── checks/                           инварианты, ожидаемые результаты, chksums`}</code></pre>

      <h2>{t('Быстрая проверка')}</h2>
      <pre><code>{`unzip ${current.file} && cd ${current.directory}
bash code/run.sh          # только стандартная библиотека Python >= 3.10
# Все 8 контрольных метрик воспроизведены в допусках.`}</code></pre>

      <p className="hint">
        {t('Живая версия — ')}<Link href={p('/research/shocks')}>{p('/research/shocks')}</Link>
        {t('; методика — кнопка «О данных и методике» на странице исследования.')}
      </p>
    </div>
  );
}
