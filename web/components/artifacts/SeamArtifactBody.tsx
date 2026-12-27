'use client';

import ArtifactDownload from './ArtifactDownload';
import Link from 'next/link';
import { useT, useLang } from '@/lib/i18n';
import { SEAM, SEAM_DESCRIPTION, SEAM_MODEL_NOTE } from '@/lib/seam';
import { releaseFor } from '@/lib/releases';

const current = releaseFor('seam');

export default function SeamArtifactBody() {
  const t = useT();
  const be = useLang() === 'be';
  const p = (path: string) => (be ? '/be' + path : path);
  return (
    <div className="page">
      <div className="page-breadcrumb">
        <Link href={p('/artifacts')}>{t('Артефакты')}</Link> · INF-20
      </div>
      <h1>{t('Пакет: Шов на карте')}</h1>
      <p className="page-lead">
        {be ? SEAM_DESCRIPTION.be : SEAM_DESCRIPTION.ru}
      </p>
      <p>
        {be ? SEAM_MODEL_NOTE.be : SEAM_MODEL_NOTE.ru}{' '}
        {t('Пакет содержит спутниковые данные о застройке, ночных огнях и пашне, официальные данные о населении 213 территорий, код регрессии на Python и все 660 оценок. Гипотезы зафиксированы до расчёта. Адреса и контрольные суммы SHA-256 глобальных растров приведены в реестре источников.')}
      </p>

      <h2>{t('Версии')}</h2>
      <div className="card">
        <div className="card-code">v{current.version} · 2026-10-04 · {t('git-тег')} artifact-seam-v{current.version}</div>
        <p>
          {t('Первый релиз. 16 исходов × 5 участков границы × до 9 спецификаций — 660 оценок; вердикты H1–H5 по правилам пререгистрации (H1–H3 не подтверждены, H4 подтверждена, H5 подтверждена описательно). Полный пересчёт — около 80 секунд без внешних библиотек; 34 контрольные метрики: оценки с допуском ±0,001, медианы H5 — ±0,01.')}
        </p>
        <div className="card-foot">
          <ArtifactDownload release={current} />
        </div>
      </div>

      <h2>{t('Состав')}</h2>
      <pre><code>{`${current.directory}/
├── README.md · AGENT.md · LIMITATIONS.md · PROVENANCE.md · CHANGELOG.md
├── PREREGISTRATION.md · CITATION.cff · LICENSE.md
├── manifest.json                    машиночитаемое описание (sha256, допуски)
├── sources/registry.csv             реестр источников: URL, лицензии, даты обращения
├── sources/registry_files.csv       пофайловые URL и sha256 глобальных растров
├── sources/raw/cells.csv.gz         ${SEAM.tableCells.toLocaleString('ru-RU')} × 1 км² (±${SEAM.tableKm} км)
├── sources/raw/neighbors_adm0.geojson · cities50k.json
├── sources/raw/units/               официальное население единиц (H5) и самопроверки
├── code/build.py                    весь расчёт: RDD, проверки, вердикты (stdlib)
├── code/fetch.py                    загрузка и сверка sha256 растров (по желанию)
├── code/extract/seam_extract.py     тяжёлый шаг растры -> ячейки (справочно)
├── code/run.sh                      единственная точка входа (~80 секунд)
├── params/assumptions.yaml          окна, бублик, исключения — с обоснованиями
├── data/final/seam.json · estimates.csv · seam_results.md
├── data/final/computed_results.json
└── checks/                          инварианты, ожидаемые результаты, chksums`}</code></pre>

      <h2>{t('Быстрая проверка')}</h2>
      <pre><code>{`unzip ${current.file} && cd ${current.directory}
bash code/run.sh          # только стандартная библиотека Python >= 3.10
# == 1/3 Расчёт от sources/raw до data/final ==
# == 2/3 Инварианты данных ==
# == 3/3 Сверка с заявленными результатами ==
# Все 34 контрольных метрик воспроизведены в допусках.`}</code></pre>

      <h2>{t('Честно о находках')}</h2>
      <ul>
        <li>{t('H1 (скачок в росте застройки хотя бы на 3 из 5 границ) — не подтверждена: значимого скачка WSF 1990→2015 нет ни на одной границе.')}</li>
        <li>{t('H2 (соседи, кроме Польши, теряют пашню быстрее) — не подтверждена: так только у России (−5,1 п.п.); литовская (+13,4) и латвийская (+6,9) стороны, наоборот, вернули поля быстрее белорусской.')}</li>
        <li>{t('H3 (при равной застройке Беларусь светится ярче) — не подтверждена ни на одной границе: ночные огни можно сравнивать через линию.')}</li>
        <li>{t('H4 (украинская сторона темнеет после 2019 года) — подтверждена: −0,27 лог. пункта, устойчиво ко всем проверкам; это война, а не экономика.')}</li>
        <li>{t('H5 (население приграничья соседей убывает быстрее, описательно) — подтверждена: медиана −1,9 и −2,1 %/год у Литвы и Латвии против −1,4 и −1,6 у белорусских районов напротив, Польша медленнее (−0,7 против −0,9), Россия практически так же (−1,73 против −1,68); определения населения у стран различаются.')}</li>
        <li>{t('Скачки огней DMSP 1992→2012 на российском и украинском участках при исключении 10 км у линии теряют значимость — эти результаты хрупкие. Проверки, добавленные после фиксации, помечены в estimates.csv (added = 1).')}</li>
      </ul>

      <p className="hint">
        {t('Живая версия — ')}<Link href={p('/research/seam')}>{p('/research/seam')}</Link>
        {t('; методика — кнопка «О данных и методике» на странице исследования.')}
      </p>
    </div>
  );
}
