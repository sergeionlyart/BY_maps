/** Текст для статического экспорта. Полные ряды остаются на сервере. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Lang } from './content';
import { RESEARCH, type ResearchEntry } from './research';
import type { DataFile } from './types';
import type { ForecastFile } from './forecast';

const dataDir = join(process.cwd(), 'public', 'data');
const data: DataFile = JSON.parse(readFileSync(join(dataDir, 'data.json'), 'utf8'));
const forecast: ForecastFile = JSON.parse(readFileSync(join(dataDir, 'forecast.json'), 'utf8'));

const migration = JSON.parse(readFileSync(join(dataDir, 'migration.json'), 'utf8')) as {
  ladder: { years: number[]; tiers: { rural: number[] } };
  external: { euStock: Record<string, number>; interval: { low: number; high: number }; timeline: { years: number[] } };
};

function migrationIntro(lang: Lang, minskGrowth: string) {
  const { ladder, external } = migration;
  const rural = ladder.tiers.rural;
  const millions = (n: number) => (n / 1e6).toFixed(1).replace('.', ',');
  const thousands = (n: number) => Math.round(n / 1000);
  const years = external.timeline.years;
  const interval = `${thousands(external.interval.low)}–${thousands(external.interval.high)}`;
  const start = thousands(external.euStock[2019]);
  const end = thousands(external.euStock[2024]);
  const villages = millions(rural[0]);
  const latest = millions(rural.at(-1)!);
  return lang === 'be'
    ? `З ${ladder.years[0]} па ${ladder.years.at(-1)} год сельскае насельніцтва Беларусі скарацілася з ${villages} да ${latest} млн чалавек. ${minskGrowth} У 2019–2024 гадах колькасць дзейных дазволаў на жыхарства ў ЕС у грамадзян Беларусі вырасла са ${start} да ${end} тысяч. Белстат не публікаваў даныя пра міграцыю за 2020–2023 гады. Паводле ацэнкі праекта, у ${years[0]}–${years.at(-1)} гадах незарэгістраваны адток склаў ${interval} тыс. чалавек.`
    : `С ${ladder.years[0]} по ${ladder.years.at(-1)} год сельское население Беларуси сократилось с ${villages} до ${latest} млн человек. ${minskGrowth} В 2019–2024 годах число действующих видов на жительство в ЕС у граждан Беларуси выросло со ${start} до ${end} тысяч. Белстат не публиковал данные о миграции за 2020–2023 годы. По оценке проекта, незарегистрированный отток за ${years[0]}–${years.at(-1)} годы составил ${interval} тыс. человек.`;
}

export function publicationFacts(
  lang: Lang,
  registry: Pick<ResearchEntry, 'status'>[] = RESEARCH,
  range = data.yearRange,
) {
  const be = lang === 'be';
  const rules = new Intl.PluralRules(lang);
  function quantity(value: number, one: string, few: string, many: string) {
    const form = rules.select(value);
    return `${value} ${form === 'one' ? one : form === 'few' ? few : many}`;
  }
  const [start, end] = range;
  const period = `${start}–${end}`;
  const duration = be
    ? quantity(end - start, 'год', 'гады', 'гадоў')
    : quantity(end - start, 'год', 'года', 'лет');
  const count = registry.filter(r => r.status === 'published').length;
  const studies = be
    ? quantity(count, 'даследаванне', 'даследаванні', 'даследаванняў')
    : quantity(count, 'исследование', 'исследования', 'исследований');
  const censuses = `${data.censusYears[0]}–${data.censusYears.at(-1)}`;
  const until = forecast.horizon[1];

  // Сопоставляем конкретные переписи, отдельно от текущей оценки и прогноза.
  const minsk = data.territories['c-minsk'].pop;
  const points = data.censusYears.filter(y => y >= 1959 && y <= 2019).map(year => {
    const entry = minsk[year];
    if (entry?.[1] !== 'c') throw new Error(`Нет данных переписи Минска за ${year}`);
    return entry[0];
  });
  if (points.length < 2 || !data.censusYears.includes(1959) || !data.censusYears.includes(2019)) {
    throw new Error('Для сравнения Минска нужны обе переписи 1959 и 2019 годов');
  }
  const first = points[0];
  const last = points.at(-1)!;
  const factor = (last / first).toFixed(2).replace('.', ',');
  const from = first.toLocaleString('ru-RU');
  const to = last.toLocaleString('ru-RU');
  const minskGrowth = be
    ? `Паводле даных перапісаў, з 1959 па 2019 год насельніцтва Мінска вырасла ў ${factor} раза — з ${from} да ${to} чалавека.`
    : `По данным переписей, с 1959 по 2019 год население Минска выросло в ${factor} раза — с ${from} до ${to} человека.`;
  const summary = be
    ? `Карта насельніцтва Беларусі за ${duration} (${period}), ${studies} і прагноз да ${until} года.`
    : `Карта населения Беларуси за ${duration} (${period}), ${studies} и прогноз до ${until} года.`;

  return {
    period, duration, studies, summary, censuses, end, until, minskGrowth,
    migrationLead: migrationIntro(lang, minskGrowth),
    title: `${be ? 'Насельніцтва Беларусі' : 'Население Беларуси'}, ${period}`,
    landing: {
      kicker: be ? `Адкрытае даследаванне · ${start}–${until}` : `Открытое исследование · ${start}–${until}`,
      headline: be
        ? `Насельніцтва Беларусі за ${duration} — на правяральных даных`
        : `Население Беларуси за ${duration} — на проверяемых данных`,
      lead: be
        ? `Перапісы ${censuses} гадоў, ацэнкі да ${end} года і прагноз да ${until} года. На сайце — ${studies}. Да кожнага можна спампаваць даныя і код, каб праверыць разлікі.`
        : `Переписи ${censuses} годов, оценки до ${end} года и прогноз до ${until} года. На сайте — ${studies}. К каждому можно скачать данные и код, чтобы проверить расчёты.`,
      minskLabel: `${be ? 'Мінск' : 'Минск'} ×${factor}`,
      minskGrowth, points,
    },
  };
}

export type LandingFacts = ReturnType<typeof publicationFacts>['landing'];
