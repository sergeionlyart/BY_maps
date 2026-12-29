import Link from 'next/link';
import type { Metadata } from 'next';
import type { Lang } from '@/lib/i18n';
import type { DistrictSlug } from '@/lib/districts';
import { districtFacts, type DistrictFacts } from '@/lib/districtFacts';
import { localizedHref, mapHref } from '@/lib/navigation';
import { absUrl, altFor, ogBase, ogImage } from '@/lib/seo';
import { territoryName } from '@/lib/territoryName';
import { formatNumber as number } from '@/lib/series';
import styles from './DistrictPage.module.css';

const titles = {
  stolinski: { ru: 'Население Столинского района', be: 'Насельніцтва Столінскага раёна' },
  minski: { ru: 'Население Минского района', be: 'Насельніцтва Мінскага раёна' },
  pinski: { ru: 'Население Пинского района', be: 'Насельніцтва Пінскага раёна' },
};

export function districtMetadata(slug: DistrictSlug, lang: Lang): Metadata {
  const { last, region } = districtFacts(slug);
  const title = titles[slug][lang] + ' · 1970–2026';
  const description = lang === 'be'
    ? `На 1 студзеня 2026 года ў раёне жыло ${number(last.value)} чалавек. Перапісы і ацэнкі з 1970 года, параўнанне з вобласцю (${region.be}) і карта.`
    : `На 1 января 2026 года в районе проживало ${number(last.value)} человек. Переписи и оценки с 1970 года, сравнение с областью (${region.ru}) и карта.`;
  const path = localizedHref('/districts/' + slug, lang);
  return {
    title, description, alternates: altFor(path),
    openGraph: { ...ogBase, title, description, url: absUrl(path), images: [ogImage], locale: lang === 'be' ? 'be_BY' : 'ru_RU' },
  };
}

function change(start: number, end: number) {
  return ((end / start - 1) * 100).toLocaleString('ru-RU', {
    signDisplay: 'exceptZero', minimumFractionDigits: 1, maximumFractionDigits: 1,
  }) + ' %';
}

function finding(slug: DistrictSlug, lang: Lang, { district, base, last }: DistrictFacts) {
  const diff = number(Math.abs(last.value - base.value));
  const be = lang === 'be';
  switch (slug) {
    case 'minski':
      return be
        ? `Ад перапісу 2019 года насельніцтва раёна вырасла на ${diff} чалавек, хоць у вобласці жыхароў стала менш. Мінск улічваецца асобна і ў абодва вынікі не ўваходзіць.`
        : `С переписи 2019 года район прибавил ${diff} жителей, хотя население области сократилось. Город Минск учитывается отдельно и в оба итога не входит.`;
    case 'stolinski': {
      const outside = district.popNoCenter;
      if (!outside?.[base.year] || !outside[last.year]) throw new Error('Нет данных по району без Столина');
      const loss = number(outside[base.year][0] - outside[last.year][0]);
      const gain = number(last.value - outside[last.year][0] - (base.value - outside[base.year][0]));
      return be
        ? `Ад перапісу 2019 года ў Століне стала на ${gain} жыхароў больш, а па-за горадам — на ${loss} менш. Рост у цэнтры толькі часткова кампенсаваў страты раёна.`
        : `С переписи 2019 года в Столине стало на ${gain} жителей больше, а за его пределами — на ${loss} меньше. Рост центра лишь частично компенсировал убыль в районе.`;
    }
    case 'pinski': {
      const total = number(district.pop[last.year][0]);
      return be
        ? `Ад перапісу 2019 года раён страціў ${diff} жыхароў. Пінск улічваецца асобна. На карце ў рэжыме «Увесь раён» разам з горадам на пачатак 2026 года — ${total} чалавек.`
        : `С переписи 2019 года район потерял ${diff} жителей. Пинск учитывается отдельно. На карте в режиме «Весь район» вместе с городом на начало 2026 года — ${total} человек.`;
    }
  }
}

