import type { MetadataRoute } from 'next';
import { join } from 'node:path';
import { staticPagePaths } from '../lib/staticPagePaths';
import { absUrl, altFor } from '../lib/seo';

export const dynamic = 'force-static';

/** Включаем только существующие страницы с взаимными RU/BE-ссылками. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = staticPagePaths(join(process.cwd(), 'app'));
  const known = new Set(paths);
  return paths.map(path => {
    const { ru, be } = altFor(path).languages;
    if (!known.has(ru) || !known.has(be)) {
      throw new Error('В sitemap нет пары страниц ' + ru + ' ↔ ' + be);
    }
    const languages = { ru: absUrl(ru), be: absUrl(be) };
    return { url: absUrl(path), alternates: { languages } };
  });
}
