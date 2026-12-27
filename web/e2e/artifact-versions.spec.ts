import { test, expect } from '@playwright/test';
import catalog from '../public/artifacts/catalog.json';

function published(slug: string) {
  const matches = catalog.packages.filter((p) => p.file.startsWith(`by-maps-${slug}-v`));
  if (matches.length !== 1) throw new Error(`Ожидался один текущий пакет ${slug}, найдено ${matches.length}`);
  const { file, version } = matches[0];
  return { file, version, slug, directory: file.replace(/\.zip$/, ''), href: `/artifacts/${file}` };
}

for (const locale of ['', '/be']) {
  test(`${locale}/research показывает актуальные версии пакетов`, async ({ page }) => {
    await page.goto(`${locale}/research`);
    for (const slug of ['aging', 'nightlights', 'pension']) {
      const card = page.locator(`a.card[href="${locale}/research/${slug}"]`);
      await expect(card.locator('.card-foot')).toContainText(`пакет v${published(slug).version}`);
    }
  });

  test(`${locale}/research/grid и пирамида ведут на текущие ZIP из методик`, async ({ page }) => {
    await page.goto(`${locale}/research/grid`);
    const method = locale ? 'Пра даныя і методыку' : 'О данных и методике';
    await page.getByRole('button', { name: method, exact: true }).click();
    const grid = published('grid');
    await expect(page.getByRole('dialog').locator(`a[href="${grid.href}"]`)).toContainText(`v${grid.version}`);
    await page.goto(`${locale}/pyramid`);
    const pyramid = published('pyramid');
    await expect(page.locator(`.pyr-method a[href="${pyramid.href}"]`)).toContainText(`v${pyramid.version}`);
  });

  for (const slug of ['aging', 'nightlights']) {
    const current = published(slug);
    const packages = slug === 'nightlights' ? [current, published('nightlights-divergence')] : [current];

    test(`${locale}/research/${slug}: версия, скачивание и команды проверки согласованы`, async ({ page }) => {
      await page.goto(`${locale}/research/${slug}`);
      await expect(page.locator('.page-breadcrumb')).toContainText(`пакет v${current.version}`);
      if (slug === 'nightlights') {
        await expect(page.locator('.page-breadcrumb')).toContainText('v2.1.1 · пакет');
      }
      const download = page.locator('.controls a[download]');
      await expect(download).toHaveAttribute('href', current.href);
      const sizeLabel = (await download.innerText()).split('·').at(-1)!.trim();
      expect(sizeLabel).toMatch(/^\d+(?:,\d+)?\s+[КМ]Б$/);

      await page.goto(`${locale}/artifacts/${slug}`);
      const examples = page.locator('pre code');
      const tree = examples.filter({ hasText: `${current.directory}/` });
      await expect(tree).toContainText('manifest.json');
      await expect(tree).toContainText('code/run.sh');
      for (const pkg of packages) {
        const link = page.locator(`a[download][href="${pkg.href}"]`);
        await expect(link).toContainText(pkg.file);
        await expect(link).toContainText(/\(\d+(?:,\d+)?\s+[КМ]Б\)/);
        if (pkg === current) await expect(link).toContainText(`(${sizeLabel})`);
        const card = page.locator('.card').filter({ has: link });
        await expect(card.locator('.card-code')).toContainText(`artifact-${pkg.slug}-v${pkg.version}`);
        const commands = examples.filter({ hasText: `unzip ${pkg.file} && cd ${pkg.directory}` });
        await expect(commands).toContainText('bash code/run.sh');
      }
      if (slug === 'nightlights') {
        const release = page.locator('.card').filter({ hasText: 'artifact-nightlights-v2.1.0' });
        await expect(release).toContainText(locale ? '20 кантрольных метрык' : '20 контрольных метрик');
        await expect(tree).toContainText('20 контрольных метрик');
        // Вывод code/verify.py одинаков на обеих языковых версиях.
        const commands = examples.filter({ hasText: `unzip ${current.file}` });
        await expect(commands).toContainText('Все 20 контрольных метрик воспроизведены в допусках.');
        await expect(page.locator('.page')).not.toContainText(/21 (контрольн|кантрольн)/);
      }
      for (const archive of catalog.archive_versions.filter((a) => a.file.startsWith(`by-maps-${slug}-v`))) {
        await expect(page.locator(`a[download][href="/artifacts/${archive.file}"]`)).toHaveCount(1);
      }
    });
  }
}
