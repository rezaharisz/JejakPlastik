// JejakPlastik API: fee payer, off-chain data and public trace page.
// NOTE (hackathon): requests are not authenticated. Every on-chain change still needs the
// phone's own signature, but off-chain reads/writes trust the address in the request.
import 'dotenv/config';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { PublicKey } from '@solana/web3.js';
import { randomBytes } from 'node:crypto';
import { createChain, newLotId, newNonce, lotPda } from './chain.js';
import { adminKeypair, feePayerKeypair } from './keys.js';
import { createActions, depositItems, httpError, priceOf } from './actions.js';
import { DEFAULT_PRICES, db, now } from './db.js';
import { activeOfferCode, findCode, lotCode, normalizeCode } from './codes.js';
import { renderTracePage, pageLang, KELURAHAN } from './trace-page.js';
import { renderLandingPage } from './landing-page.js';
import { optionalSigner, signedBy } from './auth.js';
import { bankCashBalances, recordCashPayment, residentCashHistory } from './cash-payments.js';
import { serveStatic } from '@hono/node-server/serve-static';
import { fileURLToPath } from 'node:url';
import { childrenOf, namesOf, packArea, resolvePath, unpackArea } from './regions.js';
import { backupSalt, hasBackup, saveBackup, unlockBackup } from './backups.js';

const rpcUrl = process.env.RPC_URL ?? 'https://api.devnet.solana.com';
const port = Number(process.env.PORT ?? 8787);
const chain = createChain({ rpcUrl, feePayer: feePayerKeypair() });
const actions = createActions({ chain, admin: adminKeypair() });

const ROLES = ['RESIDENT', 'BANK_SAMPAH', 'PENGEPUL', 'RECYCLER'];
const MATERIALS = ['PET', 'HDPE', 'PP', 'LDPE', 'MIXED'];
const CUSTOM_MATERIAL = /^CUSTOM:[0-9a-f]{64}$/;
const MAX_DEPOSIT_ITEMS = MATERIALS.length;

const app = new Hono();
app.use('*', cors());

app.onError((err, c) => {
  const status = err.status ?? 500;
  if (status === 500) console.error(err);
  return c.json({ error: err.message }, status);
});

// --- helpers ---------------------------------------------------------------

const isAddress = v => {
  try {
    return Boolean(v) && new PublicKey(v).toBase58() === v;
  } catch {
    return false;
  }
};
const need = (cond, msg) => {
  if (!cond) throw httpError(400, msg);
};
const body = async c => {
  try {
    return await c.req.json();
  } catch {
    throw httpError(400, 'Invalid JSON body');
  }
};
const userRow = address => db.prepare('SELECT * FROM users WHERE address = ?').get(address);
const ensureBankPrices = bank => {
  const insertPrice = db.prepare(
    'INSERT OR IGNORE INTO bank_prices (bank, material, rp_per_kg, active, updated_at) VALUES (?, ?, ?, 1, ?)',
  );
  const insertHistory = db.prepare(
    'INSERT INTO bank_price_history (bank, material, rp_per_kg, active, changed_at) VALUES (?, ?, ?, 1, ?)',
  );
  const seededAt = now();
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const [material, rpPerKg] of DEFAULT_PRICES) {
      const result = insertPrice.run(bank, material, rpPerKg, seededAt);
      if (Number(result.changes) > 0) insertHistory.run(bank, material, rpPerKg, seededAt);
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
};
const bankPriceRows = bank => {
  const rows = db
    .prepare(
      'SELECT material, name, rp_per_kg AS rpPerKg, active AS enabled, archived, updated_at AS updatedAt FROM bank_prices WHERE bank = ? ORDER BY rowid',
    )
    .all(bank)
    .map(row => ({ ...row, enabled: Boolean(row.enabled), archived: Boolean(row.archived) }));
  const history = db
    .prepare(
      'SELECT material, rp_per_kg AS rpPerKg, active AS enabled, archived, changed_at AS changedAt FROM bank_price_history WHERE bank = ? ORDER BY changed_at DESC, id DESC',
    )
    .all(bank)
    .map(row => ({ ...row, enabled: Boolean(row.enabled), archived: Boolean(row.archived) }));
  return rows.map(row => ({ ...row, history: history.filter(change => change.material === row.material) }));
};
const materialNameOf = material =>
  db.prepare('SELECT name FROM bank_prices WHERE material = ? AND name IS NOT NULL LIMIT 1').get(material)?.name ?? null;
const userView = u =>
  u && {
    address: u.address,
    role: u.role,
    name: u.name,
    orgName: u.org_name,
    phone: u.phone,
    regionCode: u.region_code,
    street: streetOf(u),
    area: areaOf(u),
    onChain: Boolean(u.on_chain),
    balanceRp: u.balance_rp,
  };
// What anyone else may see (e.g. a bank sampah scanning a resident): no phone, street or balance.
const publicUserView = u =>
  u && { address: u.address, role: u.role, name: u.name, orgName: u.org_name, regionCode: u.region_code, area: areaOf(u), onChain: Boolean(u.on_chain) };

// Signed-request guards (see auth.js): the account a request acts for must have signed it.
const byBody = field => signedBy((c, b) => b?.[field]);
const byPath = signedBy(c => c.req.param('address'));

