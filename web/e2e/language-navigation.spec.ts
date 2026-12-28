import { expect, test, type Page } from '@playwright/test';
import { releaseFor } from '../lib/releases';
import { RESEARCH } from '../lib/research';
import be from '../lib/be-dict';

async function switchTo(page: Page, lang: 'ru' | 'be', href: string) {
  const menu = page.locator('.nav-burger');
  if (await menu.isVisible()) await menu.click();
  const link = page.locator('.lang-switch a').filter({ hasText: lang === 'be' ? 'BY' : 'RU' });
  await expect(link).toHaveAttribute('href', href);
  await link.click();
  await expect(page).toHaveURL(href);
  await expect(page.locator('html')).toHaveAttribute('lang', lang);
}

test('баннер и язык документа соответствуют странице до и после смены языка', async ({ page }) => {
  const tracking: string[] = [];
  await page.route('https://www.googletagmanager.com/**', route => {
    tracking.push(route.request().url());
    return route.abort();
  });
  await page.goto('/be');
  await expect(page.locator('html')).toHaveAttribute('lang', 'be');
  const consent = page.locator('.analytics-consent');
  await expect(consent).toHaveAccessibleName('Налады аналітыкі');
  await expect(consent.getByRole('button', { name: 'Дазволіць' })).toBeVisible();
  await switchTo(page, 'ru', '/');
  await expect(consent).toHaveAccessibleName('Настройки аналитики');
  await switchTo(page, 'be', '/be');
  await consent.getByRole('button', { name: 'Адхіліць' }).click();
  await expect(consent).toHaveCount(0);
  await page.reload();
  await expect(consent).toHaveCount(0);
  expect(tracking).toEqual([]);
});

