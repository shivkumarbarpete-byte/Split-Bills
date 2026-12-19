// Splits an integer total (in paise) equally among n people, giving remainder paise to the first people.
function splitEqually(total, n) {
  if (!Number.isInteger(total) || total < 0) {
    throw new Error('total must be a non-negative integer');
  }
  if (!Number.isInteger(n) || n < 1) {
    throw new Error('n must be a positive integer');
  }

  const base = Math.floor(total / n);
  const rem = total % n;
  return Array.from({ length: n }, (_, i) => base + (i < rem ? 1 : 0));
}

module.exports = { splitEqually };
