import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it, onTestFinished } from 'vitest';
import { checkArtifactExport } from './check-artifact-export.mjs';

const base = 'https://example.test';
const file = 'by-maps-mlchallenger-v1.2.3.zip';
const url = `${base}/artifacts/${file}`;
const bytes = Buffer.alloc(1024, 17);
const page = 'be/artifacts/ml.html';

// Одна публикация с разными именами пакета и маршрута. Все изменения — в копии.
function fixture(change = () => {}) {
  const pkg = {
    file, url, version: '1.2.3', size_bytes: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex'),
  };
  const files = {
    'artifacts/catalog.json': JSON.stringify({ base_url: base, packages: [pkg], archive_versions: [] }),
    ['artifacts/' + file]: bytes,
  };
  for (const lang of ['ru', 'be']) {
    const prefix = lang === 'ru' ? '' : 'be/';
    const root = prefix + 'artifacts';
    const link = `<a href="/artifacts/${file}">${file} (1 КБ)</a>`;
    const dataset = {
      '@type': 'Dataset', url: `${base}/${root}/ml`, inLanguage: lang, version: pkg.version,
      distribution: [{ '@type': 'DataDownload', encodingFormat: 'application/zip', contentUrl: url, version: pkg.version }],
    };
    files[`content/methods/${prefix}mlchallenger.md`] = `[ZIP](/${root}/ml?download)`;
    files[root + '.html'] = link;
    files[root + '/ml.html'] = `<script type="application/ld+json">${JSON.stringify(dataset)}</script>${link}
<pre><code>unzip ${file} &amp;&amp; cd ${file.slice(0, -4)}
bash code/run.sh</code></pre>`;
  }
  change(files);
  const out = mkdtempSync(join(tmpdir(), 'by-maps-export-'));
  const dirs = new Set([out]);
  const paths = [];
  onTestFinished(() => {
    for (const path of paths) unlinkSync(path);
    for (const dir of [...dirs].reverse()) rmdirSync(dir);
  });
  for (const [name, content] of Object.entries(files)) {
    const path = join(out, name);
    let dir = out;
    for (const part of dirname(name).split('/')) {
      dir = join(dir, part);
      if (!dirs.has(dir)) mkdirSync(dir);
      dirs.add(dir);
    }
    writeFileSync(path, content);
    paths.push(path);
  }
  return out;
}

describe('проверка пакетов после экспорта', () => {
  it('принимает обе локали и алиас ml → mlchallenger', () => {
    expect(checkArtifactExport(fixture())).toEqual({ pages: 1, current: 1, history: 0 });
  });

  it.each([
    ['адрес соседней локали', '/be/artifacts/ml', '/artifacts/ml', 'Dataset.url'],
    ['язык', '"inLanguage":"be"', '"inLanguage":"ru"', 'Dataset.inLanguage'],
    ['неверный JSON-LD', '"Dataset"', '}', 'JSON-LD'],
    ['ссылка на архив', '"contentUrl":"' + url + '"', '"contentUrl":"bad"', 'contentUrl'],
    ['отсутствие distribution', '"distribution"', '"old"', 'Dataset.distribution'],
    ['тип файла', 'application/zip', 'text/html', 'encodingFormat'],
    ['формат distribution', '"DataDownload"', '"Dataset"', '@type'],
    ['версия Dataset', '"version":"1.2.3"', '"version":"0.0.1"', 'версия Dataset'],
    ['размер в ссылке', '1 КБ', '2 КБ', 'имя и размер'],
  ])('называет маршрут и причину сбоя — %s', (_, before, after, reason) => {
    const out = fixture(files => { files[page] = files[page].replace(before, after); });
    expect(() => checkArtifactExport(out)).toThrow(new RegExp('/be/artifacts/ml.*' + reason));
  });

  it.each([
    ['нет файла', files => { delete files['artifacts/' + file]; }, /mlchallenger.*ZIP отсутствует/],
    ['изменена длина', files => { files['artifacts/' + file] = 'x'; }, /mlchallenger.*размер ZIP/],
    ['подмена той же длины', files => { files['artifacts/' + file] = Buffer.alloc(bytes.length); }, /mlchallenger.*SHA-256/],
    ['испорчен каталог', files => { files['artifacts/catalog.json'] = '{'; }, /catalog\.json.*неверный JSON/],
    ['нет страницы', files => { delete files[page]; }, /ENOENT.*be\/artifacts\/ml\.html/],
  ])('называет файл и причину сбоя — %s', (_, change, error) => {
    const out = fixture(change);
    expect(() => checkArtifactExport(out)).toThrow(error);
  });
});
