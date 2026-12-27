/** Сверка готового HTML обеих локалей с опубликованным каталогом. */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { sizeLabel } from './release-catalog.mjs';

const { packages, archive_versions: history, base_url } = JSON.parse(readFileSync('out/artifacts/catalog.json', 'utf8'));
const pages = new Map();
for (const entry of [...packages, ...history]) {
  const match = /^by-maps-([a-z-]+)-v(\d+\.\d+\.\d+)\.zip$/.exec(entry.file);
  assert(match && match[2] === entry.version, `Некорректное имя или версия ZIP — ${entry.file}`);
  const slug = match[1];
  const extra = slug === 'nightlights-divergence';
  const route = extra ? 'nightlights' : slug === 'mlchallenger' ? 'ml' : slug;
  const page = pages.get(route) ?? { current: [], history: [] };
  if (history.includes(entry)) page.history.push(entry);
  else if (extra) page.current.push(entry);
  else page.current.unshift(entry); // Основной пакет идёт первым в Dataset.
  pages.set(route, page);
}

function checkLinks(path, releases) {
  const html = readFileSync(`out${path}.html`, 'utf8');
  // Не учитываем копии текста в данных гидратации Next.js.
  const body = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  const hrefs = [...body.matchAll(/<a\b[^>]*?\shref=["']([^"']*\.zip(?:[?#][^"']*)?)["']/gi)];
  assert.deepEqual(hrefs.map(m => m[1]).sort(), releases.map(r => `/artifacts/${r.file}`).sort(), `${path} — ссылки ZIP`);
  const text = body.replaceAll('<!-- -->', '');
  for (const { file, size_bytes } of releases) {
    assert(text.includes(`${file} (${sizeLabel(size_bytes)})</a>`), `${path} — имя и размер ${file}`);
  }
  return { html, body };
}

assert.deepEqual(
  readdirSync('out/artifacts').filter(name => name.endsWith('.zip')).sort(),
  [...packages, ...history].map(r => r.file).sort(),
  'Состав ZIP в out/artifacts и каталоге расходится',
);

for (const root of ['/artifacts', '/be/artifacts']) {
  checkLinks(root, packages);
  const dir = root === '/artifacts' ? 'out/content/methods' : 'out/content/methods/be';
  const downloads = new Set([...pages.keys()].map(route => `${root}/${route}?download`));
  if (pages.get('nightlights')?.current.length === 2) {
    downloads.add(`${root}/nightlights?download=divergence`);
  }
  for (const file of readdirSync(dir).filter(name => name.endsWith('.md'))) {
    const md = readFileSync(`${dir}/${file}`, 'utf8');
    for (const [, href] of md.matchAll(/\]\(([^)]*\?download[^)]*)\)/g)) {
      assert(downloads.has(href), `${dir}/${file} — нет пакета для ${href}`);
    }
  }
  for (const [route, page] of pages) {
    const path = `${root}/${route}`;
    const { current } = page;
    assert(current.length, `${path} — нет текущего пакета`);
    const { html, body } = checkLinks(path, [...current, ...page.history]);
    const datasets = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
      .flatMap(m => JSON.parse(m[1])).filter(item => item['@type'] === 'Dataset');
    assert.equal(datasets.length, 1, `${path} — ожидается один Dataset`);
    const [dataset] = datasets;
    assert.equal(new URL(dataset.url).origin, base_url, `${path} — домен каталога`);
    assert.equal(dataset.version, current[0].version, `${path} — версия Dataset`);
    assert.deepEqual(dataset.distribution?.map(d => [d.contentUrl, d.version]),
      current.map(r => [r.url, r.version]), `${path} — Dataset.distribution`);

    const commands = [...body.matchAll(/<pre><code>(unzip [^\n<]+)/g)].map(m => m[1]);
    const expected = current.map(({ file }) => `unzip ${file} &amp;&amp; cd ${file.slice(0, -4)}`);
    assert.deepEqual(commands.sort(), expected.sort(), `${path} — команды распаковки`);
  }
}

console.log(`[artifact-export] RU/BE · ${pages.size} страниц · ${packages.length} текущих и ${history.length} архивных ZIP`);
