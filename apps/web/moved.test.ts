import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { readme } from '@borer/data';
import { MOVED, movedTo } from './moved.ts';

await test('sends each old docs page to the page that covers it now', () => {
  assert.equal(movedTo('/docs/why-borer-exists'), '/docs/why-borer');
  assert.equal(movedTo('/docs/use-it-from-an-agent/'), '/docs/quick-start');
  assert.equal(movedTo('/docs/more'), '/docs');
  assert.equal(movedTo('/docs/workspace'), '/docs/contributing');
});

await test("sends a Markdown twin to the new page's twin", () => {
  assert.equal(movedTo('/docs/use-it-from-the-command-line.md'), '/docs/quick-start.md');
  assert.equal(movedTo('/docs/more.md'), '/llms.txt');
});

await test('leaves every other path alone', () => {
  assert.equal(movedTo('/docs/quick-start'), undefined);
  assert.equal(movedTo('/docs/tools/more'), undefined);
  assert.equal(movedTo('/docs/more.md/x'), undefined);
  assert.equal(movedTo('/docs/constructor'), undefined);
  assert.equal(movedTo('/'), undefined);
});

await test('points only at pages the docs have, from slugs they no longer have', () => {
  const pages = new Set(['/docs', ...readme.sections.map((s) => `/docs/${s.slug}`)]);
  for (const [from, to] of MOVED) {
    assert.ok(pages.has(to), `${from} points at ${to}, which is no page`);
    assert.ok(!pages.has(`/docs/${from}`), `${from} is a page again`);
  }
});
