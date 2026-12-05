import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOPIC_CATEGORIES } from './topic-taxonomy.mjs';
import { TOPIC_CATEGORY_ICONS, getTopicCategoryIcon } from './topic-icons.mjs';

const collections = JSON.parse(readFileSync(new URL('../data/icon-collections.json', import.meta.url), 'utf8'));
const lucide = collections.find((collection) => collection.prefix === 'lucide');

test('every topic category has a locally available Lucide icon', () => {
  assert.deepEqual(Object.keys(TOPIC_CATEGORY_ICONS).sort(), [...TOPIC_CATEGORIES].sort());
  for (const category of TOPIC_CATEGORIES) {
    const icon = getTopicCategoryIcon(category);
    assert.match(icon, /^lucide:/);
    const name = icon.slice('lucide:'.length);
    assert.ok(lucide.icons[name] || lucide.aliases?.[name], `${category}: ${icon} is missing`);
  }
  assert.equal(getTopicCategoryIcon('unknown'), undefined);
});