// Street address typed by the user. Private: never on-chain, never on the trace page.
const streetOf = u => ({ line: u.address_line ?? null, rt: u.rt ?? null, rw: u.rw ?? null, postalCode: u.postal_code ?? null });
const cleanStreet = s => {
  const text = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
  const digits = (v, len) => (typeof v === 'string' && /^\d+$/.test(v.trim()) && v.trim().length <= len ? v.trim().padStart(3, '0') : null);
  return {
    line: text(s?.line, 200),
    rt: digits(s?.rt, 3),
    rw: digits(s?.rw, 3),
    postalCode: typeof s?.postalCode === 'string' && /^\d{5}$/.test(s.postalCode.trim()) ? s.postalCode.trim() : null,
  };
};

// Kelurahan names for a user: real region code, or the old demo codes 1..3.
const areaOf = u =>
  u.region_code ? namesOf(u.region_code) : { kelurahan: KELURAHAN[u.kelurahan_code] ?? null, kecamatan: null, kota: null, provinsi: null };

/** Lot origin (on-chain u32) -> { code, kelurahan, kecamatan, kota } or legacy/mixed names. */
const originOf = originArea => {
  if (originArea === 'MIXED_AREA') return { code: null, kelurahan: 'Campuran' };
  const code = unpackArea(originArea);
  if (code) return { code, ...namesOf(code) };
  return { code: null, kelurahan: KELURAHAN[originArea] ?? null };
};

const publicName = address => {
  const u = userRow(address);
  return u ? (u.org_name ?? (u.role === 'RESIDENT' ? 'Nasabah' : u.name)) : null;
};
const withNames = lot =>
  lot && {
    ...lot,
    materialName: materialNameOf(lot.material),
    code: lotCode(lot.address),
    holderName: publicName(lot.holder),
    offeredToName: lot.offeredTo ? publicName(lot.offeredTo) : null,
    origin: originOf(lot.originArea),
    originAreaName: originOf(lot.originArea).kelurahan,
    offerCode: lot.status === 'OFFERED' ? (activeOfferCode(lot.address)?.code ?? null) : null,
    recycled: lot.status === 'RECYCLED' ? recycledInfo(lot.address) : null,
  };

const recycledInfo = address => {
  const r = db.prepare('SELECT tx, created_at FROM recycled WHERE lot = ?').get(address);
  return r ? { tx: r.tx, at: r.created_at } : { tx: null, at: null };
};

const requireLot = async (address, holder) => {
  need(isAddress(address), 'Invalid lot address');
  const lot = await chain.fetchLot(address);
  if (!lot) throw httpError(404, 'Lot not found');
  if (holder && lot.holder !== holder) throw httpError(403, 'Only the current holder can do this.');
  return lot;
};

// --- health & reference data ----------------------------------------------

// Public addresses only (also in the README), so a deploy can be checked for the right keys.
const feePayerAddress = feePayerKeypair().publicKey.toBase58();
const adminAddress = adminKeypair().publicKey.toBase58();
app.get('/health', async c =>
  c.json({
    ok: true,
    cluster: rpcUrl.includes('devnet') ? 'devnet' : rpcUrl.includes('127.0.0.1') ? 'localnet' : 'custom',
    feePayer: feePayerAddress,
    admin: adminAddress,
  }),
);

app.get('/prices', c => c.json(db.prepare('SELECT material, rp_per_kg AS rpPerKg FROM prices').all()));

app.get('/banks/:address/prices', byPath, c => {
  const bankAddress = c.req.param('address');
  need(isAddress(bankAddress), 'Invalid address');
  need(userRow(bankAddress)?.role === 'BANK_SAMPAH', 'Only a bank sampah can manage its item list');
  ensureBankPrices(bankAddress);
  return c.json({ items: bankPriceRows(bankAddress) });
});

app.put('/banks/:address/prices', byPath, async c => {
  const bankAddress = c.req.param('address');
  need(isAddress(bankAddress), 'Invalid address');
  need(userRow(bankAddress)?.role === 'BANK_SAMPAH', 'Only a bank sampah can manage its item list');
  const b = await body(c);
  ensureBankPrices(bankAddress);
  const editable = db.prepare('SELECT material FROM bank_prices WHERE bank = ? AND archived = 0').all(bankAddress);
  const editableMaterials = new Set(editable.map(item => item.material));
  need(Array.isArray(b.items) && b.items.length === editableMaterials.size, 'Submit every active catalog item');
  need(new Set(b.items.map(item => item?.material)).size === editableMaterials.size, 'Each plastic type must be listed once');
  need(b.items.some(item => item?.enabled === true), 'At least one plastic type must be enabled');
  b.items.forEach(item => {
    need(editableMaterials.has(item?.material), 'Invalid material');
    need(typeof item.enabled === 'boolean', 'Choose whether each plastic type is enabled');
    need(
      Number.isSafeInteger(item.rpPerKg) && item.rpPerKg >= 0 && item.rpPerKg <= 1_000_000_000,
      'Price must be a whole rupiah amount between 0 and 1,000,000,000',
    );
    need(!item.enabled || item.rpPerKg > 0, 'Enabled plastic types need a price above zero');
  });

  const currentPrice = db.prepare('SELECT rp_per_kg, active, archived FROM bank_prices WHERE bank = ? AND material = ?');
  const savePrice = db.prepare(
    `INSERT INTO bank_prices (bank, material, rp_per_kg, active, updated_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(bank, material) DO UPDATE SET rp_per_kg = excluded.rp_per_kg,
       active = excluded.active, updated_at = excluded.updated_at`,
  );
  const recordChange = db.prepare(
    'INSERT INTO bank_price_history (bank, material, rp_per_kg, active, archived, changed_at) VALUES (?, ?, ?, ?, 0, ?)',
  );
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const item of b.items) {
      const enabled = item.enabled ? 1 : 0;
      const previous = currentPrice.get(bankAddress, item.material);
      if (previous && previous.rp_per_kg === item.rpPerKg && previous.active === enabled && !previous.archived) continue;
      const changedAt = now();
      savePrice.run(bankAddress, item.material, item.rpPerKg, enabled, changedAt);
      recordChange.run(bankAddress, item.material, item.rpPerKg, enabled, changedAt);
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  return c.json({ items: bankPriceRows(bankAddress) });
});

