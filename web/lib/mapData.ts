import type { DataFile, Series } from './types';
import type { ForecastFile } from './forecast';

export interface GeoBundle {
  adm1: GeoJSON.FeatureCollection;
  adm2: GeoJSON.FeatureCollection;
  border1921: GeoJSON.FeatureCollection | null;
}

async function readJson<T>(path: string, options: RequestInit, valid: (value: T) => boolean): Promise<T> {
  const response = await fetch('/data/' + path, options);
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  const value: T = await response.json();
  if (!valid(value)) throw new Error(`${path}: неверная структура данных`);
  return value;
}

function years(values: number[]) {
  return Array.isArray(values) && values.length > 0 &&
    values.every((year, i) => Number.isInteger(year) && (!i || year > values[i - 1]));
}

function series(values: Series) {
  return values && typeof values === 'object' && !Array.isArray(values) &&
    Object.values(values).every(point => Array.isArray(point) && Number.isFinite(point[0]));
}

// Проверяем поля, которые используются при отрисовке карты, шкалы и карточек.
function validData(data: DataFile) {
  const territories = data?.territories;
  return !!territories?.BY && !!territories['BY-HM'] &&
    years(data.yearRange) && data.yearRange.length === 2 && years(data.censusYears) &&
    Array.isArray(data.panel) && data.panel.every(row => Number.isInteger(row?.year)) &&
    data.panel.some(row => row.pop != null && Number.isFinite(row.pop) && row.pop > 0) &&
    Object.entries(territories).every(([id, t]) =>
      t?.id === id && typeof t.ru === 'string' && typeof t.be === 'string' &&
      Array.isArray(t.flags) && (t.center == null || Array.isArray(t.center)) &&
      (t.lon == null || (Number.isFinite(t.lon) && Number.isFinite(t.lat))) &&
      series(t.pop) && (!t.popNoCenter || series(t.popNoCenter)) && (!t.urban || series(t.urban)));
}

function validForecast(file: ForecastFile) {
  const scenarios = ['base', 'optimistic', 'negative'] as const;
  const validEntries = (entries: ForecastFile['territories']) => Object.values(entries).every(entry =>
    scenarios.every(key => {
      const row = entry?.[key];
      return years(row?.years) && Array.isArray(row.pop) &&
        row.pop.length === row.years.length && row.pop.every(Number.isFinite);
    }));
  return !!file?.territories?.BY && years(file.horizon) && file.horizon.length === 2 &&
    Array.isArray(file.scenarios) && file.scenarios.length === scenarios.length &&
    scenarios.every(key => file.scenarios.includes(key) && typeof file.scenarioMeta?.[key]?.name === 'string') &&
    (!file.probabilistic || !!file.probabilistic.stats) &&
    validEntries(file.territories) && (!file.adjusted || validEntries(file.adjusted));
}

function line(points: GeoJSON.Position[]) {
  return Array.isArray(points) && points.length >= 2 &&
    points.every(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]));
}

function polygon(rings: GeoJSON.Position[][]) {
  return Array.isArray(rings) && rings.length > 0 && rings.every(ring => line(ring) && ring.length >= 4);
}

function validGeo(geo: GeoJSON.FeatureCollection, border = false) {
  return geo?.type === 'FeatureCollection' && Array.isArray(geo.features) && geo.features.length > 0 &&
    geo.features.every(feature => {
      if (feature?.type !== 'Feature') return false;
      const shape = feature.geometry;
      if (border) return shape?.type === 'LineString' && line(shape.coordinates);
      if (typeof feature.properties?.id !== 'string') return false;
      if (shape?.type === 'Polygon') return polygon(shape.coordinates);
      return shape?.type === 'MultiPolygon' && Array.isArray(shape.coordinates) &&
        shape.coordinates.length > 0 && shape.coordinates.every(polygon);
    });
}

export async function loadBaseMap(options: RequestInit) {
  const [data, adm1, adm2] = await Promise.all([
    readJson('data.json', options, validData),
    readJson('geo/adm1.geojson', options, validGeo),
    readJson('geo/adm2.geojson', options, validGeo),
  ]);
  if ([adm1, adm2].some(geo => geo.features.some(f => !Object.hasOwn(data.territories, f.properties!.id)))) {
    throw new Error('В геоданных есть неизвестная территория');
  }
  return { data, adm1, adm2 };
}

export function loadForecast(options: RequestInit) {
  return readJson('forecast.json', options, validForecast);
}

export function loadBorder(options: RequestInit) {
  return readJson<GeoJSON.FeatureCollection>('geo/border1921.geojson', options, geo => validGeo(geo, true));
}
