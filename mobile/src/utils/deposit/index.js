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
  return [...byKey.values()].sort((left, right) => right.createdAt - left.createdAt);
};

/** Deposits -> [{ day: 'YYYY-MM-DD', title, deposits }] for a day-by-day list. */
export const groupByDay = (deposits, dayTitle) => {
  const days = new Map();
  deposits.forEach(d => {
    const date = new Date(d.createdAt * 1000);
    const day = localDateKey(date);
    if (!days.has(day)) days.set(day, { day, title: dayTitle(date), deposits: [] });
    days.get(day).deposits.push(d);
  });
  return [...days.values()];
};

export const localDateKey = date =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const parseDateKey = value => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
    ? date
    : null;
};

export const formatDateInput = value => {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
};
