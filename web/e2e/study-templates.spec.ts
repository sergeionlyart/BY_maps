import { test, expect } from '@playwright/test';
import { releasesForPage } from '../lib/releases';

for (const base of ['', '/be']) {
  const lang = base ? 'be' : 'ru';
  test.describe('Статический экспорт ' + lang, () => {
    test.use({ javaScriptEnabled: false });

    test('каждый публичный адрес, сводки исследований и архивы до загрузки карт', { tag: '@ci' }, async ({ page }) => {
      test.setTimeout(90_000);
      const sitemap = await page.request.get('/sitemap.xml');
      const paths = await page.evaluate(xml => {
        const doc = new DOMParser().parseFromString(xml, 'application/xml');
        return Array.from(doc.getElementsByTagName('loc'), loc => new URL(loc.textContent!).pathname);
      }, await sitemap.text());
      const local = paths.filter(path => /^\/be(?:\/|$)/.test(path) === Boolean(base));
      expect(local).toContain(base + '/research/pension');
      expect(local).toContain(base + '/artifacts/grid');
      const findings = new Map<string, string>();
      for (const path of local) {
        const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
        expect(response?.status(), path).toBe(200);
        await expect(page.locator('main'), path).toHaveCount(1);
        await expect(page.locator('h1'), path).toHaveCount(1);
        const heading = page.locator('main h1');
        await expect(heading, path).toBeVisible();
        expect((await heading.boundingBox())!.height, path).toBeGreaterThan(10);
        await expect(heading, path).not.toBeEmpty();
        expect(await heading.evaluate(h => h.checkVisibility({ opacityProperty: true })), path + ' · H1 скрыт').toBe(true);

        const route = path.slice(base.length);
        const slug = route === '/pyramid' ? 'pyramid' : route.match(/^\/(?:research|artifacts)\/([^/]+)$/)?.[1];
        if (!slug) continue;
        const brief = page.locator(`main [data-study="${slug}"]`);
        for (const name of ['period', 'finding', 'limitation']) {
          const field = brief.locator('[data-' + name + ']');
          await expect(field, path).toBeVisible();
          await expect(field, path).not.toBeEmpty();
        }
        const finding = await brief.locator('[data-finding]').innerText();
        if (findings.has(slug)) expect(finding, path).toBe(findings.get(slug));
        findings.set(slug, finding);
        for (const release of releasesForPage(slug)) {
          const file = release.file.replace(/^by-maps-|-v[0-9.]+\.zip$/g, '');
          const method = '/content/methods/' + (base ? 'be/' : '') + file + '.md';
          await expect(brief.locator(`a[href="${method}"]`), path).toBeVisible();
          expect((await page.request.get(method)).ok(), method).toBe(true);
          await expect(page.locator(`main a[href="${release.href}"]`).first(), path).toBeVisible();
        }
      }
    });
  });

  test(lang + ' · методика и источники сохраняют один заголовок страницы', async ({ page }) => {
    await page.goto(base + '/methodology#podrobno');
    const tabs = page.locator('#podrobno');
    for (const i of [1, 0]) {
      const button = tabs.getByRole('button').nth(i);
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await expect(tabs.locator('.md > h2').first()).toBeVisible();
      await expect(page.locator('h1')).toHaveCount(1);
    }
    await page.goto(base + '/research/aging?sel=r-homielski');
    await expect(page.locator('main select').first()).toHaveValue('r-homielski');
    await page.locator('main [aria-haspopup="dialog"]').first().click();
    await expect(page.getByRole('dialog').locator('.md h2').first()).toBeVisible();
    await expect(page.locator('h1')).toHaveCount(1);
  });

  test(lang + ' · пенсионный ряд в простом изложении', { tag: '@ci' }, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.addInitScript(() => {
      localStorage.setItem('by-maps-analytics-consent', 'denied');
      // Фиксируем первый кадр с графиком, пока ResizeObserver ещё не исправил ширину.
      function firstChartFrame() {
        const chart = document.querySelector('.pen-view > .chart-block:not(.pen-map-block, .pen-card-sheet) .chart-svg-wrap svg');
        if (chart) {
          document.documentElement.dataset.chartOverflow = String(document.documentElement.scrollWidth - innerWidth);
        } else {
          requestAnimationFrame(firstChartFrame);
        }
      }
      requestAnimationFrame(firstChartFrame);
    });
    await page.goto(base + '/research/pension');
    await expect(page.locator('.pen-lead')).toContainText(/2009.*2,73.*2026.*2,33/);
    await expect(page.locator('main h1')).toHaveCount(1);
    await expect(page.locator('html'), base + '/research/pension · первый кадр').toHaveAttribute('data-chart-overflow', '0');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const ticks = page.locator('.pen-timebar .pyr-tick');
    const boxes = await ticks.evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().toJSON()));
    for (let i = 1; i < boxes.length; i++) {
      expect(boxes[i].left >= boxes[i - 1].right || boxes[i].top !== boxes[i - 1].top).toBe(true);
    }
    await ticks.filter({ hasText: '2056' }).click();
    await expect(page.locator('.pen-year')).toContainText('2056');
  });

  test(lang + ' · раскрытое описание карты оставляет уровни доступными', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(base + '/map');
    await page.locator('.mapapp-title summary').press('Enter');
    await expect(page.locator('.mapapp-title p')).toBeVisible();
    for (const control of await page.locator('.mapapp-primary button').all()) {
      await control.focus();
      expect(await control.evaluate(el => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(x + width / 2, y + height / 2));
      })).toBe(true);
    }
  });
}
