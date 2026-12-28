'use client';

import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { CentroidPoint, Metric } from '@/lib/grid';
import { networkColor } from '@/lib/grid';

const BOUNDS: [[number, number], [number, number]] = [[22.9, 51.1], [33.0, 56.3]];

const CHERNOBYL_COLOR: Record<number, string> = { 1: '#c0392b', 2: '#d98a3d' };

export interface GridMapProps {
  frameUrl: string | null;
  boundsLonLat: [number, number, number, number] | null; // W,S,E,N
  metric: Metric;
  networkValues: Record<string, number | null> | null;
  reducedMotion: boolean;
  showBorders: boolean;
  showCentroidTrack: boolean;
  centroidTrack: CentroidPoint[];
  centroidUpToYear: number;
  /** v3: третий параметр - id района под кликом (если удалось определить
   *  через gv-adm2-fill, вне зависимости от метрики) - для карточки места
   *  в свободном режиме (этап 6 п.2 доработки v3). */
  onMapClick: (lon: number, lat: number, territoryId?: string | null) => void;
  onTerritoryClick: (id: string) => void;
  adm2: GeoJSON.FeatureCollection | null;
  adm1: GeoJSON.FeatureCollection | null;
  /** Режим «История» (v2): переопределяет автозум на произвольный bbox
   *  шага вместо целой страны; null - обычный национальный вид. */
  zoomBounds?: [number, number, number, number] | null;
  /** Шаг 2 истории: полупрозрачная маска по порогу плотности 1975 года,
   *  рисуется поверх обычного кадра «люди в клетке». */
  rule500FrameUrl?: string | null;
  showRule500?: boolean;
  /** Шаг 3 истории: слой магистралей (motorway/trunk/primary). */
  highwaysGeojson?: GeoJSON.FeatureCollection | null;
  showHighways?: boolean;
  /** Шаг 4 истории: хороплет чернобыльских зон (class 1/2). Использует тот
   *  же слой gv-adm2-fill, что и режим «метры сети на жителя» (оба
   *  режима взаимоисключающие - см. GridView.tsx). */
  chernobylZones?: Record<string, number> | null;
  showChernobyl?: boolean;
  /** v3: слой рек (шаги 3-5 и свободный режим по тумблеру). */
  riversGeojson?: GeoJSON.FeatureCollection | null;
  showRivers?: boolean;
  /** v3, шаг 3: пояса 0-2/2-5 км от реки. */
  riverBufferFrameUrl?: string | null;
  showRiverBuffer?: boolean;
  /** v3, шаги 4-5: 4-цветная маска групп река x дорога. */
  matrixFrameUrl?: string | null;
  showMatrix?: boolean;
  /** v3, шаг 8: острова расселения текущего года (пересчитывается в
   *  GridView.tsx по `idx`/`storyData.islands_frames`). */
  islandsFrameUrl?: string | null;
  /** v3: подписи 12 крупнейших городов. */
  cityLabels?: { id: string; name_ru: string; name_be: string; lon: number; lat: number }[] | null;
  showCityLabels?: boolean;
  lang?: 'ru' | 'be';
}

/** Карта «Полотна»: растровый image-overlay кадра (webp) + опциональные
 *  границы районов (по умолчанию выключены, раздел 3 ТЗ) + опциональный
 *  трек центра масс + хороплет «метры сети на жителя» (B-2, часть 1) поверх
 *  приглушённого растра. Один экземпляр maplibre на весь жизненный цикл
 *  компонента - смена кадра меняет только источник изображения. */
