import type { Lang } from './i18n';

/** Путь к тому же тексту для статической ссылки и интерактивной панели. */
export function methodHref(slug: string, lang: Lang) {
  const file = slug === 'ml' ? 'mlchallenger' : slug;
  return `/content/methods/${lang === 'be' ? 'be/' : ''}${file}.md`;
}