app.post('/banks/:address/materials', byPath, async c => {
  const bankAddress = c.req.param('address');
  need(isAddress(bankAddress), 'Invalid address');
  need(userRow(bankAddress)?.role === 'BANK_SAMPAH', 'Only a bank sampah can manage its item list');
  ensureBankPrices(bankAddress);
  const b = await body(c);
  need(typeof b.name === 'string' && b.name.trim().length > 0 && b.name.trim().length <= 40, 'Name must be 1 to 40 characters');
  need(Number.isSafeInteger(b.rpPerKg) && b.rpPerKg > 0 && b.rpPerKg <= 1_000_000_000, 'Price must be a whole rupiah amount between 1 and 1,000,000,000');
  const name = b.name.trim();
  need(!MATERIALS.some(material => material.toLowerCase() === name.toLowerCase()), 'Use a name other than a built-in material code');
  need(
    !db.prepare('SELECT 1 FROM bank_prices WHERE bank = ? AND name IS NOT NULL AND name = ? COLLATE NOCASE').get(bankAddress, name),
    'A plastic type with this name already exists',
  );
  let material;
  do {
    material = `CUSTOM:${randomBytes(32).toString('hex')}`;
  } while (db.prepare('SELECT 1 FROM bank_prices WHERE material = ?').get(material));
  const changedAt = now();
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(
      'INSERT INTO bank_prices (bank, material, name, rp_per_kg, active, archived, updated_at) VALUES (?, ?, ?, ?, 1, 0, ?)',
    ).run(bankAddress, material, name, b.rpPerKg, changedAt);
    db.prepare(
      'INSERT INTO bank_price_history (bank, material, rp_per_kg, active, archived, changed_at) VALUES (?, ?, ?, 1, 0, ?)',
    ).run(bankAddress, material, b.rpPerKg, changedAt);
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  return c.json({ items: bankPriceRows(bankAddress) }, 201);
});

app.delete('/banks/:address/materials/:material', byPath, c => {
  const bankAddress = c.req.param('address');
  const material = c.req.param('material');
  need(isAddress(bankAddress), 'Invalid address');
  need(userRow(bankAddress)?.role === 'BANK_SAMPAH', 'Only a bank sampah can manage its item list');
  need(CUSTOM_MATERIAL.test(material), 'Only custom plastic types can be removed');
  const item = db.prepare('SELECT rp_per_kg, active, archived FROM bank_prices WHERE bank = ? AND material = ?').get(bankAddress, material);
  need(item && !item.archived, 'Plastic type not found');
  if (item.active) {
    const activeCount = db.prepare('SELECT COUNT(*) AS count FROM bank_prices WHERE bank = ? AND active = 1 AND archived = 0').get(bankAddress).count;
    need(activeCount > 1, 'Keep at least one plastic type enabled');
  }
  const changedAt = now();
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('UPDATE bank_prices SET active = 0, archived = 1, updated_at = ? WHERE bank = ? AND material = ?').run(changedAt, bankAddress, material);
    db.prepare(
      'INSERT INTO bank_price_history (bank, material, rp_per_kg, active, archived, changed_at) VALUES (?, ?, ?, 0, 1, ?)',
    ).run(bankAddress, material, item.rp_per_kg, changedAt);
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  return c.json({ items: bankPriceRows(bankAddress) });
});

app.post('/banks/:address/materials/:material/restore', byPath, c => {
  const bankAddress = c.req.param('address');
  const material = c.req.param('material');
  need(isAddress(bankAddress), 'Invalid address');
  need(userRow(bankAddress)?.role === 'BANK_SAMPAH', 'Only a bank sampah can manage its item list');
  need(CUSTOM_MATERIAL.test(material), 'Only custom plastic types can be restored');
  const item = db.prepare('SELECT rp_per_kg, archived FROM bank_prices WHERE bank = ? AND material = ?').get(bankAddress, material);
  need(item?.archived, 'Removed plastic type not found');
  const changedAt = now();
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('UPDATE bank_prices SET active = 0, archived = 0, updated_at = ? WHERE bank = ? AND material = ?').run(changedAt, bankAddress, material);
    db.prepare(
      'INSERT INTO bank_price_history (bank, material, rp_per_kg, active, archived, changed_at) VALUES (?, ?, ?, 0, 0, ?)',
    ).run(bankAddress, material, item.rp_per_kg, changedAt);
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  return c.json({ items: bankPriceRows(bankAddress) });
});