export default function GridMap({
  frameUrl, boundsLonLat, metric, networkValues, reducedMotion, showBorders, showCentroidTrack,
  centroidTrack, centroidUpToYear, onMapClick, onTerritoryClick, adm2, adm1,
  zoomBounds = null, rule500FrameUrl = null, showRule500 = false,
  highwaysGeojson = null, showHighways = false,
  chernobylZones = null, showChernobyl = false,
  riversGeojson = null, showRivers = false,
  riverBufferFrameUrl = null, showRiverBuffer = false,
  matrixFrameUrl = null, showMatrix = false,
  islandsFrameUrl = null,
  cityLabels = null, showCityLabels = false, lang = 'ru',
}: GridMapProps) {
  const divRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const loadedRef = useRef(false);
  // B-3: обработчик клика регистрируется один раз при монтировании карты -
  // без ref он навсегда захватывает пропсы первого рендера (замыкание),
  // и клик по клетке всегда возвращал бы число года первого рендера
  // независимо от положения ползунка.
  const onMapClickRef = useRef(onMapClick);
  onMapClickRef.current = onMapClick;
  const onTerritoryClickRef = useRef(onTerritoryClick);
  onTerritoryClickRef.current = onTerritoryClick;
  const metricRef = useRef(metric);
  metricRef.current = metric;

  useEffect(() => {
    if (!divRef.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: divRef.current,
      style: { version: 8, sources: {}, layers: [] },
      bounds: BOUNDS,
      fitBoundsOptions: { padding: 16 },
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      // На телефоне при ширине 320 px вся страна помещается на зуме около 3.6.
      minZoom: 3,
      maxZoom: 10,
    });
    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.on('load', () => {
      loadedRef.current = true;
      mapRef.current = map;
      map.resize();
      syncLayers();
    });
    map.on('click', (e) => {
      const feats = map.getLayer('gv-adm2-fill')
        ? map.queryRenderedFeatures(e.point, { layers: ['gv-adm2-fill'] }) : [];
      const territoryId = feats[0]?.properties?.id as string | undefined;
      if (metricRef.current === 'network') {
        if (territoryId) { onTerritoryClickRef.current(territoryId); return; }
      }
      onMapClickRef.current(e.lngLat.lng, e.lngLat.lat, territoryId ?? null);
    });

    // Контейнер может изменить размер после инициализации (шрифты,
    // условный рендер тулбара, ресайз окна) - maplibre не отслеживает это
    // сам, нужен явный resize(), иначе канва остаётся маленькой и клики
    // мимо неё не долетают до карты (баг, найденный при ручной проверке).
    const ro = new ResizeObserver(() => map.resize());
    if (divRef.current) ro.observe(divRef.current);
    const onWinResize = () => map.resize();
    window.addEventListener('resize', onWinResize);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', onWinResize);
      map.remove();
      mapRef.current = null;
      loadedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function syncLayers() {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;

    if (frameUrl && boundsLonLat) {
      const [w, s, e, n] = boundsLonLat;
      const coords: [[number, number], [number, number], [number, number], [number, number]] = [
        [w, n], [e, n], [e, s], [w, s],
      ];
      const src = map.getSource('grid-frame') as maplibregl.ImageSource | undefined;
      if (src) {
        src.updateImage({ url: frameUrl, coordinates: coords });
      } else {
        map.addSource('grid-frame', { type: 'image', url: frameUrl, coordinates: coords });
        map.addLayer({ id: 'grid-frame-layer', type: 'raster', source: 'grid-frame',
          paint: { 'raster-fade-duration': reducedMotion ? 0 : 120 } });
      }
    }
    // «Метры сети на жителя» - снимок одного года, кадров растра нет:
    // хороплет районов рисуется поверх приглушённого (не скрытого)
    // растра последнего просмотренного кадра, для географического контекста.
    if (map.getLayer('grid-frame-layer')) {
      map.setPaintProperty('grid-frame-layer', 'raster-opacity', metric === 'network' ? 0.25 : 1);
      map.setPaintProperty('grid-frame-layer', 'raster-fade-duration', reducedMotion ? 0 : 120);
    }

    if (adm2 && !map.getSource('gv-adm2')) {
      map.addSource('gv-adm2', { type: 'geojson', data: adm2, promoteId: 'id' });
      map.addLayer({ id: 'gv-adm2-fill', type: 'fill', source: 'gv-adm2',
        paint: { 'fill-color': ['coalesce', ['feature-state', 'color'], 'rgba(0,0,0,0)'],
          'fill-opacity': metric === 'network' ? 0.88 : 0 } });
      map.addLayer({ id: 'gv-adm2-line', type: 'line', source: 'gv-adm2',
        paint: { 'line-color': '#d8d6cc', 'line-width': 0.8, 'line-opacity': showBorders ? 0.85 : 0 } });
    }
    if (adm1 && !map.getSource('gv-adm1')) {
      map.addSource('gv-adm1', { type: 'geojson', data: adm1 });
      map.addLayer({ id: 'gv-adm1-line', type: 'line', source: 'gv-adm1',
        paint: { 'line-color': '#a3a29a', 'line-width': 1.3, 'line-opacity': showBorders ? 0.9 : 0 } });
    }
    if (map.getLayer('gv-adm2-line')) {
      map.setPaintProperty('gv-adm2-line', 'line-opacity', showBorders ? 0.85 : 0);
    }
    if (map.getLayer('gv-adm1-line')) {
      map.setPaintProperty('gv-adm1-line', 'line-opacity', showBorders ? 0.9 : 0);
    }
    // gv-adm2-fill обслуживает два взаимоисключающих режима хороплета -
    // «метры сети на жителя» (свободный режим) и чернобыльские зоны (шаг 4
    // истории) - оба никогда не активны одновременно (история и «сеть» не
    // пересекаются, см. GridView.tsx), поэтому один слой на двоих безопасен.
    const fillMode: 'network' | 'chernobyl' | 'none' =
      metric === 'network' ? 'network' : showChernobyl ? 'chernobyl' : 'none';
    if (map.getLayer('gv-adm2-fill')) {
      map.setPaintProperty('gv-adm2-fill', 'fill-opacity', fillMode !== 'none' ? 0.88 : 0);
      if (fillMode === 'network' && networkValues) {
        for (const [id, v] of Object.entries(networkValues)) {
          map.setFeatureState({ source: 'gv-adm2', id }, { color: networkColor(v) });
        }
      } else if (fillMode === 'chernobyl' && chernobylZones) {
        for (const [id, cls] of Object.entries(chernobylZones)) {
          map.setFeatureState({ source: 'gv-adm2', id }, { color: CHERNOBYL_COLOR[cls] ?? '#888' });
        }
      }
    }

    // Шаг 2 истории: маска по порогу 500 чел/км² (1975), поверх кадра.
    if (rule500FrameUrl && boundsLonLat) {
      const [w, s, e, n] = boundsLonLat;
      const coords: [[number, number], [number, number], [number, number], [number, number]] = [
        [w, n], [e, n], [e, s], [w, s],
      ];
      const src = map.getSource('gv-rule500') as maplibregl.ImageSource | undefined;
      if (src) {
        src.updateImage({ url: rule500FrameUrl, coordinates: coords });
      } else {
        map.addSource('gv-rule500', { type: 'image', url: rule500FrameUrl, coordinates: coords });
        map.addLayer({ id: 'gv-rule500-layer', type: 'raster', source: 'gv-rule500',
          paint: { 'raster-fade-duration': reducedMotion ? 0 : 120 } });
      }
    }
    if (map.getLayer('gv-rule500-layer')) {
      map.setLayoutProperty('gv-rule500-layer', 'visibility', showRule500 ? 'visible' : 'none');
    }

    // Шаг 3(-5) истории: слой магистралей.
    if (highwaysGeojson && !map.getSource('gv-highways')) {
      map.addSource('gv-highways', { type: 'geojson', data: highwaysGeojson });
      map.addLayer({ id: 'gv-highways-line', type: 'line', source: 'gv-highways',
        paint: { 'line-color': '#e0663f', 'line-width': 1.6, 'line-opacity': 0.85 },
        layout: { 'line-cap': 'round', 'line-join': 'round' } });
    }
    if (map.getLayer('gv-highways-line')) {
      map.setLayoutProperty('gv-highways-line', 'visibility', showHighways ? 'visible' : 'none');
    }

    // v3, шаг 3(-5): слой рек.
    if (riversGeojson && !map.getSource('gv-rivers')) {
      map.addSource('gv-rivers', { type: 'geojson', data: riversGeojson });
      map.addLayer({ id: 'gv-rivers-line', type: 'line', source: 'gv-rivers',
        paint: { 'line-color': '#3d7fc4', 'line-width': 1.8, 'line-opacity': 0.8 },
        layout: { 'line-cap': 'round', 'line-join': 'round' } },
        map.getLayer('gv-highways-line') ? 'gv-highways-line' : undefined);
    }
    if (map.getLayer('gv-rivers-line')) {
      map.setLayoutProperty('gv-rivers-line', 'visibility', showRivers ? 'visible' : 'none');
    }

    // v3, шаг 3: пояса 0-2/2-5 км от реки - маска поверх кадра.
    if (riverBufferFrameUrl && boundsLonLat) {
      const [w, s, e, n] = boundsLonLat;
      const coords: [[number, number], [number, number], [number, number], [number, number]] = [
        [w, n], [e, n], [e, s], [w, s],
      ];
      const src = map.getSource('gv-river-buffer') as maplibregl.ImageSource | undefined;
      if (src) {
        src.updateImage({ url: riverBufferFrameUrl, coordinates: coords });
      } else {
        map.addSource('gv-river-buffer', { type: 'image', url: riverBufferFrameUrl, coordinates: coords });
        map.addLayer({ id: 'gv-river-buffer-layer', type: 'raster', source: 'gv-river-buffer',
          paint: { 'raster-fade-duration': reducedMotion ? 0 : 120 } });
      }
    }
    if (map.getLayer('gv-river-buffer-layer')) {
      map.setLayoutProperty('gv-river-buffer-layer', 'visibility', showRiverBuffer ? 'visible' : 'none');
    }

    // v3, шаги 4-5: 4-цветная маска групп река x дорога.
    if (matrixFrameUrl && boundsLonLat) {
      const [w, s, e, n] = boundsLonLat;
      const coords: [[number, number], [number, number], [number, number], [number, number]] = [
        [w, n], [e, n], [e, s], [w, s],
      ];
      const src = map.getSource('gv-matrix') as maplibregl.ImageSource | undefined;
      if (src) {
        src.updateImage({ url: matrixFrameUrl, coordinates: coords });
      } else {
        map.addSource('gv-matrix', { type: 'image', url: matrixFrameUrl, coordinates: coords });
        map.addLayer({ id: 'gv-matrix-layer', type: 'raster', source: 'gv-matrix',
          paint: { 'raster-fade-duration': reducedMotion ? 0 : 120 } });
      }
    }
    if (map.getLayer('gv-matrix-layer')) {
      map.setLayoutProperty('gv-matrix-layer', 'visibility', showMatrix ? 'visible' : 'none');
    }

    // v3, шаг 8: острова расселения текущего года (URL меняется по мере
    // прокрутки - тот же паттерн updateImage, что и у основного кадра).
    if (islandsFrameUrl && boundsLonLat) {
      const [w, s, e, n] = boundsLonLat;
      const coords: [[number, number], [number, number], [number, number], [number, number]] = [
        [w, n], [e, n], [e, s], [w, s],
      ];
      const src = map.getSource('gv-islands') as maplibregl.ImageSource | undefined;
      if (src) {
        src.updateImage({ url: islandsFrameUrl, coordinates: coords });
      } else {
        map.addSource('gv-islands', { type: 'image', url: islandsFrameUrl, coordinates: coords });
        map.addLayer({ id: 'gv-islands-layer', type: 'raster', source: 'gv-islands',
          paint: { 'raster-fade-duration': reducedMotion ? 0 : 120 } });
      }
      map.setLayoutProperty('gv-islands-layer', 'visibility', 'visible');
    } else if (map.getLayer('gv-islands-layer')) {
      map.setLayoutProperty('gv-islands-layer', 'visibility', 'none');
    }

    // v3: подписи 12 крупнейших городов (с шага 3 и на национальном виде).
    if (cityLabels && cityLabels.length && !map.getSource('gv-cities')) {
      const citiesGeo: GeoJSON.FeatureCollection = {
        type: 'FeatureCollection',
        features: cityLabels.map((c) => ({
          type: 'Feature', properties: { name: lang === 'be' ? c.name_be : c.name_ru },
          geometry: { type: 'Point', coordinates: [c.lon, c.lat] },
        })),
      };
      map.addSource('gv-cities', { type: 'geojson', data: citiesGeo });
      map.addLayer({ id: 'gv-cities-pts', type: 'circle', source: 'gv-cities',
        paint: { 'circle-radius': 2.5, 'circle-color': '#2a2a2a', 'circle-stroke-width': 1,
          'circle-stroke-color': '#fff' } });
      map.addLayer({ id: 'gv-cities-labels', type: 'symbol', source: 'gv-cities',
        layout: { 'text-field': ['get', 'name'], 'text-size': 10.5, 'text-offset': [0, 0.9],
          'text-anchor': 'top', 'text-font': ['Open Sans Regular'] },
        paint: { 'text-color': '#2a2a2a', 'text-halo-color': '#fff', 'text-halo-width': 1.4 } });
    }
    if (map.getSource('gv-cities')) {
      const src = map.getSource('gv-cities') as maplibregl.GeoJSONSource;
      if (cityLabels && cityLabels.length) {
        src.setData({
          type: 'FeatureCollection',
          features: cityLabels.map((c) => ({
            type: 'Feature', properties: { name: lang === 'be' ? c.name_be : c.name_ru },
            geometry: { type: 'Point', coordinates: [c.lon, c.lat] },
          })),
        });
      }
      for (const id of ['gv-cities-pts', 'gv-cities-labels']) {
        if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', showCityLabels ? 'visible' : 'none');
      }
    }

    const track = centroidTrack.filter((p) => p.year <= centroidUpToYear);
    const KEY_YEARS = new Set([1897, 1970, 1975, 2020, 2050]);
    const trackGeo: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature', properties: {},
          geometry: { type: 'LineString', coordinates: track.map((p) => [p.lon, p.lat]) },
        },
        ...track.map((p, i) => ({
          type: 'Feature' as const,
          properties: {
            year: p.year, dtype: p.dtype,
            labeled: KEY_YEARS.has(p.year) || i === track.length - 1,
          },
          geometry: { type: 'Point' as const, coordinates: [p.lon, p.lat] },
        })),
      ],
    };
    const corridorGeo: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: corridorSegments(track) };

    const trackSrc = map.getSource('gv-centroid') as maplibregl.GeoJSONSource | undefined;
    const corridorSrc = map.getSource('gv-corridor') as maplibregl.GeoJSONSource | undefined;
    if (corridorSrc) {
      corridorSrc.setData(corridorGeo);
    } else {
      map.addSource('gv-corridor', { type: 'geojson', data: corridorGeo });
      map.addLayer({ id: 'gv-corridor-fill', type: 'fill', source: 'gv-corridor',
        paint: { 'fill-color': '#e0663f', 'fill-opacity': 0.14 } },
        map.getLayer('gv-adm2-line') ? 'gv-adm2-line' : undefined);
    }
    if (trackSrc) {
      trackSrc.setData(trackGeo);
    } else if (track.length) {
      map.addSource('gv-centroid', { type: 'geojson', data: trackGeo });
      map.addLayer({ id: 'gv-centroid-line', type: 'line', source: 'gv-centroid',
        filter: ['==', ['geometry-type'], 'LineString'],
        paint: { 'line-color': '#e0663f', 'line-width': 2, 'line-dasharray': [1, 1] } });
      map.addLayer({ id: 'gv-centroid-pts', type: 'circle', source: 'gv-centroid',
        filter: ['==', ['geometry-type'], 'Point'],
        paint: { 'circle-radius': 4, 'circle-color': '#e0663f', 'circle-stroke-width': 1.5,
          'circle-stroke-color': '#fff' } });
      map.addLayer({ id: 'gv-centroid-labels', type: 'symbol', source: 'gv-centroid',
        filter: ['all', ['==', ['geometry-type'], 'Point'], ['==', ['get', 'labeled'], true]],
        layout: { 'text-field': ['get', 'year'], 'text-size': 11, 'text-offset': [0, 1.1], 'text-anchor': 'top' },
        paint: { 'text-color': '#7a3a1f', 'text-halo-color': '#fff', 'text-halo-width': 1.4 } });
    }
    for (const id of ['gv-corridor-fill', 'gv-centroid-line', 'gv-centroid-pts', 'gv-centroid-labels']) {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', showCentroidTrack ? 'visible' : 'none');
    }
  }

  // B-5 + режим «История» (v2): автозум приоритет - bbox шага истории
  // (zoomBounds) > область трека центра масс (при включении кнопки) >
  // страна целиком. zoomBounds меняется на каждом шаге истории и должен
  // зумить каждый раз (не только на "фронте"), поэтому логика отличается
  // от прежней track-only версии - трек зумит один раз на переключение,
  // zoomBounds зумит на каждое изменение значения.
  const prevShowTrack = useRef(false);
  const prevZoomBounds = useRef<string | null>(null);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    const zbKey = zoomBounds ? zoomBounds.join(',') : null;
    const trackChanged = showCentroidTrack !== prevShowTrack.current;
    const zoomChanged = zbKey !== prevZoomBounds.current;
    if (!trackChanged && !zoomChanged) return;
    prevShowTrack.current = showCentroidTrack;
    prevZoomBounds.current = zbKey;

    if (zoomBounds) {
      const [w, s, e, n] = zoomBounds;
      map.fitBounds([[w, s], [e, n]], { padding: 40, duration: 600 });
    } else if (showCentroidTrack && centroidTrack.length) {
      const lons = centroidTrack.map((p) => p.lon);
      const lats = centroidTrack.map((p) => p.lat);
      map.fitBounds(
        [[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]],
        { padding: Math.min(120, Math.floor(divRef.current!.clientHeight / 4)), duration: 500, maxZoom: 9 },
      );
    } else {
      map.fitBounds(BOUNDS, { padding: 16, duration: 500 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showCentroidTrack, zoomBounds]);

  useEffect(syncLayers);

  return <div ref={divRef} className="gv-map" role="img" aria-label={lang === 'be' ? 'Карта рассялення Беларусі па сетцы 1 км' : 'Карта расселения Беларуси по сетке 1 км'} />;
}

