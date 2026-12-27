import { test, expect } from '@playwright/test';
import catalog from '../public/artifacts/catalog.json';

for (const slug of ['aging', 'nightlights']) {
  const prefix = `by-maps-${slug}-v`;
  const current = catalog.packages.find((p) => p.file.startsWith(prefix))!;
  const directory = current.file.replace(/\.zip$/, '');
  const href = `/artifacts/${current.file}`;

  for (const locale of ['', '/be']) {
    test(`${locale}/research/${slug}: версия, скачивание и команды проверки согласованы`, async ({ page }) => {
      await page.goto(`${locale}/research/${slug}`);
      await expect(page.locator('.page-breadcrumb')).toContainText(`пакет v${current.version}`);
      if (slug === 'nightlights') {
        await expect(page.locator('.page-breadcrumb')).toContainText('v2.1.1 · пакет');
      }
      await expect(page.locator('.controls a[download]')).toHaveAttribute('href', href);

      await page.goto(`${locale}/artifacts/${slug}`);
      await expect(page.locator(`a[download][href="${href}"]`)).toContainText(current.file);
      const examples = page.locator('pre code');
      await expect(examples.first()).toContainText(`${directory}/`);
      await expect(examples.last()).toContainText(`unzip ${current.file} && cd ${directory}`);
      if (slug === 'nightlights') {
        const release = page.locator('.card').filter({ hasText: 'artifact-nightlights-v2.1.0' });
        await expect(release).toContainText(locale ? '20 кантрольных метрык' : '20 контрольных метрик');
        await expect(examples.first()).toContainText('20 контрольных метрик');
        // Вывод code/verify.py одинаков на обеих языковых версиях.
        await expect(examples.last()).toContainText('Все 20 контрольных метрик воспроизведены в допусках.');
        await expect(page.locator('.page')).not.toContainText(/21 (контрольн|кантрольн)/);
      }
      for (const archive of catalog.archive_versions.filter((a) => a.file.startsWith(prefix))) {
        await expect(page.locator(`a[download][href="/artifacts/${archive.file}"]`)).toHaveCount(1);
      }
    });
  }
}
