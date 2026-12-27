import { describe, expect, it } from 'vitest';
import catalog from '../public/artifacts/catalog.json';
import { artifactDataset } from './artifactsSeo';
import { RESEARCH } from './research';

describe('реестр исследований', () => {
  it('слаги уникальны; коды — INF-01..09 + ML + INF-12 + INF-13 + INF-15 + INF-20', () => {
    const slugs = RESEARCH.map((r) => r.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    /* INF-15 BEGIN */ /* INF-20: 13 → 14, + 'INF-20' */
    expect(RESEARCH).toHaveLength(14);
    expect(RESEARCH.map((r) => r.code)).toEqual([
      ...Array.from({ length: 9 }, (_, i) => `INF-0${i + 1}`),
      'ML',
      'INF-12',
      'INF-13',
      'INF-15',
      /* INF-20 BEGIN */ 'INF-20', /* INF-20 END */
    ]);
    /* INF-15 END */
  });

  it('каждое опубликованное исследование имеет корректно именованный пакет', () => {
    for (const r of RESEARCH.filter((x) => x.status === 'published')) {
      expect(r.artifact, r.slug).toBeDefined();
      // имя пакета образовано от slug пакета (artifactSlug, если задан) и версии
      const pkg = r.artifactSlug ?? r.slug;
      expect(r.artifact!.file).toBe(`by-maps-${pkg}-v${r.artifact!.version}.zip`);
      expect(r.artifact!.file).toMatch(/^by-maps-[a-z][a-z-]*[a-z]-v\d+\.\d+\.\d+\.zip$/);
    }
  });

  it('пакеты исследований и Dataset совпадают с текущими ZIP в каталоге', () => {
    for (const r of RESEARCH.filter((x) => x.status === 'published')) {
      const current = catalog.packages.find((p) => p.file === r.artifact!.file);
      expect(current, r.slug).toBeDefined();
      expect(r.artifact!.version, r.slug).toBe(current!.version);
      for (const lang of ['ru', 'be'] as const) {
        const path = `${lang === 'be' ? '/be' : ''}/artifacts/${r.slug}`;
        expect(artifactDataset(r.slug, lang, path), path).toMatchObject({
          version: current!.version,
          distribution: [{ contentUrl: current!.url }],
        });
      }
    }
  });
});
