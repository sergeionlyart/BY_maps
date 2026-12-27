'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

// MapLibre загружает стиль и рендерит через requestAnimationFrame, который в
// скрытых вкладках не срабатывает - карта «зависает» до первого показа.
// Фолбэк: пока документ скрыт, планируем кадры таймером (id < 0, чтобы не
// пересекаться с id rAF).
if (typeof window !== 'undefined') {
  const raf = window.requestAnimationFrame.bind(window);
  const caf = window.cancelAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb: FrameRequestCallback) =>
    document.hidden ? -window.setTimeout(() => cb(performance.now()), 33) : raf(cb);
  window.cancelAnimationFrame = (id: number) => {
    if (id < 0) window.clearTimeout(-id);
    else caf(id);
  };
}
import type { DataFile, Metric, MapLevel, RaionMode, Territory } from '@/lib/types';
import type { GeoBundle } from '@/lib/mapData';
import type { ForecastFile, ScenarioId, JumpoffId } from '@/lib/forecast';
import { forecastAt, hasAdjusted, FORECAST_START, SCENARIO_LABEL } from '@/lib/forecast';
import { excludesCenters, relativeChange, territoryReading } from '@/lib/metrics';
import { nearestPoint, formatNumber, formatPct, formatCompact, DTYPE_LABEL } from '@/lib/series';
import { colorFor, legendStops, cityColor, cityRadius } from '@/lib/scales';
import { useDialogFocus } from '@/lib/useDialogFocus';
import { useMedia } from '@/lib/useMedia';
import { useLang, useT } from '@/lib/i18n';
import { territoryName } from '@/lib/territoryName';

interface Props {
  covered: boolean;
  data: DataFile;
  geo: GeoBundle;
  forecast: ForecastFile | null;
  scenario: ScenarioId;
  jumpoff?: JumpoffId;
  year: number;
  metric: Metric;
  level: MapLevel;
  raionMode: RaionMode;
  baseYear: number;
  showBorder1921: boolean;
  /** Круги городов поверх хороплета (размер - население города). */
  showCities: boolean;
  selected: string | null;
  onSelect: (id: string | null) => void;
}

const BOUNDS: [[number, number], [number, number]] = [[23.0, 51.15], [32.9, 56.25]];

/** Отступ fitBounds зависит от ширины вьюпорта (U-09): на телефоне поля
 *  меньше, снизу — запас под чип-легенду. */
function fitPad(w: number) {
  const narrow = w < 640;
  const p = narrow ? 14 : 26;
  return { top: p, right: p, bottom: narrow ? p + 30 : p, left: p };
}

/** Позиция тап-тултипа с зажимом в границы контейнера (U-08). */
function tooltipPos(tt: { x: number; y: number }, el: HTMLElement | null) {
  const w = el?.clientWidth ?? 400;
  const h = el?.clientHeight ?? 400;
  const TW = 220, TH = 96;
  let left = tt.x + 12;
  let top = tt.y + 12;
  if (left + TW > w) left = Math.max(8, tt.x - TW - 12);
  if (top + TH > h) top = Math.max(8, tt.y - TH - 12);
  return { left, top };
}

const METRIC_TITLE: Record<Metric, string> = {
  pop: 'Численность населения',
  density: 'Плотность, чел./км²',
  change: 'Изменение численности',
};

