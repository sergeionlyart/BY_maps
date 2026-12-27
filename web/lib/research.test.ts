import { describe, expect, it } from 'vitest';
import catalog from '../public/artifacts/catalog.json';
import { artifactDataset, ARTIFACT_SEO } from './artifactsSeo';
import { RESEARCH } from './research';
import { releaseFor } from './releases';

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

  it('каталог связывает все 17 выпусков с 16 страницами Dataset на обоих языках', () => {
    const pages = [...RESEARCH.map(r => r.slug), 'forecast', 'pyramid'];
    expect(Object.keys(ARTIFACT_SEO).sort()).toEqual([...pages].sort());
    expect(catalog.packages).toHaveLength(17);
    for (const lang of ['ru', 'be'] as const) {
      const urls: string[] = [];
      for (const slug of pages) {
        const path = `${lang === 'be' ? '/be' : ''}/artifacts/${slug}`;
        const pkg = slug === 'ml' ? 'mlchallenger' : slug;
        const slugs = slug === 'nightlights' ? [pkg, 'nightlights-divergence'] : [pkg];
        const expected = slugs.map(key => catalog.packages.find(p => p.file.startsWith(`by-maps-${key}-v`))!);
        const dataset = artifactDataset(slug, lang, path);
        expect(dataset, path).toMatchObject({
          inLanguage: lang,
          version: expected[0].version,
          distribution: expected.map(p => ({ contentUrl: p.url, version: p.version })),
        });
        urls.push(...dataset.distribution.map(d => d.contentUrl));
        const entry = RESEARCH.find(r => r.slug === slug);
        if (entry) expect(entry.artifact).toEqual(releaseFor(slug));
        expect(releaseFor(slug), slug).toMatchObject({
          version: expected[0].version,
          file: expected[0].file,
          href: new URL(expected[0].url).pathname,
          sizeKb: Math.round(expected[0].size_bytes / 1024),
        });
      }
      expect(urls.sort()).toEqual(catalog.packages.map(p => p.url).sort());
    }
  });

  it('запрещает отсутствующий выпуск и поддерживает оба имени ML', () => {
    expect(releaseFor('ml')).toEqual(releaseFor('mlchallenger'));
    expect(() => releaseFor('unknown')).toThrow('unknown');
  });
});
