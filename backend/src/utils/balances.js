// Computes each member's net balance in paise from expenses and optional settlements.
// Positive balance = gets money back; negative balance = owes money.
function computeBalances(memberIds, expenses, settlements = []) {
  const bal = {};
  memberIds.forEach((id) => {
    bal[id.toString()] = 0;
  });

  for (const e of expenses) {
    const payer = e.paidBy.toString();
    bal[payer] = (bal[payer] || 0) + e.amount;
    for (const s of e.shares) {
      const uid = s.userId.toString();
      bal[uid] = (bal[uid] || 0) - s.amount;
    }
  }

  // A settlement from A -> B means A paid B back, so A's balance increases and B's decreases.
  for (const st of settlements) {
    const fromId = st.from.toString();
    const toId = st.to.toString();
    bal[fromId] = (bal[fromId] || 0) + st.amount;
    bal[toId] = (bal[toId] || 0) - st.amount;
  }

  return bal;
}

module.exports = { computeBalances };
