import { expect, test } from '@playwright/test';

for (const lang of ['ru', 'be'] as const) {
  test(`${lang} · шапка помещается в одну строку, язык доступен без раскрытия меню`, async ({ page }) => {
    const root = lang === 'ru' ? '' : '/be';
    await page.goto(root + '/research');
    const nav = page.locator('.site-nav');
    await expect(nav.locator('.site-brand')).toHaveAttribute('href', root || '/');
    await expect(nav.locator('.lang-switch [aria-current]')).toHaveAttribute('hreflang', lang);
    await expect(nav.locator('.site-links [aria-current]')).toHaveAttribute('href', root + '/research');
    const menu = nav.locator('.nav-burger');
    for (const width of [320, 360, 390, 768, 980, 981, 1024, 1161, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      const mobile = width <= 980;
      await expect(menu).toBeVisible({ visible: mobile });
      await expect(nav.locator('.site-links')).toBeVisible({ visible: !mobile });
      const controls = await nav.locator('a:visible, button:visible').evaluateAll(elements =>
        elements.map(el => {
          const box = el.getBoundingClientRect();
          return { width: box.width, height: box.height, mid: box.y + box.height / 2, right: box.right };
        }));
      expect(controls, String(width)).toHaveLength(mobile ? 4 : 10);
      for (const box of controls) {
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.right).toBeLessThanOrEqual(width);
        expect(Math.abs(box.mid - controls[0].mid), String(width)).toBeLessThan(1);
      }
    }
  });
}

test('переключение языка при закрытом меню сохраняет шаг, Escape возвращает фокус', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/research/grid?story=5');
  const menu = page.locator('.nav-burger');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  const be = page.locator('.lang-switch a[hreflang="be"]');
  await expect(be).toHaveAttribute('href', '/be/research/grid?story=5');
  await be.click();
  await expect(page).toHaveURL('/be/research/grid?story=5');
  await menu.press('Enter');
  const dialog = page.locator('.nav-panel[role=dialog]');
  const first = dialog.locator('.site-links a').first();
  await expect(first).toBeFocused();
  await expect(first).toHaveCSS('outline-style', 'solid');
  await expect(dialog.locator('.lang-switch a[hreflang="ru"]')).toHaveAttribute('href', '/research/grid?story=5');
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(page.locator('.site-links')).toBeHidden();
});