// Regions: ?parent= '' (provinces), '33' (kab/kota), '33.74' (kecamatan), '33.74.01' (kelurahan/desa)
app.get('/regions', async c => c.json(await childrenOf(c.req.query('parent') ?? '')));
app.get('/regions/path/:code', async c => c.json(await resolvePath(c.req.param('code'))));

// --- users -----------------------------------------------------------------

app.post('/users', byBody('address'), async c => {
  const b = await body(c);
  need(isAddress(b.address), 'Invalid address');
  need(ROLES.includes(b.role), 'Invalid role');
  need(typeof b.name === 'string' && b.name.trim(), 'Name is required');
  need(typeof b.phone === 'string' && b.phone.trim(), 'Phone is required');
  need(typeof b.regionCode === 'string', 'Choose a kelurahan');
  const street = cleanStreet(b.street);
  need(street.line, 'Address is required');
  const path = await resolvePath(b.regionCode);
  need(path.length === 4, 'Choose a kelurahan');
  const areaCode = packArea(b.regionCode);

  const existing = userRow(b.address);
  if (existing && existing.role !== b.role) throw httpError(409, 'This wallet is already registered with another role');
  db.prepare(
    `INSERT INTO users (address, role, name, org_name, phone, kelurahan_code, region_code, address_line, rt, rw, postal_code, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(address) DO UPDATE SET name = excluded.name, org_name = excluded.org_name,
       phone = excluded.phone, kelurahan_code = excluded.kelurahan_code, region_code = excluded.region_code,
       address_line = excluded.address_line, rt = excluded.rt, rw = excluded.rw, postal_code = excluded.postal_code`,
  ).run(b.address, b.role, b.name.trim(), b.orgName?.trim() || null, b.phone.trim(), areaCode, b.regionCode, street.line, street.rt, street.rw, street.postalCode, now());

  if (b.role === 'BANK_SAMPAH') ensureBankPrices(b.address);

  // Businesses also need an on-chain Participant; the phone signs, the server co-signs as admin.
  let action = null;
  if (b.role !== 'RESIDENT') {
    const onChain = await chain.fetchParticipant(b.address);
    if (onChain) db.prepare('UPDATE users SET on_chain = 1 WHERE address = ?').run(b.address);
    else action = await actions.create('REGISTER', { authority: b.address, role: b.role, areaCode }, b.address);
  }
  return c.json({ user: userView(userRow(b.address)), action });
});

// The owner (signed request) gets the full profile; anyone else only the public part.
app.get('/users/:address', async c => {
  const u = userRow(c.req.param('address'));
  if (!u) throw httpError(404, 'User not found');
  const isOwner = (await optionalSigner(c)) === u.address;
  return c.json(isOwner ? userView(u) : publicUserView(u));
});

app.get('/participants', c => {
  const role = c.req.query('role');
  const rows = role
    ? db.prepare('SELECT * FROM users WHERE role = ? AND on_chain = 1 ORDER BY org_name').all(role)
    : db.prepare("SELECT * FROM users WHERE role != 'RESIDENT' AND on_chain = 1 ORDER BY org_name").all();
  return c.json(rows.map(u => ({ address: u.address, role: u.role, orgName: u.org_name, regionCode: u.region_code, area: areaOf(u), street: streetOf(u) })));
});

// --- PIN sign-in (see backups.js) -------------------------------------------

app.post('/backups', async c => {
  const b = await body(c);
  need(isAddress(b.address), 'Invalid address');
  return c.json(saveBackup(b));
});

app.get('/backups/salt', c => c.json(backupSalt(c.req.query('phone'))));

app.get('/backups/status/:address', c => c.json({ hasBackup: hasBackup(c.req.param('address')) }));

app.post('/backups/unlock', async c => {
  try {
    return c.json(unlockBackup(await body(c)));
  } catch (e) {
    if (e.status === 401 || e.status === 429) {
      return c.json({ error: e.message, attemptsLeft: e.attemptsLeft ?? 0, retryAt: e.retryAt ?? null }, e.status);
    }
    throw e;
  }
});

// --- deposits --------------------------------------------------------------

// Body: { bank, resident, residentHasPhone, items: [{ material, grams }] } with one entry per
// plastic type (max one of each). The older { material, grams } body still works.
app.post('/deposits', byBody('bank'), async c => {
  const b = await body(c);
  need(isAddress(b.bank) && isAddress(b.resident), 'Invalid address');
  const items = Array.isArray(b.items) ? b.items : [{ material: b.material, grams: b.grams }];
  need(items.length >= 1 && items.length <= MAX_DEPOSIT_ITEMS, `A deposit has 1 to ${MAX_DEPOSIT_ITEMS} plastic types`);
  items.forEach(i => {
    need(MATERIALS.includes(i?.material) || CUSTOM_MATERIAL.test(i?.material ?? ''), 'Invalid material');
    need(Number.isInteger(i.grams) && i.grams > 0, 'Weight must be a positive number of grams');
  });
  need(new Set(items.map(i => i.material)).size === items.length, 'Each plastic type only once per deposit');
  const bank = userRow(b.bank);
  need(bank?.role === 'BANK_SAMPAH' && bank.on_chain, 'Bank sampah is not registered');
  const resident = userRow(b.resident);
  need(resident?.role === 'RESIDENT', 'Resident is not registered');
  ensureBankPrices(b.bank);
  const getBankPrice = db.prepare('SELECT rp_per_kg, active, archived FROM bank_prices WHERE bank = ? AND material = ?');
  const pricedItems = items.map(item => {
    const price = getBankPrice.get(b.bank, item.material);
    need(price?.active && !price.archived, `${item.material} is not accepted by this bank sampah`);
    return { ...item, rpPerKg: price.rp_per_kg };
  });

  // residentHasPhone=false: printed member card, operator confirms on the resident's behalf.
  const residentSigns = b.residentHasPhone !== false;
  const params = {
    bank: b.bank,
    resident: b.resident,
    residentSigns,
    items: pricedItems.map(i => ({ lotId: newLotId().toString('hex'), material: i.material, grams: i.grams, rpPerKg: i.rpPerKg })),
  };
  const action = await actions.create('DEPOSIT', params, b.bank, { waitForResident: residentSigns });
  return c.json(withDepositInfo(action));
});

