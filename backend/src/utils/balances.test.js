// Unit tests for computeBalances utility (expenses + settlements).
const test = require('node:test');
const assert = require('node:assert');
const { computeBalances } = require('./balances');

test('one expense, 3 members', () => {
  const exp = [
    {
      paidBy: 'a',
      amount: 90000,
      shares: [
        { userId: 'a', amount: 30000 },
        { userId: 'b', amount: 30000 },
        { userId: 'c', amount: 30000 },
      ],
    },
  ];
  assert.deepStrictEqual(computeBalances(['a', 'b', 'c'], exp), {
    a: 60000,
    b: -30000,
    c: -30000,
  });
});

test('balances sum to zero with remainder split', () => {
  const exp = [
    {
      paidBy: 'a',
      amount: 10000,
      shares: [
        { userId: 'a', amount: 3334 },
        { userId: 'b', amount: 3333 },
        { userId: 'c', amount: 3333 },
      ],
    },
  ];
  const b = computeBalances(['a', 'b', 'c'], exp);
  assert.strictEqual(Object.values(b).reduce((x, y) => x + y, 0), 0);
});

test('multiple expenses accumulate accurately', () => {
  const exp = [
    {
      paidBy: 'a',
      amount: 60000,
      shares: [
        { userId: 'a', amount: 20000 },
        { userId: 'b', amount: 20000 },
        { userId: 'c', amount: 20000 },
      ],
    },
    {
      paidBy: 'b',
      amount: 30000,
      shares: [
        { userId: 'a', amount: 10000 },
        { userId: 'b', amount: 10000 },
        { userId: 'c', amount: 10000 },
      ],
    },
  ];
  assert.deepStrictEqual(computeBalances(['a', 'b', 'c'], exp), {
    a: 30000,
    b: 0,
    c: -30000,
  });
});

test('settlements update balances and bring settled users to zero', () => {
  const exp = [
    {
      paidBy: 'a',
      amount: 90000,
      shares: [
        { userId: 'a', amount: 30000 },
        { userId: 'b', amount: 30000 },
        { userId: 'c', amount: 30000 },
      ],
    },
  ];
  const settlements = [
    { from: 'b', to: 'a', amount: 30000 },
    { from: 'c', to: 'a', amount: 10000 },
  ];
  const b = computeBalances(['a', 'b', 'c'], exp, settlements);
  assert.deepStrictEqual(b, { a: 20000, b: 0, c: -20000 });
  assert.strictEqual(Object.values(b).reduce((x, y) => x + y, 0), 0);
});
