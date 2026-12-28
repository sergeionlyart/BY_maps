import ArtifactPage from './ArtifactPage';
import { translateFor } from '@/lib/pageMessages';

export default function ZipfArtifactBody({ lang = 'ru' }: { lang?: 'ru' | 'be' }) {
  const t = translateFor(lang);
  return (
    <ArtifactPage
      slug="zipf"
      code="INF-01"
      title={t('Пакет: Иерархия городов и закон Ципфа')}
      lead={
        <>
          {t('Проверяемый пакет исследования ')}
          {t('«Иерархия городов и закон Ципфа, 1897–2026»')}
          {t('. Один источник (222 города, переписи 1897–2019 + оценки), весь расчёт — стандартная библиотека Python, воспроизведение ~10 секунд.')}
        </>
      }
      current={{
        date: '2026-07-11',
        note: t('Первый релиз: 12 срезов 1897–2026, наклоны Габэ–Ибрагимова по топ-20/30/50, примация, 26 контрольных метрик.'),
      }}
      verification={{
        output: `# == 1/3 Расчёт от sources/raw до data/final ==
# == 2/3 Инварианты данных ==
# == 3/3 Сверка с заявленными результатами ==
# Все 26 контрольных метрик воспроизведены в допусках.`,
      }}
      contents={`├── README.md                    вопрос, вывод, как воспроизвести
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
└── checks/                      инварианты, ожидаемые результаты, контрольные суммы`}
    >
      <p className="hint">
        {t('CI для pull request и master пересобирает пакет и сверяет его с опубликованным байт-в-байт. Затем CI выполняет run.sh.')}
      </p>
    </ArtifactPage>
  );
}
