// Short codes like SMG-7K4Q-2M: city prefix + 6 chars without look-alikes (no 0/O, 1/I/L).
import { randomInt } from 'node:crypto';
import { db, now } from './db.js';

const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const PREFIX = 'SMG';

const randomCode = () => {
  const c = Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
  return `${PREFIX}-${c.slice(0, 4)}-${c.slice(4)}`;
};

/** Accepts "smg7k4q2m", "SMG-7K4Q-2M", "7K4Q2M" and returns the canonical form. */
export const normalizeCode = input => {
  const raw = String(input ?? '').toUpperCase().replace(/[^0-9A-Z]/g, '');
  const body = raw.startsWith(PREFIX) ? raw.slice(PREFIX.length) : raw;
  return body.length === 6 ? `${PREFIX}-${body.slice(0, 4)}-${body.slice(4)}` : null;
};

const insert = db.prepare(
  'INSERT INTO short_codes (code, kind, lot, nonce, receiver, created_at) VALUES (?, ?, ?, ?, ?, ?)',
);

const create = (kind, lot, nonce = null, receiver = null) => {
  for (;;) {
    const code = randomCode();
    try {
      insert.run(code, kind, lot, nonce, receiver, now());
      return code;
    } catch (e) {
      if (!String(e.message).includes('UNIQUE')) throw e;
    }
  }
};

export const lotCode = lot =>
  db.prepare("SELECT code FROM short_codes WHERE lot = ? AND kind = 'LOT'").get(lot)?.code ?? create('LOT', lot);

export const createOfferCode = (lot, nonce, receiver) => {
  expireOfferCodes(lot);
  return create('OFFER', lot, nonce, receiver);
};

export const expireOfferCodes = lot =>
  db.prepare("UPDATE short_codes SET active = 0 WHERE lot = ? AND kind = 'OFFER'").run(lot);

export const findCode = code => db.prepare('SELECT * FROM short_codes WHERE code = ?').get(code);

export const activeOfferCode = lot =>
  db.prepare("SELECT * FROM short_codes WHERE lot = ? AND kind = 'OFFER' AND active = 1").get(lot);
