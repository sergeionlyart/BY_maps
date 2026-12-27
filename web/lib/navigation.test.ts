import { expect, test } from 'vitest';
import { languageHref, languageOf, localizedHref, mapHref } from './navigation';
import { territoryName } from './territoryName';
import { RESEARCH } from './research';
import be from './be-dict';

test('адрес страницы меняет язык один раз и сохраняет запрос и якорь', () => {
  for (const [ru, by] of [
    ['/', '/be'],
    ['/?sel=r-homielski', '/be?sel=r-homielski'],
    ['/article/grid#step', '/be/article/grid#step'],
    ['/artifacts/grid?download#file', '/be/artifacts/grid?download#file'],
    ['/research/aging?sel=r-homielski', '/be/research/aging?sel=r-homielski'],
  ]) {
    for (const href of [ru, by]) {
      expect(localizedHref(href, 'ru')).toBe(ru);
      expect(localizedHref(href, 'be')).toBe(by);
    }
  }
  expect(languageOf('/belarus')).toBe('ru');
  expect(languageOf('/be')).toBe('be');
  expect(languageOf('/be/article')).toBe('be');
  expect(mapHref('a+b&c', 'be')).toBe('/be/map?sel=a%2Bb%26c');
});

test('файлы, источники, якоря и внешние ссылки не получают префикс языка', () => {
  for (const href of [
    '/data/geo/adm1.geojson', '/data/forecast', '/content/methods/be/grid.md',
    '/artifacts/catalog.json', '/artifacts/grid-v1.2.0.zip?raw=1#zip', '/video/clip.mp4',
    '//example.org/x', 'https://example.org/', 'mailto:a@example.org', '#podrobno', '?sel=a',
  ]) {
    expect(localizedHref(href, 'be')).toBe(href);
  }
  expect(localizedHref('/be/data/data.json', 'be')).toBe('/data/data.json');
});

test('на другой язык переносятся только параметры текущего экрана', () => {
  expect(languageHref('/research/grid', 'be', 'story=5&sel=x&ref=home', '#row'))
    .toBe('/be/research/grid?story=5#row');
  expect(languageHref('/be/research/aging', 'ru', '?sel=r-homielski&story=5', ''))
    .toBe('/research/aging?sel=r-homielski');
  expect(languageHref('/be/methodology', 'ru', '?year=2019', '#podrobno')).toBe('/methodology#podrobno');
  for (const [route, query] of [
    ['/map', 'sel=r-homielski'],
    ['/pyramid', 'year=2050&born=1985&scenario=base&jumpoff=adjusted'],
    ['/research/grid', 'year=2050&metric=pop&scenario=base&variant=A&borders=1&track=1'],
    ['/research/nightlights', 'sel=r-homielski&year=2019&mode=analysis&layer=light&case=1'],
    ['/research/pension', 'year=2026&policy=as_is&copy=pro'],
    ['/research/urban-overhang', 'city=minsk'],
  ]) {
    expect(languageHref(route, 'be', query, '')).toBe('/be' + route + '?' + query);
  }
});

test('названия и вопросы всех опубликованных карточек переведены', () => {
  for (const entry of RESEARCH.filter(r => r.status === 'published')) {
    for (const key of [entry.title, entry.question]) {
      expect(be[key], key).toBeTruthy();
      expect(be[key], key).not.toBe(key);
    }
  }
});

test('суффикс района не дублируется и не добавляется городам', () => {
  const district = { level: 'raion', ru: 'Гомельский район', be: 'Гомельскі' } as const;
  expect(territoryName(district, 'be')).toBe('Гомельскі раён');
  expect(territoryName({ ...district, be: 'Гомельскі раён' }, 'be')).toBe('Гомельскі раён');
  expect(territoryName(district, 'ru')).toBe(district.ru);
  expect(territoryName({ ...district, level: 'city', be: 'Гомель' }, 'be')).toBe('Гомель');
});