// Adds what the resident's confirm screen shows: bank name, each item's estimate and the total.
const withDepositInfo = action => {
  if (!action || action.kind !== 'DEPOSIT') return action;
  const items = depositItems(action.params).map(i => {
    const rpPerKg = i.rpPerKg ?? priceOf(action.params.bank, i.material);
    return {
      material: i.material,
      materialName: materialNameOf(i.material),
      grams: i.grams,
      rpPerKg,
      estimatedRp: Math.round((i.grams / 1000) * rpPerKg),
    };
  });
  return {
    ...action,
    result: action.result
      ? {
          ...action.result,
          items: action.result.items?.map(item => ({ ...item, materialName: materialNameOf(item.material) })),
        }
      : action.result,
    bankName: publicName(action.params.bank),
    items,
    estimatedRp: items.reduce((sum, i) => sum + i.estimatedRp, 0),
  };
};

app.get('/residents/:address/pending', byPath, c => c.json(actions.pendingDepositsFor(c.req.param('address')).map(withDepositInfo)));

app.get('/residents/:address/deposits', byPath, async c => {
  const rows = db.prepare('SELECT * FROM deposits WHERE resident = ? ORDER BY created_at DESC LIMIT 50').all(c.req.param('address'));
  return c.json(
    rows.map(d => ({
      lot: d.lot,
      code: lotCode(d.lot),
      bankName: publicName(d.bank),
      material: d.material,
      materialName: materialNameOf(d.material),
      grams: d.grams,
      amountRp: d.amount_rp,
      confirmedBy: d.confirmed_by,
      tx: d.tx,
      createdAt: d.created_at,
    })),
  );
});

app.get('/residents/:address/balances', byPath, c => {
  const resident = c.req.param('address');
  need(isAddress(resident), 'Invalid address');
  need(userRow(resident)?.role === 'RESIDENT', 'Resident not found');
  const rows = db
    .prepare(
      `SELECT d.bank, COALESCE(u.org_name, u.name) AS bankName,
         SUM(d.amount_rp) AS earnedRp, COALESCE(p.paidRp, 0) AS paidRp,
         SUM(d.amount_rp) - COALESCE(p.paidRp, 0) AS balanceRp
       FROM deposits d JOIN users u ON u.address = d.bank
       LEFT JOIN (
         SELECT bank, resident, SUM(amount_rp) AS paidRp FROM cash_payments GROUP BY bank, resident
       ) p ON p.bank = d.bank AND p.resident = d.resident
       WHERE d.resident = ?
       GROUP BY d.bank, u.org_name, u.name, p.paidRp
       ORDER BY bankName COLLATE NOCASE`,
    )
    .all(resident);
  return c.json(rows);
});

app.get('/banks/:address/cash-balances', byPath, c => {
  const bank = c.req.param('address');
  need(isAddress(bank), 'Invalid address');
  need(userRow(bank)?.role === 'BANK_SAMPAH', 'Only a bank sampah can manage cash payments');
  return c.json(bankCashBalances(db, bank));
});

app.get('/banks/:address/cash-balances/:resident', byPath, c => {
  const bank = c.req.param('address');
  const resident = c.req.param('resident');
  need(isAddress(bank), 'Invalid address');
  need(userRow(bank)?.role === 'BANK_SAMPAH', 'Only a bank sampah can manage cash payments');
  need(isAddress(resident) && userRow(resident)?.role === 'RESIDENT', 'Resident not found');
  need(
    db.prepare('SELECT 1 FROM deposits WHERE bank = ? AND resident = ? LIMIT 1').get(bank, resident),
    'No deposits found for this resident',
  );
  return c.json(residentCashHistory(db, bank, resident));
});

app.post('/banks/:address/cash-payments/:resident', byPath, async c => {
  const bank = c.req.param('address');
  const resident = c.req.param('resident');
  need(isAddress(bank), 'Invalid address');
  need(userRow(bank)?.role === 'BANK_SAMPAH', 'Only a bank sampah can record cash payments');
  need(isAddress(resident) && userRow(resident)?.role === 'RESIDENT', 'Resident not found');
  const b = await body(c);
  need(b && typeof b === 'object' && !Array.isArray(b), 'Invalid payment details');
  need(Number.isSafeInteger(b.amountRp) && b.amountRp > 0 && b.amountRp <= 1_000_000_000, 'Payment must be a whole rupiah amount between 1 and 1,000,000,000');
  need(b.note === undefined || (typeof b.note === 'string' && b.note.trim().length <= 240), 'Note must be 240 characters or fewer');
  const result = recordCashPayment(db, {
    bank,
    resident,
    amountRp: b.amountRp,
    note: b.note?.trim() ?? '',
    createdBy: bank,
    createdAt: now(),
  });
  return c.json(result, 201);
});

