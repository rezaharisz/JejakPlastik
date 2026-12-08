import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

test('existing databases gain catalog archives and cash payment ledger schema', async () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'jejakplastik-db-'));
  process.env.DATA_DIR = dataDir;
  const legacy = new DatabaseSync(join(dataDir, 'jejakplastik.db'));
  legacy.exec(`
    CREATE TABLE bank_prices (
      bank TEXT NOT NULL, material TEXT NOT NULL, rp_per_kg INTEGER NOT NULL,
      active INTEGER NOT NULL DEFAULT 1, updated_at INTEGER NOT NULL,
      PRIMARY KEY (bank, material)
    );
    CREATE TABLE bank_price_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT, bank TEXT NOT NULL, material TEXT NOT NULL,
      rp_per_kg INTEGER NOT NULL, active INTEGER NOT NULL, changed_at INTEGER NOT NULL
    );
  `);
  legacy.close();

  let db;
  try {
    ({ db } = await import('../src/db.js'));
    const bankPriceColumns = db.prepare('PRAGMA table_info(bank_prices)').all().map(column => column.name);
    const historyColumns = db.prepare('PRAGMA table_info(bank_price_history)').all().map(column => column.name);
    assert.ok(bankPriceColumns.includes('name'));
    assert.ok(bankPriceColumns.includes('archived'));
    assert.ok(historyColumns.includes('archived'));
    assert.ok(db.prepare('PRAGMA table_info(cash_payments)').all().some(column => column.name === 'related_id'));
    assert.equal(db.prepare('SELECT material FROM prices WHERE material = ?').get('PET').material, 'PET');
  } finally {
    db?.close();
    rmSync(dataDir, { recursive: true, force: true });
    delete process.env.DATA_DIR;
  }
});
