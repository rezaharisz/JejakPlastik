// Password sign-in for a new phone. See key_backups in db.js.
//
//   phone:  password + salt --scrypt--> 64 bytes = encKey (32) | authToken (32)
//           box = secretbox(walletSecretKey, nonce, encKey)
//   server: stores salt, sha256(authToken), nonce, box. Never the password, encKey or the key itself.
//
// Limit: whoever runs this server could still guess weak passwords offline against the box (the app
// asks for 8+ characters; scrypt makes each guess slow). A real product adds OTP or hardware-backed keys.
import { createHash, timingSafeEqual } from 'node:crypto';
import { PublicKey } from '@solana/web3.js';
import nacl from 'tweetnacl';
import bs58 from 'bs58';
import { db, now } from './db.js';
import { httpError } from './actions.js';

export const MAX_ATTEMPTS = 5;
export const LOCK_SECONDS = 15 * 60;

/** 0812-3456-7890, +62812..., 62812... -> 62812... ; null when it does not look like an ID mobile number. */
export const normalizePhone = input => {
  const digits = String(input ?? '').replace(/\D/g, '');
  const national = digits.startsWith('62') ? digits.slice(2) : digits.startsWith('0') ? digits.slice(1) : digits;
  return /^8\d{7,12}$/.test(national) ? `62${national}` : null;
};

const sha256hex = b64 => createHash('sha256').update(Buffer.from(b64, 'base64')).digest('hex');

/** The message a wallet signs to attach a backup to a phone number (proves it owns the key). */
export const backupMessage = (phone, verifier) => `jejakplastik:backup:v1:${phone}:${verifier}`;

const row = phone => db.prepare('SELECT * FROM key_backups WHERE phone = ?').get(phone);

export const saveBackup = ({ address, phone: rawPhone, salt, authToken, nonce, box, signature }) => {
  const phone = normalizePhone(rawPhone);
  if (!phone) throw httpError(400, 'Phone number is not valid');
  if (![salt, authToken, nonce, box, signature].every(v => typeof v === 'string' && v)) {
    throw httpError(400, 'Incomplete backup');
  }
  const verifier = sha256hex(authToken);
  const ok = nacl.sign.detached.verify(
    Buffer.from(backupMessage(phone, verifier)),
    bs58.decode(signature),
    new PublicKey(address).toBytes(),
  );
  if (!ok) throw httpError(403, 'Invalid signature');

  const existing = row(phone);
  if (existing && existing.address !== address) throw httpError(409, 'This phone number is already used by another account');
  // One backup per wallet: moving to a new number replaces the old one.
  db.prepare('DELETE FROM key_backups WHERE address = ? AND phone != ?').run(address, phone);
  db.prepare(
    `INSERT INTO key_backups (phone, address, salt, verifier, nonce, box, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(phone) DO UPDATE SET salt = excluded.salt, verifier = excluded.verifier, nonce = excluded.nonce,
       box = excluded.box, failed_attempts = 0, locked_until = 0, updated_at = excluded.updated_at`,
  ).run(phone, address, salt, verifier, nonce, box, now(), now());
  return { phone };
};

export const backupSalt = rawPhone => {
  const phone = normalizePhone(rawPhone);
  const r = phone && row(phone);
  if (!r) throw httpError(404, 'No account with this phone number');
  return { phone, salt: r.salt };
};

export const hasBackup = address => Boolean(db.prepare('SELECT 1 FROM key_backups WHERE address = ?').get(address));

export const unlockBackup = ({ phone: rawPhone, authToken }) => {
  const phone = normalizePhone(rawPhone);
  const r = phone && row(phone);
  if (!r) throw httpError(404, 'No account with this phone number');
  if (r.locked_until > now()) {
    throw Object.assign(httpError(429, 'Too many wrong passwords. Try again later.'), { retryAt: r.locked_until });
  }
  const given = Buffer.from(sha256hex(String(authToken ?? '')), 'hex');
  const expected = Buffer.from(r.verifier, 'hex');
  if (!timingSafeEqual(given, expected)) {
    const failed = r.failed_attempts + 1;
    const locked = failed >= MAX_ATTEMPTS;
    db.prepare('UPDATE key_backups SET failed_attempts = ?, locked_until = ? WHERE phone = ?').run(
      locked ? 0 : failed,
      locked ? now() + LOCK_SECONDS : 0,
      phone,
    );
    throw locked
      ? httpError(429, 'Too many wrong passwords. Try again later.')
      : Object.assign(httpError(401, 'Wrong password'), { attemptsLeft: MAX_ATTEMPTS - failed });
  }
  db.prepare('UPDATE key_backups SET failed_attempts = 0, locked_until = 0 WHERE phone = ?').run(phone);
  return { address: r.address, nonce: r.nonce, box: r.box };
};
