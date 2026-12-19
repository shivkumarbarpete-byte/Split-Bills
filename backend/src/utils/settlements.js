// Greedy "who pays whom" algorithm: matches largest debtor with largest creditor to minimize transfers.
function suggestSettlements(balancesMap) {
  const debtors = [];
  const creditors = [];

  for (const [userId, balance] of Object.entries(balancesMap)) {
    if (balance < 0) debtors.push({ userId, amount: -balance });
    else if (balance > 0) creditors.push({ userId, amount: balance });
  }

  // Sort largest first so big balances clear in fewer transactions
  debtors.sort((a, b) => b.amount - a.amount || a.userId.localeCompare(b.userId));
  creditors.sort((a, b) => b.amount - a.amount || a.userId.localeCompare(b.userId));

  const transfers = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount);
    if (pay > 0) {
      transfers.push({
        from: debtors[i].userId,
        to: creditors[j].userId,
        amount: pay,
      });
    }

    debtors[i].amount -= pay;
    creditors[j].amount -= pay;

    if (debtors[i].amount === 0) i++;
    if (creditors[j].amount === 0) j++;
  }

  return transfers;
}

module.exports = { suggestSettlements };
