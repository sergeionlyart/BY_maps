/** Сверка готового HTML обеих локалей с каталогом и файлами в самом экспорте. */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readReleases } from './release-catalog.mjs';

function parseJson(text, where) {
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`${where} — неверный JSON: ${error.message}`, { cause: error });
  }
}

function checkLinks(outDir, path, releases) {
  const html = readFileSync(join(outDir, path + '.html'), 'utf8');
  // Не учитываем копии текста в данных гидратации Next.js.
  const body = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replaceAll('<!-- -->', '');
  const links = [...body.matchAll(/<a\b[^>]*?\shref=["']([^"']*\.zip(?:[?#][^"']*)?)["'][^>]*>([\s\S]*?)<\/a>/gi)];
  assert.deepEqual(links.map(m => m[1]).sort(), releases.map(r => `/artifacts/${r.file}`).sort(), `${path} — ссылки ZIP`);
  for (const { file, sizeLabel } of releases) {
    const link = links.find(m => m[1] === `/artifacts/${file}`);
    assert(link[2].endsWith(`${file} (${sizeLabel})`), `${path} — имя и размер ${file}`);
  }
  return { html, body };
}

function checkDataset(html, path, lang, base, current) {
  const scripts = html.matchAll(/<script\b[^>]*\stype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  const datasets = [...scripts].flatMap(m => parseJson(m[1], `${path} — JSON-LD`))
    .filter(item => item?.['@type'] === 'Dataset');
  assert.equal(datasets.length, 1, `${path} — ожидается один Dataset`);
  const [dataset] = datasets;
  assert.equal(dataset.url, base + path, `${path} — Dataset.url`);
  assert.equal(dataset.inLanguage, lang, `${path} — Dataset.inLanguage`);
  assert.equal(dataset.version, current[0].version, `${path} — версия Dataset`);
  const files = dataset.distribution;
  assert(Array.isArray(files) && files.length === current.length, `${path} — состав Dataset.distribution`);
  for (const [i, release] of current.entries()) {
    const where = `${path} — Dataset.distribution[${i}] (${release.file})`;
    assert.equal(files[i]?.['@type'], 'DataDownload', `${where} — @type`);
    assert.equal(files[i].encodingFormat, 'application/zip', `${where} — encodingFormat`);
    assert.equal(files[i].contentUrl, release.url, `${where} — contentUrl`);
    assert.equal(files[i].version, release.version, `${where} — version`);
  }
}

function checkMethods(dir, root, pages) {
  const downloads = new Set([...pages.keys()].map(route => `${root}/${route}?download`));
  if (pages.get('nightlights')?.current.length === 2) {
    downloads.add(`${root}/nightlights?download=divergence`);
  }
  for (const file of readdirSync(dir).filter(name => name.endsWith('.md'))) {
    const md = readFileSync(join(dir, file), 'utf8');
    for (const [, href] of md.matchAll(/\]\(([^)]*\?download[^)]*)\)/g)) {
      assert(downloads.has(href), `${dir}/${file} — нет пакета для ${href}`);
    }
  }
}

export function checkArtifactExport(outDir = 'out') {
  const dir = join(outDir, 'artifacts');
  const catalogPath = join(dir, 'catalog.json');
  const catalog = parseJson(readFileSync(catalogPath, 'utf8'), catalogPath);
  let releases;
  try {
    // public/ проверяется до сборки. В out/ могут отличаться даже файлы того же размера.
    releases = readReleases(dir, catalog);
  } catch (error) {
    throw new Error(`${catalogPath} — ${error.message}`, { cause: error });
  }
  const pages = new Map();
  const packages = [];
  for (const [key, release] of Object.entries(releases)) {
    const [slug, archived] = key.split('@');
    const extra = slug === 'nightlights-divergence';
    const route = extra ? 'nightlights' : slug === 'mlchallenger' ? 'ml' : slug;
    const page = pages.get(route) ?? { current: [], history: [] };
    if (archived) page.history.push(release);
    else {
      packages.push(release);
      if (extra) page.current.push(release);
      else page.current.unshift(release); // Основной пакет идёт первым в Dataset.
    }
    pages.set(route, page);
  }

  for (const lang of ['ru', 'be']) {
    const root = lang === 'ru' ? '/artifacts' : '/be/artifacts';
    checkLinks(outDir, root, packages);
    checkMethods(join(outDir, 'content/methods', lang === 'ru' ? '' : 'be'), root, pages);
    for (const [route, { current, history }] of pages) {
      const path = `${root}/${route}`;
      assert(current.length, `${path} — нет текущего пакета`);
      const { html, body } = checkLinks(outDir, path, [...current, ...history]);
      checkDataset(html, path, lang, catalog.base_url, current);

      const commands = [...body.matchAll(/<pre><code>(unzip [^\n<]+)/g)].map(m => m[1]);
      const expected = current.map(({ file }) => `unzip ${file} &amp;&amp; cd ${file.slice(0, -4)}`);
      assert.deepEqual(commands.sort(), expected.sort(), `${path} — команды распаковки`);
    }
  }
  return { pages: pages.size, current: packages.length, history: catalog.archive_versions.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { pages, current, history } = checkArtifactExport();
  console.log(`[artifact-export] RU/BE · ${pages} страниц · ${current} текущих и ${history} архивных ZIP`);
}
