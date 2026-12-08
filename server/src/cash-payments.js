import { randomUUID } from 'node:crypto';

const httpError = (status, message) => Object.assign(new Error(message), { status });

const balanceOf = (db, bank, resident) => {
  const earnedRp = db
    .prepare('SELECT COALESCE(SUM(amount_rp), 0) AS amount FROM deposits WHERE bank = ? AND resident = ?')
    .get(bank, resident).amount;
  const paidRp = db
    .prepare('SELECT COALESCE(SUM(amount_rp), 0) AS amount FROM cash_payments WHERE bank = ? AND resident = ?')
    .get(bank, resident).amount;
  return { earnedRp, paidRp, balanceRp: earnedRp - paidRp };
};

const withTransaction = (db, action) => {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = action();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
};

const paymentView = row => ({
  id: row.id,
  kind: row.kind,
  amountRp: row.amount_rp,
  note: row.note,
  relatedId: row.related_id,
  createdBy: row.created_by,
  createdAt: row.created_at,
});

export const cashBalance = (db, bank, resident) => balanceOf(db, bank, resident);

export const bankCashBalances = (db, bank) =>
  db
    .prepare(
      `SELECT d.resident AS address, u.name AS residentName,
         SUM(d.amount_rp) AS earnedRp, COALESCE(p.paidRp, 0) AS paidRp,
         SUM(d.amount_rp) - COALESCE(p.paidRp, 0) AS balanceRp
       FROM deposits d
       JOIN users u ON u.address = d.resident AND u.role = 'RESIDENT'
       LEFT JOIN (
         SELECT resident, SUM(amount_rp) AS paidRp FROM cash_payments WHERE bank = ? GROUP BY resident
       ) p ON p.resident = d.resident
       WHERE d.bank = ?
       GROUP BY d.resident, u.name, p.paidRp
       ORDER BY balanceRp DESC, residentName COLLATE NOCASE`,
    )
    .all(bank, bank);

export const residentCashHistory = (db, bank, resident) => ({
  ...balanceOf(db, bank, resident),
  payments: db
    .prepare(
      `SELECT id, kind, amount_rp, note, related_id, created_by, created_at
       FROM cash_payments WHERE bank = ? AND resident = ? ORDER BY created_at DESC, rowid DESC`,
    )
    .all(bank, resident)
    .map(paymentView),
});

export const recordCashPayment = (db, { bank, resident, amountRp, note = '', createdBy, createdAt }) =>
  withTransaction(db, () => {
    const balance = balanceOf(db, bank, resident);
    if (balance.earnedRp <= 0) throw httpError(404, 'No deposits found for this resident');
    if (!Number.isSafeInteger(amountRp) || amountRp <= 0) throw httpError(400, 'Payment must be a positive whole rupiah amount');
    if (amountRp > balance.balanceRp) throw httpError(400, 'Payment cannot exceed the remaining balance');
    const row = {
      id: randomUUID(),
      bank,
      resident,
      kind: 'PAYMENT',
      amountRp,
      note,
      relatedId: null,
      createdBy,
      createdAt,
    };
    db.prepare(
      `INSERT INTO cash_payments (id, bank, resident, kind, amount_rp, note, related_id, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(row.id, row.bank, row.resident, row.kind, row.amountRp, row.note, row.relatedId, row.createdBy, row.createdAt);
    return { payment: row, ...balanceOf(db, bank, resident) };
  });
