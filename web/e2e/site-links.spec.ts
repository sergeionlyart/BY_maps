import { test, expect } from '@playwright/test';
import catalog from '../public/artifacts/catalog.json';
import { absUrl, ruTwin } from '../lib/seo';
import { readExport, parseExport, checkExport } from './export-check';

test('sitemap, HTML и обход обычных ссылок от каждой главной совпадают', { tag: '@ci' }, async ({ page }) => {
  const { html, xml, files } = readExport();
  const snapshot = await page.evaluate(parseExport, { html, xml });
  const graph = checkExport(snapshot, files);
  for (const { path, downloads } of snapshot.pages) {
    const route = ruTwin(path);
    if (!route.startsWith('/research/')) continue;
    const releases = catalog.packages.filter(pkg => pkg.research_url === absUrl(route));
    expect(releases.length, path + ' — нет пакета в каталоге').toBeGreaterThan(0);
    expect(graph.get(path), path + ' — переход к пакету').toContain(path.replace('/research/', '/artifacts/'));
    expect(downloads.sort(), path + ' — версии ZIP').toEqual(releases.map(pkg => new URL(pkg.url).pathname).sort());
  }
});

test('диагностика ошибок экспорта указывает адрес и причину', { tag: '@ci' }, async ({ page }) => {
  // Меняем только снимок в памяти. Файлы out/ могут читать соседние тесты.
  const { html, xml, files } = readExport();
  const snapshot = await page.evaluate(parseExport, { html, xml });
  const path = '/be/research/aging';
  const pageInfo = snapshot.pages.find(p => p.path === path)!;
  const entry = snapshot.entries.find(e => e.loc === absUrl(path))!;
  const brokenPage = (patch: Partial<typeof pageInfo>) => () => checkExport({
    ...snapshot, pages: snapshot.pages.map(p => p === pageInfo ? { ...p, ...patch } : p),
  }, files);
  const cases: [Partial<typeof pageInfo>, string][] = [
    [{ lang: 'ru' }, 'html lang'],
    [{ canonical: [absUrl('/research/aging')] }, 'canonical'],
    [{ languages: [...pageInfo.languages, pageInfo.languages[0]] }, 'hreflang'],
    [{ main: 2 }, 'main'],
    [{ h1: 0 }, 'H1'],
    [{ title: '' }, 'H1'],
    [{ links: [{ href: '/be/missing', languageSwitch: false }] }, '/be/missing'],
    [{ links: [{ href: '/content/methods', languageSwitch: false }] }, '/content/methods'],
    [{ links: [{ href: path + '#missing', languageSwitch: false }] }, 'нет якоря'],
    [{ links: [{ href: '#%ZZ', languageSwitch: false }] }, 'кодировка якоря'],
  ];
  for (const [patch, reason] of cases) {
    expect(brokenPage(patch)).toThrow(new RegExp(path + '.*' + reason));
  }
  const sitemap = (entries: typeof snapshot.entries) => () => checkExport({ ...snapshot, entries }, files);
  expect(sitemap(snapshot.entries.filter(e => e !== entry))).toThrow(path + ' — отсутствует в sitemap');
  expect(sitemap([...snapshot.entries, entry])).toThrow(path + ' — повтор в sitemap');
  expect(sitemap(snapshot.entries.map(e => e === entry ? { ...e, languages: [] } : e)))
    .toThrow(path + ' — hreflang в sitemap');
  const pages = snapshot.pages.map(p => ({
    // Вход из очерка содержит ?sel. Изолируем весь маршрут, включая ссылки с параметрами.
    ...p, links: p.links.filter(a => a.languageSwitch || new URL(a.href, absUrl(p.path)).pathname !== path),
  }));
  expect(() => checkExport({ ...snapshot, pages }, files)).toThrow(path + ' — нет пути по ссылкам от /be');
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
