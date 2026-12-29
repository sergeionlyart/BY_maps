'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { Metric, MapLevel, RaionMode } from '@/lib/types';
import type { ForecastFile, ScenarioId, JumpoffId } from '@/lib/forecast';
import { FORECAST_START, JUMPOFF_LABEL } from '@/lib/forecast';
import { useMedia } from '@/lib/useMedia';
import { DISTRICT_SELECTED } from '@/lib/analytics';
import { replaceViewParams } from '@/lib/navigation';
import { useMapData } from '@/lib/useMapData';
import { useDialogFocus } from '@/lib/useDialogFocus';
import { territoryName } from '@/lib/territoryName';
import { useLang, useT } from '@/lib/i18n';
import TimeBar from '@/components/TimeBar';
import TerritoryCard from '@/components/TerritoryCard';
import ComparePanel from '@/components/ComparePanel';
import UrbanPanel from '@/components/UrbanPanel';
import MethodDrawer from '@/components/MethodDrawer';

const MapView = dynamic(() => import('@/components/MapView'), { ssr: false });

type Tab = 'territory' | 'compare' | 'urban';

function Retry({ message, onRetry }: { message: string; onRetry: () => void }) {
  const t = useT();
  return (
    <div role="alert" className="map-retry">
      <span>{message}</span>
      <button type="button" className="btn" onClick={onRetry}>{t('Повторить')}</button>
    </div>
  );
}

const BASE_YEARS = [1897, 1959, 1970, 1979, 1989, 1999, 2009, 2019];
const METRIC_LABEL: Record<Metric, string> = {
  pop: 'Численность',
  density: 'Плотность',
  change: 'Изменение',
};

