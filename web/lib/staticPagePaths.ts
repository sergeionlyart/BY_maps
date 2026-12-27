import { readdirSync } from 'node:fs';
import { join } from 'node:path';

/** Статический App Router. Layout, обработчики и файлы из public не задают страницы. */
export function staticPagePaths(app: string): string[] {
  const paths: string[] = [];
  function visit(dir: string, route: string) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const { name } = entry;
      if (entry.isFile() && /^page\.[jt]sx?$/.test(name)) {
        if (route.includes('[')) {
          throw new Error('Для динамического маршрута нужны конкретные URL в sitemap: ' + route);
        }
        paths.push(route || '/');
      }
      if (!entry.isDirectory() || /^[_@.]/.test(name)) continue;
      // Группы (group) не входят в URL. Слоты @slot не задают отдельный адрес.
      visit(join(dir, name), /^\(.*\)$/.test(name) ? route : route + '/' + name);
    }
  }
  visit(app, '');
  return paths.sort();
}