app.get('/banks/:address/deposits', byPath, c => {
  // ?since=<unix seconds>&until=<exclusive unix seconds> (default since: last 24 h; max 300 rows).
  const since = Number(c.req.query('since') ?? now() - 24 * 3600);
  const untilValue = c.req.query('until');
  const until = untilValue == null ? null : Number(untilValue);
  need(Number.isSafeInteger(since) && since >= 0, 'Invalid start date');
  need(until == null || (Number.isSafeInteger(until) && until > since), 'Invalid end date');
  const rows = until == null
    ? db
        .prepare('SELECT * FROM deposits WHERE bank = ? AND created_at >= ? ORDER BY created_at DESC, rowid ASC LIMIT 300')
        .all(c.req.param('address'), since)
    : db
        .prepare('SELECT * FROM deposits WHERE bank = ? AND created_at >= ? AND created_at < ? ORDER BY created_at DESC, rowid ASC LIMIT 300')
        .all(c.req.param('address'), since, until);
  // One row per plastic type; rows from the same deposit share `tx`.
  return c.json(
    rows.map(d => ({
      lot: d.lot,
      code: lotCode(d.lot),
      residentName: userRow(d.resident)?.name,
      material: d.material,
      materialName: materialNameOf(d.material),
      grams: d.grams,
      rpPerKg: d.rp_per_kg,
      amountRp: d.amount_rp,
      confirmedBy: d.confirmed_by,
      tx: d.tx,
      createdAt: d.created_at,
    })),
  );
});

// Handovers a pengepul/recycler (or bank sampah) received or handed over, newest first.
// ?since=<unix seconds>&until=<exclusive unix seconds> (default since 0; max 300 rows).
app.get('/participants/:address/handovers', byPath, async c => {
  const address = c.req.param('address');
  const since = Number(c.req.query('since') ?? 0);
  const untilValue = c.req.query('until');
  const until = untilValue == null ? null : Number(untilValue);
  need(Number.isSafeInteger(since) && since >= 0, 'Invalid start date');
  need(until == null || (Number.isSafeInteger(until) && until > since), 'Invalid end date');
  const rows = until == null
    ? db
        .prepare(
          `SELECT * FROM handovers WHERE (from_addr = ? OR to_addr = ?) AND created_at >= ?
           ORDER BY created_at DESC, id DESC LIMIT 300`,
        )
        .all(address, address, since)
    : db
        .prepare(
          `SELECT * FROM handovers WHERE (from_addr = ? OR to_addr = ?) AND created_at >= ? AND created_at < ?
           ORDER BY created_at DESC, id DESC LIMIT 300`,
        )
        .all(address, address, since, until);
  // Rows saved before the material column existed: read it from the Lot once and keep it.
  const fill = db.prepare('UPDATE handovers SET material = ? WHERE lot = ? AND material IS NULL');
  for (const lotAddress of new Set(rows.filter(r => !r.material).map(r => r.lot))) {
    const lot = await chain.fetchLot(lotAddress).catch(() => null);
    if (!lot) continue;
    fill.run(lot.material, lotAddress);
    rows.filter(r => r.lot === lotAddress).forEach(r => (r.material = lot.material));
  }
  return c.json(
    rows.map(h => {
      const incoming = h.to_addr === address;
      return {
        id: h.id,
        lot: h.lot,
        code: lotCode(h.lot),
        direction: incoming ? 'in' : 'out',
        counterpartName: publicName(incoming ? h.from_addr : h.to_addr),
        material: h.material,
        materialName: materialNameOf(h.material),
        grams: h.grams,
        declaredGrams: h.declared_grams,
        tx: h.tx,
        createdAt: h.created_at,
      };
    }),
  );
});

// --- actions (signing) -----------------------------------------------------

app.get('/actions/:id', c => {
  const a = actions.get(c.req.param('id'));
  if (!a) throw httpError(404, 'Action not found');
  return c.json(withDepositInfo(a));
});

app.post('/actions/:id/confirm', byBody('address'), async c => {
  const { address } = await body(c);
  const a = actions.raw(c.req.param('id'));
  if (!a) throw httpError(404, 'Action not found');
  need(a.status === 'AWAITING_RESIDENT', `Action is ${a.status}`);
  need(a.params.resident === address, 'This deposit is not for you');
  return c.json(withDepositInfo(actions.get((await actions.build(a.id)).id)));
});

app.post('/actions/:id/reject', byBody('address'), async c => {
  const { address } = await body(c);
  const a = actions.raw(c.req.param('id'));
  if (!a) throw httpError(404, 'Action not found');
  need([a.params.resident, a.createdBy].includes(address), 'Not allowed');
  need(['AWAITING_RESIDENT', 'AWAITING_SIGNATURES'].includes(a.status), `Action is ${a.status}`);
  actions.reject(a.id);
  return c.json(actions.get(a.id));
});

app.post('/actions/:id/sign', byBody('address'), async c => {
  const { address, signature } = await body(c);
  need(isAddress(address) && typeof signature === 'string', 'address and signature are required');
  return c.json(withDepositInfo(await actions.sign(c.req.param('id'), address, signature)));
});

// --- lots ------------------------------------------------------------------

