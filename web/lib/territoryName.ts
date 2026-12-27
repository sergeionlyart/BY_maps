import type { Lang } from './i18n';
import type { Territory } from './types';

/** В data.json русское название района полное, белорусское — прилагательное. */
export function territoryName(t: Pick<Territory, 'level' | 'ru' | 'be'>, lang: Lang): string {
  if (lang !== 'be' || !t.be) return t.ru;
  return t.level === 'raion' && !t.be.endsWith(' раён') ? t.be + ' раён' : t.be;
}
