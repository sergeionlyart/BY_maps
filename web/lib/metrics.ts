import type { DataFile, RaionMode, Territory } from './types';
import { forecastAt, FORECAST_START, type ForecastFile, type JumpoffId, type ScenarioId } from './forecast';
import { valueAt } from './series';

interface PopulationContext {
  data: DataFile;
  raionMode: RaionMode;
  forecast?: ForecastFile | null;
  scenario: ScenarioId;
  jumpoff?: JumpoffId;
}

export function excludesCenters(t: Territory, mode: RaionMode) {
  return t.level === 'raion' && mode === 'noCenter';
}

// Вычитаем только известные площади. При отсутствии площади центра
// знаменатель остаётся прежним, как в методике карточки района.
function areaWithoutCenters(area: number, knownCenterArea: number) {
  return Math.max(area - knownCenterArea, 1);
}

function populationDensity(population: number | null, area?: number) {
  return population != null && area ? population / area : null;
}

function forecastPopulation(t: Territory, ctx: PopulationContext, year: number): number | null {
  const { forecast, scenario, jumpoff } = ctx;
  if (!forecast) return null;
  const total = forecastAt(forecast, t.id, scenario, year, 'pop', jumpoff);
  if (total == null || !excludesCenters(t, ctx.raionMode)) return total;
  let centers = 0;
  for (const id of t.center ?? []) {
    const value = forecastAt(forecast, id, scenario, year, 'pop', jumpoff);
    if (value == null) return null;
    centers += value;
  }
  return Math.max(total - centers, 0);
}

/** Разность округлённых прогнозов не равна округлённой разности.
 * Для графика берём те же годовые значения, что и для карты. Модельная
 * точка 2026 нужна для расчёта, но на экране этот год относится к факту. */
export function forecastPoints(t: Territory, ctx: PopulationContext) {
  const { forecast, scenario, jumpoff } = ctx;
  const points: { year: number; value: number; lo?: number; hi?: number }[] = [];
  if (!forecast) return points;
  const without = excludesCenters(t, ctx.raionMode);
  for (let year = FORECAST_START + 1; year <= forecast.horizon[1]; year++) {
    const value = forecastPopulation(t, ctx, year);
    if (value == null) break;
    // Интервалы целого района не описывают разность двух прогнозов.
    const lo = without ? null : forecastAt(forecast, t.id, scenario, year, 'q10', jumpoff);
    const hi = without ? null : forecastAt(forecast, t.id, scenario, year, 'q90', jumpoff);
    points.push({ year, value, ...(lo != null && hi != null ? { lo, hi } : {}) });
  }
  return points;
}

/** Одно значение для заливки, подсказки и карточки. Год 2026 ещё относится
 * к фактическому ряду. Отсутствие прогноза центра не равносильно нулю. */
export function territoryReading(t: Territory, ctx: PopulationContext, year: number) {
  const without = excludesCenters(t, ctx.raionMode);
  const series = without ? t.popNoCenter : t.pop;
  const historical = year <= FORECAST_START ? valueAt(series, year) : null;
  const population = year > FORECAST_START
    ? forecastPopulation(t, ctx, year)
    : historical?.value ?? null;
  const area = without && t.area
    ? areaWithoutCenters(t.area, (t.center ?? []).reduce((sum, id) => sum + (ctx.data.territories[id]?.area ?? 0), 0))
    : t.area;
  const density = populationDensity(population, area);
  return { population, density, historical, series };
}

export function relativeChange(value: number | null, base: number | null) {
  return value == null || base == null || base <= 0 ? null : value / base - 1;
}

export interface RaionBreakdown {
  /** Население всего района (полигон: район + города на его территории). */
  whole: number | null;
  /** Городские центры района (райцентр + города областного подчинения). */
  centers: { id: string; ru: string; pop: number | null; area: number | null }[];
  centersPop: number | null;
  /** Население без городских центров. */
  noCenter: number | null;
  areaTotal: number;
  /** Площадь без известных площадей центров (где площади нет - без вычета). */
  areaNoCenter: number;
  densityWhole: number | null;
  densityNoCenter: number | null;
  /** Плотность в центрах - только если площади всех центров известны. */
  densityCenters: number | null;
  /** Доля населения района, живущая в центрах. */
  centersShare: number | null;
}

/** Декомпозиция района: весь район / городские центры / сельская часть.
 *  Смысл: средняя плотность района маскирует рост центра при пустеющей
 *  периферии (пример - Гродненский район и Гродно). */
export function raionBreakdown(data: DataFile, t: Territory, year: number): RaionBreakdown | null {
  if (t.level !== 'raion' || !t.area) return null;

  const centers = (t.center ?? [])
    .map((cid) => data.territories[cid])
    .filter(Boolean)
    .map((c) => ({
      id: c.id,
      ru: c.ru,
      pop: valueAt(c.pop, year)?.value ?? null,
      area: c.area ?? null,
    }));

  const whole = valueAt(t.pop, year)?.value ?? null;
  const noCenter = valueAt(t.popNoCenter, year)?.value ?? null;

  const centersPop = centers.length && centers.every((c) => c.pop != null)
    ? centers.reduce((s, c) => s + (c.pop ?? 0), 0)
    : null;

  const knownCenterArea = centers.reduce((s, c) => s + (c.area ?? 0), 0);
  const areaNoCenter = areaWithoutCenters(t.area, knownCenterArea);
  const centersAreaKnown = centers.length > 0 && centers.every((c) => c.area != null);

  return {
    whole,
    centers,
    centersPop,
    noCenter,
    areaTotal: t.area,
    areaNoCenter,
    densityWhole: populationDensity(whole, t.area),
    densityNoCenter: populationDensity(noCenter, areaNoCenter),
    densityCenters: centersAreaKnown ? populationDensity(centersPop, knownCenterArea) : null,
    centersShare: whole && centersPop != null ? centersPop / whole : null,
  };
}

/** Плотность города (чел./км²), если известна его площадь (Wikidata P2046). */
export function cityDensity(t: Territory, year: number): number | null {
  if (t.level !== 'city' || !t.area) return null;
  const pop = valueAt(t.pop, year)?.value;
  return populationDensity(pop ?? null, t.area);
}
