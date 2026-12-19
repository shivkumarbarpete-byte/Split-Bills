// Unit tests for splitEqually utility (equal split with remainder distributed to first members).
const test = require('node:test');
const assert = require('node:assert');
const { splitEqually } = require('./split');

test('100.00 among 3 gives remainder to first person', () => {
  assert.deepStrictEqual(splitEqually(10000, 3), [3334, 3333, 3333]);
});

test('remainder of 2 among 3 goes to first two people', () => {
  assert.deepStrictEqual(splitEqually(101, 3), [34, 34, 33]);
});

test('exact division', () => {
  assert.deepStrictEqual(splitEqually(90000, 3), [30000, 30000, 30000]);
});

test('sum always equals total for range of inputs', () => {
  for (let t = 100; t < 500; t += 7) {
    for (let n = 2; n <= 6; n++) {
      assert.strictEqual(
        splitEqually(t, n).reduce((a, b) => a + b, 0),
        t
      );
    }
  }
});

test('rejects invalid inputs', () => {
  assert.throws(() => splitEqually(-100, 2));
  assert.throws(() => splitEqually(100.5, 2));
  assert.throws(() => splitEqually(100, 0));
});