app.get('/holders/:address/lots', async c => {
  const lots = await chain.lotsByHolder(c.req.param('address'));
  // Recycled Lots stay in the recycler's list (locked, shown last) as a record of finished work.
  const order = l => (l.status === 'RECYCLED' ? 1 : 0);
  const live = lots.filter(l => ['ACTIVE', 'OFFERED', 'FLAGGED', 'RECYCLED'].includes(l.status));
  return c.json(live.sort((a, b) => order(a) - order(b) || b.createdAt - a.createdAt).map(withNames));
});

app.get('/receivers/:address/offers', async c => c.json((await chain.offersTo(c.req.param('address'))).map(withNames)));

// Who may receive a Lot from whom. Plastic only moves forward: a recycler is the last step.
// (Checked here, not in the Solana program: changing the program needs a redeploy.)
const HANDOVER_TO = {
  BANK_SAMPAH: ['PENGEPUL', 'RECYCLER'],
  PENGEPUL: ['PENGEPUL', 'RECYCLER'],
  RECYCLER: [],
};

app.post('/lots/offer', byBody('holder'), async c => {
  const b = await body(c);
  await requireLot(b.lot, b.holder);
  const receiver = isAddress(b.receiver) ? userRow(b.receiver) : null;
  need(receiver?.on_chain, 'Receiver is not registered');
  const allowed = HANDOVER_TO[userRow(b.holder)?.role] ?? [];
  need(allowed.length > 0, 'A recycler is the last step. This Lot cannot be handed over.');
  need(allowed.includes(receiver.role), 'Plastic only moves forward: hand over to a pengepul or a recycler.');
  return c.json(await actions.create('OFFER', { lot: b.lot, holder: b.holder, receiver: b.receiver, nonce: newNonce().toString() }, b.holder));
});

app.post('/lots/recycle', byBody('holder'), async c => {
  const b = await body(c);
  const lot = await requireLot(b.lot, b.holder);
  need(userRow(b.holder)?.role === 'RECYCLER', 'Only a recycler can mark a Lot as recycled.');
  need(lot.status === 'ACTIVE', lot.status === 'RECYCLED' ? 'This Lot is already recycled.' : 'Only an active Lot can be marked as recycled.');
  return c.json(await actions.create('RECYCLE', { lot: b.lot, holder: b.holder, grams: lot.weightGrams }, b.holder));
});

app.post('/lots/cancel', byBody('holder'), async c => {
  const b = await body(c);
  await requireLot(b.lot, b.holder);
  return c.json(await actions.create('CANCEL', { lot: b.lot, holder: b.holder, nonce: newNonce().toString() }, b.holder));
});

app.post('/lots/accept', byBody('receiver'), async c => {
  const b = await body(c);
  need(isAddress(b.receiver), 'Invalid receiver');
  need(Number.isInteger(b.receivedGrams) && b.receivedGrams > 0, 'Enter the weight you measured');
  let { lot, nonce } = b;
  if (b.code) {
    const row = findCode(normalizeCode(b.code));
    need(row?.kind === 'OFFER', 'Unknown handover code');
    need(row.active, 'This code has already been used.');
    ({ lot, nonce } = row);
  }
  const onChain = await requireLot(lot);
  need(onChain.status === 'OFFERED' && onChain.nonce === String(nonce), 'This code has already been used.');
  need(onChain.offeredTo === b.receiver, 'This Lot was not offered to you.');
  return c.json(
    await actions.create(
      'ACCEPT',
      { lot, from: onChain.holder, receiver: b.receiver, nonce: String(nonce), receivedGrams: b.receivedGrams, declaredGrams: onChain.weightGrams },
      b.receiver,
    ),
  );
});

app.post('/lots/resolve', byBody('holder'), async c => {
  const b = await body(c);
  const lot = await requireLot(b.lot, b.holder);
  need(lot.status === 'FLAGGED', 'Lot is not flagged');
  return c.json(
    await actions.create(
      'RESOLVE',
      {
        lot: b.lot,
        holder: b.holder,
        agree: Boolean(b.agree),
        to: lot.offeredTo,
        grams: lot.pendingGrams,
        material: lot.material,
        declaredGrams: lot.weightGrams,
        nonce: newNonce().toString(),
      },
      b.holder,
    ),
  );
});

app.post('/lots/merge', byBody('holder'), async c => {
  const b = await body(c);
  need(Array.isArray(b.lots) && b.lots.length >= 2 && b.lots.length <= 10, 'Choose 2 to 10 Lots');
  const lots = await Promise.all(b.lots.map(l => requireLot(l, b.holder)));
  need(lots.every(l => l.status === 'ACTIVE'), 'All Lots must be active');
  return c.json(await actions.create('MERGE', { lotId: newLotId().toString('hex'), holder: b.holder, inputs: b.lots }, b.holder));
});

app.post('/lots/split', byBody('holder'), async c => {
  const b = await body(c);
  const lot = await requireLot(b.lot, b.holder);
  need(Number.isInteger(b.gramsA) && Number.isInteger(b.gramsB) && b.gramsA > 0 && b.gramsB > 0, 'Enter both weights');
  need(b.gramsA + b.gramsB <= lot.weightGrams, 'Split parts weigh more than the original.');
  return c.json(
    await actions.create(
      'SPLIT',
      { source: b.lot, holder: b.holder, lotAId: newLotId().toString('hex'), lotBId: newLotId().toString('hex'), gramsA: b.gramsA, gramsB: b.gramsB },
      b.holder,
    ),
  );
});

