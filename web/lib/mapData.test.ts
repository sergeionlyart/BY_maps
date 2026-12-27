import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadBaseMap, loadBorder, loadForecast } from './mapData';

function localResponse(path: string) {
  return new Response(readFileSync('public' + path, 'utf8'));
}

afterEach(() => vi.unstubAllGlobals());

describe('источники карты', () => {
  it('обязательная группа состоит из статистики, областей и районов с общим сигналом отмены', async () => {
    const fetch = vi.fn(localResponse);
    vi.stubGlobal('fetch', fetch);
    const { signal } = new AbortController();
    const { data, adm1, adm2 } = await loadBaseMap({ signal });
    expect(fetch.mock.calls).toEqual([
      ['/data/data.json', { signal }],
      ['/data/geo/adm1.geojson', { signal }],
      ['/data/geo/adm2.geojson', { signal }],
    ]);
    expect(data.territories.BY).toBeDefined();
    expect(adm1.features.length).toBeGreaterThan(0);
    expect(adm2.features.length).toBeGreaterThan(0);
  });

  it.each([
    ['/data/data.json', loadBaseMap],
    ['/data/geo/adm1.geojson', loadBaseMap],
    ['/data/geo/adm2.geojson', loadBaseMap],
    ['/data/forecast.json', loadForecast],
    ['/data/geo/border1921.geojson', loadBorder],
  ] as const)('отклоняет HTTP-ошибку, битый JSON и чужую структуру в %s, допускает повтор', async (path, load) => {
    const { signal } = new AbortController();
    for (const response of [new Response('{}', { status: 503 }), new Response('{'), Response.json({})]) {
      vi.stubGlobal('fetch', (url: string) => url === path ? response : localResponse(url));
      await expect(load({ signal })).rejects.toThrow(response.ok ? undefined : /HTTP 503/);
    }
    vi.stubGlobal('fetch', localResponse);
    await expect(load({ signal })).resolves.toBeDefined();
  });

  it('не передаёт в MapLibre полигон вместо линии границы', async () => {
    vi.stubGlobal('fetch', () => localResponse('/data/geo/adm1.geojson'));
    await expect(loadBorder({})).rejects.toThrow(/border1921/);
  });

  it('не открывает карту с пустой панелью урбанизации', async () => {
    const data = await localResponse('/data/data.json').json();
    data.panel = [];
    vi.stubGlobal('fetch', (url: string) => url === '/data/data.json' ? Response.json(data) : localResponse(url));
    await expect(loadBaseMap({})).rejects.toThrow(/data.json/);
  });

  it('не подключает прогноз с отсутствующими подписями сценариев', async () => {
    const forecast = await localResponse('/data/forecast.json').json();
    delete forecast.scenarioMeta.base;
    vi.stubGlobal('fetch', () => Response.json(forecast));
    await expect(loadForecast({})).rejects.toThrow(/forecast/);
  });
});
