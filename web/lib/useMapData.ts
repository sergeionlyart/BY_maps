'use client';

import { useEffect, useMemo, useReducer, useState } from 'react';
import { loadBaseMap, loadBorder, loadForecast } from './mapData';

/** У каждого источника свой повтор. Успешный результат сохраняется до ухода с карты. */
function useResource<T>(load: (options: RequestInit) => Promise<T>, enabled = true) {
  const [value, setValue] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    setFailed(false);
    if (!enabled || value !== null) return;
    const controller = new AbortController();
    const { signal } = controller;
    // Не переиспользуем повреждённый HTTP 200 из часового кэша /data.
    load({ signal, cache: attempt ? 'reload' : 'default' }).then(result => {
      if (!signal.aborted) setValue(result);
    }).catch(() => {
      if (signal.aborted) return;
      controller.abort(); // Отменяем и оставшиеся запросы обязательной группы.
      setFailed(true);
    });
    return () => controller.abort();
  }, [enabled, load, attempt, value]);

  return { value, failed: enabled && failed, loading: enabled && !failed && value === null, retry };
}

export function useMapData(showBorder: boolean, needForecast: boolean) {
  const base = useResource(loadBaseMap);
  const forecast = useResource(loadForecast, needForecast && base.value !== null);
  const border = useResource(loadBorder, showBorder && base.value !== null);

  const geo = useMemo(() => base.value && ({
    adm1: base.value.adm1,
    adm2: base.value.adm2,
    border1921: border.value,
  }), [base.value, border.value]);

  return {
    data: base.value?.data ?? null,
    geo,
    loadFailed: base.failed,
    retry: base.retry,
    forecast: forecast.value,
    forecastFailed: forecast.failed,
    retryForecast: forecast.retry,
    borderFailed: border.failed,
    borderLoading: border.loading,
    retryBorder: border.retry,
  };
}