test.describe('сохранение выбора при смене языка', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('by-maps-analytics-consent', 'denied'));
  });

  test('история сохраняет шаг из ссылки и после перехода к следующему шагу', async ({ page, isMobile }) => {
    await page.goto('/research/grid?story=5');
    const step = page.locator('.gv-story-step-no');
    await expect(step).toContainText('5');
    await switchTo(page, 'be', '/be/research/grid?story=5');
    await expect(step).toContainText('5');
    await switchTo(page, 'ru', '/research/grid?story=5');
    await expect(step).toContainText('5');
    await page.locator('.gv-story-nav .primary').click();
    // Не ждём изменения href, чтобы не скрыть устаревший шаг при быстром нажатии.
    if (isMobile) await page.locator('.nav-burger').click();
    await page.locator('.lang-switch a[hreflang="be"]').click();
    await expect(page).toHaveURL('/be/research/grid?story=6');
    await expect(step).toContainText('6');
  });

  for (const lang of ['ru', 'be'] as const) {
    test(lang + ' · район → старение → пакет → возврат на карту', { tag: '@ci' }, async ({ page, isMobile }) => {
      const by = lang === 'be';
      const base = by ? '/be' : '';
      const district = by ? 'Гомельскі раён' : 'Гомельский район';
      const sel = '?sel=r-homielski';
      const map = base + '/map' + sel;
      const study = base + '/research/aging' + sel;
      const artifact = base + '/artifacts/aging';
      const title = page.locator('.side .terr-title');
      await page.goto(map);
      await expect(page.locator('.map-canvas canvas')).toBeVisible();
      await expect(title).toHaveText(district);
      if (isMobile) await expect(page.locator('.side')).toHaveClass(/sheet-open/);
      const tabs = page.locator('.side-tabs');
      await tabs.getByRole('button', { name: by ? 'Урбанізацыя' : 'Урбанизация' }).click();
      await expect(page.locator('.side .src-note a')).toHaveAttribute('href', base + '/research/zipf');
      await tabs.getByRole('button', { name: by ? 'Тэрыторыя' : 'Территория' }).click();
      const links = page.locator('.side a[href*="/research/"]');
      await expect(links).toHaveCount(5);
      for (const slug of ['aging', 'wages', 'access', 'migration', 'nightlights']) {
        await expect(links.and(page.locator(`a[href="${base}/research/${slug}${sel}"]`))).toHaveCount(1);
      }
      await page.locator(`.side a[href="${study}"]`).click();
      await expect(page).toHaveURL(study);
      const option = page.locator('select option[value="r-homielski"]:checked');
      await expect(option).toHaveText(district);
      await switchTo(page, by ? 'ru' : 'be', (by ? '' : '/be') + '/research/aging' + sel);
      await expect(option).toHaveText(by ? 'Гомельский район' : 'Гомельскі раён');
      await switchTo(page, lang, study);
      await expect(option).toHaveText(district);

      const current = releaseFor('aging');
      const link = page.locator(`.page-breadcrumb a[href="${artifact}"]`);
      await expect(link).toContainText('v' + current.version);
      await link.click();
      await expect(page).toHaveURL(artifact);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('main h1')).toHaveText(by ? 'Пакет: Старэнне раёнаў' : 'Пакет: Старение районов');
      const zip = page.locator('main a[download]').first();
      await expect(zip).toHaveAttribute('href', current.href);
      await expect(zip).toContainText(current.file);
      await expect(await page.request.head(current.href)).toBeOK();

      await page.goBack();
      await expect(page).toHaveURL(study);
      await expect(option).toHaveText(district);
      await page.locator(`.chart-title a[href="${map}"]`).click();
      await expect(page).toHaveURL(map);
      await expect(title).toHaveText(district);
      await expect(title).toBeInViewport();
    });
  }

  test('прямой вход в исследование и смена выбранного района', async ({ page }) => {
    await page.goto('/research/aging?sel=r-homielski');
    const select = page.locator('select').filter({ has: page.locator('option[value="r-homielski"]') });
    await expect(select).toHaveValue('r-homielski');
    await switchTo(page, 'be', '/be/research/aging?sel=r-homielski');
    await select.selectOption('r-svislacki');
    await switchTo(page, 'ru', '/research/aging?sel=r-svislacki');
    await expect(select).toHaveValue('r-svislacki');
    await expect(page.locator('.chart-title a[href="/map?sel=r-svislacki"]')).toBeVisible();
    const menu = page.locator('.nav-burger');
    if (await menu.isVisible()) await menu.click();
    await page.locator('.site-links a[href="/map?sel=r-svislacki"]').click();
    await expect(page.locator('.terr-title')).toHaveText('Свислочский район');
  });

  test('быстрое переключение после выбора района в пенсионной модели', async ({ page, isMobile }) => {
    await page.goto('/research/pension?sel=r-homielski');
    await expect(page.locator('.pen-counter-value')).toBeVisible();
    if (isMobile) await page.locator('.pen-sheet-handle').click();
    await page.locator('select[aria-label="район"]').selectOption('r-svislacki');
    if (isMobile) await page.locator('.nav-burger').click();
    await page.locator('.lang-switch a[hreflang="be"]').click();
    await expect(page).toHaveURL(/\/be\/research\/pension\?.*sel=r-svislacki/);
    await expect(page.locator('.terr-title')).toContainText('Свіслацкі раён');
  });

  test('метки методологии, якорь, карточки и пакет grid на белорусском', async ({ page }) => {
    await page.goto('/methodology#podrobno');
    await switchTo(page, 'be', '/be/methodology#podrobno');
    await expect(page.locator('article.content').first().locator('.chip-tag')).toHaveText([
      'Даныя', 'Разлік', 'Мадэль', 'Інтэрпрэтацыя', 'Разлік', 'Мадэль',
    ]);
    await page.goto('/be');
    const highlights = page.locator('.land-research a.card');
    await expect(highlights).toHaveCount(2);
    await expect(highlights.locator('p')).toHaveText([
      'У якіх раёнах натуральныя страты захаваюцца нават без міграцыі?',
      'Як змянялася шчыльнасць насельніцтва з 1975 па 2020 год?',
    ]);
    await page.locator('.land-research a[href="/be/research"]').click();
    await expect(page).toHaveURL('/be/research');
    for (const { slug, title, question } of RESEARCH.filter(r => r.status === 'published')) {
      const card = page.locator('a.card[href="/be/research/' + slug + '"]');
      await expect(card.locator('.card-title')).toHaveText(be[title]);
      await expect(card.locator('p')).toHaveText(be[question]);
    }
    await page.goto('/be/artifacts/grid');
    await expect(page.locator('h1')).toHaveText('Пакет: Палатно');
    await expect(page.locator('.page-lead')).toContainText('Карта рассялення');
    await expect(page.locator('a[href^="/be/artifacts/"][href*=".zip"], a[href^="/be/data/"]')).toHaveCount(0);
    await expect(page.locator('a[href^="/artifacts/"][href$=".zip"]').first()).toBeVisible();
  });
});
