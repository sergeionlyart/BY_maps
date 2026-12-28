'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useLang, useT } from '@/lib/i18n';
import { territoryName } from '@/lib/territoryName';
import { districts } from '@/lib/districts';
import { localizedHref } from '@/lib/navigation';
import type { DataFile, Territory, RaionMode } from '@/lib/types';
import type { ForecastFile, ScenarioId, JumpoffId } from '@/lib/forecast';
import { forecastAt, hasAdjusted, FORECAST_START, SCENARIO_LABEL, SCENARIO_STYLE } from '@/lib/forecast';
import { seriesPoints, valueAt, formatNumber, formatCompact, formatPct, DTYPE_LABEL } from '@/lib/series';
import { raionBreakdown, excludesCenters, forecastPoints, relativeChange, territoryReading } from '@/lib/metrics';
import { CAT } from '@/lib/scales';
import LineChart, { ChartSeries } from './LineChart';

interface Props {
  data: DataFile;
  forecast?: ForecastFile | null;
  scenario?: ScenarioId;
  jumpoff?: JumpoffId;
  id: string | null;
  year: number;
  baseYear: number;
  raionMode: RaionMode;
  compare: string[];
  onCompareAdd: (id: string) => void;
  onSelect: (id: string) => void;
}

const LEVEL_LABEL: Record<string, string> = {
  country: 'страна', oblast: 'область / город респ. подчинения',
  raion: 'район', city: 'город / гп',
};

/** Районы классов 1-2 исследования INF-07 (для кросс-ссылки с карточки). */
let cherIdsPromise: Promise<Set<string>> | null = null;
function loadCherIds(): Promise<Set<string>> {
  cherIdsPromise ??= fetch('/data/chernobyl.json')
    .then((r) => r.json())
    .then((c) => new Set<string>(c.pairs.map((p: { id: string }) => p.id)))
    .catch(() => new Set<string>());
  return cherIdsPromise;
}

const FLAG_LABEL: Record<string, string> = {
  west1921: 'Польша, 1921–1939',
  oblCenter: 'областной центр',
  raionCenter: 'районный центр',
  top7: 'топ-7 городов',
  oblCity: 'город областного подчинения',
  capital: 'столица',
};

