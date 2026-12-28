import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { absUrl, ruTwin, beTwin, SITE_URL } from '../lib/seo';

// Выделяем страницы по файлам экспорта независимо от генератора sitemap.
export function readExport() {
  const files = readdirSync('out', { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => relative('out', join(entry.parentPath ?? entry.path, entry.name)).split(sep).join('/'));
  const html = files.filter(file => file.endsWith('.html') && !/^(404|_not-found|google[a-f0-9]+)\.html$/.test(file))
    .map(file => ({
      path: file === 'index.html' ? '/' : '/' + file.slice(0, -5),
      body: readFileSync('out/' + file, 'utf8'),
    }));
  const xml = readFileSync('out/sitemap.xml', 'utf8');
  return { files, html, xml };
}

// Выполняется в браузере через page.evaluate, без гидратации и загрузки ресурсов.
export function parseExport({ html, xml }: Pick<ReturnType<typeof readExport>, 'html' | 'xml'>) {
  const parser = new DOMParser();
  const sitemap = parser.parseFromString(xml, 'application/xml');
  if (sitemap.querySelector('parsererror') || sitemap.documentElement.localName !== 'urlset') {
    throw new Error('/sitemap.xml — некорректный XML или отсутствует urlset');
  }
  // Оставляем массивы, чтобы повтор одного языка или canonical был виден.
  const alternates = (links: Element[]) => links.map(link =>
    [link.getAttribute('hreflang'), link.getAttribute('href')]);
  const entries = Array.from(sitemap.getElementsByTagNameNS('http://www.sitemaps.org/schemas/sitemap/0.9', 'url'), url => {
    const locs = url.getElementsByTagName('loc');
    if (locs.length !== 1) throw new Error('/sitemap.xml — ожидается один loc у ' + url.textContent?.trim());
    const links = Array.from(url.getElementsByTagNameNS('http://www.w3.org/1999/xhtml', 'link'));
    return {
      loc: locs[0].textContent!.trim(),
      languages: alternates(links.filter(l => l.getAttribute('rel') === 'alternate')),
    };
  });
  const pages = html.map(({ path, body }) => {
    const doc = parser.parseFromString(body, 'text/html');
    const hrefs = (selector: string) => Array.from(doc.querySelectorAll(selector), a => a.getAttribute('href'));
    const heading = doc.querySelector('main h1');
    return {
      path, lang: doc.documentElement.lang,
      canonical: hrefs('head link[rel~="canonical"]'),
      languages: alternates(Array.from(doc.querySelectorAll('head link[rel~="alternate"][hreflang]'))),
      main: doc.querySelectorAll('main').length,
      h1: doc.querySelectorAll('h1').length,
      title: heading?.textContent?.trim(),
      links: Array.from(doc.querySelectorAll('a[href]'), a => ({
        href: a.getAttribute('href')!, languageSwitch: !!a.closest('.lang-switch'),
      })),
      ids: Array.from(doc.querySelectorAll('[id]'), el => el.id),
      downloads: hrefs('.page-breadcrumb a[download]'),
    };
  });
  return { entries, pages };
}

type Snapshot = ReturnType<typeof parseExport>;

// Next оставляет домен без завершающего слеша в head и со слешем в XML.
function normalizeRoot(href: string | null) {
  return href === SITE_URL ? SITE_URL + '/' : href;
}

function checkLanguages(path: string, links: Snapshot['pages'][number]['languages'], xml = false) {
  const ru = ruTwin(path);
  const expected = [['ru', absUrl(ru)], ['be', absUrl(beTwin(ru))]];
  if (!xml) expected.push(['x-default', absUrl(ru)]);
  const actual = links.map(([lang, href]) => [lang, normalizeRoot(href)]);
  assert.deepEqual(actual.sort(), expected.sort(), `${path} — hreflang ${xml ? 'в sitemap.xml' : 'в HTML'}`);
}

export function checkExport({ entries, pages }: Snapshot, files: string[]) {
  const routes = new Map(pages.map(page => [page.path, page]));
  const assets = new Set(files.map(file => '/' + file));
  const graph = new Map<string, Set<string>>();
  const urls = new Set<string>();
  for (const { loc, languages } of entries) {
    assert(!urls.has(loc), `${loc} — повтор в sitemap.xml`);
    urls.add(loc);
    const path = loc.slice(SITE_URL.length);
    assert(loc === absUrl(path) && routes.has(path), `${loc} — в sitemap.xml указан адрес без HTML`);
    checkLanguages(path, languages, true);
  }
  for (const page of pages) {
    const { path } = page;
    const url = absUrl(path);
    const ru = ruTwin(path);
    assert(urls.has(url), `${path} — отсутствует в sitemap.xml`);
    assert(routes.has(ru) && routes.has(beTwin(ru)), `${path} — отсутствует парная страница RU/BE`);
    assert.equal(page.lang, path === ru ? 'ru' : 'be', `${path} — неверный html lang`);
    assert.deepEqual(page.canonical.map(normalizeRoot), [url], `${path} — canonical должен вести на эту страницу`);
    checkLanguages(path, page.languages);
    assert.equal(page.main, 1, `${path} — ожидается один main`);
    assert(page.h1 === 1 && page.title, `${path} — ожидается один непустой H1 внутри main`);

    const edges = new Set<string>();
    for (const { href, languageSwitch } of page.links) {
      assert(URL.canParse(href, url), `${path} — некорректная ссылка ${href}`);
      const target = new URL(href, url);
      if (target.origin !== SITE_URL) continue;
      const link = target.pathname;
      const dest = routes.get(link);
      if (!dest) {
        assert(assets.has(link), `${path} — нет страницы или файла ${href}`);
        continue;
      }
      if (target.hash) {
        let id: string;
        try {
          id = decodeURIComponent(target.hash.slice(1));
        } catch {
          throw new Error(`${path} — неверная кодировка якоря ${href}`);
        }
        assert(dest.ids.includes(id), `${path} — нет якоря ${href}`);
      }
      // Переключатель языка не должен делать изолированную страницу достижимой.
      if (languageSwitch) continue;
      assert((link === ruTwin(link)) === (path === ru), `${path} — ссылка меняет язык на ${link}`);
      edges.add(link);
    }
    graph.set(path, edges);
  }

  for (const home of ['/', '/be']) {
    assert(graph.has(home), `${home} — нет главной страницы`);
    const seen = new Set([home]);
    for (const current of seen) {
      for (const link of graph.get(current)!) seen.add(link);
    }
    for (const path of routes.keys()) {
      if ((home === '/') === (path === ruTwin(path))) {
        assert(seen.has(path), `${path} — нет пути по ссылкам от ${home}`);
      }
    }
  }
  return graph;
}
