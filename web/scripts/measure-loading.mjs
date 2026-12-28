// Запуск из web/ против локального serve out. Отчёт JSON пишется в stdout.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const origin = process.argv[2] || 'http://127.0.0.1:3100';
assert(['localhost','127.0.0.1'].includes(new URL(origin).hostname));

// Снимаем уменьшенную копию WebGL после отрисовки, до очистки буфера.
// Сравниваем с установившейся заливкой, чтобы не принять за неё пустой canvas.
function observeFrames() {
  localStorage.setItem('by-maps-analytics-consent', 'denied');
  performance.setResourceTimingBufferSize(1500);
  const frames = window.framesDrawn = [];
  const original = window.requestAnimationFrame.bind(window);
  const sample = document.createElement('canvas');
  sample.width = 64;
  sample.height = 48;
  const ctx = sample.getContext('2d', { willReadFrequently: true });
  let last = -1;
  window.requestAnimationFrame = fn => original(time => {
    fn(time);
    const canvas = document.querySelector('.map-canvas canvas, .gv-map canvas');
    if (!canvas || !canvas.width || time === last) return;
    ctx.clearRect(0, 0, 64, 48);
    ctx.drawImage(canvas, 0, 0, 64, 48);
    const pixels = ctx.getImageData(0, 0, 64, 48).data;
    if (pixels.some((v, i) => i % 4 === 3 && v > 5)) {
      frames.push({ ms: Math.round(performance.now()), pixels });
      last = time;
    }
  });
}

function collect() {
  const ref = window.framesDrawn.at(-1)?.pixels;
  let fill = null;
  if (ref) {
    const ink = ref.reduce((sum, v, i) => sum + (i % 4 === 3 ? v : 0), 0);
    if (ink > 5000) fill = window.framesDrawn.find(({ pixels }) => {
      let delta = 0;
      for (let i = 0; i < pixels.length; i++) delta += Math.abs(pixels[i] - ref[i]);
      return delta < ink * 0.05;
    })?.ms ?? null;
  }
  const resources = performance.getEntriesByType('resource');
  const files = resources.filter(e => e.transferSize > 0).map(e => ({
    path: new URL(e.name).pathname, bytes: e.encodedBodySize,
  })).filter(f => f.path.endsWith('.js') || f.path.startsWith('/data/'));
  const sum = suffix => files.filter(f => f.path.endsWith(suffix)).reduce((n,f) => n + f.bytes, 0);
  const documentBytes = performance.getEntriesByType('navigation')[0].encodedBodySize;
  return { fill, documentBytes, js: sum('.js'), data: sum('') - sum('.js'), files };
}

const browser = await chromium.launch();
const rows = [];
try {
  for (const width of [390, 1440]) {
    for (const path of ['/map', '/research/grid', '/research/aging', '/research/pension']) {
      for (let trial = 1; trial <= 3; trial++) {
        const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 960 }, reducedMotion: 'reduce' });
        await page.addInitScript(observeFrames);
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.goto(origin + path, { waitUntil: 'networkidle' });
        const row = { path, width, trial, ...await page.evaluate(collect) };
        if (path === '/map' || path.endsWith('grid')) assert(row.fill, 'Нет кадра ' + path);
        assert.deepEqual(errors, []);
        assert(row.js && row.data);
        console.error(path, width, trial, row.js, row.data, row.fill);
        rows.push(row);
        await page.close();
      }
    }
  }
  console.log(JSON.stringify({ chromium: browser.version(), rows }, null, 2));
} finally {
  await browser.close();
}
