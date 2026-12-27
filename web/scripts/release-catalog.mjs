import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

export function sizeLabel(bytes) {
  return bytes < 1024 ** 2
    ? `${Math.round(bytes / 1024)} КБ`
    : `${(bytes / 1024 ** 2).toFixed(1).replace('.', ',')} МБ`;
}

// В браузер передаём только поля для отображения. Исчезновение даже
// исторического ZIP должно остановить публикацию.
export function readReleases(dir, catalog = JSON.parse(readFileSync(join(dir, 'catalog.json'), 'utf8'))) {
  const { base_url, packages, archive_versions } = catalog;
  if (new URL(base_url).origin !== base_url || !base_url.startsWith('https://')) {
    throw new Error('В catalog.json ожидается базовый URL сайта по HTTPS');
  }
  const files = new Set(readdirSync(dir).filter(name => name.endsWith('.zip')));
  const releases = new Map();
  for (const [entries, active] of [[packages, true], [archive_versions, false]]) {
    for (const { file, version, url, size_bytes, sha256 } of entries) {
      const match = /^by-maps-([a-z][a-z-]*[a-z])-v(\d+\.\d+\.\d+)\.zip$/.exec(file);
      if (!match || match[2] !== version || url !== `${base_url}/artifacts/${file}`) {
        throw new Error(`${file}: проверьте имя, версию и URL в catalog.json`);
      }
      const slug = match[1];
      if (active) {
        if (releases.has(slug)) throw new Error(`${slug}: несколько текущих выпусков`);
      } else {
        const latest = releases.get(slug);
        if (!latest || latest.version.localeCompare(version, 'en', { numeric: true }) <= 0) {
          throw new Error(`${file}: отсутствует или устарел текущий выпуск ${slug}`);
        }
      }
      releases.set(active ? slug : `${slug}@${version}`, {
        file, version, url, sizeKb: Math.round(size_bytes / 1024), sizeLabel: sizeLabel(size_bytes),
      });
      if (!files.delete(file)) throw new Error(`${file}: ZIP отсутствует или указан повторно`);
      const path = join(dir, file);
      if (statSync(path).size !== size_bytes) throw new Error(`${file}: неверный размер ZIP`);
      if (createHash('sha256').update(readFileSync(path)).digest('hex') !== sha256) {
        throw new Error(`${file}: SHA-256 не совпадает с catalog.json`);
      }
    }
  }
  if (files.size) throw new Error(`Нет записи в catalog.json: ${[...files].join(', ')}`);
  return Object.fromEntries(releases);
}
