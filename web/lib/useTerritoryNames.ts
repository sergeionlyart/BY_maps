'use client';

import { useEffect, useMemo, useState } from 'react';
import type { Lang } from './i18n';
import { territoryName } from './territoryName';
import type { Territory } from './types';

type Label = Pick<Territory, 'id' | 'level' | 'be' | 'ru'>;

/** Один справочник для подписей исследований. Не удерживаем в памяти ряды населения. */
export function useTerritoryNames(lang: Lang, enabled = true): Record<string, string> {
  const [labels, setLabels] = useState<Label[]>([]);
  useEffect(() => {
    if (!enabled || labels.length) return;
    const controller = new AbortController();
    fetch('/data/territory-names.json', { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json();
      })
      .then((rows: Label[]) => {
        if (!controller.signal.aborted && Array.isArray(rows)) setLabels(rows);
      })
      .catch(() => { /* При недоступном справочнике остаются подписи из исследования или коды. */ });
    return () => controller.abort();
  }, [enabled, labels.length]);

  return useMemo(() => Object.fromEntries(labels.map(t => [t.id, territoryName(t, lang)])), [labels, lang]);
}
