import { expect, test } from '@playwright/test';
import { ARTICLES } from '../lib/articles';

test.use({ javaScriptEnabled: false });

for (const base of ['', '/be']) {
  test(base + '/article · заголовок, все публикации и якоря без JavaScript', async ({ page }) => {
    const paths = ARTICLES.map(({ path }) => base + path);
    for (const path of paths) {
      await page.goto(path);
      const title = page.locator('h1');
      const menu = page.locator('.content-toc');
      await expect(title).toHaveCount(1);
      await expect(title).toBeInViewport({ ratio: 1 });
      await expect(page.locator('h1 ~ .content-toc')).toHaveCount(1);
      expect(await title.evaluate(h => h.getBoundingClientRect().bottom))
        .toBeLessThanOrEqual(await menu.evaluate(nav => nav.getBoundingClientRect().top));
      const links = await menu.locator('.content-toc-articles a')
        .evaluateAll(items => items.map(a => a.getAttribute('href')));
      expect(links).toEqual(paths.filter(other => other !== path));

      await menu.locator('summary').press('Enter');
      const sections = menu.locator('.content-toc-headings a');
      const headings = page.locator('article.content h2');
      await expect(sections.first()).toBeVisible();
      expect(await sections.evaluateAll(items => items.map(a => a.getAttribute('href'))))
        .toEqual(await headings.evaluateAll(items => items.map(h => '#' + h.id)));
      await sections.first().press('Enter');
      await expect(headings.first()).toBeInViewport({ ratio: 1 });
      await expect.poll(() => page.evaluate(() =>
        document.querySelector('article.content h2')!.getBoundingClientRect().top >=
        document.querySelector('.site-nav')!.getBoundingClientRect().bottom
      )).toBe(true);
    }
  });
}
