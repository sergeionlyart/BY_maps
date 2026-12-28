import { test, expect, type Page } from '@playwright/test';

/**
 * Страница /research/urban-overhang (INF-12): загрузка без ошибок,
 * секции и фолбэк-таблицы, deep-link ?city=,
 * переключение кейсов, BE-паритет, мобильный без горизонтального скролла.
 */

const ci = { tag: '@ci' };

async function expectCityFrame(page: Page) {
  // После декодирования сетки React монтирует canvas, кадр рисуется в следующем эффекте.
  const canvas = page.locator('.urban-canvas-wrap canvas');
  await expect(canvas).toBeVisible({ timeout: 10_000 });
  await expect.poll(() => canvas.evaluate((el: HTMLCanvasElement) => {
    const pixels = el.getContext('2d')!.getImageData(0, 0, el.width, el.height).data;
    return pixels.some((channel, i) => i % 4 === 3 && channel !== 0);
  }), { message: 'Ожидается непустой кадр застройки города' }).toBe(true);
}

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('response', (r) => {
    if (r.status() >= 400 && !r.url().includes('favicon')) {
      errors.push(`${r.status()} ${r.url()}`);
    }
  });
  return errors;
}

test('загрузка: счётчики, все секции, канва героя, без ошибок', ci, async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/research/urban-overhang');
  await expect(page.locator('h1')).toContainText('Цена пустеющей карты');
  await expect(page.locator('.stat-tile').first()).toBeVisible();
  for (const id of ['sled', 'scatter', 'clock', 'core-edge', 'roads', 'pairs', 'confidence', 'counterexample', 'limits']) {
    await expect(page.locator(`#${id}`)).toHaveCount(1);
  }
  await expectCityFrame(page);
  expect(errors).toEqual([]);
});

test('deep-link ?city= восстанавливает выбор; выбор сразу попадает в ссылки смены языка', ci, async ({ page }) => {
  await page.goto('/research/urban-overhang?city=c-minsk');
  await expect(page.locator('.urban-controls select').first()).toHaveValue('c-minsk');
  // смена кейса меняет город и URL
  await page.getByRole('button', { name: /Северо-восток/ }).first().click();
  await expect(page).toHaveURL('/research/urban-overhang?city=c-krychau');
  await expect(page.locator('.lang-switch a[hreflang="be"]')).toHaveAttribute(
    'href', '/be/research/urban-overhang?city=c-krychau',
  );
});

test('фолбэк-таблицы открываются (текстовая альтернатива)', ci, async ({ page }) => {
  await page.goto('/research/urban-overhang');
  // Секции и их таблицы монтируются после загрузки urban_overhang.json.
  for (const id of ['sled', 'scatter', 'clock', 'core-edge', 'roads', 'confidence']) {
    const details = page.locator(`section:has(#${id}) details.urban-fallback`);
    const tables = details.locator('table');
    await expect(tables).toHaveCount(id === 'core-edge' ? 2 : 1, { timeout: 10_000 });
    await details.locator('summary').click();
    for (const table of await tables.all()) {
      const firstCell = table.locator('tbody tr td').first();
      await expect(firstCell).toBeVisible();
      await expect(firstCell).not.toBeEmpty();
    }
  }
  const years = page.locator('section:has(#sled) details.urban-fallback tbody tr td:first-child');
  await expect(years.first()).toHaveText('1975');
  await expect(years.last()).toHaveText('2020');
});

test('контрпример и ограничения присутствуют (обязательные блоки)', ci, async ({ page }) => {
  await page.goto('/research/urban-overhang');
  await expect(page.locator('#counterexample + p, section:has(#counterexample) p').first())
    .toContainText('контрпример');
  await expect(page.locator('section:has(#limits) li').first()).toBeVisible();
  // атрибуции источников видимы
  await expect(page.locator('.attribution')).toContainText('OpenStreetMap');
  await expect(page.locator('.attribution')).toContainText('GHS-BUILT-S');
});

test('BE-паритет: /be/research/urban-overhang рендерится и переключатель жив', ci, async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/be/research/urban-overhang');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('.stat-tile').first()).toBeVisible();
  await expectCityFrame(page);
  const layer = page.locator('section:has(#sled)').getByRole('button', { name: 'Начное святло' });
  await layer.click();
  await expect(layer).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.urban-canvas-wrap canvas')).toHaveAccessibleName(/Начное святло/);
  expect(errors).toEqual([]);
});

for (const base of ['', '/be']) {
  test(base + '/research/urban-overhang · мобильный ползунок помещается на странице', ci, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(base + '/research/urban-overhang');
    const slider = page.locator('#uf-epoch');
    await expect(slider).toBeVisible();
    expect((await slider.boundingBox())!.width).toBeGreaterThanOrEqual(240);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
    await slider.press('Home');
    await expect(slider).toHaveAttribute('aria-valuetext', '1975');
    await slider.press('End');
    await expect(slider).toHaveAttribute('aria-valuetext', '2020');
  });
}
