import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page, isMobile }) => {
  if (!isMobile) await page.setViewportSize({ width: 1440, height: 960 });
  await page.addInitScript(() => localStorage.setItem('by-maps-analytics-consent', 'denied'));
});

// Загрузка геометрии MapLibre асинхронна. Сначала проверяем, что в точку
// попал нужный полигон, а не наложенный на него круг города или пустой слой.
async function hoverTerritory(page: Page, x: number, y: number, name: RegExp) {
  const canvas = page.locator('.map-canvas canvas');
  await expect(canvas).toBeVisible();
  const box = (await canvas.boundingBox())!;
  const point = { x: Math.round(box.x + x * box.width), y: Math.round(box.y + y * box.height) };
  await expect.poll(async () => {
    await page.mouse.move(point.x, point.y);
    return (await page.locator('.map-tooltip .tt-name').allTextContents())[0] ?? '';
  }, { timeout: 10_000, message: 'Геометрия района под курсором — ' + page.url() }).toMatch(name);
  return point;
}

for (const [path, label, unit] of [
  ['/map', 'Без городских центров', 'чел./км²'],
  ['/be/map', 'Без гарадскіх цэнтраў', 'чал./км²'],
]) {
  test(`${path}: плотность Гомельского района без центра в 2019 году`, { tag: '@ci' }, async ({ page, isMobile }) => {
    test.skip(isMobile, 'Наведение на карту и развёрнутая боковая панель требуют десктопного режима');
    await page.goto(`${path}?sel=r-homielski`);
    await expect(page.locator('.timebar input')).toHaveValue('2019');
    const card = page.locator('.side .stat-tile').filter({ hasText: label });
    await expect(card.locator('.st-value')).toHaveText('35,7');
    await hoverTerritory(page, 0.752, 0.77, path === '/map' ? /^Гомельский район$/ : /^Гомельскі раён$/);
    await expect.soft(page.locator('.map-tooltip .tt-val')).toContainText(`35,7 ${unit}`);
    await expect(page.locator('.map-legend .lg-row').filter({ has: page.locator('.lg-swatch') }).last())
      .toHaveText(/≥\s*35$/);
  });
}

for (const [path, adjusted, localeNotice, modelNotice] of [
  ['/map', 'скорректированный', /^(Скорректированный ряд|Поправка действует)/, /^Прогноз районов/],
  ['/be/map', 'скарэктаваны', /^(Скарэктаваны рад|Папраўка дзейнічае)/, /^Прагноз раёнаў/],
] as const) {
  test(`${path}: оба пояснения прогноза районов видны без наложения`, async ({ page, isMobile }) => {
    await page.goto(path);
    const year = page.locator('.timebar input');
    await expect(year).toHaveAttribute('max', '2075');
    await year.fill('2036');
    const settings = page.locator('.sheet-open-btn');
    if (isMobile) {
      await settings.tap();
      await expect(settings).toHaveAttribute('aria-expanded', 'true');
    }
    await page.getByRole('button', { name: adjusted, exact: true }).click();
    if (isMobile) {
      await page.locator('.mapapp-secondary .sheet-close').tap();
      await expect(settings).toHaveAttribute('aria-expanded', 'false');
      await expect(page.locator('.mapapp-secondary')).not.toBeInViewport();
    }
    const row = page.locator('.map-notice').filter({ hasText: localeNotice });
    const model = page.locator('.map-notice').filter({ hasText: modelNotice });
    await expect(row).toBeInViewport({ ratio: 1 });
    await expect(model).toBeInViewport({ ratio: 1 });
    const a = (await row.boundingBox())!;
    const b = (await model.boundingBox())!;
    expect(a.y + a.height <= b.y || b.y + b.height <= a.y).toBe(true);
    const zoom = (await page.locator('.maplibregl-ctrl-zoom-out').boundingBox())!;
    expect(a.x + a.width).toBeLessThan(zoom.x);
  });
}

test('Гродненская область в 2036 году меняет заливку при смене ряда без движения ползунка', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Сравниваем заливку под курсором на десктопе');
  await page.goto('/map');
  const year = page.locator('.timebar input');
  await expect(year).toHaveAttribute('max', '2075');
  await page.getByRole('button', { name: 'Области', exact: true }).click();
  await year.fill('2036');
  await expect(page.locator('.forecast-scenarios')).toBeVisible();
  // После появления панели прогноза меняется высота карты. Берём
  // точку в глубине области, вдали от границы и кругов городов.
  const hoverGrodno = () => hoverTerritory(page, 0.28, 0.5, /Гродненская область/);
  const point = await hoverGrodno();
  await expect(page.locator('.map-tooltip .tt-val')).toContainText('35,4 чел./км²');

  // Проверяем переход через порог 35 по маленькому участку заливки
  // внутри области, независимо от палитры и без эталонного скриншота.
  const sample = () => page.screenshot({
    clip: { x: point.x - 3, y: point.y - 3, width: 6, height: 6 },
  });
  const official = await sample();
  await page.getByRole('button', { name: 'скорректированный', exact: true }).click();
  await hoverGrodno();
  await expect(page.locator('.map-tooltip .tt-val')).toContainText('34,6 чел./км²');
  await expect.poll(async () => (await sample()).equals(official)).toBe(false);
  await page.getByRole('button', { name: 'официальный', exact: true }).click();
  await expect.poll(async () => (await sample()).equals(official)).toBe(true);
  await expect(year).toHaveValue('2036');
});

test('Гомельский район: значения прогноза и база в обоих режимах', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Сверяем подсказку под курсором с открытой карточкой на десктопе');
  await page.goto('/map?sel=r-homielski');
  const year = page.locator('.timebar input');
  await expect(year).toHaveAttribute('max', '2075');
  // Дожидаемся исходного масштаба до изменения высоты карты панелью прогноза.
  const hover = () => hoverTerritory(page, 0.752, 0.77, /Гомельский район/);
  await hover();
  await year.fill('2036');
  const card = page.locator('.side .forecast-tile');
  const tip = page.locator('.map-tooltip .tt-val');
  await expect(card.locator('.st-value')).toHaveText('61 890');
  await expect(card).toContainText('31,4 чел./км²');
  await expect(page.locator('.side .st-label').filter({ hasText: 'В центре' })).toContainText('2026');
  await hover();
  await expect(tip).toContainText('61 890 чел. · 31,4 чел./км²');
  await page.getByRole('button', { name: 'Изменение', exact: true }).click();
  await page.locator('.base-year').selectOption('2019');
  await hover();
  await expect(card).toContainText('-12,3% к 2019');
  await expect(tip).toContainText('61 890 чел. · -12,3% к 2019');
  await page.getByRole('button', { name: 'Весь район', exact: true }).click();
  await hover();
  await expect(card.locator('.st-value')).toHaveText('539 182');
  await expect(card).toContainText('-7,2% к 2019');
  await expect(tip).toContainText('539 182 чел. · -7,2% к 2019');
});
