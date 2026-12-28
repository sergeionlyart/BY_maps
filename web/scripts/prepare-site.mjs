import './prepare-releases.mjs';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));
function generate(path, data) {
  const file = join(root, path);
  const json = JSON.stringify(data) + '\n';
  if (!existsSync(file) || readFileSync(file, 'utf8') !== json) writeFileSync(file, json);
}

// Локализованные подписи без численных рядов. Форматирование районов общее с картой.
const { territories } = JSON.parse(readFileSync(join(root, 'public/data/data.json'), 'utf8'));
generate('public/data/territory-names.json', Object.values(territories)
  .map(({ id, level, ru, be }) => ({ id, level, ru, be })));

// Собираем литералы зависимостей маршрута, в том числе import() карты.
// Сами переводы остаются в be-dict.ts и подставляются сервером при экспорте.
const cache = new Map();
function inspect(file) {
  if (cache.has(file)) return cache.get(file);
  const src = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest);
  const texts = new Set();
  const imports = new Set();
  function visit(node) {
    if (ts.isStringLiteralLike(node)) texts.add(node.text);
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
      const combine = n => ts.isStringLiteralLike(n) ? n.text :
        ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken ?
          combine(n.left) + combine(n.right) : '';
      texts.add(combine(node));
    }
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      if (!node.importClause?.isTypeOnly && node.moduleSpecifier) imports.add(node.moduleSpecifier.text);
    }
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword &&
        ts.isStringLiteral(node.arguments[0])) imports.add(node.arguments[0].text);
    ts.forEachChild(node, visit);
  }
  visit(src);
  const deps = [];
  for (const spec of imports) {
    if (!spec.startsWith('@/') && !spec.startsWith('.')) continue;
    const base = spec.startsWith('@/') ? join(root, spec.slice(2)) : resolve(dirname(file), spec);
    if (['lib/be-dict', 'lib/pageMessages'].includes(relative(root, base))) continue;
    const path = ['.ts', '.tsx', '/index.ts', '/index.tsx'].map(ext => base + ext).find(existsSync);
    if (path) deps.push(path);
  }
  const result = { texts, deps };
  cache.set(file, result);
  return result;
}

const keys = inspect(join(root, 'lib/be-dict.ts')).texts;

// Часть подписей (легенды, сценарии) приходит из данных, а не из JSX.
function includeLabels(value, texts) {
  if (typeof value === 'string') {
    if (keys.has(value)) texts.add(value);
  } else if (value && typeof value === 'object') {
    for (const child of Object.values(value)) includeLabels(child, texts);
  }
}

function messages(entry) {
  const files = new Set([join(root, entry)]);
  const texts = new Set();
  for (const file of files) {
    const { texts: local, deps } = inspect(file);
    for (const dep of deps) files.add(dep);
    for (const text of local) {
      if (keys.has(text)) texts.add(text);
      if (/^\/data\/[a-zA-Z0-9_/-]+\.json$/.test(text)) {
        const path = join(root, 'public', text);
        if (existsSync(path)) includeLabels(JSON.parse(readFileSync(path, 'utf8')), texts);
      }
    }
  }
  if (entry === 'app/be/map/page.tsx') {
    includeLabels(JSON.parse(readFileSync(join(root, 'public/data/forecast.json'), 'utf8')).scenarioMeta, texts);
  }
  return [...texts].sort();
}

const routes = {
  layout: [...new Set([...messages('components/SiteNav.tsx'), ...messages('components/GoogleAnalytics.tsx')])],
  packages: messages('components/artifacts/ArtifactPage.tsx'),
};
for (const path of readdirSync(join(root, 'app/be'), { recursive: true }).sort()) {
  if (!path.endsWith('page.tsx') || path.startsWith('artifacts/')) continue;
  const route = dirname(path) === '.' ? '/' : '/' + dirname(path);
  routes[route] = messages('app/be/' + path);
}
routes['/artifacts'] = messages('app/be/artifacts/page.tsx');
generate('lib/messages.generated.json', routes);
