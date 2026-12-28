import { expect, test, type Locator, type Page } from '@playwright/test';

const sizes = [[360, 800], [390, 844], [768, 1024], [1440, 900]] as const;
const locales = [
  { path: '/map', decline: 'Отклонить', allow: 'Разрешить', method: 'О данных и методике' },
  { path: '/be/map', decline: 'Адхіліць', allow: 'Дазволіць', method: 'Пра даныя і методыку' },
];

async function interceptAnalytics(page: Page) {
  const requests: string[] = [];
  await page.route(/https?:\/\/([^/]+\.)?(googletagmanager\.com|google-analytics\.com)\//, route => {
    requests.push(route.request().url());
    return route.fulfill({ contentType: 'application/javascript', body: '' });
  });
  return requests;
}

// Вхождения во viewport недостаточно, если над ползунком есть другой слой.
async function reachable(element: Locator) {
  await expect(element).toBeInViewport({ ratio: 1 });
  await expect(element).toBeEnabled();
  expect(await element.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return [0.1, 0.5, 0.9].every(part =>
      el.contains(document.elementFromPoint(rect.x + rect.width * part, rect.y + rect.height / 2)));
  })).toBe(true);
}

for (const { path, decline, allow, method } of locales) {
  for (const [width, height] of sizes) {
    test(path + ' · первый визит по sel, ' + width + ' px', async ({ page }) => {
      await page.setViewportSize({ width, height });
      const requests = await interceptAnalytics(page);
      await page.goto(path + '?sel=r-homielski');
      await expect(page.locator('.side .terr-title')).toBeInViewport();
      const slider = page.getByRole('slider');
      const picker = page.locator('.map-selection select');
      await expect(picker).toHaveValue('r-homielski');
      const no = page.getByRole('button', { name: decline, exact: true });
      const yes = page.getByRole('button', { name: allow, exact: true });
      for (const control of [picker, slider, no, yes]) await reachable(control);
      const a = (await no.boundingBox())!;
      const b = (await yes.boundingBox())!;
      expect(a.height).toBeGreaterThanOrEqual(44);
      expect(a.height).toBe(b.height);
      expect(Math.abs(a.width - b.width)).toBeLessThan(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await slider.press('ArrowLeft');
      await expect(slider).toHaveValue('2018');
      expect(requests).toEqual([]);
      await no.click();
      await expect(no).toHaveCount(0);
      await expect(slider).toHaveValue('2018');
      await page.reload();
      await expect(page.locator('.side .terr-title')).toBeInViewport();
      await expect(yes).toHaveCount(0);
      expect(requests).toEqual([]);
    });
  }

  test(path + ' · клавиатура, шторки, вложенная методика и возврат фокуса', { tag: '@ci' }, async ({ page, browserName }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path + '?sel=r-homielski');
    const card = page.locator('.side');
    const settings = page.locator('.sheet-open-btn');
    const picker = page.locator('.map-selection select');
    const slider = page.getByRole('slider');
    await expect(card.locator('.sheet-handle')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('.card-open-btn')).toBeFocused();
    await expect(card).toBeHidden();
    await settings.focus();
    await page.keyboard.press('Tab');
    await expect(picker).toBeFocused();
    // В WebKit переход с поля на кнопку требует Option+Tab.
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab');
    await expect(settings).toBeFocused();
    await page.keyboard.press('Enter');
    const panel = page.locator('.mapapp-secondary');
    await expect(panel.locator('.sheet-close')).toBeFocused();
    await expect(page.locator('.map-wrap')).toHaveAttribute('inert', '');
    await reachable(slider);
    const trigger = panel.getByRole('button', { name: method });
    await trigger.press('Enter');
    const drawer = page.getByRole('dialog', { name: method });
    await expect(drawer.locator('.drawer-close')).toBeFocused();
    await expect(drawer.getByRole('link').first()).toBeVisible();
    await page.keyboard.press('Shift+Tab');
    await expect(drawer.getByRole('link').last()).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(drawer.locator('.drawer-close')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await expect(panel).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(settings).toBeFocused();
    await expect(panel).toBeHidden();
    await expect(page.locator('.map-wrap')).not.toHaveAttribute('inert', '');
    await page.locator('.card-open-btn').press('Enter');
    await expect(card.locator('.sheet-handle')).toBeFocused();
    await slider.press('Escape');
    await expect(card).toBeHidden();
    await expect(slider).toBeFocused();
    const legend = page.locator('.map-legend-toggle');
    await legend.press('Enter');
    await expect(page.locator('.map-legend-close')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(legend).toBeFocused();
  });
}

test('скрипт аналитики загружается только после явного согласия', async ({ page }) => {
  const requests = await interceptAnalytics(page);
  await page.goto('/map');
  await expect(page.getByRole('slider')).toBeVisible();
  expect(requests).toEqual([]);
  await page.getByRole('button', { name: 'Разрешить' }).click();
  await expect.poll(() => requests.length).toBe(1);
  expect(requests[0]).toContain('googletagmanager.com/gtag/js');
});

test('меню сохраняет фокус, если карта из ссылки загрузилась позже', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let release!: () => void;
  const wait = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/data/data.json', async route => { await wait; await route.continue(); });
  await page.goto('/map?sel=r-homielski');
  const menu = page.locator('.nav-burger');
  await menu.press('Enter');
  const link = page.locator('.site-links a').first();
  await expect(link).toBeFocused();
  release();
  await expect(page.locator('.side')).toHaveClass(/sheet-open/);
  await expect(link).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(page.locator('.side')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.side')).toBeHidden();
});

test('последовательный выбор из списка сохраняет фокус, новая карточка видна с начала', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/be/map');
  const picker = page.locator('.map-selection select');
  await expect(picker).toBeEnabled();
  await picker.focus();
  // Используем нативный выбор независимо от системной реализации списка.
  for (const id of ['BY-VI', 'r-homielski']) {
    await picker.selectOption(id);
    await expect(picker).toHaveValue(id);
    await expect(picker).toBeFocused();
  }
  await expect(page).toHaveURL(/sel=/);
  await page.locator('.card-open-btn').press('Enter');
  await expect(page.locator('.side .terr-title')).toBeInViewport();
  await page.locator('.side-body').evaluate(el => { el.scrollTop = el.scrollHeight; });
  await picker.selectOption('BY-VI');
  await expect(page.locator('.side .terr-title')).toHaveText(/Віцебская/);
  await expect(page.locator('.side .terr-title')).toBeInViewport();
});

test('запрет localStorage не мешает отказаться от аналитики и пользоваться картой', async ({ page }) => {
  const requests = await interceptAnalytics(page);
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Storage blocked', 'SecurityError'); },
    });
  });
  await page.goto('/map');
  await expect(page.getByRole('slider')).toBeVisible();
  await page.getByRole('button', { name: 'Отклонить' }).press('Enter');
  await expect(page.locator('.analytics-consent')).toHaveCount(0);
  await page.getByRole('slider').press('ArrowRight');
  await expect(page.getByRole('slider')).toHaveValue('2020');
  expect(requests).toEqual([]);
});
