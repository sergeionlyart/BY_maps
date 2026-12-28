import { expect, test, type Page } from '@playwright/test';

const key = 'by-maps-analytics-consent';

async function commands(page: Page) {
  return page.evaluate(() => {
    const { dataLayer } = window as Window & { dataLayer?: IArguments[] };
    return dataLayer?.map(args => Array.from(args)) ?? [];
  });
}

test.beforeEach(async ({ page }) => {
  // Тесты не должны попадать в настоящую статистику.
  await page.route(/https?:\/\/([^/]+\.)?(googletagmanager\.com|google-analytics\.com)\//, route =>
    route.fulfill({ contentType: 'application/javascript', body: '' }));
});

test('прежнее разрешение на просмотры не включает действия, отказ сохраняется', async ({ page }) => {
  await page.goto('/artifacts');
  await page.evaluate(k => localStorage.setItem(k, 'granted'), key);
  await page.reload();
  await page.getByRole('button', { name: 'Отклонить' }).click();
  await page.goto('/be/map');
  await page.locator('.map-selection select').selectOption('r-homielski');
  await expect(page.locator('.analytics-consent')).toHaveCount(0);
  expect(await commands(page)).toEqual([]);
  await expect(page.locator('script[src*="googletagmanager"]')).toHaveCount(0);
});

test('учитывается только новый выбор района после согласия, без параметров карты', async ({ page }) => {
  await page.goto('/map?example=private#example');
  const picker = page.locator('.map-selection select');
  await picker.selectOption('r-homielski');
  expect(await commands(page)).toEqual([]);
  await page.getByRole('button', { name: 'Разрешить' }).click();
  await expect.poll(async () => (await commands(page)).map(c => c[0])).toEqual(['js', 'config']);
  await picker.selectOption('BY-VI');
  await picker.selectOption('r-homielski');
  await picker.selectOption('r-homielski');
  const queue = await commands(page);
  expect(queue.slice(2)).toEqual([['event', 'district_select', {
    page_location: new URL('/map', page.url()).href, page_language: 'ru',
  }]]);
  expect(JSON.stringify(queue)).not.toMatch(/private|example|sel=|homielski/);
  await page.reload();
  await expect(picker).toHaveValue('r-homielski');
  await expect.poll(async () => (await commands(page)).map(c => c[0])).toEqual(['js', 'config']);
});

test('переход к пакету и клик по ZIP различаются даже при отмене загрузки', async ({ page }) => {
  await page.goto('/be/artifacts');
  await page.getByRole('button', { name: 'Дазволіць' }).click();
  await expect.poll(async () => (await commands(page)).length).toBe(2);
  const target = page.locator('main a[href="/be/artifacts/aging"]').first();
  await target.press('Enter');
  await expect(page).toHaveURL('/be/artifacts/aging');
  const zip = page.locator('a[download]').first();
  await zip.evaluate(a => a.addEventListener('click', event => event.preventDefault(), { once: true }));
  await zip.click();
  const origin = new URL(page.url()).origin;
  expect((await commands(page)).slice(2)).toEqual([
    ['event', 'data_click', { page_location: origin + '/be/artifacts', page_language: 'be' }],
    ['event', 'zip_click', { page_location: origin + '/be/artifacts/aging', page_language: 'be' }],
  ]);
});

test('при закрытом хранилище разрешение действует до перезагрузки', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new DOMException('Blocked', 'SecurityError'); },
  }));
  await page.goto('/artifacts');
  const allow = page.getByRole('button', { name: 'Разрешить' });
  await allow.click();
  await expect.poll(async () => (await commands(page)).length).toBe(2);
  await page.reload();
  await expect(allow).toBeVisible();
  expect(await commands(page)).toEqual([]);
});
