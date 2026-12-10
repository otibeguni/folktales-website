import test from 'node:test';
import assert from 'node:assert/strict';
import { getHomeNavCardColor } from './home-nav-cards.mjs';

test('each cycle uses all four colours and starts one place later', () => {
  const colors = Array.from({ length: 12 }, (_, i) => getHomeNavCardColor(i));
  assert.deepEqual(colors, [
    'purple', 'yellow', 'blue', 'magenta',
    'yellow', 'blue', 'magenta', 'purple',
    'blue', 'magenta', 'purple', 'yellow',
  ]);
});

test('adjacent cards differ in the two- and five-column layouts', () => {
  for (const columns of [2, 5]) {
    for (let i = 0; i < 36; i++) {
      if (i % columns !== columns - 1) assert.notEqual(getHomeNavCardColor(i), getHomeNavCardColor(i + 1));
      assert.notEqual(getHomeNavCardColor(i), getHomeNavCardColor(i + columns));
    }
  }
});