export default function MapApp({ children, countryForecast }: { children: React.ReactNode; countryForecast: ForecastFile }) {
  const [scenario, setScenario] = useState<ScenarioId>('base');
  const [jumpoff, setJumpoff] = useState<JumpoffId>('official');
  const [year, setYear] = useState(2019);
  // стартовый вид - главный сюжет проекта: плотность сельской части районов
  // (без городских центров) + города точками поверх
  const [metric, setMetric] = useState<Metric>('density');
  const [level, setLevel] = useState<MapLevel>('raion');
  const [raionMode, setRaionMode] = useState<RaionMode>('noCenter');
  const [baseYear, setBaseYear] = useState(1989);
  const [showBorder, setShowBorder] = useState(false);
  const [showCities, setShowCities] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('territory');
  const [pendingYear, setPendingYear] = useState<number | null>(null);
  const [requested, setRequested] = useState(false);
  const { data, geo, forecast, loadFailed, retry, forecastFailed, retryForecast,
    borderFailed, borderLoading, retryBorder } = useMapData(showBorder, requested);
  const selected = data && selectedId && Object.hasOwn(data.territories, selectedId) ? selectedId : null;
  const [compare, setCompare] = useState<string[]>([]);

  // Пока грузятся сценарии, карта и подпись сохраняют последний фактический год.
  useEffect(() => {
    if (tab === 'urban' || (selected && selected !== 'BY')) setRequested(true);
  }, [selected, tab]);
  useEffect(() => {
    if (pendingYear == null) return;
    if (forecast) setYear(pendingYear);
    if (forecast || forecastFailed) setPendingYear(null);
  }, [pendingYear, forecast, forecastFailed]);
  const chooseYear = (next: number) => {
    if (!forecast && next > FORECAST_START) {
      setRequested(true);
      setPendingYear(next);
    } else {
      setPendingYear(null);
      setYear(next);
    }
  };

  const t = useT();
  const lang = useLang();
  const territoryOptions = useMemo(() => {
    if (!data) return null;
    const collator = new Intl.Collator(lang);
    const entries = Object.values(data.territories);
    const levels = { oblast: 'Области', raion: 'Районы', city: 'Города' };
    return Object.entries(levels).map(([key, label]) => (
      <optgroup key={key} label={t(label)}>
        {entries.filter(item => item.level === key)
          .map(item => ({ id: item.id, name: territoryName(item, lang) }))
          .sort((a, b) => collator.compare(a.name, b.name))
          .map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </optgroup>
    ));
  }, [data, lang, t]);

  // На узком экране панели занимают только область карты. Время и выбор
  // территории остаются доступны даже при входе по прямой ссылке.
  const narrow = useMedia('(max-width: 980px)');
  const [panel, setPanel] = useState<'settings' | 'chips' | 'card' | null>(null);

  // При переходе через Link во время рендера в location ещё адрес очерка.
  // После монтирования URL уже обновлён, а данные карты ещё не загружены.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('sel');
    if (id) {
      setSelectedId(id);
      setPanel('card');
    }
  }, []);

  const settingsOpen = narrow && (panel === 'settings' || panel === 'chips');
  const showCard = narrow && panel === 'card' && !!data && !!selected;
  const closePanel = () => setPanel(null);
  const settingsButton = useRef<HTMLButtonElement>(null);
  const chipsButton = useRef<HTMLButtonElement>(null);
  const borderToggle = useRef<HTMLInputElement>(null);
  const cardButton = useRef<HTMLButtonElement>(null);
  const settings = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLElement>(null);
  const touchY = useRef<number | null>(null);
  useDialogFocus(card, showCard, closePanel, cardButton, { modal: false });

  // выбранная территория - в URL (для диплинков и «назад»)
  useEffect(() => {
    if (!data) return;
    return replaceViewParams({ sel: selected });
  }, [selected, data]);

  const select = (id: string | null, open = true) => {
    if (id && id !== selected && data?.territories[id]?.level === 'raion') {
      document.dispatchEvent(new Event(DISTRICT_SELECTED));
    }
    setSelectedId(id);
    if (id) setTab('territory');
    setPanel(id && open ? 'card' : null);
  };

  const toggleSettings = (source: 'settings' | 'chips') => setPanel(settingsOpen ? null : source);

  const metricSafe: Metric = level === 'city' && metric === 'density' ? 'pop' : metric;
  const inForecast = !!forecast && year > FORECAST_START;

  const compareAdd = (id: string) =>
    setCompare((c) => (c.includes(id) || c.length >= 4 ? c : [...c, id]));

  const loaded = data && geo;

  // чипы активных нестандартных настроек над картой (мобильный) — U-05
  const chips: string[] = [];
  if (metricSafe !== 'density') chips.push(t(METRIC_LABEL[metricSafe]));
  if (level === 'raion' && raionMode === 'total') chips.push(t('весь район'));
  if (metricSafe === 'change') chips.push(`${t('база')} ${baseYear}`);
  if (inForecast && forecast && scenario !== 'base') chips.push(t(forecast.scenarioMeta[scenario].name));
  if (inForecast && jumpoff === 'adjusted') chips.push(t('ряд скорр.'));
  if (level !== 'city' && !showCities) chips.push(t('без городов'));
  if (showBorder && geo?.border1921) chips.push(t('граница 1921'));

  const opener = panel === 'chips' && chips.length ? chipsButton : settingsButton;
  useDialogFocus(settings, settingsOpen, closePanel, opener, { modal: false });

  // свайп вниз по «ручке» шторки закрывает карточку
  const onHandleTouchStart = (e: React.TouchEvent) => { touchY.current = e.touches[0].clientY; };
  const onHandleTouchMove = (e: React.TouchEvent) => {
    if (touchY.current != null && e.touches[0].clientY - touchY.current > 60) {
      closePanel();
      touchY.current = null;
    }
  };

  const borderError = borderFailed && t('Не удалось загрузить границу 1921–1939.');
  const forecastError = forecastFailed && t('Не удалось загрузить прогноз.');
  const errors = [borderError, forecastError].filter(Boolean).join(' ');

  const secondaryControls = (
    <>
      <div className="control-group">
        <span className="control-label">{t('Показатель')}</span>
        <div className="seg">
          <button aria-pressed={metricSafe === 'pop'} className={metricSafe === 'pop' ? 'on' : ''} onClick={() => setMetric('pop')}>{t('Численность')}</button>
          <button
            aria-pressed={metricSafe === 'density'} className={metricSafe === 'density' ? 'on' : ''}
            onClick={() => setMetric('density')}
            disabled={level === 'city'}
          >
            {t('Плотность')}
          </button>
          <button aria-pressed={metricSafe === 'change'} className={metricSafe === 'change' ? 'on' : ''} onClick={() => setMetric('change')}>{t('Изменение')}</button>
        </div>
      </div>

      {level === 'raion' && (
        <div className="control-group">
          <span className="control-label">{t('Район')}</span>
          <div className="seg">
            <button aria-pressed={raionMode === 'total'} className={raionMode === 'total' ? 'on' : ''} onClick={() => setRaionMode('total')}>{t('Весь район')}</button>
            <button aria-pressed={raionMode === 'noCenter'} className={raionMode === 'noCenter' ? 'on' : ''} onClick={() => setRaionMode('noCenter')}>{t('Без центра')}</button>
          </div>
        </div>
      )}

      {metricSafe === 'change' && (
        <div className="control-group">
          <span className="control-label">{t('База')}</span>
          <select aria-label={t('База')} className="base-year" value={baseYear} onChange={(e) => setBaseYear(+e.target.value)}>
            {BASE_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      )}

      {forecast && year > FORECAST_START && (
        <div className="control-group forecast-scenarios">
          <span className="control-label">{t('Сценарий прогноза')}</span>
          <div className="seg">
            {forecast.scenarios.map((s) => (
              <button
                key={s} aria-pressed={scenario === s}
                className={`scn scn-${s}${scenario === s ? ' on' : ''}`}
                onClick={() => setScenario(s)}
              >
                {t(forecast.scenarioMeta[s].name)}
              </button>
            ))}
          </div>
          {forecast.adjusted && (
            <>
              <span className="control-label" title={forecast.adjustedMeta?.note}>{t('Стартовый ряд')}</span>
              <div className="seg">
                {(['official', 'adjusted'] as JumpoffId[]).map((j) => (
                  <button key={j} aria-pressed={jumpoff === j} className={jumpoff === j ? 'on' : ''}
                    title={j === 'adjusted' ? forecast.adjustedMeta?.note : t('официальные оценки Белстата на 01.01.2026')}
                    onClick={() => setJumpoff(j)}>
                    {t(JUMPOFF_LABEL[j])}
                  </button>
                ))}
              </div>
            </>
          )}
          <MethodDrawer slug="forecast" label={t('Методика прогноза')} />
        </div>
      )}

      {level !== 'city' && (
        <label className="toggle">
          <input type="checkbox" checked={showCities} onChange={(e) => setShowCities(e.target.checked)} />
          {t('города точками')}
        </label>
      )}

      <label className="toggle">
        <input ref={borderToggle} type="checkbox" checked={showBorder} onChange={(e) => setShowBorder(e.target.checked)} />
        {t('граница 1921–1939')}
      </label>

      {borderLoading && <span role="status">{t('Загрузка границы…')}</span>}
      {borderError && <Retry message={borderError} onRetry={() => { borderToggle.current?.focus(); retryBorder(); }} />}
      {forecastError && <Retry message={forecastError} onRetry={() => { settings.current?.focus(); retryForecast(); }} />}
      <MethodDrawer slug="map" />
    </>
  );

  // Выбор стрелками в нативном списке не должен перемещать фокус в карточку.
  const selector = (
    <div className="map-selection">
      <select aria-label={t('Территория')} value={selected === 'BY' ? '' : selected ?? ''} disabled={!data}
        onChange={(e) => select(e.target.value || null, showCard)}>
        <option value="">{t('Вся страна')}</option>
        {territoryOptions}
      </select>
      <button ref={cardButton} className="btn card-open-btn" disabled={!data}
        aria-expanded={showCard} aria-controls="map-card"
        onClick={() => showCard ? closePanel() : select(selected ?? 'BY')}>
        {t('Карточка')}
      </button>
    </div>
  );

  const settingsPanel = (
    <div ref={settings} tabIndex={-1} id="map-settings" className={`mapapp-secondary ${settingsOpen ? 'open' : ''}`}
      role="group" aria-label={t('Слои и показатель')}>
      <div className="sheet-head">
        <span className="sheet-title">{t('Слои и показатель')}</span>
        <button className="sheet-close" onClick={closePanel} aria-label={t('закрыть')}>×</button>
      </div>
      {secondaryControls}
    </div>
  );

  return (
    <main className="mapapp">
      {children}
      <div className="mapapp-bar">
        <div className="control-group mapapp-primary">
          <span className="control-label">{t('Уровень')}</span>
          <div className="seg">
            <button aria-pressed={level === 'oblast'} className={level === 'oblast' ? 'on' : ''} onClick={() => setLevel('oblast')}>{t('Области')}</button>
            <button aria-pressed={level === 'raion'} className={level === 'raion' ? 'on' : ''} onClick={() => setLevel('raion')}>{t('Районы')}</button>
            <button aria-pressed={level === 'city'} className={level === 'city' ? 'on' : ''} onClick={() => setLevel('city')}>{t('Города')}</button>
          </div>
        </div>

        <button ref={settingsButton} className="btn sheet-open-btn" onClick={() => toggleSettings('settings')}
          aria-expanded={settingsOpen} aria-controls="map-settings" aria-label={t('Слои и показатель')}
          aria-describedby={errors ? 'map-settings-errors' : undefined}>
          {t('Слои')}{chips.length ? ` · ${chips.length}` : ''}{errors && ' !'}
        </button>
        {narrow && <span className="sr-only" role="status" id="map-settings-errors">{settingsOpen ? '' : errors}</span>}
        {narrow && selector}
        {chips.length > 0 && (
          <button ref={chipsButton} className="mapapp-chips" onClick={() => toggleSettings('chips')} aria-expanded={settingsOpen} aria-controls="map-settings">
            {chips.map((c) => <span key={c} className="mapapp-chip">{c}</span>)}
          </button>
        )}
        {!narrow && settingsPanel}
      </div>

      <div className="mapapp-main">
        {narrow && settingsPanel}
        {loaded ? (
          <MapView
            covered={settingsOpen || showCard}
            data={data}
            geo={geo}
            forecast={forecast}
            scenario={scenario}
            jumpoff={jumpoff}
            year={year}
            metric={metricSafe}
            level={level}
            raionMode={raionMode}
            baseYear={baseYear}
            showBorder1921={showBorder}
            showCities={showCities}
            selected={selected}
            onSelect={select}
          />
        ) : (
          <div className="map-wrap map-loading" inert={settingsOpen}>
            {loadFailed
              ? <Retry message={t('Не удалось загрузить карту.')} onRetry={retry} />
              : <span className="hint" role="status">{t('Загрузка данных…')}</span>}
          </div>
        )}

        {(settingsOpen || showCard) && <div className="sheet-backdrop" onClick={closePanel} />}
        <aside ref={card} id="map-card" aria-label={t('Территория')} className={`side ${showCard ? 'sheet-open' : ''}`}>
          {!narrow && selector}
          <button
            className="sheet-handle"
            onClick={closePanel}
            onTouchStart={onHandleTouchStart}
            onTouchMove={onHandleTouchMove}
            aria-label={t('свернуть карточку')}
          >
            <span aria-hidden="true">⌄</span> {t('Свернуть')}
          </button>
          <div className="side-tabs" role="group" aria-label={t('Карточка')}>
            <button aria-pressed={tab === 'territory'} className={tab === 'territory' ? 'on' : ''} onClick={() => setTab('territory')}>{t('Территория')}</button>
            <button aria-pressed={tab === 'compare'} className={tab === 'compare' ? 'on' : ''} onClick={() => setTab('compare')}>
              {t('Сравнение')}{compare.length ? ` (${compare.length})` : ''}
            </button>
            <button aria-pressed={tab === 'urban'} className={tab === 'urban' ? 'on' : ''} onClick={() => setTab('urban')}>{t('Урбанизация')}</button>
          </div>
          <div className="side-body" key={tab + ':' + selected}>
            {!loaded ? (
              <p className="hint">{loadFailed ? t('Не удалось загрузить карту.') : t('Загрузка…')}</p>
            ) : tab === 'territory' ? (
              <TerritoryCard
                data={data}
                forecast={forecast ?? (!selected || selected === 'BY' ? countryForecast : null)}
                scenario={scenario}
                jumpoff={jumpoff}
                id={selected}
                year={year}
                baseYear={baseYear}
                raionMode={raionMode}
                compare={compare}
                onCompareAdd={compareAdd}
                onSelect={select}
              />
            ) : tab === 'compare' ? (
              <ComparePanel
                data={data}
                compare={compare}
                onRemove={(id) => setCompare((c) => c.filter((x) => x !== id))}
              />
            ) : (
              <UrbanPanel data={data} year={year} forecast={forecast} scenario={scenario} />
            )}
          </div>
        </aside>
      </div>

      {data && (
        <TimeBar
          year={year}
          range={[data.yearRange[0], forecastFailed ? data.yearRange[1] : countryForecast.horizon[1]]}
          censusYears={data.censusYears}
          forecastStart={forecastFailed ? null : FORECAST_START}
          pendingYear={pendingYear}
          onChange={chooseYear}
        />
      )}
    </main>
  );
}
