import { test, expect } from '@playwright/test';

for (const lang of ['ru', 'be'] as const) {
  const root = lang === 'be' ? '/be' : '';
  const count = lang === 'be' ? '14 даследаванняў' : '14 исследований';
  const span = lang === 'be' ? '129 гадоў' : '129 лет';
  test(`${lang} — карточки, годы и метаданные публикаций`, async ({ page }) => {
    for (const path of ['', '/about', '/article']) {
      await page.goto(root + path || '/');
      const body = page.locator(path ? 'article.content' : '.land-hero');
      await expect(body).toContainText(count);
      await expect(body).toContainText(span);
      await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', lang === 'be' ? 'be_BY' : 'ru_RU');
      for (const selector of ['[name="description"]', '[property="og:description"]', '[name="twitter:description"]']) {
        const description = page.locator('meta' + selector);
        await expect(description).toHaveAttribute('content', new RegExp(`${span}.*1897–2026.*${count}`));
      }
      if (!path) {
        await expect(page.locator('.land-research .card')).toHaveCount(2);
        await expect(page.locator('.land-section-heading a')).toContainText('14');
        await expect(page.locator('.land-sujets')).toContainText(/×3,91.*1959.*2019/);
        await page.locator('.land-section-heading a').click();
        await expect(page).toHaveURL(root + '/research');
        await expect(page.locator(`.research-index a.card[href^="${root}/research/"]`)).toHaveCount(14);
      }
    }
    await expect(page.locator('article.content')).toContainText(/1959.*2019.*3,91/);
  });

  test(`${lang} — исходная таблица, карта и модель Шва`, async ({ page }) => {
    await page.goto(root + '/research/seam');
    const lead = page.locator('.page-lead').first();
    for (const text of ['234 491', '±52', '226 656', '±50', '108 439', '±25']) {
      await expect(lead).toContainText(text);
    }
    await expect(page.locator('.st-label').first()).toContainText('±52');
    const row = page.locator('tr').filter({ hasText: /±25/ }).first();
    const counts = (await row.locator('td').allTextContents()).slice(1)
      .flatMap(pair => pair.split('/').map(n => Number(n.replace(/\s/g, ''))));
    expect(counts).toHaveLength(10);
    expect(counts.reduce((sum, n) => sum + n, 0)).toBe(108439);
  });
}
