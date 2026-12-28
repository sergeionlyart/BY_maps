import { expect, test } from 'vitest';
import { linkAction } from './analytics';
import releases from './releases.generated.json';

test('все версии ZIP отделены от переходов к данным', () => {
  for (const { url } of Object.values(releases)) {
    expect(linkAction(new URL(url).pathname)).toBe('zip_click');
  }
  for (const path of ['/artifacts', '/be/artifacts/', '/artifacts/ml', '/be/artifacts/urban-overhang']) {
    expect(linkAction(path)).toBe('data_click');
  }
  for (const path of ['/map', '/article', '/artifacts/checksums.txt', '/artifacts/catalog.json',
    '/artifacts/file.zip', '/be/research/grid', '/artifacts/aging/other']) {
    expect(linkAction(path)).toBeNull();
  }
});
