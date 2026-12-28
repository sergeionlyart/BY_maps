import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page, baseURL }) => {
  await page.addInitScript(() => localStorage.setItem('by-maps-analytics-consent', 'denied'));
  const origin = new URL(baseURL!).origin;
  await page.route(url => /^https?:$/.test(url.protocol) && url.origin !== origin, route => route.abort());
});

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([]);
});

async function openSettings(page: Page, isMobile: boolean) {
  if (isMobile) {
    const button = page.locator('.sheet-open-btn');
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
  }
  return page.locator('.mapapp-secondary');
}

for (const [path, resource, retry, name] of [
  ['/map', 'data.json', 'Повторить', 'Гомельский район'],
  ['/be/map', 'geo/adm2.geojson', 'Паўтарыць', 'Гомельскі раён'],
]) {
  test(`${path}: после сбоя ${resource} повтор открывает район из ссылки`, async ({ page }) => {
    await page.route('**/data/' + resource, route => route.fulfill(
      resource === 'data.json' ? { status: 503, body: '{}' } : { status: 200, body: '{' },
    ), { times: 1 });
    const url = path + '?sel=r-homielski';
    await page.goto(url);
    const alert = page.locator('.map-wrap .map-retry[role="alert"]');
    await expect(alert).toBeVisible();
    await expect(page).toHaveURL(url);
    await alert.getByRole('button', { name: retry, exact: true }).click();

    await expect(page.locator('.side .terr-title')).toHaveText(name);
    await expect(page.locator('.side .terr-title')).toBeInViewport();
    await expect(page.locator('.map-canvas canvas')).toBeVisible();
    await expect(page).toHaveURL(url);
    await expect(alert).toHaveCount(0);
  });
}

test('недоступный прогноз оставляет исторические годы, повтор сохраняет год и карту', async ({ page, isMobile }) => {
  await page.route('**/data/forecast.json', route => route.abort(), { times: 1 });
  await page.goto('/map');
  const year = page.locator('.timebar input');
  await expect(year).toHaveAttribute('max', '2075');
  await year.fill('2036');
  await expect(year).toHaveAttribute('max', '2026');
  await year.fill('1989');
  const canvas = (await page.locator('.map-canvas canvas').elementHandle())!;
  const settings = await openSettings(page, isMobile);
  const alert = settings.locator('.map-retry[role="alert"]');
  await alert.getByRole('button', { name: 'Повторить', exact: true }).click();

  await expect(year).toHaveAttribute('max', '2075');
  await expect(year).toHaveValue('1989');
  await expect(alert).toHaveCount(0);
  expect(await canvas.evaluate(node => node.isConnected)).toBe(true);
});

test('граница загружается по запросу, после повтора переключается без новой загрузки', async ({ page, isMobile }) => {
  let requests = 0;
  await page.route('**/data/geo/border1921.geojson', route => {
    requests++;
    return requests === 1 ? route.fulfill({ status: 503, body: '{}' }) : route.continue();
  });
  await page.goto('/map');
  const year = page.locator('.timebar input');
  await expect(year).toHaveAttribute('max', '2075');
  await year.fill('1959');
  const canvas = (await page.locator('.map-canvas canvas').elementHandle())!;
  const settings = await openSettings(page, isMobile);
  const border = settings.getByRole('checkbox', { name: 'граница 1921–1939' });
  await expect(border).not.toBeChecked();
  expect(requests).toBe(0);
  await border.check();
  const alert = settings.locator('.map-retry[role="alert"]');
  await expect(alert).toBeVisible();
  expect(requests).toBe(1);
  await alert.getByRole('button', { name: 'Повторить', exact: true }).click();

  const messages = settings.locator('.map-retry, [role="status"]');
  await expect(messages).toHaveCount(0);
  await expect(border).toBeChecked();
  expect(requests).toBe(2);
  await border.uncheck();
  await border.check();
  await expect(messages).toHaveCount(0);
  await expect(year).toHaveValue('1959');
  expect(await canvas.evaluate(node => node.isConnected)).toBe(true);
  expect(requests).toBe(2);
});

test('методика открывается после сетевой ошибки без потери фокуса', async ({ page, isMobile }) => {
  await page.route('**/content/methods/be/map.md', route => route.abort(), { times: 1 });
  await page.goto('/be/map');
  await expect(page.getByRole('slider')).toBeVisible();
  const settings = await openSettings(page, isMobile);
  const open = settings.getByRole('button', { name: 'Пра даныя і методыку' });
  await open.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Пра даныя і методыку' });
  await expect(dialog.getByRole('alert')).toBeVisible();
  await dialog.getByRole('button', { name: 'Паўтарыць' }).press('Enter');
  await expect(dialog.getByRole('link').first()).toBeVisible();
  await expect(dialog.locator('.drawer-close')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
});
