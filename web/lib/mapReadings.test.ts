import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { DataFile } from './types';
import type { ForecastFile } from './forecast';
import { forecastPoints, raionBreakdown, relativeChange, territoryReading } from './metrics';
import { colorFor, legendStops, SEQ } from './scales';

const data: DataFile = JSON.parse(readFileSync('public/data/data.json', 'utf8'));
const forecast: ForecastFile = JSON.parse(readFileSync('public/data/forecast.json', 'utf8'));
const districts = Object.values(data.territories).filter((t) => t.level === 'raion');
const ctx = { data, forecast, scenario: 'base', raionMode: 'noCenter' } as const;
const homiel = data.territories['r-homielski'];

describe('показатели карты и карточки района', () => {
  it('2019: сверяет оба режима для 118 районов до округления', () => {
    expect(districts).toHaveLength(118);
    for (const t of districts) {
      const card = raionBreakdown(data, t, 2019)!;
      const rural = territoryReading(t, ctx, 2019);
      const total = territoryReading(t, { ...ctx, raionMode: 'total' }, 2019);
      const excluded = (t.center ?? []).reduce((a, id) => a + (data.territories[id].area ?? 0), 0);
      expect(rural.density, t.id).toBe(t.popNoCenter!['2019'][0] / (t.area! - excluded));
      expect(rural.density, t.id).toBe(card.densityNoCenter);
      expect(total.density, t.id).toBe(card.densityWhole);
      expect(total.population, t.id).toBe(t.pop['2019'][0]);
    }
  });

  it('Гомельский район: площадь Гомеля исключена, интервал начинается с 35', () => {
    const { density } = territoryReading(homiel, ctx, 2019);
    expect(density).toBeCloseTo(35.74, 2);
    expect(colorFor('density', 'raion', density, true)).toBe(SEQ[7]);
    expect(territoryReading(data.territories['r-minski'], ctx, 2019).density).toBeCloseTo(123.2, 1);
  });

  it('до 2026 включительно берёт фактический ряд, дальше учитывает все центры и сценарий', () => {
    expect(territoryReading(homiel, { ...ctx, forecast: null }, 2026).population).toBe(68075);
    for (const scenario of forecast.scenarios) {
      for (const t of districts) {
        const at2036 = (id: string) => {
          const entry = forecast.territories[id][scenario];
          return entry.pop[entry.years.indexOf(2036)];
        };
        const centers = (t.center ?? []).reduce((sum, id) => sum + at2036(id), 0);
        const rural = territoryReading(t, { ...ctx, scenario }, 2036);
        expect(rural.population, t.id).toBe(Math.max(0, at2036(t.id) - centers));
        expect(territoryReading(t, { ...ctx, scenario, raionMode: 'total' }, 2036).population).toBe(at2036(t.id));
      }
    }
    const result = territoryReading(homiel, ctx, 2036);
    expect(result.population).toBe(61890);
    expect(result.density).toBeCloseTo(61890 / 1974.1);
    expect(relativeChange(result.population, 0)).toBeNull();
    expect(relativeChange(result.population, 70561)).toBeCloseTo(-0.12289);
  });

  it('на графике 2026 остаётся фактом, промежуточные годы совпадают с картой', () => {
    const points = forecastPoints(homiel, ctx);
    expect(points[0].year).toBe(2027);
    expect(points.at(-1)?.year).toBe(2075);
    expect(points[1]).toEqual({ year: 2028, value: 66915 });
    for (const t of districts) {
      for (const p of forecastPoints(t, ctx)) {
        expect(p.value, t.id).toBe(territoryReading(t, ctx, p.year).population);
        expect(p.lo).toBeUndefined();
      }
    }
    const country = forecastPoints(data.territories.BY, ctx)[0];
    expect(country.lo).toBeLessThan(country.value);
    expect(country.hi).toBeGreaterThan(country.value);
  });

  it('отсутствие прогноза центра не превращает весь район в периферию', () => {
    const partial = { ...forecast, territories: { [homiel.id]: forecast.territories[homiel.id] } };
    expect(forecastPoints(homiel, { ...ctx, forecast: partial })).toEqual([]);
    expect(territoryReading(homiel, { ...ctx, forecast: partial }, 2036))
      .toMatchObject({ population: null, density: null });
    expect(territoryReading(homiel, { ...ctx, forecast: partial, raionMode: 'total' }, 2036).population).toBe(539182);
  });

  it('Гродненская область: смена ряда в 2036 меняет интервал при неизменном годе', () => {
    const region = data.territories['BY-HR'];
    const official = territoryReading(region, ctx, 2036).density;
    const adjusted = territoryReading(region, { ...ctx, jumpoff: 'adjusted' }, 2036).density;
    expect(official).toBeCloseTo(35.37, 2);
    expect(adjusted).toBeCloseTo(34.62, 2);
    expect(colorFor('density', 'oblast', official)).not.toBe(colorFor('density', 'oblast', adjusted));
  });
});

it('каждая последовательная шкала заканчивается открытым интервалом того же цвета', () => {
  for (const [metric, level, rural, limit, label] of [
    ['density', 'raion', true, 35, '≥ 35'],
    ['density', 'raion', false, 60, '≥ 60'],
    ['density', 'oblast', false, 80, '≥ 80'],
    ['pop', 'raion', false, 250000, '≥ 250 тыс.'],
    ['pop', 'oblast', false, 1700000, '≥ 1,7 млн'],
  ] as const) {
    const last = legendStops(metric, level, rural).at(-1)!;
    expect(last.label).toBe(label);
    expect(colorFor(metric, level, limit - 0.001, rural)).not.toBe(last.color);
    expect(colorFor(metric, level, limit, rural)).toBe(last.color);
    expect(colorFor(metric, level, limit * 10, rural)).toBe(last.color);
  }
});
