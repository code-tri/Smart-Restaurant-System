import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateSplit } from '../src/lib/split.ts';

test('shares add up to the total and tip for common totals and tip rates', () => {
  const totals = [0, 1, 99, 100, 101, 12_345];
  const tipPercentages = [0, 10, 15, 20];

  for (let people = 1; people <= 10; people += 1) {
    for (const total of totals) {
      for (const tipPercent of tipPercentages) {
        const result = calculateSplit(total, people, tipPercent);
        const expectedTip = Math.round((total * tipPercent) / 100);

        assert.equal(result.tip, expectedTip);
        assert.equal(
          result.shares.reduce((sum, share) => sum + share, 0),
          total + expectedTip
        );
        assert.equal(result.shares.length, people);
      }
    }
  }
});

test('assigns leftover minor units to the first shares', () => {
  assert.deepEqual(calculateSplit(100, 3, 0).shares, [34, 33, 33]);
  assert.deepEqual(calculateSplit(100, 3, 10).shares, [37, 37, 36]);
});
