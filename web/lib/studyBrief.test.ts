import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import aging from '../public/data/aging.json';
import grid from '../public/data/grid_story.json';
import type { ForecastFile } from './forecast';
import type { PensionFile } from './pension';
import { RESEARCH } from './research';
import { studyBrief } from './studyBrief';

const routes = [...RESEARCH.filter(r => r.status === 'published').map(r => r.slug), 'forecast', 'pyramid'];
const numbers = (s: string) => s.match(/\d+(?:,\d+)?/g);

describe('Сводки исследований и пакетов', () => {
  it.each(routes)('%s имеет одинаковые периоды и цифры в обоих переводах', slug => {
    const ru = studyBrief(slug, 'ru');
    const be = studyBrief(slug, 'be');
    expect(ru.period).toMatch(/^\d{4}(–\d{4})?$/);
    expect(be.period).toBe(ru.period);
    for (const field of ['kind', 'finding', 'limitation'] as const) {
      expect(ru[field].trim()).toBeTruthy();
      expect(be[field].trim()).toBeTruthy();
      expect(be[field]).not.toBe(ru[field]);
      expect(numbers(be[field])).toEqual(numbers(ru[field]));
    }
  });

  it('сверяет показатели из макетов с районами и ячейками опубликованных карт', () => {
    const districts = Object.entries(aging.territories).filter(([id]) => id.startsWith('r-'));
    const declining = districts.filter(([, r]) => r.naturalCagr !== null && r.naturalCagr < 0);
    const crossing = districts.filter(([, r]) => r.yearsTo30 !== null && r.yearsTo30 <= 60);
    expect(numbers(studyBrief('aging', 'ru').finding)).toEqual([
      String(declining.length), String(districts.length), String(crossing.length), '60', '65', '30',
    ]);
    expect(studyBrief('grid', 'ru').finding).toContain(`${grid.half_population_area_km2[2020]} км²`);
  });

  it('сверяет возрастные группы на 10 человек и сохраняет простой язык', () => {
    const data: PensionFile = JSON.parse(readFileSync(join(process.cwd(), 'public/data/pension.json'), 'utf8'));
    const series = data.national.sr.as_is?.['base:official'];
    const perTen = (year: number) => {
      const ratio = series?.[data.years.national.indexOf(year)];
      if (ratio == null) throw new Error(`Нет значения за ${year} год`);
      return String(Math.round(10 * ratio));
    };
    for (const lang of ['ru', 'be'] as const) {
      const { finding, limitation } = studyBrief('pension', lang);
      expect(numbers(finding)).toEqual(['2026', '10', perTen(2026), '2056', perTen(2056)]);
      expect(finding + limitation).not.toMatch(/\b(SR|CG)\b/i);
    }
  });

  it('сверяет все три сценария со стартом от официальной оценки', () => {
    const data: ForecastFile = JSON.parse(readFileSync(join(process.cwd(), 'public/data/forecast.json'), 'utf8'));
    const { base, negative, optimistic } = data.territories.BY;
    const millions = [base, negative, optimistic].map(s => (s.pop.at(-1)! / 1e6).toFixed(2).replace('.', ','));
    expect(numbers(studyBrief('forecast', 'ru').finding)).toEqual([String(data.horizon[1]), ...millions]);
  });
});
