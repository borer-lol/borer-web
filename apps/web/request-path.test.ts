import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { requestPath } from './request-path.ts';

await test('decodes a well-formed path', () => {
  assert.equal(requestPath('/docs/a%20b?x=1'), '/docs/a b');
  assert.equal(requestPath(undefined), '/');
});

await test('answers undefined for malformed escapes instead of throwing', () => {
  assert.equal(requestPath('/%'), undefined);
  assert.equal(requestPath('/%E0%A4%A'), undefined);
  assert.equal(requestPath('/docs/%zz'), undefined);
});

await test('answers undefined for an absolute-form target URL cannot parse', () => {
  assert.equal(requestPath('http://[/'), undefined);
});
