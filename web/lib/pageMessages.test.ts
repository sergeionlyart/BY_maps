import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { messagesFor, translateFor } from './pageMessages';
import { countryForecast } from './publicationFacts';
import { RESEARCH } from './research';
import { SEAM_LEAD } from './seam';
import type { DataFile } from './types';
import dictionary from './be-dict';

test('названия совпадают с опубликованными данными и не содержат рядов', () => {
  const data: DataFile = JSON.parse(readFileSync('public/data/data.json', 'utf8'));
  const labels = JSON.parse(readFileSync('public/data/territory-names.json', 'utf8'));
  expect(labels).toHaveLength(348);
  expect(labels).toEqual(Object.values(data.territories).map(({ id, level, ru, be }) => ({ id, level, ru, be })));
});

test('карточка страны до загрузки полного прогноза сохраняет исходный ряд и вероятности', () => {
  const forecast = JSON.parse(readFileSync('public/data/forecast.json', 'utf8'));
  expect(countryForecast.territories).toEqual({ BY: forecast.territories.BY });
  expect(countryForecast.horizon).toEqual(forecast.horizon);
  expect(countryForecast.probabilistic).toEqual(forecast.probabilistic);
  expect(countryForecast.adjusted).toBeUndefined();
});

test('в общий интерфейс не попадают тексты исследований или карт', () => {
  const common = messagesFor('layout');
  expect(common['Карта']).toBe(dictionary['Карта']);
  expect(common['Настройки аналитики']).toBe('Налады аналітыкі');
  expect(common[SEAM_LEAD.ru]).toBeUndefined();
  expect(common['Без городских центров']).toBeUndefined();
  expect(messagesFor('/map')['Без городских центров']).toBe('Без гарадскіх цэнтраў');
  expect(messagesFor('/research/seam')[SEAM_LEAD.ru]).toBe(SEAM_LEAD.be);
  expect(translateFor('ru')('Карта')).toBe('Карта');
  expect(translateFor('be')('Карта')).toBe(dictionary['Карта']);
});

test('каталог включает все опубликованные вопросы и заголовки, включая вычисленные', () => {
  const catalog = messagesFor('/research');
  for (const r of RESEARCH.filter(r => r.status === 'published')) {
    for (const label of [r.title, r.question]) {
      expect(catalog[label], r.slug).toBeTruthy();
      expect(catalog[label]).toBe(dictionary[label]);
    }
  }
});