export default function MapView(props: Props) {
  const { data, geo, forecast, scenario, jumpoff = 'official', year, metric, level, raionMode, baseYear, showBorder1921, showCities, selected } = props;
  // с этапа 5 прогноз есть на всех уровнях (районы - CCR, города - доли);
  // фолбэк уровня больше не нужен
  const inForecast = forecast != null && year > FORECAST_START;
  const effLevel: MapLevel = level;
  const divRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [ready, setReady] = useState(false);
  const [dark, setDark] = useState(false);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; id: string } | null>(null);
  const stateRef = useRef(props);
  stateRef.current = props;

  // легенда: на десктопе всегда развёрнута, на мобильном — чип-переключатель (U-07)
  const narrow = useMedia('(max-width: 980px)');
  const [legendOpen, setLegendOpen] = useState(false);
  const legend = useRef<HTMLDivElement>(null);
  const legendButton = useRef<HTMLButtonElement>(null);
  useDialogFocus(legend, narrow && legendOpen && !props.covered, () => setLegendOpen(false), legendButton, { modal: false });
  useEffect(() => {
    if (props.covered || !narrow) setLegendOpen(false);
  }, [props.covered, narrow]);
  // перевод строк: t = territory во вложенных функциях, поэтому берём tr
  const tr = useT();
  const lang = useLang();

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setDark(mq.matches);
    const fn = (e: MediaQueryListEvent) => setDark(e.matches);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, []);

  // исторический максимум населения города за весь период (пик Минска) -
  // якорь относительной красной шкалы маркеров
  const maxCityPop = useMemo(
    () => Math.max(...Object.values(data.territories)
      .filter((t) => t.level === 'city')
      .flatMap((t) => Object.values(t.pop).map(([v]) => v))),
    [data],
  );

  // --- инициализация карты (один раз) ------------------------------------
  useEffect(() => {
    if (!divRef.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: divRef.current,
      style: { version: 8, sources: {}, layers: [] },
      bounds: BOUNDS,
      fitBoundsOptions: { padding: 18 },
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      minZoom: 4.5,
      maxZoom: 10,
    });
    map.touchZoomRotate.disableRotation();
    // На /map страница не прокручивается (режим приложения), поэтому одиночный
    // палец панорамирует карту — cooperativeGestures здесь не нужен (U-03).
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    map.on('load', () => {
      map.addSource('adm2', { type: 'geojson', data: geo.adm2, promoteId: 'id' });
      map.addSource('adm1', { type: 'geojson', data: geo.adm1, promoteId: 'id' });

      const cities: GeoJSON.FeatureCollection = {
        type: 'FeatureCollection',
        features: Object.values(data.territories)
          .filter((t) => t.level === 'city' && t.lon != null)
          .map((t) => ({
            type: 'Feature' as const,
            id: t.id,
            properties: { id: t.id },
            geometry: { type: 'Point' as const, coordinates: [t.lon!, t.lat!] },
          })),
      };
      map.addSource('cities', { type: 'geojson', data: cities, promoteId: 'id' });

      for (const src of ['adm2', 'adm1'] as const) {
        map.addLayer({
          id: `${src}-fill`,
          type: 'fill',
          source: src,
          paint: {
            'fill-color': ['coalesce', ['feature-state', 'color'], 'rgba(0,0,0,0)'],
            'fill-opacity': 0.92,
          },
        });
        map.addLayer({
          id: `${src}-line`,
          type: 'line',
          source: src,
          paint: {
            'line-color': '#a3a29a',
            'line-width': src === 'adm1' ? 1.4 : 0.7,
          },
        });
      }
      // контур страны поверх
      map.addLayer({
        id: 'adm1-outer',
        type: 'line',
        source: 'adm1',
        paint: { 'line-color': '#8a887f', 'line-width': 1.2 },
      });
      map.addLayer({
        id: 'selected-line',
        type: 'line',
        source: 'adm2',
        paint: { 'line-color': '#0b0b0b', 'line-width': 2.2 },
        filter: ['==', ['get', 'id'], ''],
      });
      map.addLayer({
        id: 'selected-line-1',
        type: 'line',
        source: 'adm1',
        paint: { 'line-color': '#0b0b0b', 'line-width': 2.4 },
        filter: ['==', ['get', 'id'], ''],
      });
      map.addLayer({
        id: 'cities-circle',
        type: 'circle',
        source: 'cities',
        paint: {
          'circle-radius': ['coalesce', ['feature-state', 'r'], 0],
          'circle-color': ['coalesce', ['feature-state', 'color'], '#2a78d6'],
          'circle-opacity': 0.85,
          'circle-stroke-color': '#fcfcfb',
          'circle-stroke-width': 1,
        },
        layout: { visibility: 'none' },
      });

      setReady(true);
    });

    // контейнер получает финальный размер позже создания карты (поздняя
    // раскладка/загрузка CSS): подгоняем канвас и один раз вписываем границы
    let fitted = false;
    const ro = new ResizeObserver(() => {
      map.resize();
      const w = divRef.current?.clientWidth ?? 0;
      if (!fitted && w > 240) {
        fitted = true;
        map.fitBounds(BOUNDS, { padding: fitPad(w), duration: 0 });
      }
    });
    ro.observe(divRef.current);

    // в скрытой вкладке WebGL-кадр может не дорисоваться - поддерживаем
    // перерисовку, пока документ скрыт
    const keepalive = window.setInterval(() => {
      if (document.hidden) map.triggerRepaint();
    }, 300);

    const hitLayers = () => {
      const s = stateRef.current;
      const lv = s.level;
      if (lv === 'city') return ['cities-circle'];
      const base = lv === 'raion' ? ['adm2-fill'] : ['adm1-fill'];
      // при наложении городов круги в приоритете (queryRenderedFeatures
      // возвращает фичи сверху вниз)
      return s.showCities ? ['cities-circle', ...base] : base;
    };

    map.on('mousemove', (e) => {
      const feats = map.queryRenderedFeatures(e.point, { layers: hitLayers().filter((l) => map.getLayer(l)) });
      map.getCanvas().style.cursor = feats.length ? 'pointer' : '';
      if (!feats.length) { setTooltip(null); return; }
      const id = feats[0].properties?.id as string;
      setTooltip({ x: e.point.x, y: e.point.y, id });
    });
    map.on('mouseout', () => setTooltip(null));
    // Тап показывает мини-тултип (название + значение + тип данных) и выбирает
    // объект — на тач-экране это единственный способ увидеть пометки
    // достоверности (U-08). Пустой тап снимает выбор и тултип.
    map.on('click', (e) => {
      const feats = map.queryRenderedFeatures(e.point, { layers: hitLayers().filter((l) => map.getLayer(l)) });
      if (feats.length) {
        const id = feats[0].properties?.id as string;
        setTooltip({ x: e.point.x, y: e.point.y, id });
        stateRef.current.onSelect(id);
      } else {
        setTooltip(null);
        stateRef.current.onSelect(null);
      }
    });

    mapRef.current = map;
    if (process.env.NODE_ENV === 'development') {
      (window as unknown as Record<string, unknown>).__map = map;
    }
    return () => { window.clearInterval(keepalive); ro.disconnect(); map.remove(); mapRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Карта и граница могут загрузиться в любом порядке. После первого
  // подключения оставляем источник на карте и меняем только видимость.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    if (map.getLayer('border1921-line')) {
      map.setLayoutProperty('border1921-line', 'visibility', showBorder1921 ? 'visible' : 'none');
    } else if (showBorder1921 && geo.border1921) {
      map.addSource('border1921', { type: 'geojson', data: geo.border1921 });
      map.addLayer({
        id: 'border1921-line',
        type: 'line',
        source: 'border1921',
        paint: {
          'line-color': '#7a4a20',
          'line-width': 2,
          'line-dasharray': [3, 2],
        },
      }, 'cities-circle');
    }
  }, [ready, showBorder1921, geo.border1921]);

  // --- раскраска и видимость слоёв ----------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    const adm2visible = effLevel === 'raion';
    const adm1visible = effLevel === 'oblast';
    const citiesVisible = effLevel === 'city' || showCities;
    for (const [layer, vis] of [
      ['adm2-fill', adm2visible], ['adm2-line', adm2visible],
      ['adm1-fill', adm1visible], ['adm1-line', adm1visible],
      ['cities-circle', citiesVisible],
    ] as const) {
      map.setLayoutProperty(layer, 'visibility', vis ? 'visible' : 'none');
    }
    map.setPaintProperty('cities-circle', 'circle-stroke-color', dark ? '#1a1a19' : '#fcfcfb');

    // заливка полигонов
    const noData = dark ? '#242423' : '#e7e6e0';
    for (const t of Object.values(data.territories)) {
      if (t.level === 'raion' || t.level === 'oblast') {
        const src = t.level === 'raion' ? 'adm2' : 'adm1';
        if (t.level === 'oblast' && effLevel !== 'oblast') continue;
        const v = metricValue(t);
        map.setFeatureState({ source: src, id: t.id }, {
          color: v == null ? noData : colorFor(metric, effLevel, v, raionMode === 'noCenter'),
        });
      } else if (t.level === 'city' && t.lon != null && citiesVisible) {
        // в прогнозной зоне размер/цвет города ведёт прогноз выбранного
        // сценария; города без прогноза (оборванные ряды) исчезают честно
        const pop = territoryReading(t, props, year).population;
        const overlay = effLevel !== 'city';
        const change = !overlay && metric === 'change'
          ? relativeChange(pop, territoryReading(t, props, baseYear).population)
          : null;
        // размер и интенсивность цвета растут и убывают вместе с населением
        map.setFeatureState({ source: 'cities', id: t.id }, {
          r: cityRadius(pop, overlay),
          color: !overlay && metric === 'change'
            ? (change == null ? '#9a9891' : colorFor('change', 'city', change))
            : cityColor(pop, maxCityPop, dark),
        });
      }
    }
    // Минск-город виден и на уровне районов (полигон в adm2)
    if (effLevel === 'raion') {
      const v = metricValue(data.territories['BY-HM']);
      map.setFeatureState({ source: 'adm2', id: 'BY-HM' }, {
        color: v == null ? noData : colorFor(metric, effLevel, v, raionMode === 'noCenter'),
      });
    }

    map.setFilter('selected-line', ['==', ['get', 'id'], effLevel === 'raion' && selected ? selected : '']);
    map.setFilter('selected-line-1', ['==', ['get', 'id'], effLevel === 'oblast' && selected ? selected : '']);
    map.triggerRepaint();
  }, [ready, data, year, metric, level, effLevel, inForecast, scenario, jumpoff, forecast, raionMode, baseYear, showCities, selected, dark, maxCityPop]);

  function metricValue(t: Territory) {
    const { population, density } = territoryReading(t, props, year);
    if (metric === 'density') return density;
    if (metric === 'pop') return population;
    return relativeChange(population, territoryReading(t, props, baseYear).population);
  }

  // Храним только id и координаты. При смене года, режима или ряда даже
  // открытая по тапу подсказка пересчитывается вместе с заливкой.
  function renderTooltip(id: string) {
    const t = data.territories[id];
    if (!t) return null;
    const { population, density, historical, series } = territoryReading(t, props, year);
    const change = metric === 'change'
      ? relativeChange(population, territoryReading(t, props, baseYear).population)
      : null;
    const near = historical && nearestPoint(series, year);
    // Квантили всего района нельзя приписывать населению без центра.
    const showInterval = inForecast && !excludesCenters(t, raionMode);
    const q10 = showInterval ? forecastAt(forecast, id, scenario, year, 'q10', jumpoff) : null;
    const q90 = showInterval ? forecastAt(forecast, id, scenario, year, 'q90', jumpoff) : null;
    return (
      <>
        <div className="tt-name">{territoryName(t, lang)}</div>
        <div className="tt-val">
          {population == null ? (
            inForecast ? tr('прогноза нет') : <>{tr('нет данных на')} {year} {tr('год')}</>
          ) : (
            <>
              <strong>{formatNumber(population)}</strong> {tr('чел.')}
              {metric === 'density' && density != null && <> · {density.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} {tr('чел./км²')}</>}
              {change != null && <> · {change > 0 ? '+' : ''}{formatPct(change)} {tr('к')} {baseYear}</>}
            </>
          )}
        </div>
        {q10 != null && q90 != null && (
          <div className="tt-src">{tr('80% интервал:')} {formatCompact(q10)} – {formatCompact(q90)}</div>
        )}
        {inForecast && population != null && (
          <div className="tt-src">
            {tr('прогноз')} {forecast.version}, {tr('сценарий')} «{tr(SCENARIO_LABEL[scenario])}»
            {jumpoff === 'adjusted' ? (hasAdjusted(forecast, id) ? tr(', ряд скорректированный') : tr(', ряд официальный (поправка — до уровня областей)')) : ''}
          </div>
        )}
        {historical && near && (
          <div className="tt-src">
            {historical.interpolated ? `${tr('интерполяция (ближайшая точка:')} ${near.year}, ${tr(DTYPE_LABEL[near.dtype])})` : tr(DTYPE_LABEL[near.dtype])}
          </div>
        )}
      </>
    );
  }

  const noCenterScale = effLevel === 'raion' && raionMode === 'noCenter';
  const stops = legendStops(metric, effLevel, noCenterScale);

  return (
    <div className="map-wrap" inert={props.covered}>
      <div ref={divRef} className="map-canvas" />
      <button
        className="map-reset"
        onClick={() => {
          const w = divRef.current?.clientWidth ?? 0;
          mapRef.current?.fitBounds(BOUNDS, { padding: fitPad(w), duration: 400 });
        }}
        title={tr('Вся страна')}
        aria-label={tr('показать всю страну')}
      >⌖ {tr('Вся страна')}</button>
      {tooltip && (
        <div className="map-tooltip" style={tooltipPos(tooltip, divRef.current)}>
          {renderTooltip(tooltip.id)}
        </div>
      )}
      {narrow && (
        <button ref={legendButton} hidden={legendOpen} className="map-legend-toggle"
          onClick={() => setLegendOpen(true)} aria-expanded={legendOpen}>
          {tr('Легенда')}
        </button>
      )}
      <div ref={legend} hidden={narrow && !legendOpen} className="map-legend" role="group" aria-label={tr('Легенда')}>
        {narrow && (
          <button className="map-legend-close" onClick={() => setLegendOpen(false)} aria-label={tr('свернуть легенду')}>×</button>
        )}
        <div className="lg-title">
          {tr(METRIC_TITLE[metric])}
          {metric === 'change' ? `${tr(', % к')} ${baseYear} ${tr('г.')}` : ''}
          {noCenterScale ? tr(' — без городских центров') : ''}
        </div>
        {level === 'city' && metric !== 'change' ? (
          <CityLegend dark={dark} maxPop={maxCityPop} />
        ) : (
          stops.map((s) => (
            <div className="lg-row" key={s.label}>
              <span className="lg-swatch" style={{ background: s.color }} />
              {s.label}
            </div>
          ))
        )}
        {showCities && effLevel !== 'city' && <CityLegend dark={dark} maxPop={maxCityPop} />}
        {inForecast && (
          <div className="lg-row" style={{ marginTop: 5 }}>
            <span className="lg-line" style={{ borderTopColor: 'var(--accent)' }} />
            {tr('прогноз')} {forecast!.version} · «{tr(SCENARIO_LABEL[scenario])}»{jumpoff === 'adjusted' ? tr(' · ряд скорр.') : ''}
          </div>
        )}
        {showBorder1921 && geo.border1921 && (
          <div className="lg-row">
            <span className="lg-line" />
            {tr('граница Польша/СССР, 1921–1939')}
          </div>
        )}
      </div>
      <div className="map-notices" role="status">
        {effLevel === 'raion' && year < 1970 && (
          <div className="map-notice">
            {tr('Районный разрез — с 1970 года. Ранняя динамика видна по городам')}
            {year >= 1959 ? tr(' и областям') : ''} {tr('(уровень «Области» — с 1959 г.).')}
          </div>
        )}
        {inForecast && jumpoff === 'adjusted' && level !== 'oblast' && (
          <div className="map-notice">
            {narrow
              ? tr('Поправка действует только для страны, областей и Минска.')
              : tr('Скорректированный ряд построен для страны, областей и Минска: районы и города показаны по официальному ряду (поправка территориально обоснована только до уровня областей).')}
          </div>
        )}
        {inForecast && level === 'raion' && (
          <div className="map-notice">
            {narrow
              ? tr('Прогноз районов без доверительных интервалов. Сравните сценарии.')
              : tr('Прогноз районов — Гамильтон–Перри (CCR 2009–2019), согласован с областным CCMPP; без доверительных интервалов — смотрите сценарии.')}
          </div>
        )}
        {inForecast && level === 'city' && (
          <div className="map-notice">
            {tr('Прогноз городов — доля в районе (логистический тренд); Минск, облцентры и города областного подчинения — когортные модели. Города с рядами, оборванными до 2019 г., в прогнозе не показываются.')}
          </div>
        )}
      </div>
    </div>
  );
}

/** Мини-легенда городов: размер и интенсивность красного растут с населением;
 *  ярко-красный - исторический максимум (пик Минска). */
function CityLegend({ dark, maxPop }: { dark: boolean; maxPop: number }) {
  const tr = useT();
  const samples = [
    { pop: 10_000, label: '10 тыс.' },
    { pop: 100_000, label: '100 тыс.' },
    { pop: 500_000, label: '500 тыс.' },
    { pop: maxPop, label: 'пик (Минск)' },
  ];
  return (
    <div className="lg-row lg-cities">
      <span style={{ marginRight: 2 }}>{tr('город:')}</span>
      {samples.map((s) => (
        <span className="lg-city-sample" key={s.label}>
          <span
            className="lg-circle"
            style={{
              width: cityRadius(s.pop, true) * 2,
              height: cityRadius(s.pop, true) * 2,
              background: cityColor(s.pop, maxPop, dark),
            }}
          />
          {tr(s.label)}
        </span>
      ))}
    </div>
  );
}