function Trend({ rows }: Pick<DistrictFacts, 'rows'>) {
  const top = Math.ceil(Math.max(...rows.map(p => p.value)) / 20000) * 20000;
  const x = (year: number) => 44 + (year - 1970) * 288 / 56;
  const y = (value: number) => 142 - value / top * 120;
  // Подробные значения и типы наблюдений доступны в таблице ниже.
  return (
    <svg viewBox="0 0 352 176" aria-hidden="true">
      {[top, top / 2, 0].map(value => (
        <g key={value}>
          <text x="34" y={y(value) + 4} textAnchor="end">{value / 1000}</text>
          <line x1="44" x2="332" y1={y(value)} y2={y(value)} stroke="var(--baseline)" />
        </g>
      ))}
      {[1970, 1989, 2009, 2026].map(year => (
        <text key={year} x={x(year)} y="163" textAnchor="middle">{year}</text>
      ))}
      <polyline fill="none" stroke="var(--accent)" strokeWidth="2.5"
        points={rows.map(p => x(p.year) + ',' + y(p.value)).join(' ')} />
      {rows.filter(p => p.dtype === 'c' || p.year === 2026).map(p => (
        <circle key={p.year} cx={x(p.year)} cy={y(p.value)} r="3.5"
          fill={p.dtype === 'c' ? 'var(--surface-1)' : 'var(--accent)'} stroke="var(--accent)" strokeWidth="2" />
      ))}
    </svg>
  );
}

export default function DistrictPage({ slug, lang }: { slug: DistrictSlug; lang: Lang }) {
  const facts = districtFacts(slug);
  const { district, region, rows, base, last } = facts;
  const t = (ru: string, be: string) => lang === 'be' ? be : ru;
  const href = (path: string) => localizedHref(path, lang);
  return (
    <main className={'page district-page ' + styles.page}>
      <div className="page-breadcrumb">
        <a href={href('/')}>{t('Главная', 'Галоўная')}</a> / {region[lang]}
      </div>
      <h1>{titles[slug][lang]}</h1>
      <div className={styles.summary}>
        <div>
          <p className={styles.label}>{t('Оценка на 1 января 2026 года', 'Ацэнка на 1 студзеня 2026 года')}</p>
          <strong>{number(last.value)}</strong> {t('человек', 'чалавек')}
          <p>{finding(slug, lang, facts)}</p>
          <Link prefetch={false} className="btn primary" href={mapHref(district.id, lang)}>
            {t('Открыть район на карте', 'Адкрыць раён на карце')} →
          </Link>
        </div>
        <figure>
          <figcaption>{t('Население, тыс. человек', 'Насельніцтва, тыс. чалавек')}</figcaption>
          <Trend rows={rows} />
        </figure>
      </div>
      <h2>{t('Изменение с 2019 по 2026 год', 'Змена з 2019 да 2026 года')}</h2>
      <dl className={styles.comparison}>
        <div><dt>{territoryName(district, lang)}</dt><dd>{change(base.value, last.value)}</dd></div>
        <div><dt>{region[lang]}</dt><dd>{change(base.region, last.region)}</dd></div>
      </dl>
      <h2>{t('Население по годам', 'Насельніцтва па гадах')}</h2>
      <p>{t('Переписи приведены на дату учёта, оценки — на 1 января. В таблице нет промежуточных расчётов и прогнозов.',
        'Перапісы пададзены на дату ўліку, ацэнкі — на 1 студзеня. У табліцы няма прамежкавых разлікаў і прагнозаў.')}</p>
      <table>
        <caption>{t('Число жителей в административных границах', 'Колькасць жыхароў у адміністрацыйных межах')}</caption>
        <thead><tr>
          <th scope="col">Год</th><th scope="col">{t('Тип', 'Тып')}</th>
          <th scope="col">{t('Район', 'Раён')}</th><th scope="col">{t('Область', 'Вобласць')}</th>
        </tr></thead>
        <tbody>
          {rows.slice().reverse().map(row => (
            <tr key={row.year}>
              <th scope="row">{row.year}</th>
              <td>{row.dtype === 'c' ? t('Перепись', 'Перапіс') : t('Оценка', 'Ацэнка')}</td>
              <td>{number(row.value)}</td><td>{number(row.region)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>{t('Источники и данные', 'Крыніцы і даныя')}</h2>
      <p>{t('Переписи населения и оценки Белстата в сводке', 'Перапісы насельніцтва і ацэнкі Белстата ў зводцы')}{' '}
        <a href="https://pop-stat.mashke.org/belarus-division.htm">Pop-stat</a>.{' '}
        <a href={href('/methodology')}>{t('Методология', 'Метадалогія')}</a> ·{' '}
        <a href="/data/data.json" download>{t('Скачать данные', 'Спампаваць даныя')} (JSON)</a>
      </p>
      <div className="card-actions">
        <a className="btn" href={href('/research/aging?sel=' + district.id)}>{t('Старение населения района', 'Старэнне насельніцтва раёна')}</a>
        <a className="btn" href={href('/artifacts/aging')}>{t('Данные исследования о старении', 'Даныя даследавання пра старэнне')}</a>
      </div>
    </main>
  );
}
