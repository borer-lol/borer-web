import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { inline, sections } from './releases.ts';

await test('sections come out typed, in fixed order, with the full changelog link', () => {
  const body = [
    '## Fixed',
    '- the plugin named `0.1.1`',
    '## Added',
    '- **OpenCode** and pi',
    '  across lines',
    '## Notes',
    '- not a kind, left out',
    '',
    '**Full Changelog**: https://github.com/borer-lol/borer/compare/v0.2.0...v0.2.1',
  ].join('\n');
  const { changes, more } = sections(body);
  assert.deepEqual(
    changes.map((c) => c.kind),
    ['added', 'fixed'],
  );
  assert.deepEqual(changes[0]?.items, ['<strong>OpenCode</strong> and pi across lines']);
  assert.deepEqual(changes[1]?.items, ['the plugin named <code>0.1.1</code>']);
  assert.equal(more, 'https://github.com/borer-lol/borer/compare/v0.2.0...v0.2.1');
});

await test('notes without sections give none', () => {
  assert.deepEqual(sections('**Full Changelog**: https://x.example/y').changes, []);
});

await test('inline Markdown is escaped, links only over https', () => {
  assert.equal(
    inline('<b> & [a](https://e.example/x) [b](javascript:1)'),
    '&lt;b&gt; &amp; <a href="https://e.example/x" rel="noreferrer">a</a> [b](javascript:1)',
  );
  assert.equal(inline('`<x>` y'), '<code>&lt;x&gt;</code> y');
});
