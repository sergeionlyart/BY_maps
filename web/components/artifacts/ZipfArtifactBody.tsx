'use client';

import ArtifactDownload from './ArtifactDownload';
import Link from 'next/link';
import { useT, useLang } from '@/lib/i18n';
import { releaseFor } from '@/lib/releases';

const current = releaseFor('zipf');

export default function ZipfArtifactBody() {
  const t = useT();
  const be = useLang() === 'be';
  const p = (path: string) => (be ? '/be' + path : path);
  return (
    <div className="page">
      <div className="page-breadcrumb">
        <Link href={p('/artifacts')}>{t('Артефакты')}</Link> · INF-01
      </div>
      <h1>{t('Пакет: Иерархия городов и закон Ципфа')}</h1>
      <p className="page-lead">
        {t('Проверяемый пакет исследования ')}
        <Link href={p('/research/zipf')}>{t('«Иерархия городов и закон Ципфа, 1897–2026»')}</Link>
        {t('. Один источник (222 города, переписи 1897–2019 + оценки), весь расчёт — стандартная библиотека Python, воспроизведение ~10 секунд.')}
      </p>

      <h2>{t('Версии')}</h2>
      <div className="card">
        <div className="card-code">v{current.version} · 2026-07-11 · {t('git-тег')} artifact-zipf-v{current.version}</div>
        <p>
          {t('Первый релиз: 12 срезов 1897–2026, наклоны Габэ–Ибрагимова по топ-20/30/50, примация, 26 контрольных метрик.')}
        </p>
        <div className="card-foot">
          <ArtifactDownload release={current} />
        </div>
      </div>

      <h2>{t('Состав')}</h2>
      <pre><code>{`${current.directory}/
├── README.md                    вопрос, вывод, как воспроизвести
├── manifest.json                машиночитаемое описание (файлы, sha256, допуски)
├── AGENT.md                     задачи для LLM-агента и формат отчёта
├── LIMITATIONS.md               7 известных ограничений
├── PROVENANCE.md                цепочка источник → преобразование → результат
├── CITATION.cff · LICENSE.md
├── sources/registry.csv         реестр источников (URL, лицензия, дата, sha256)
├── sources/raw/ps_cities.html   завендоренный сырой источник
├── code/run.sh                  единственная точка входа
├── code/build.py                весь расчёт (стандартная библиотека)
├── code/fetch.py · verify.py · requirements.lock
├── params/assumptions.yaml      6 допущений с обоснованиями
├── data/final/                  ранжировки, наклоны, примация, контрольные метрики
└── checks/                      инварианты, ожидаемые результаты, контрольные суммы`}</code></pre>

      <h2>{t('Быстрая проверка')}</h2>
      <pre><code>{`unzip ${current.file} && cd ${current.directory}
bash code/run.sh
# == 1/3 Расчёт от sources/raw до data/final ==
# == 2/3 Инварианты данных ==
# == 3/3 Сверка с заявленными результатами ==
# Все 26 контрольных метрик воспроизведены в допусках.`}</code></pre>

      <p className="hint">
        {t('CI для pull request и master пересобирает пакет и сверяет его с опубликованным байт-в-байт. Затем CI выполняет run.sh.')}
      </p>
    </div>
  );
}
