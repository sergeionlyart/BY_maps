import { expect, test } from '@playwright/test';
import { districts } from '../lib/districts';
import { absUrl } from '../lib/seo';

for (const lang of ['ru', 'be'] as const) {
  const base = lang === 'be' ? '/be' : '';
  test.describe(lang + ' · район без JavaScript', () => {
    test.use({ javaScriptEnabled: false });
    test('три очерка доступны с главной, индексируются только чистые URL', async ({ page }) => {
      const xml = await (await page.request.get('/sitemap.xml')).text();
      const addresses = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), m => m[1])
        .filter(url => url.includes('/districts/'));
      expect(addresses).toHaveLength(6);
      await page.goto(base || '/');
      const home = page.locator('main a[href^="' + base + '/districts/"]');
      expect(await home.evaluateAll(nodes => nodes.map(n => n.textContent))).toEqual(
        districts.map(d => d[lang] + ' →'));
      const findings = new Set<string>();
      for (const d of districts) {
        const path = base + '/districts/' + d.slug;
        expect(addresses).toContain(absUrl(path));
        await page.goto(path + '?sel=r-homielski&year=2050');
        await expect(page.locator('html')).toHaveAttribute('lang', lang);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', absUrl(path));
        await expect(page.locator('main h1')).toContainText(lang === 'be' ? 'Насельніцтва' : 'Население');
        await expect(page.locator('tbody tr')).toHaveCount(26);
        await expect(page.locator('tbody tr').first()).toContainText('2026');
        await expect(page.locator('tbody tr').last()).toContainText('1970');
        await expect(page.locator('main a[href*="/map?"]')).toHaveAttribute('href', base + '/map?sel=r-' + d.slug);
        await expect(page.locator('main a[href*="/artifacts/"]')).toHaveAttribute('href', base + '/artifacts/aging');
        findings.add(await page.locator('main strong + p').innerText());
        for (const width of [320, 390, 1440]) {
          await page.setViewportSize({ width, height: 800 });
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
          expect(await page.locator('figure svg').evaluate(svg => {
            const box = svg.getBoundingClientRect();
            return Array.from(svg.querySelectorAll('text')).every(label => {
              const r = label.getBoundingClientRect();
              return r.left >= box.left && r.right <= box.right;
            });
          })).toBe(true);
        }
      }
      expect(findings.size).toBe(3);
    });
  });

  for (const district of districts) {
    test(lang + ' · быстрый переход очерк → карта → очерк · ' + district.slug, async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem('by-maps-analytics-consent', 'denied'));
      const path = base + '/districts/' + district.slug;
      const map = base + '/map?sel=r-' + district.slug;
      // Вернуться в очерк, пока карта всё ещё ждёт прогноз.
      let release!: () => void;
      const pending = new Promise<void>(resolve => { release = resolve; });
      let requested = false;
      await page.route('**/forecast.json', async route => {
        requested = true;
        await pending;
        await route.continue();
      });
      // Чужой sel из адреса очерка не должен переопределять район из ссылки.
      const documents: string[] = [];
      await page.goto(path + '?year=2050&sel=r-homielski');
      page.on('request', request => {
        if (request.resourceType() === 'document') documents.push(request.url());
      });
      try {
        await page.locator('main a[href*="/map?"]').click();
        await expect(page).toHaveURL(map);
        await expect(page.locator('.side .terr-title')).toHaveText(district[lang]);
        await expect.poll(() => requested).toBe(true);
        await page.locator('.side a[href="' + path + '"]').click();
        await expect(page).toHaveURL(path);
        await expect(page.locator('tbody tr')).toHaveCount(26);
        if (district.slug === 'pinski') {
          await expect(page.locator('tbody tr').first().locator('td').nth(1)).toHaveText(/39\s592/);
        }
      } finally {
        release();
      }
      expect(await page.pageErrors()).toEqual([]);
      expect(documents).toEqual([]);
    });
  }
}