export default function TerritoryCard({ data, forecast, scenario = 'base', jumpoff = 'official', id, year, baseYear, raionMode, compare, onCompareAdd, onSelect }: Props) {
  const tl = useT();
  const lang = useLang();
  const t: Territory | undefined = id ? data.territories[id] : data.territories['BY'];
  const [chernobylIds, setChernobylIds] = useState<Set<string> | null>(null);
  const isRaion = t?.level === 'raion';
  useEffect(() => {
    if (!isRaion || chernobylIds) return;
    let alive = true;
    loadCherIds().then((ids) => { if (alive) setChernobylIds(ids); });
    return () => { alive = false; };
  }, [isRaion, chernobylIds]);
  if (!t) return <p className="hint">{tl('Выберите территорию на карте.')}</p>;

  const profile = districts.find(d => 'r-' + d.slug === t.id);
  const context = { data, forecast, scenario, jumpoff, raionMode };
  const without = excludesCenters(t, raionMode);
  // исторические плитки не выходят за границу факта (прогноз - отдельной плиткой)
  const histYear = Math.min(year, FORECAST_START);
  const { historical: now, series, density } = territoryReading(t, context, histYear);
  const base = valueAt(series, baseYear);
  const change = relativeChange(now?.value ?? null, base?.value ?? null);
  const projection = year > FORECAST_START && forecast ? territoryReading(t, context, year) : null;
  const projectedChange = relativeChange(projection?.population ?? null, base?.value ?? null);
  const abs = now && base ? now.value - base.value : null;

  const breakdown = t.level === 'raion' ? raionBreakdown(data, t, histYear) : null;

  const centerCities = (t.center ?? []).map((cid) => data.territories[cid]).filter(Boolean);
  const centerNames = centerCities.map((c) => territoryName(c, lang)).join(', ');
  const researchHref = (slug: string) => localizedHref(`/research/${slug}?sel=${encodeURIComponent(t.id)}`, lang);

  const chart: ChartSeries[] = [];
  chart.push({
    name: t.level === 'raion' ? tl('Весь район') : tl('Население'),
    color: CAT[0],
    points: seriesPoints(t.pop).map((p) => ({ year: p.year, value: p.value, major: p.dtype === 'c' })),
  });
  if (t.level === 'raion' && breakdown && breakdown.centers.length) {
    const centerSeries = centerCities.filter((c) => Object.keys(c.pop).length > 1);
    if (centerSeries.length) {
      // суммарная серия центров: по годам, где есть данные у всех
      const years = Object.keys(centerSeries[0].pop)
        .filter((y) => centerSeries.every((c) => y in c.pop));
      chart.push({
        name: breakdown.centers.length > 1 ? tl('Городские центры') : `${centerNames} (${tl('центр')})`,
        color: CAT[1],
        points: years
          .map((y) => ({
            year: +y,
            value: centerSeries.reduce((s, c) => s + c.pop[y][0], 0),
            major: centerSeries[0].pop[y][1] === 'c',
          }))
          .sort((a, b) => a.year - b.year),
      });
    }
  }
  if (t.level === 'raion' && t.popNoCenter && Object.keys(t.popNoCenter).length) {
    chart.push({
      name: tl('Без городских центров'),
      color: CAT[2],
      points: seriesPoints(t.popNoCenter).map((p) => ({ year: p.year, value: p.value, major: p.dtype === 'c' })),
    });
  }
  if ((t.level === 'oblast' || t.level === 'country') && t.urban && Object.keys(t.urban).length > 1 && t.id !== 'BY-HM') {
    chart.push({
      name: tl('Городское население'),
      color: 'var(--viz-urban)',
      points: seriesPoints(t.urban).map((p) => ({ year: p.year, value: p.value, major: p.dtype === 'c' })),
    });
  }

  // прогноз (веер q10-q90) для страны, областей и Минска
  const useAdj = jumpoff === 'adjusted' && hasAdjusted(forecast ?? null, t.id);
  const projectedPoints = forecastPoints(t, context);
  if (projectedPoints.length) {
    chart.push({
      name: `${tl('Прогноз')}${without ? tl(', без центра') : ''} (${tl(SCENARIO_LABEL[scenario])})`,
      color: SCENARIO_STYLE[scenario].color,
      dash: SCENARIO_STYLE[scenario].dash,
      points: projectedPoints,
    });
  }

  return (
    <div>
      <h2 className="terr-title">{territoryName(t, lang)}</h2>
      <div className="terr-sub">
        {tl(LEVEL_LABEL[t.level])}{lang === 'ru' && t.be !== t.ru ? ` · ${tl('бел.')} ${t.be}` : ''}
        {t.area ? ` · ${t.area.toLocaleString('ru-RU')} км²` : ''}
      </div>

      <div>
        {t.flags.map((f) => FLAG_LABEL[f] && <span className="badge" key={f}>{tl(FLAG_LABEL[f])}</span>)}
      </div>

      {forecast && projection && (
        <div className="stat-row" style={{ marginTop: 8 }}>
          <div className="stat-tile forecast-tile">
            <div className="st-label">
              {tl('Прогноз на')} {year}{without ? tl(', без центра') : ''} · «{tl(SCENARIO_LABEL[scenario])}»
            </div>
            <div className="st-value">
              {projection.population == null ? tl('прогноза нет') : formatNumber(projection.population)}
            </div>
            {projectedChange != null && (
              <div className={`st-delta ${projectedChange >= 0 ? 'up' : 'down'}`}>
                {projectedChange > 0 ? '+' : ''}{formatPct(projectedChange)} {tl('к')} {baseYear}
              </div>
            )}
            {projection.density != null && (
              <div className="st-delta">
                {projection.density.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} {tl('чел./км²')}
              </div>
            )}
            <div className="st-delta">
              {!without && projection.population != null && ([
                ['q10', 'q90', '80% интервал:'], ['q05', 'q95', '90%:'],
              ] as const).map(([lo, hi, label]) => {
                const lower = forecastAt(forecast, t.id, scenario, year, lo, jumpoff);
                const upper = forecastAt(forecast, t.id, scenario, year, hi, jumpoff);
                return lower != null && upper != null
                  ? <span key={lo}>{tl(label)} {formatCompact(lower)} – {formatCompact(upper)} · </span>
                  : null;
              })}
              {tl('прогноз')} {forecast.version}{jumpoff === 'adjusted' ? ` · ${tl(useAdj ? 'ряд скорр.' : 'ряд офиц.')}` : ''}
            </div>
          </div>
        </div>
      )}

      {forecast?.probabilistic && t.id === 'BY' && scenario === 'base' && (
        <div className="prob-panel">
          <div className="prob-head">
            {tl('Вероятностный слой ·')} {forecast.probabilistic.stats.n} {tl('симуляций траекторий СКР/ОПЖ, калибр. по 80% PI WPP-2024')}
          </div>
          <div className="prob-rows">
            <span>{tl('Убыль населения к 2050 —')}{' '}
              <b>{formatPct(forecast.probabilistic.stats.pDecline2051, 0)}</b></span>
            <span>{tl('Ниже 7 млн к 2050 —')}{' '}
              <b>{formatPct(forecast.probabilistic.stats.pBelow7M_2051, 0)}</b></span>
            <span>{tl('Ниже 6 млн к 2075 —')}{' '}
              <b>{formatPct(forecast.probabilistic.stats.pBelow6M_2075, 0)}</b></span>
          </div>
          <div className="prob-note">
            {tl('Доли из')} {forecast.probabilistic.stats.n} {tl('реализаций при фиксированной миграции (внутримодельные частоты, не безусловные вероятности); ширина 80%-полосы страны калибрована по WPP. Веер — эмпирические квантили того же CCMPP, а не перенос интервала WPP.')}
          </div>
        </div>
      )}

      <div className="stat-row" style={{ marginTop: 8 }}>
        <div className="stat-tile">
          <div className="st-label">{tl('Население,')} {histYear}{without ? tl(', без центра') : ''}</div>
          <div className="st-value">{now ? formatNumber(now.value) : '—'}</div>
          {change != null && abs != null && (
            <div className={`st-delta ${change >= 0 ? 'up' : 'down'}`}>
              {change >= 0 ? '+' : ''}{formatPct(change)} ({abs >= 0 ? '+' : '−'}{formatCompact(Math.abs(abs))}) {tl('к')} {baseYear}
            </div>
          )}
        </div>
        {breakdown && breakdown.centersPop != null && breakdown.centersShare != null && (
          <div className="stat-tile">
            <div className="st-label">
              {tl(breakdown.centers.length > 1 ? 'В центрах' : 'В центре')} ({centerNames})
              {projection && ` · ${histYear}`}
            </div>
            <div className="st-value">{formatNumber(breakdown.centersPop)}</div>
            <div className="st-delta">{formatPct(breakdown.centersShare)} {tl('населения района')}</div>
          </div>
        )}
        {t.level !== 'raion' && t.level !== 'city' && density != null && (
          <div className="stat-tile">
            <div className="st-label">{tl('Плотность')}{projection && ` · ${histYear}`}</div>
            <div className="st-value">{density.toLocaleString('ru-RU', { maximumFractionDigits: 1 })}</div>
            <div className="st-delta">{tl('чел./км²')}</div>
          </div>
        )}
        {t.level === 'city' && density != null && (
          <div className="stat-tile">
            <div className="st-label">{tl('Плотность города')}{projection && ` · ${histYear}`}</div>
            <div className="st-value">{density.toLocaleString('ru-RU', { maximumFractionDigits: 0 })}</div>
            <div className="st-delta">{tl('чел./км²')} ({t.area} {tl('км²')}, Wikidata)</div>
          </div>
        )}
        {t.urban && valueAt(t.urban, year) && t.id !== 'BY-HM' && now && (
          <div className="stat-tile">
            <div className="st-label">{tl('Городское население')}</div>
            <div className="st-value">{formatPct(valueAt(t.urban, year)!.value / now.value)}</div>
          </div>
        )}
      </div>

      {breakdown && (
        <div className="stat-row">
          <div className="stat-tile">
            <div className="st-label">{tl('Плотность: весь район')}{projection && ` · ${histYear}`}</div>
            <div className="st-value">
              {breakdown.densityWhole != null ? breakdown.densityWhole.toLocaleString('ru-RU', { maximumFractionDigits: 1 }) : '—'}
            </div>
            <div className="st-delta">{tl('чел./км²')}</div>
          </div>
          {breakdown.densityCenters != null && (
            <div className="stat-tile">
              <div className="st-label">{tl('В городских центрах')}{projection && ` · ${histYear}`}</div>
              <div className="st-value">{breakdown.densityCenters.toLocaleString('ru-RU', { maximumFractionDigits: 0 })}</div>
              <div className="st-delta">{tl('чел./км²')} ({tl('площадь —')} Wikidata)</div>
            </div>
          )}
          {breakdown.densityNoCenter != null && (
            <div className="stat-tile">
              <div className="st-label">{tl('Без городских центров')}{projection && ` · ${histYear}`}</div>
              <div className="st-value">{breakdown.densityNoCenter.toLocaleString('ru-RU', { maximumFractionDigits: 1 })}</div>
              <div className="st-delta">{tl('чел./км²')} {tl('— сельская часть и малые НП')}</div>
            </div>
          )}
        </div>
      )}

      <div className="card-actions">
        <button
          className="btn primary"
          disabled={compare.includes(t.id) || compare.length >= 4}
          onClick={() => onCompareAdd(t.id)}
        >
          {compare.includes(t.id) ? tl('В сравнении') : tl('+ В сравнение')}
        </button>
        {t.raion && data.territories[t.raion] && (
          <button className="btn" onClick={() => onSelect(t.raion!)}>
            {tl('район:')} {territoryName(data.territories[t.raion], lang)}
          </button>
        )}
        {centerCities.map((c) => (
          <button className="btn" key={c.id} onClick={() => onSelect(c.id)}>
            {tl('центр:')} {territoryName(c, lang)}
          </button>
        ))}
        {profile && (
          <Link prefetch={false} className="btn" href={localizedHref('/districts/' + profile.slug, lang)}>
            {lang === 'be' ? 'Насельніцтва раёна па гадах' : 'Население района по годам'}
          </Link>
        )}
        {isRaion && (
          <>
            <a className="btn" href={researchHref('aging')}>INF-02: {tl('старение района')}</a>
            <a className="btn" href={researchHref('wages')}>INF-03: {tl('зарплата района')}</a>
            <a className="btn" href={researchHref('access')}>INF-04: {tl('доступность района')}</a>
            <a className="btn" href={researchHref('migration')}>INF-05: {tl('миграция района')}</a>
            <a className="btn" href={researchHref('nightlights')}>INF-08: {tl('ночные огни')}</a>
            {chernobylIds?.has(t.id) && (
              <a className="btn" href={researchHref('chernobyl')}>INF-07: {tl('чернобыльский след')}</a>
            )}
          </>
        )}
      </div>

      <div className="chart-block">
        <div className="chart-title">
          {tl('Динамика населения, 1897–')}{projectedPoints.length
            ? `${projectedPoints.at(-1)!.year} (${tl('с прогнозом')}${projectedPoints[0].lo != null ? tl(', полоса — 80% интервал') : ''})`
            : '2026'}
        </div>
        <LineChart
          series={chart}
          markYear={year}
          yFormat={(v) => formatCompact(v)}
          yTooltip={(v) => formatNumber(v) + ' ' + tl('чел.')}
          domain={[Math.min(...chart.flatMap((s) => s.points.map((p) => p.year))),
                   projectedPoints.at(-1)?.year ?? FORECAST_START]}
        />
      </div>

      <p className="src-note">
        {tl('Точки — переписи; линии между ними — официальные оценки или линейная интерполяция.')} {t.note ? `${tl('Примечание:')} ${t.note}. ` : ''}
        {tl('Типы данных:')} {Object.values(DTYPE_LABEL).map((d) => tl(d)).join(', ')}. {tl('См. «Методика».')}
      </p>
    </div>
  );
}