/** Полупрозрачная лента коридора погрешности вокруг трека: по сегменту
 *  между соседними точками, ширина с каждой стороны - собственный err_km
 *  этой точки (честно - не усредняем точную ±10 км эпоху с грубой ±40 км
 *  оценкой 1897 года). Меньше двух точек - коридора нет (замкнутая точка). */
function corridorSegments(track: { lon: number; lat: number; err_km: number }[]): GeoJSON.Feature[] {
  if (track.length < 2) return [];
  const feats: GeoJSON.Feature[] = [];
  for (let i = 0; i < track.length - 1; i++) {
    const a = track[i], b = track[i + 1];
    const latMid = (a.lat + b.lat) / 2;
    const mPerDegLat = 111320;
    const mPerDegLon = 111320 * Math.cos((latMid * Math.PI) / 180);
    const dx = (b.lon - a.lon) * mPerDegLon;
    const dy = (b.lat - a.lat) * mPerDegLat;
    const len = Math.hypot(dx, dy) || 1;
    const px = -dy / len, py = dx / len; // единичный перпендикуляр
    const offset = (p: { lon: number; lat: number; err_km: number }, sign: 1 | -1) => {
      const m = p.err_km * 1000 * sign;
      return [p.lon + (px * m) / mPerDegLon, p.lat + (py * m) / mPerDegLat];
    };
    feats.push({
      type: 'Feature', properties: {},
      geometry: { type: 'Polygon', coordinates: [[
        offset(a, 1), offset(b, 1), offset(b, -1), offset(a, -1), offset(a, 1),
      ]] },
    });
  }
  return feats;
}
