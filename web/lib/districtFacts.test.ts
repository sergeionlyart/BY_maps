import { expect, test } from 'vitest';
import { districtFacts } from './districtFacts';
import { districts } from './districts';
import { languageHref } from './navigation';
import { territoryName } from './territoryName';

const census = [1970, 1979, 1989, 1999, 2009, 2019];
const years = [1970, 1979, 1989, 1991, 1999, 2004, 2005, 2006, 2007, 2008, 2009,
  2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2021, 2022, 2023, 2024, 2025, 2026];

for (const item of districts) {
  test(item.ru + ' · только сопоставимые исходные точки по району и области', () => {
    const { district, rows, region } = districtFacts(item.slug);
    expect(territoryName(district, 'be')).toBe(item.be);
    expect(district.ru).toBe(item.ru);
    expect(rows.map(row => row.year)).toEqual(years);
    expect(rows.filter(row => row.dtype === 'c').map(row => row.year)).toEqual(census);
    for (const row of rows) {
      expect(district.popAdmin![row.year]).toEqual([row.value, row.dtype]);
      expect(region.pop[row.year]).toEqual([row.region, row.dtype]);
    }
    const path = '/districts/' + item.slug;
    expect(languageHref(path, 'be', '?sel=r-minski&year=2050', '')).toBe('/be' + path);
  });
}

test('центр, административный район и полигон карты не взаимозаменяемы', () => {
  const pinsk = districtFacts('pinski');
  expect(pinsk.last.value).toBe(39592);
  expect(pinsk.district.pop[2026][0]).toBe(162875);
  expect(pinsk.district.popAdmin![1999][0]).toBe(62160);
  expect(pinsk.district.popNoCenter![1999][0]).toBe(62195);
  const minsk = districtFacts('minski');
  expect(minsk.last.value - minsk.base.value).toBe(36726);
  expect(minsk.last.region).toBeLessThan(minsk.base.region);
  const stolin = districtFacts('stolinski');
  const outside = stolin.district.popNoCenter!;
  expect(outside[2019][0] - outside[2026][0]).toBe(6348);
  expect(stolin.last.value - stolin.base.value).toBe(-5325);
});
