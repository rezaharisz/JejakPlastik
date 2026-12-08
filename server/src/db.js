// Off-chain data: personal info, rupiah balances, short codes. Never put this on-chain.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { DATA_DIR } from './paths.js';

export const DEFAULT_PRICES = Object.freeze([
  ['PET', 3000],
  ['HDPE', 2500],
  ['PP', 1500],
  ['LDPE', 500],
  ['MIXED', 300],
]);

mkdirSync(DATA_DIR, { recursive: true });
export const db = new DatabaseSync(join(DATA_DIR, 'jejakplastik.db'));

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS users (
    address        TEXT PRIMARY KEY,
    role           TEXT NOT NULL,           -- RESIDENT | BANK_SAMPAH | PENGEPUL | RECYCLER
    name           TEXT NOT NULL,
    org_name       TEXT,
    phone          TEXT NOT NULL,
    kelurahan_code INTEGER NOT NULL,
    on_chain       INTEGER NOT NULL DEFAULT 0,
    balance_rp     INTEGER NOT NULL DEFAULT 0,
    created_at     INTEGER NOT NULL
  );

  -- Default material prices retained for older clients and as initial values for each bank.
  CREATE TABLE IF NOT EXISTS prices (
    material   TEXT PRIMARY KEY,
    rp_per_kg  INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS bank_prices (
    bank        TEXT NOT NULL,
    material    TEXT NOT NULL,
    name        TEXT,
    rp_per_kg   INTEGER NOT NULL,
    active      INTEGER NOT NULL DEFAULT 1,
    archived    INTEGER NOT NULL DEFAULT 0,
    updated_at  INTEGER NOT NULL,
    PRIMARY KEY (bank, material)
  );
  CREATE INDEX IF NOT EXISTS bank_prices_bank ON bank_prices(bank);
  CREATE INDEX IF NOT EXISTS bank_prices_material ON bank_prices(material);

  CREATE TABLE IF NOT EXISTS bank_price_history (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    bank        TEXT NOT NULL,
    material    TEXT NOT NULL,
    rp_per_kg   INTEGER NOT NULL,
    active      INTEGER NOT NULL,
    archived    INTEGER NOT NULL DEFAULT 0,
    changed_at  INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS bank_price_history_bank ON bank_price_history(bank, material, changed_at DESC);

  CREATE TABLE IF NOT EXISTS deposits (
    lot          TEXT PRIMARY KEY,
    resident     TEXT NOT NULL,
    bank         TEXT NOT NULL,
    material     TEXT NOT NULL,
    grams        INTEGER NOT NULL,
    rp_per_kg    INTEGER NOT NULL,
    amount_rp    INTEGER NOT NULL,
    confirmed_by TEXT NOT NULL,
    tx           TEXT NOT NULL,
    created_at   INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS deposits_resident_created ON deposits(resident, created_at DESC);
  CREATE INDEX IF NOT EXISTS deposits_bank_created ON deposits(bank, created_at DESC);

  CREATE TABLE IF NOT EXISTS cash_payments (
    id          TEXT PRIMARY KEY,
    bank        TEXT NOT NULL,
    resident    TEXT NOT NULL,
    kind        TEXT NOT NULL CHECK (kind IN ('PAYMENT', 'ADJUSTMENT')),
    amount_rp   INTEGER NOT NULL CHECK (amount_rp != 0),
    note        TEXT NOT NULL DEFAULT '',
    related_id  TEXT,
    created_by  TEXT NOT NULL,
    created_at  INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS cash_payments_bank_resident ON cash_payments(bank, resident, created_at DESC);

  -- kind LOT: permanent trace code for a Lot. kind OFFER: one-time handover code (has nonce).
  CREATE TABLE IF NOT EXISTS short_codes (
    code       TEXT PRIMARY KEY,
    kind       TEXT NOT NULL,
    lot        TEXT NOT NULL,
    nonce      TEXT,
    receiver   TEXT,
    active     INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS short_codes_lot ON short_codes(lot, kind);

  -- Transactions waiting for phone signatures
  CREATE TABLE IF NOT EXISTS actions (
    id          TEXT PRIMARY KEY,
    kind        TEXT NOT NULL,
    status      TEXT NOT NULL,              -- AWAITING_RESIDENT | AWAITING_SIGNATURES | SUBMITTED | FAILED | REJECTED
    params      TEXT NOT NULL,              -- JSON
    message     TEXT,                       -- base64 message to sign
    signers     TEXT,                       -- JSON array of addresses
    signatures  TEXT NOT NULL DEFAULT '{}', -- JSON { address: sig }
    result      TEXT,                       -- JSON
    error       TEXT,
    created_by  TEXT NOT NULL,
    created_at  INTEGER NOT NULL,
    updated_at  INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS actions_status ON actions(status);

  -- Completed handovers (the Lot account only keeps the current holder)
  CREATE TABLE IF NOT EXISTS handovers (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    lot        TEXT NOT NULL,
    from_addr  TEXT NOT NULL,
    to_addr    TEXT NOT NULL,
    grams      INTEGER NOT NULL,
    tx         TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS handovers_lot ON handovers(lot);

  -- Lots the recycler marked RECYCLED (the status is on-chain; this keeps when and which tx).
  CREATE TABLE IF NOT EXISTS recycled (
    lot        TEXT PRIMARY KEY,
    recycler   TEXT NOT NULL,
    grams      INTEGER NOT NULL,
    tx         TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  -- Sign-in on a new phone: the wallet key locked with a key derived from the user's PIN on the
  -- phone. The server never sees the PIN or the key; it stores a hash of a PIN-derived token
  -- (verifier) so it hands the locked key only to someone who knows the PIN, with a retry limit.
  CREATE TABLE IF NOT EXISTS key_backups (
    phone           TEXT PRIMARY KEY,         -- normalised, e.g. 6281234567890
    address         TEXT NOT NULL UNIQUE,
    salt            TEXT NOT NULL,            -- base64, random per backup
    verifier        TEXT NOT NULL,            -- hex sha256 of the PIN-derived auth token
    nonce           TEXT NOT NULL,            -- base64, secretbox nonce
    box             TEXT NOT NULL,            -- base64, secretbox(secret key)
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until    INTEGER NOT NULL DEFAULT 0,
    created_at      INTEGER NOT NULL,
    updated_at      INTEGER NOT NULL
  );
`);

// Custom material names remain attached to archived IDs so existing Lots keep their labels.
const bankPriceColumns = db.prepare('PRAGMA table_info(bank_prices)').all().map(c => c.name);
if (!bankPriceColumns.includes('name')) db.exec('ALTER TABLE bank_prices ADD COLUMN name TEXT');
if (!bankPriceColumns.includes('archived')) db.exec('ALTER TABLE bank_prices ADD COLUMN archived INTEGER NOT NULL DEFAULT 0');
const bankPriceHistoryColumns = db.prepare('PRAGMA table_info(bank_price_history)').all().map(c => c.name);
if (!bankPriceHistoryColumns.includes('archived')) {
  db.exec('ALTER TABLE bank_price_history ADD COLUMN archived INTEGER NOT NULL DEFAULT 0');
}

// Migration: real kelurahan codes (Kepmendagri, e.g. 33.74.01.1001). kelurahan_code keeps the
// packed on-chain number; region_code is the readable code. Older rows keep their demo code only.
const userColumns = db.prepare('PRAGMA table_info(users)').all().map(c => c.name);
if (!userColumns.includes('region_code')) db.exec('ALTER TABLE users ADD COLUMN region_code TEXT');

// Migration: street address typed by the user (private; never on-chain or on the trace page).
for (const col of ['address_line', 'rt', 'rw', 'postal_code']) {
  if (!userColumns.includes(col)) db.exec(`ALTER TABLE users ADD COLUMN ${col} TEXT`);
}

// Migration: handover history list (pengepul/recycler Transactions tab) shows the plastic type and
// the sender's weight next to the receiver's. Older rows get the material filled in on first read.
const handoverColumns = db.prepare('PRAGMA table_info(handovers)').all().map(c => c.name);
if (!handoverColumns.includes('material')) db.exec('ALTER TABLE handovers ADD COLUMN material TEXT');
if (!handoverColumns.includes('declared_grams')) db.exec('ALTER TABLE handovers ADD COLUMN declared_grams INTEGER');
db.exec('CREATE INDEX IF NOT EXISTS handovers_from ON handovers(from_addr, created_at)');
db.exec('CREATE INDEX IF NOT EXISTS handovers_to ON handovers(to_addr, created_at)');

const seedPrice = db.prepare('INSERT OR IGNORE INTO prices (material, rp_per_kg) VALUES (?, ?)');
for (const [material, rpPerKg] of DEFAULT_PRICES) seedPrice.run(material, rpPerKg);

export const now = () => Math.floor(Date.now() / 1000);
