// A deposit (one sack) is stored as one row per plastic type; rows of the same deposit share the
// Solana transaction. These helpers put them back together.

/** Server rows (newest first) -> deposits, each with its items, totals and shared details. */
export const groupDeposits = rows => {
  const byKey = new Map();
  rows.forEach(row => {
    const key = row.tx ?? row.lot;
    if (!byKey.has(key)) {
      byKey.set(key, {
        key,
        tx: row.tx,
        residentName: row.residentName,
        confirmedBy: row.confirmedBy,
        createdAt: row.createdAt,
        items: [],
        grams: 0,
        amountRp: 0,
      });
    }
    const deposit = byKey.get(key);
    deposit.items.push(row);
    deposit.grams += row.grams;
    deposit.amountRp += row.amountRp;
  });
  return [...byKey.values()];
};

/** Deposits -> [{ day: 'YYYY-MM-DD', title, deposits }] for a day-by-day list. */
export const groupByDay = (deposits, dayTitle) => {
  const days = new Map();
  deposits.forEach(d => {
    const date = new Date(d.createdAt * 1000);
    const day = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
    if (!days.has(day)) days.set(day, { day, title: dayTitle(date), deposits: [] });
    days.get(day).deposits.push(d);
  });
  return [...days.values()];
};