app.get('/codes/:code', async c => {
  const code = normalizeCode(c.req.param('code'));
  const row = code && findCode(code);
  if (!row) throw httpError(404, 'Unknown code');
  const lot = await chain.fetchLot(row.lot);
  // An offer code is usable only while the Lot is still OFFERED with the same nonce.
  const usable = row.kind === 'OFFER' ? Boolean(row.active && lot?.status === 'OFFERED' && lot.nonce === row.nonce) : true;
  let reason = null;
  if (!usable) {
    reason = lot?.status === 'MERGED' ? `Already merged into ${lotCode(lot.children[0])}` : lot?.status === 'SPLIT' ? 'Already split' : 'This code has already been used.';
  }
  return c.json({ code: row.code, kind: row.kind, lot: row.lot, nonce: row.nonce, receiver: row.receiver, usable, reason, lotData: withNames(lot) });
});

app.get('/lots/:address', async c => c.json(withNames(await requireLot(c.req.param('address')))));

const handoversOf = lot =>
  db
    .prepare('SELECT from_addr, to_addr, grams, tx, created_at FROM handovers WHERE lot = ? ORDER BY id')
    .all(lot)
    .map(h => ({ fromName: publicName(h.from_addr), toName: publicName(h.to_addr), grams: h.grams, tx: h.tx, createdAt: h.created_at }));

const enrichTree = node =>
  node && {
    ...withNames(node),
    deposit: node.parents.length === 0 ? depositPublic(node.address) : null,
    handovers: handoversOf(node.address),
    parentLots: (node.parentLots ?? []).map(enrichTree),
  };

// Forward view for residents: what became of my deposit.
const enrichJourney = node =>
  node && {
    ...withNames(node),
    handovers: handoversOf(node.address),
    childLots: (node.childLots ?? []).map(enrichJourney),
  };

app.get('/lots/:address/journey', async c => {
  await requireLot(c.req.param('address'));
  return c.json(enrichJourney(await chain.followLot(c.req.param('address'))));
});
const depositPublic = lot => {
  const d = db.prepare('SELECT bank, created_at, confirmed_by, tx FROM deposits WHERE lot = ?').get(lot);
  return d ? { bankName: publicName(d.bank), createdAt: d.created_at, confirmedBy: d.confirmed_by, tx: d.tx } : null;
};

app.get('/lots/:address/trace', async c => {
  await requireLot(c.req.param('address'));
  return c.json(enrichTree(await chain.traceLot(c.req.param('address'))));
});

// --- public ----------------------------------------------------------------

const kelurahanStats = () =>
  db
    .prepare(
      `SELECT COALESCE(u.region_code, u.kelurahan_code) AS code, u.region_code, u.kelurahan_code, d.material,
              SUM(d.grams) AS grams, COUNT(*) AS deposits
       FROM deposits d JOIN users u ON u.address = d.bank GROUP BY 1, d.material`,
    )
    .all()
    .map(r => {
      const area = areaOf(r);
      return {
        code: r.code,
        material: r.material,
        materialName: materialNameOf(r.material),
        grams: r.grams,
        deposits: r.deposits,
        name: area.kelurahan,
        kecamatan: area.kecamatan,
      };
    });

app.get('/stats/kelurahan', c => c.json(kelurahanStats()));

// Public page language: ?lang=id|en (the app passes it), else the browser's language.
const langOf = c => pageLang(c.req.query('lang'), c.req.header('accept-language'));

app.get('/t/:code', async c => {
  const lang = langOf(c);
  const code = normalizeCode(c.req.param('code'));
  const row = code && findCode(code);
  if (!row) return c.html(renderTracePage({ code: c.req.param('code'), tree: null, lang }), 404);
  const tree = enrichTree(await chain.traceLot(row.lot));
  return c.html(renderTracePage({ code, tree, lang }));
});

// Start page (no code). '/t/' too, so an empty code or a hand-typed link never ends in a 404.
const startPage = c => c.html(renderTracePage({ code: '', tree: null, stats: kelurahanStats(), lang: langOf(c) }));
app.get('/t', startPage);
app.get('/t/', startPage);
app.get('/', c => c.html(renderLandingPage({ stats: kelurahanStats(), lang: langOf(c) })));
// Landing page files: screenshots (public/screens/) and the APK (public/jejakplastik.apk).
app.use('/screens/*', serveStatic({ root: fileURLToPath(new URL('../public/', import.meta.url)) }));
app.use('/jejakplastik.apk', serveStatic({ root: fileURLToPath(new URL('../public/', import.meta.url)) }));

const server = serve({ fetch: app.fetch, port, hostname: '0.0.0.0' }, info => {
  console.log(`JejakPlastik API on http://localhost:${info.port}  (RPC ${rpcUrl.replace(/api-key=[^&]+/, 'api-key=***')})`);
});

// Hosts (Railway) stop the old container with SIGTERM on every redeploy. Exit cleanly so it is not
// reported as a crash, and close SQLite properly. Force-exit if open requests keep it alive.
const shutdown = signal => {
  console.log(`${signal}: shutting down`);
  setTimeout(() => process.exit(0), 5000).unref();
  server.close(() => {
    db.close();
    process.exit(0);
  });
};
process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));

export { app, lotPda };
