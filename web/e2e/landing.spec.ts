import { expect, test } from '@playwright/test';
import { RESEARCH } from '../lib/research';

for (const base of ['', '/be']) {
  test((base || '/') + ' · сетка по ширине контейнера и доступ ко всем публикациям', async ({ page }) => {
    await page.goto(base || '/');
    const title = page.locator('h1.land-title');
    const grid = page.locator('.land-sujet-grid');
    const cards = grid.locator('.land-sujet');
    await expect(cards).toHaveCount(4);
    for (const width of [360, 390, 535, 536, 768, 1024, 1047, 1048, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      const { available, columns, overflow } = await grid.evaluate(el => ({
        available: el.clientWidth,
        columns: getComputedStyle(el).gridTemplateColumns.split(' ').length,
        overflow: document.documentElement.scrollWidth > innerWidth,
      }));
      expect(overflow, String(width)).toBe(false);
      expect(columns, String(width)).toBe(available < 496 ? 1 : available < 1008 ? 2 : 4);
      if (width === 390 || width === 1440) {
        await expect(title).toHaveCSS('font-size', width === 390 ? '30px' : '52px');
      }
    }
    const featured = page.locator('.land-research a.card');
    await expect(featured).toHaveCount(2);
    for (const [i, slug] of ['aging', 'grid'].entries()) {
      await expect(featured.nth(i)).toHaveAttribute('href', base + '/research/' + slug);
      await expect(featured.nth(i).locator('.card-ver')).toHaveText('Пакет v' + RESEARCH.find(r => r.slug === slug)!.artifact!.version);
    }
    await expect(page.locator('.land-about a[href="' + base + '/author"]')).toBeVisible();
    await expect(page.locator('.land-verify a')).toHaveAttribute('href', base + '/artifacts');
    await page.locator('.land-section-heading a').click();
    await expect(page).toHaveURL(base + '/research');
    const published = RESEARCH.filter(r => r.status === 'published');
    const links = page.locator('.research-index a.card');
    expect(await links.evaluateAll(items => items.map(el => el.getAttribute('href'))))
      .toEqual(published.map(r => base + '/research/' + r.slug));
    await expect(links.locator('a')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: /В плане работ|У плане работ/ }))
      .toHaveCount(RESEARCH.some(r => r.status === 'planned') ? 1 : 0);
  });

  test((base || '/') + ' · фокус остаётся видимым до выбора аналитики', async ({ page, browserName }) => {
    await page.setViewportSize({ width: 360, height: 704 });
    await page.goto(base || '/');
    const banner = page.locator('.analytics-consent');
    await expect(banner).toBeVisible();
    const all = page.locator('.land-section-heading a');
    await expect(all).toHaveAccessibleName(base ? 'Усе 14 даследаванняў' : 'Все 14 исследований');
    // В WebKit переход по ссылкам по умолчанию требует Option+Tab.
    const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    await page.locator('.land-hero .btn').last().focus();
    for (const target of await page.locator('.land-sujet, .land-section-heading a, .land-research a.card, .land-districts a, .land-verify a, .land-about a, .site-footer a').all()) {
      await page.keyboard.press(tab);
      await expect(target).toBeFocused();
      await expect(target).toHaveCSS('outline-style', 'solid');
      await expect.poll(() => target.evaluate(el => {
        const r = el.getClientRects()[0];
        return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
      })).toBe(true);
    }
    await expect(banner).toBeVisible();
  });
}
