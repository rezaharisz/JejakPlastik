// Actions: a transaction the server builds, phones sign, and the server submits as fee payer.
//
//   create -> (AWAITING_RESIDENT) -> build -> AWAITING_SIGNATURES -> sign... -> SUBMITTED | FAILED
//
// Deposits wait for the resident to tap Confirm before the transaction is built, so a slow
// resident never runs into blockhash expiry (~60 s).
import { randomUUID } from 'node:crypto';
import { PublicKey } from '@solana/web3.js';
import nacl from 'tweetnacl';
import bs58 from 'bs58';
import { BN } from '@anchor-lang/core';
import { db, now } from './db.js';
import { lotPda } from './chain.js';
import { createOfferCode, expireOfferCodes, lotCode } from './codes.js';

export const createActions = ({ chain, admin }) => {
  const pendingTx = new Map(); // id -> Transaction (in memory; a restart drops unsigned txs)
  const adminAddress = admin.publicKey.toBase58();

  const get = id => {
    const row = db.prepare('SELECT * FROM actions WHERE id = ?').get(id);
    if (!row) return null;
    return {
      id: row.id,
      kind: row.kind,
      status: row.status,
      params: JSON.parse(row.params),
      message: row.message,
      signers: row.signers ? JSON.parse(row.signers) : [],
      signed: Object.keys(JSON.parse(row.signatures)),
      signatures: JSON.parse(row.signatures),
      result: row.result ? JSON.parse(row.result) : null,
      error: row.error,
      createdBy: row.created_by,
      createdAt: row.created_at,
    };
  };

  /** Public view: no raw signatures. */
  const view = action => {
    if (!action) return null;
    const { signatures, ...rest } = action;
    return rest;
  };

  const update = (id, fields) => {
    const keys = Object.keys(fields);
    db.prepare(`UPDATE actions SET ${keys.map(k => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`).run(
      ...keys.map(k => fields[k]),
      now(),
      id,
    );
  };

  // grams = receiver's weight (what the Lot weighs now); declared = sender's weight before it.
  const recordHandover = (lot, from, to, grams, tx, material = null, declared = null) =>
    db
      .prepare('INSERT INTO handovers (lot, from_addr, to_addr, grams, tx, created_at, material, declared_grams) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(lot, from, to, grams, tx, now(), material, declared);

  // --- per-kind: instructions and what to record after success -----------

  const KINDS = {
    REGISTER: {
      ix: p => [chain.ix.registerParticipant({ authority: p.authority, admin: adminAddress, role: p.role, areaCode: p.areaCode })],
      done: p => {
        db.prepare('UPDATE users SET on_chain = 1 WHERE address = ?').run(p.authority);
        return {};
      },
    },
    // One deposit can hold several plastic types. Each type becomes its own Lot (a Lot has one
    // material), but all of them go into ONE transaction, so the resident confirms once.
    DEPOSIT: {
      ix: p =>
        depositItems(p).map(item =>
          chain.ix.createDeposit({
            lotId: Buffer.from(item.lotId, 'hex'),
            bank: p.bank,
            resident: p.residentSigns ? p.resident : null,
            material: item.material,
            weightGrams: item.grams,
          }),
        ),
      done: (p, tx) => {
        const insert = db.prepare(
          `INSERT INTO deposits (lot, resident, bank, material, grams, rp_per_kg, amount_rp, confirmed_by, tx, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        const items = depositItems(p).map(item => {
          const lot = lotPda(Buffer.from(item.lotId, 'hex')).toBase58();
          const rpPerKg = item.rpPerKg ?? priceOf(p.bank, item.material);
          const amountRp = Math.round((item.grams / 1000) * rpPerKg);
          insert.run(lot, p.resident, p.bank, item.material, item.grams, rpPerKg, amountRp, p.residentSigns ? 'RESIDENT_PHONE' : 'OPERATOR', tx, now());
          return { lot, code: lotCode(lot), material: item.material, grams: item.grams, rpPerKg, amountRp };
        });
        const amountRp = items.reduce((sum, i) => sum + i.amountRp, 0);
        db.prepare('UPDATE users SET balance_rp = balance_rp + ? WHERE address = ?').run(amountRp, p.resident);
        // lot/code/rpPerKg of the first item stay for older app versions that show a single Lot.
        return { items, amountRp, lot: items[0].lot, code: items[0].code, rpPerKg: items[0].rpPerKg };
      },
    },
    OFFER: {
      ix: p => [chain.ix.offerLot({ lot: p.lot, holder: p.holder, receiver: p.receiver, nonce: new BN(p.nonce) })],
      done: p => {
        const code = createOfferCode(p.lot, p.nonce, p.receiver);
        return { lot: p.lot, code, qr: `jp:1:${p.lot}:${p.nonce}` };
      },
    },
    CANCEL: {
      ix: p => [chain.ix.cancelOffer({ lot: p.lot, holder: p.holder, nonce: new BN(p.nonce) })],
      done: p => {
        expireOfferCodes(p.lot);
        return { lot: p.lot };
      },
    },
    ACCEPT: {
      ix: p => [chain.ix.acceptLot({ lot: p.lot, receiver: p.receiver, nonce: p.nonce, receivedGrams: p.receivedGrams })],
      done: async (p, tx) => {
        expireOfferCodes(p.lot);
        const lot = await chain.fetchLot(p.lot);
        if (lot?.status === 'ACTIVE' && p.from) {
          recordHandover(p.lot, p.from, p.receiver, p.receivedGrams, tx, lot.material, p.declaredGrams ?? null);
        }
        return { lot: p.lot, code: lotCode(p.lot), status: lot?.status, weightGrams: lot?.weightGrams, pendingGrams: lot?.pendingGrams };
      },
    },
    RESOLVE: {
      ix: p => [chain.ix.resolveFlag({ lot: p.lot, holder: p.holder, agree: p.agree, nonce: new BN(p.nonce) })],
      done: (p, tx) => {
        expireOfferCodes(p.lot);
        if (p.agree && p.to) recordHandover(p.lot, p.holder, p.to, p.grams, tx, p.material ?? null, p.declaredGrams ?? null);
        return { lot: p.lot, agree: p.agree };
      },
    },
    MERGE: {
      ix: p => [chain.ix.mergeLots({ lotId: Buffer.from(p.lotId, 'hex'), holder: p.holder, inputs: p.inputs })],
      done: p => {
        const lot = lotPda(Buffer.from(p.lotId, 'hex')).toBase58();
        p.inputs.forEach(expireOfferCodes);
        return { lot, code: lotCode(lot) };
      },
    },
    SPLIT: {
      ix: p => [chain.ix.splitLot({
        source: p.source,
        holder: p.holder,
        lotAId: Buffer.from(p.lotAId, 'hex'),
        lotBId: Buffer.from(p.lotBId, 'hex'),
        gramsA: p.gramsA,
        gramsB: p.gramsB,
      })],
      done: p => {
        expireOfferCodes(p.source);
        const parts = [p.lotAId, p.lotBId].map(id => lotPda(Buffer.from(id, 'hex')).toBase58());
        return { parts: parts.map(lot => ({ lot, code: lotCode(lot) })) };
      },
    },
    // Final step: the recycler marks the Lot RECYCLED on-chain; nothing can change it afterwards.
    RECYCLE: {
      ix: p => [chain.ix.markRecycled({ lot: p.lot, holder: p.holder })],
      done: (p, tx) => {
        expireOfferCodes(p.lot);
        db.prepare('INSERT OR REPLACE INTO recycled (lot, recycler, grams, tx, created_at) VALUES (?, ?, ?, ?, ?)').run(
          p.lot,
          p.holder,
          p.grams,
          tx,
          now(),
        );
        return { lot: p.lot, code: lotCode(p.lot) };
      },
    },
  };

  // --- lifecycle -----------------------------------------------------------

  const create = async (kind, params, createdBy, { waitForResident = false } = {}) => {
    const id = randomUUID();
    db.prepare(
      'INSERT INTO actions (id, kind, status, params, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ).run(id, kind, waitForResident ? 'AWAITING_RESIDENT' : 'AWAITING_SIGNATURES', JSON.stringify(params), createdBy, now(), now());
    if (!waitForResident) await build(id);
    return get(id);
  };

  const build = async id => {
    const action = get(id);
    const instructions = await Promise.all(KINDS[action.kind].ix(action.params));
    const { tx, message, signers } = await chain.prepare(instructions);
    // The admin key lives on the server; it signs here, never on a phone.
    if (signers.includes(adminAddress)) tx.partialSign(admin);
    const phoneSigners = signers.filter(s => s !== adminAddress);
    pendingTx.set(id, tx);
    update(id, { status: 'AWAITING_SIGNATURES', message, signers: JSON.stringify(phoneSigners), signatures: '{}' });
    if (phoneSigners.length === 0) await submit(id);
    return get(id);
  };

  const sign = async (id, address, signature) => {
    const action = get(id);
    if (!action) throw httpError(404, 'Action not found');
    if (action.status !== 'AWAITING_SIGNATURES') throw httpError(409, `Action is ${action.status}`);
    if (!action.signers.includes(address)) throw httpError(403, 'You are not a signer of this action');
    const ok = nacl.sign.detached.verify(
      Buffer.from(action.message, 'base64'),
      bs58.decode(signature),
      new PublicKey(address).toBytes(),
    );
    if (!ok) throw httpError(400, 'Invalid signature');

    const signatures = { ...action.signatures, [address]: signature };
    update(id, { signatures: JSON.stringify(signatures) });
    if (action.signers.every(s => signatures[s])) await submit(id);
    return get(id);
  };

  const submit = async id => {
    const action = get(id);
    const tx = pendingTx.get(id);
    if (!tx) {
      update(id, { status: 'FAILED', error: 'Server restarted before signing finished; please try again.' });
      return;
    }
    try {
      const txSig = await chain.submit(tx, action.signatures);
      const result = await KINDS[action.kind].done(action.params, txSig);
      update(id, { status: 'SUBMITTED', result: JSON.stringify({ ...result, tx: txSig }) });
    } catch (e) {
      update(id, { status: 'FAILED', error: friendlyError(e) });
    } finally {
      pendingTx.delete(id);
    }
  };

  const reject = id => update(id, { status: 'REJECTED' });

  const pendingDepositsFor = resident =>
    db
      .prepare("SELECT id FROM actions WHERE kind = 'DEPOSIT' AND status = 'AWAITING_RESIDENT' AND json_extract(params, '$.resident') = ? ORDER BY created_at DESC")
      .all(resident)
      .map(r => view(get(r.id)));

  return { get: id => view(get(id)), raw: get, create, build, sign, reject, pendingDepositsFor, KINDS };
};

const PROGRAM_ERRORS = {
  CodeUsed: 'This code has already been used.',
  NotReceiver: 'This Lot was not offered to you.',
  NotHolder: 'Only the current holder can do this.',
  NotActive: 'This Lot is no longer active (already merged, split or offered).',
  SplitTooHeavy: 'Split parts weigh more than the original.',
  NotVerified: 'This participant is not verified yet.',
};

const friendlyError = e => {
  const text = `${e.message} ${(e.logs ?? []).join(' ')}`;
  const known = Object.keys(PROGRAM_ERRORS).find(k => text.includes(k));
  if (known) return PROGRAM_ERRORS[known];
  if (/blockhash|expired/i.test(text)) return 'Took too long to sign. Please try again.';
  return e.message.slice(0, 300);
};

export const httpError = (status, message) => Object.assign(new Error(message), { status });

/** Deposit params -> [{ lotId, material, grams }]. Older single-type deposits have no `items`. */
export const depositItems = p => p.items ?? [{ lotId: p.lotId, material: p.material, grams: p.grams }];

export const priceOf = (bank, material) =>
  db.prepare('SELECT rp_per_kg FROM bank_prices WHERE bank = ? AND material = ?').get(bank, material)?.rp_per_kg ??
  db.prepare('SELECT rp_per_kg FROM prices WHERE material = ?').get(material)?.rp_per_kg;
