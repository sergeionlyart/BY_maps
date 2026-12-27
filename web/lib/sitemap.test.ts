import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import sitemap from '../app/sitemap';
import { ARTIFACT_SEO } from './artifactsSeo';
import { RESEARCH } from './research';
import { absUrl, beTwin } from './seo';
import { staticPagePaths } from './staticPagePaths';

test('группы маршрутов не меняют URL, служебные файлы и слоты не индексируются', () => {
  const app = mkdtempSync(join(tmpdir(), 'by-maps-sitemap-'));
  function add(dir: string, file = 'page.tsx') {
    mkdirSync(join(app, dir), { recursive: true });
    writeFileSync(join(app, dir, file), '');
  }
  try {
    add('');
    add('(topics)/grid');
    add('be/_drafts');
    add('@modal');
    add('icons', 'route.ts');
    add('about', 'layout.tsx');
    expect(staticPagePaths(app)).toEqual(['/', '/grid']);
    add('research/[slug]');
    expect(() => staticPagePaths(app)).toThrow('/research/[slug]');
  } finally {
    rmSync(app, { recursive: true });
  }
});

test('sitemap содержит все опубликованные исследования и пакеты на двух языках без дублей', () => {
  const entries = sitemap();
  const urls = new Set(entries.map(entry => entry.url));
  expect(urls.size).toBe(entries.length);
  const routes = [
    '/', '/pyramid', '/artifacts/grid', '/artifacts/pyramid',
    ...RESEARCH.filter(r => r.status === 'published').map(r => '/research/' + r.slug),
    ...Object.keys(ARTIFACT_SEO).map(slug => '/artifacts/' + slug),
  ];
  for (const ru of routes) {
    expect(urls).toContain(absUrl(ru));
    expect(urls).toContain(absUrl(beTwin(ru)));
  }
});
