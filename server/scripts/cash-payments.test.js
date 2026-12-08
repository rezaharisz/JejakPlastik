import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import {
  bankCashBalances,
  cashBalance,
  recordCashPayment,
  residentCashHistory,
} from '../src/cash-payments.js';

test('cash payments cannot exceed the remaining earned balance and exact payoff closes it', () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE users (address TEXT, name TEXT, role TEXT);
    CREATE TABLE deposits (bank TEXT, resident TEXT, amount_rp INTEGER);
    CREATE TABLE cash_payments (
      id TEXT PRIMARY KEY, bank TEXT, resident TEXT, kind TEXT, amount_rp INTEGER,
      note TEXT, related_id TEXT, created_by TEXT, created_at INTEGER
    );
    INSERT INTO users VALUES ('resident', 'Resident One', 'RESIDENT');
    INSERT INTO deposits VALUES ('bank', 'resident', 100000);
  `);

  try {
    const first = recordCashPayment(db, {
      bank: 'bank',
      resident: 'resident',
      amountRp: 40000,
      createdBy: 'bank',
      createdAt: 10,
    });
    assert.deepEqual(
      { earnedRp: first.earnedRp, paidRp: first.paidRp, balanceRp: first.balanceRp },
      { earnedRp: 100000, paidRp: 40000, balanceRp: 60000 },
    );
    assert.deepEqual(
      bankCashBalances(db, 'bank').map(({ address, residentName, balanceRp }) => ({ address, residentName, balanceRp })),
      [{ address: 'resident', residentName: 'Resident One', balanceRp: 60000 }],
    );

    assert.throws(
      () => recordCashPayment(db, {
        bank: 'bank',
        resident: 'resident',
        amountRp: 60001,
        createdBy: 'bank',
        createdAt: 20,
      }),
      /cannot exceed/,
    );

    const finalPayment = recordCashPayment(db, {
      bank: 'bank',
      resident: 'resident',
      amountRp: 60000,
      createdBy: 'bank',
      createdAt: 30,
    });
    assert.deepEqual(
      { earnedRp: finalPayment.earnedRp, paidRp: finalPayment.paidRp, balanceRp: finalPayment.balanceRp },
      { earnedRp: 100000, paidRp: 100000, balanceRp: 0 },
    );
    assert.deepEqual(cashBalance(db, 'bank', 'resident'), {
      earnedRp: 100000,
      paidRp: 100000,
      balanceRp: 0,
    });
    assert.deepEqual(
      bankCashBalances(db, 'bank').map(({ address, balanceRp }) => ({ address, balanceRp })),
      [{ address: 'resident', balanceRp: 0 }],
    );
    assert.throws(
      () => recordCashPayment(db, {
        bank: 'bank',
        resident: 'resident',
        amountRp: 1,
        createdBy: 'bank',
        createdAt: 40,
      }),
      /cannot exceed/,
    );

    const history = residentCashHistory(db, 'bank', 'resident');
    assert.equal(history.payments.length, 2);
    assert.equal(history.payments[0].kind, 'PAYMENT');
    assert.equal(history.payments[0].amountRp, 60000);
    assert.equal(history.payments[1].amountRp, 40000);
  } finally {
    db.close();
  }
});
