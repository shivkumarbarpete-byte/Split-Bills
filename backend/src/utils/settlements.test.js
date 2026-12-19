// Unit tests for greedy suggestSettlements ("who pays whom") algorithm.
const test = require('node:test');
const assert = require('node:assert');
const { suggestSettlements } = require('./settlements');

test('all zero balances return no transfers', () => {
  assert.deepStrictEqual(suggestSettlements({ a: 0, b: 0, c: 0 }), []);
});

test('single creditor and two debtors', () => {
  assert.deepStrictEqual(suggestSettlements({ a: 60000, b: -30000, c: -30000 }), [
    { from: 'b', to: 'a', amount: 30000 },
    { from: 'c', to: 'a', amount: 30000 },
  ]);
});

test('handles uneven remainder split (10000 / 3)', () => {
  assert.deepStrictEqual(suggestSettlements({ a: 6666, b: -3333, c: -3333 }), [
    { from: 'b', to: 'a', amount: 3333 },
    { from: 'c', to: 'a', amount: 3333 },
  ]);
});

test('greedy transfers completely settle a 4-person group', () => {
  const balances = { a: 50000, b: 10000, c: -35000, d: -25000 };
  const transfers = suggestSettlements(balances);

  // At most (n - 1) transfers for n members
  assert.ok(transfers.length <= 3);

  // Applying all transfers should make every balance 0
  const after = { ...balances };
  for (const t of transfers) {
    after[t.from] += t.amount;
    after[t.to] -= t.amount;
  }
  assert.deepStrictEqual(after, { a: 0, b: 0, c: 0, d: 0 });
});
