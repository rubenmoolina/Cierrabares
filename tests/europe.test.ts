import { test } from 'node:test';
import assert from 'node:assert/strict';
import { europeCompare } from '../src/europe';

test('compara con Europa al ritmo del periodo', () => {
  const r = europeCompare(3, 7); // 7 días: Chequia ≈ 2,9 l, España ≈ 1,7 l
  assert.equal(r.rows.find((x) => x.you)?.litres, 3);
  assert.equal(r.beaten, 7);
  assert.equal(r.rows[0].you, true);
  const low = europeCompare(0.1, 7);
  assert.equal(low.beaten, 0);
  assert.ok(low.line.length > 0);
});
