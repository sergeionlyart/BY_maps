import { describe, expect, it } from 'vitest';
import catalog from '../public/artifacts/catalog.json';
import { readReleases, sizeLabel } from './release-catalog.mjs';

describe('проверка ZIP перед сборкой', () => {
  it.each([
    ['неверный размер', p => p.size_bytes++, /размер/],
    ['изменённое содержимое', p => p.sha256 = '0'.repeat(64), /SHA-256/],
    ['изменённый URL', p => p.url += '?wrong', /URL/],
    ['другая версия', p => p.version = '0.0.0', /версию/],
  ])('отклоняет %s', (_, mutate, error) => {
    const data = structuredClone(catalog);
    mutate(data.packages[0]);
    expect(() => readReleases('public/artifacts', data)).toThrow(error);
  });

  it('обнаруживает дубли и отсутствующую запись', () => {
    const data = structuredClone(catalog);
    data.packages.unshift(data.packages[0]);
    expect(() => readReleases('public/artifacts', data)).toThrow(/несколько текущих/);
    data.packages.splice(0, 2);
    expect(() => readReleases('public/artifacts', data)).toThrow(/Нет записи/);
  });

  it('не разрешает выдать исторический ZIP за текущий даже с верной суммой', () => {
    const data = structuredClone(catalog);
    const i = data.packages.findIndex(p => p.file.startsWith('by-maps-aging-v'));
    const j = data.archive_versions.findIndex(p => p.file.startsWith('by-maps-aging-v'));
    [data.packages[i], data.archive_versions[j]] = [data.archive_versions[j], data.packages[i]];
    expect(() => readReleases('public/artifacts', data)).toThrow(/устарел/);
  });

  it('округляет размеры с точностью до КБ или десятой доли МБ', () => {
    expect(sizeLabel(728714)).toBe('712 КБ');
    expect(sizeLabel(4756304)).toBe('4,5 МБ');
  });
});
