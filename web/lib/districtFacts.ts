import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DataFile } from './types';
import type { DistrictSlug } from './districts';
import { seriesPoints } from './series';

// Только для статического экспорта. Карта включает в полигон города
// областного подчинения, поэтому её pop нельзя выдавать за итог района.
const data: DataFile = JSON.parse(readFileSync(join(process.cwd(), 'public/data/data.json'), 'utf8'));

export function districtFacts(slug: DistrictSlug) {
  const district = data.territories['r-' + slug];
  const region = district?.parent && data.territories[district.parent];
  if (!district?.popAdmin || district.level !== 'raion' || !region || region.level !== 'oblast') {
    throw new Error('Нет административного ряда или области для ' + slug);
  }
  const rows = seriesPoints(district.popAdmin).map(({ year, value, dtype }) => {
    const area = region.pop[year];
    if (!area || area[1] !== dtype || !['c', 'e'].includes(dtype) ||
        !Number.isSafeInteger(value) || !Number.isSafeInteger(area[0]) || value <= 0 || value > area[0]) {
      throw new Error('Несопоставимые данные ' + slug + ' за ' + year);
    }
    return { year, value, dtype, region: area[0] };
  });
  const base = rows.find(row => row.year === 2019);
  const last = rows.at(-1);
  if (rows.length !== 26 || rows[0].year !== 1970 || base?.dtype !== 'c' ||
      last?.year !== 2026 || last.dtype !== 'e') {
    throw new Error('Проверьте период и выводы для ' + slug);
  }
  return { district, region, rows, base, last };
}

export type DistrictFacts = ReturnType<typeof districtFacts>;
