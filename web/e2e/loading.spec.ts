import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('by-maps-analytics-consent', 'denied'));
});

for (const slug of ['aging', 'pension']) {
  test(slug + ' · имена без полной базы населения', async ({ page }) => {
    const paths: string[] = [];
    page.on('request', request => paths.push(new URL(request.url()).pathname));
    await page.goto('/be/research/' + slug + '?sel=r-homielski');
    await expect(page.locator('main')).toContainText('Гомельскі раён');
    expect(paths).toContain('/data/territory-names.json');
    expect(paths).not.toContain('/data/data.json');
  });
}

test('карта сохраняет последний выбор, пока грузится прогноз', async ({ page }) => {
  let release!: () => void;
  const wait = new Promise<void>(resolve => { release = resolve; });
  let calls = 0;
  await page.route('**/forecast.json', async route => {
    calls++;
    await wait;
    await route.continue();
  });
  await page.goto('/map');
  const year = page.locator('.timebar input');
  await expect(page.locator('.map-canvas canvas')).toBeVisible();
  expect(calls).toBe(0);
  await year.fill('2036');
  await expect.poll(() => calls).toBe(1);
  await expect(page.locator('.year-display')).toContainText('2019');
  await year.fill('1989');
  const loaded = page.waitForResponse('**/forecast.json');
  release();
  await loaded;
  await expect(year).toHaveValue('1989');
  await year.fill('2051');
  await expect(page.locator('.year-display')).toContainText('2051');
  expect(calls).toBe(1);
});

test('grid · на первом шаге загружается один растр, маска только на втором', async ({ page }) => {
  const paths: string[] = [];
  page.on('request', request => paths.push(new URL(request.url()).pathname));
  await page.goto('/research/grid');
  await expect.poll(() => paths.filter(p => p.endsWith('.webp'))).toEqual(['/data/grid_frames/pop_1975.webp']);
  await expect(page.locator('.gv-story-body')).not.toBeEmpty();
  expect(paths.filter(p => p.endsWith('.geojson'))).toEqual([]);
  expect(paths.filter(p => p.endsWith('.webp'))).toEqual(['/data/grid_frames/pop_1975.webp']);
  await page.getByRole('button', { name: /дальше/ }).click();
  await expect.poll(() => paths.filter(p => p.includes('story_rule500'))).toHaveLength(1);
  expect(paths.some(p => /river_buffer|story_matrix/.test(p))).toBe(false);
  await page.locator('.gv-mode-switch button', { hasText: 'Свободно' }).click();
  await expect.poll(() => paths.includes('/data/geo/adm2.geojson')).toBe(true);
  expect(paths).not.toContain('/data/geo/adm1.geojson');
});

test('городской раздел · контур загружается при приближении к карте', async ({ page }) => {
  const paths: string[] = [];
  page.on('request', request => paths.push(new URL(request.url()).pathname));
  await page.goto('/research/urban-overhang');
  const section = page.locator('#confidence');
  await expect(section).toBeAttached();
  expect(paths).not.toContain('/data/geo/adm1.geojson');
  await section.scrollIntoViewIfNeeded();
  await expect.poll(() => paths.includes('/data/geo/adm1.geojson')).toBe(true);
});
