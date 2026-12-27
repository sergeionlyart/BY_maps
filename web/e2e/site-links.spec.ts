import { readdirSync, readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import catalog from '../public/artifacts/catalog.json';
import { absUrl, altFor, ruTwin } from '../lib/seo';

// Читаем готовый экспорт независимо от генератора sitemap и данных гидратации.
test('sitemap, HTML и обход обычных ссылок от каждой главной совпадают', async ({ page }) => {
  const files = readdirSync('out', { recursive: true, encoding: 'utf8' })
    .filter(file => file.endsWith('.html') && !/^(404|_not-found|google[a-f0-9]+)\.html$/.test(file));
  const html = files.map(file => ({
    path: file === 'index.html' ? '/' : '/' + file.slice(0, -5),
    body: readFileSync('out/' + file, 'utf8'),
  }));
  const xml = readFileSync('out/sitemap.xml', 'utf8');
  const { entries, pages } = await page.evaluate(({ html, xml, origin }) => {
    const parser = new DOMParser();
    const sitemap = parser.parseFromString(xml, 'application/xml');
    const entries = Array.from(sitemap.getElementsByTagName('url'), url => ({
      loc: url.querySelector('loc')!.textContent!,
      languages: Object.fromEntries(Array.from(url.querySelectorAll('[hreflang]'), link =>
        [link.getAttribute('hreflang'), link.getAttribute('href')])),
    }));
    const pages = html.map(({ path, body }) => {
      const doc = parser.parseFromString(body, 'text/html');
      const links = Array.from(doc.querySelectorAll('a[href]'))
        .filter(a => !a.closest('.lang-switch'))
        .map(a => new URL(a.getAttribute('href')!, origin + path))
        .filter(url => url.origin === origin)
        .map(url => url.pathname);
      const downloads = Array.from(doc.querySelectorAll('.page-breadcrumb a[download]'),
        a => a.getAttribute('href'));
      return { path, links, downloads };
    });
    return { entries, pages };
  }, { html, xml, origin: catalog.base_url });

  const paths = pages.map(p => p.path);
  expect(paths).toContain('/');
  expect(paths).toContain('/be');
  // Сортированные списки также обнаруживают повтор URL.
  expect(entries.map(e => e.loc).sort()).toEqual(paths.map(absUrl).sort());
  for (const { loc, languages } of entries) {
    const { ru, be } = altFor(new URL(loc).pathname).languages;
    expect(languages, loc).toEqual({ ru: absUrl(ru), be: absUrl(be) });
  }

  const graph = new Map(pages.map(p => [p.path, p.links]));
  for (const home of ['/', '/be']) {
    const local = new Set(paths.filter(p => home === '/' ? p === ruTwin(p) : p !== ruTwin(p)));
    const seen = new Set([home]);
    for (const path of seen) {
      for (const link of graph.get(path)!) {
        if (local.has(link)) seen.add(link);
      }
    }
    expect([...local].filter(p => !seen.has(p)), 'Недостижимы от ' + home).toEqual([]);
  }

  for (const { path, links, downloads } of pages) {
    for (const link of links) {
      if (graph.has(link)) {
        expect(link === ruTwin(link), path + ' → ' + link).toBe(path === ruTwin(path));
      }
    }
    const route = ruTwin(path);
    if (!route.startsWith('/research/')) continue;
    const releases = catalog.packages.filter(pkg => pkg.research_url === absUrl(route));
    expect(releases.length, path).toBeGreaterThan(0);
    expect(links, path).toContain(path.replace('/research/', '/artifacts/'));
    expect(downloads.sort(), path).toEqual(releases.map(pkg => new URL(pkg.url).pathname).sort());
  }
});

test.describe('навигация без JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  for (const base of ['', '/be']) {
    test((base || '/') + ' → пирамида, пакет, каталог и карта', async ({ page }) => {
      await page.goto(base || '/');
      const link = page.locator('.site-links a[href="' + base + '/pyramid"]');
      await expect(link).toHaveText(base ? 'Піраміда' : 'Пирамида');
      await link.click();
      await page.locator('.page-breadcrumb a[href="' + base + '/artifacts/pyramid"]').click();
      await expect(page).toHaveURL(base + '/artifacts/pyramid');

      await page.goto(base + '/artifacts');
      for (const route of ['/pyramid', '/artifacts/pyramid']) {
        await expect(page.locator('.cards a[href="' + base + route + '"]')).toBeVisible();
      }
      await page.goto(base + '/about');
      const map = page.locator('article').getByRole('link', {
        name: base ? 'інтэрактыўнай карце' : 'интерактивной карте',
      });
      await expect(map).toHaveAttribute('href', base + '/map');

      await page.goto(base + '/methodology');
      const sources = page.getByRole('link', { name: 'SOURCES.md', exact: true }).first();
      await expect(sources).toHaveAttribute('href', base ? '/content/sources.be.md' : '/content/sources.md');
      await page.locator('article a[href="' + base + '/methodology#podrobno"]').click();
      await expect(page.locator('#podrobno .seg')).toBeInViewport({ ratio: 1 });
      await expect.poll(() => page.evaluate(() => {
        const nav = document.querySelector('.site-nav')!;
        return document.querySelector('#podrobno .seg')!.getBoundingClientRect().top >= nav.getBoundingClientRect().bottom;
      })).toBe(true);
    });
  }
});
