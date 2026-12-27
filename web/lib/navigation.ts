import type { Lang } from './i18n';
import { beTwin, ruTwin } from './seo';

export function languageOf(path: string): Lang {
  return path === '/be' || path.startsWith('/be/') ? 'be' : 'ru';
}

/** Локализуем только внутренние страницы. Адреса файлов общие для RU и BE. */
export function localizedHref(href: string, lang: Lang): string {
  if (!href.startsWith('/') || href.startsWith('//')) return href;
  const path = href.split(/[?#]/, 1)[0];
  const ru = ruTwin(path);
  const suffix = href.slice(path.length);
  if (/^\/(?:data|content|video|_next|api)(?:\/|$)/.test(ru) || /\.[^/]+$/.test(ru)) {
    return ru + suffix;
  }
  return (lang === 'be' ? beTwin(ru) : ru) + suffix;
}

export function mapHref(id: string, lang: Lang): string {
  return localizedHref('/map?sel=' + encodeURIComponent(id), lang);
}

// Переносим только состояние, которое читает целевой экран.
const parameters: Record<string, string[]> = {
  '/': ['sel'],
  '/map': ['sel'],
  '/pyramid': ['year', 'born', 'scenario', 'jumpoff'],
  '/research/grid': ['story', 'year', 'metric', 'scenario', 'variant', 'borders', 'track'],
  '/research/nightlights': ['sel', 'year', 'scenario', 'jumpoff', 'mode', 'layer', 'case'],
  '/research/pension': ['sel', 'year', 'scenario', 'jumpoff', 'policy', 'copy'],
  '/research/urban-overhang': ['city'],
};

export function languageHref(path: string, lang: Lang, search: string, hash: string): string {
  const ru = ruTwin(path);
  const keys = parameters[ru] ?? (ru.startsWith('/research/') ? ['sel'] : []);
  const query = new URLSearchParams(search);
  const kept = new URLSearchParams();
  for (const key of keys) {
    const value = query.get(key);
    if (value) kept.set(key, value);
  }
  return localizedHref(path, lang) + (kept.size ? '?' + kept : '') + hash;
}

/**
 * Шаг и территория должны попасть в адрес до следующего нажатия на RU/BY.
 * Непрерывное движение слайдера ограничиваем по частоте (лимит History API).
 * Эффект отменяет отложенную запись при смене экрана или значения.
 */
export function replaceViewParams(values: Record<string, string | number | null>) {
  const { pathname, search } = window.location;
  const previous = new URLSearchParams(search);
  const changes = Object.entries(values).filter(([key, value]) =>
    previous.get(key) !== (value === null ? null : String(value)));
  if (!changes.length) return;

  const write = () => {
    const url = new URL(window.location.href);
    if (url.pathname !== pathname) return;
    for (const [key, value] of changes) {
      if (value === null) url.searchParams.delete(key);
      else url.searchParams.set(key, String(value));
    }
    try {
      window.history.replaceState(null, '', url);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'SecurityError')) throw error;
    }
  };

  if (changes.some(([key]) => key !== 'year' && key !== 'born')) return write();
  const id = window.setTimeout(write, 350);
  return () => window.clearTimeout(id);
}
