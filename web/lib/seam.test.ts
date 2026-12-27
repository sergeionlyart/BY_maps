import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { createGunzip } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import seam from '../public/data/seam.json';
import { SEAM } from './seam';

const cells = new URL('../../data/raw/seam/cells.csv.gz', import.meta.url);

describe('Шов на карте', () => {
  it('сверяет окно и исключения основной модели с результатами ETL', () => {
    const { meta, estimates } = seam;
    expect(meta).toMatchObject({
      cells_total: SEAM.tableCells,
      h_main_km: SEAM.mainKm,
      donut_km: SEAM.donutKm,
      city_km: SEAM.cityKm,
      chern_km: SEAM.chernKm,
      flare_km: SEAM.flareKm,
    });
    // В строке таблицы приводится одна пара размеров по каждому участку.
    for (const segment of Object.keys(meta.segments)) {
      const pairs = estimates.filter(r => r.spec === 'main' && r.seg === segment)
        .map(r => `${r.n_by}/${r.n_nb}`);
      expect(new Set(pairs).size, segment).toBe(1);
    }
    // Для каждого показателя складываем обе стороны всех пяти границ один раз.
    for (const outcome of Object.keys(meta.outcomes)) {
      const rows = estimates.filter(r => r.spec === 'main' && r.outcome === outcome);
      expect(rows.map(r => r.seg).sort(), outcome).toEqual(Object.keys(meta.segments).sort());
      expect(rows.reduce((n, r) => n + r.n_by + r.n_nb, 0), outcome).toBe(SEAM.mainCells);
    }
  });

  it('различает всю таблицу и полосу на карте по расстоянию до границы', async () => {
    const input = createReadStream(cells).pipe(createGunzip());
    const lines = createInterface({ input, crlfDelay: Infinity });
    let column = -1;
    let total = 0;
    let mapped = 0;
    let maxDistance = 0;
    for await (const line of lines) {
      if (column < 0) {
        column = line.split(',').indexOf('d_km');
        expect(column).toBeGreaterThanOrEqual(0);
        continue;
      }
      // До d_km включительно в выгрузке только числа и коды без запятых.
      const distance = Math.abs(Number(line.split(',', column + 1)[column]));
      total++;
      maxDistance = Math.max(maxDistance, distance);
      if (distance <= SEAM.mapKm) mapped++;
    }
    expect(total).toBe(SEAM.tableCells);
    expect(maxDistance).toBe(SEAM.tableKm);
    expect(mapped).toBe(SEAM.mapCells);
  }, 15_000);
});
