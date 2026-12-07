import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { TOPIC_REDIRECTS } from './topic-redirects.mjs';

test('retired topic URLs resolve directly to existing topics', () => {
  for (const [oldSlug, targetSlug] of Object.entries(TOPIC_REDIRECTS)) {
    assert.equal(existsSync(new URL(`../content/topics/${oldSlug}.md`, import.meta.url)), false, `${oldSlug} still exists`);
    assert.equal(existsSync(new URL(`../content/topics/${targetSlug}.md`, import.meta.url)), true, `${targetSlug} is missing`);
    assert.equal(Object.hasOwn(TOPIC_REDIRECTS, targetSlug), false, `${oldSlug} redirects through another redirect`);
  }
});
