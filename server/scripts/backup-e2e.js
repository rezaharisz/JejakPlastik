// PIN sign-in end-to-end, doing on "phones" exactly what the app does (scrypt N=2^14, r=8, p=1).
// Usage: API_URL=http://localhost:8787 node scripts/backup-e2e.js
import assert from 'node:assert/strict';
import { createHash, randomBytes, scryptSync } from 'node:crypto';
import { Keypair } from '@solana/web3.js';
import nacl from 'tweetnacl';
import bs58 from 'bs58';

const API = process.env.API_URL ?? 'http://localhost:8787';
const call = async (method, path, body) => {
  const res = await fetch(API + path, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
};

const derive = (pin, salt) => {
  const out = scryptSync(Buffer.from(pin), salt, 64, { N: 2 ** 14, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return { encKey: out.subarray(0, 32), authToken: out.subarray(32) };
};

const backupBody = (kp, phone, pin) => {
  const salt = randomBytes(16);
  const nonce = randomBytes(24);
  const { encKey, authToken } = derive(pin, salt);
  const verifier = createHash('sha256').update(authToken).digest('hex');
  const signature = bs58.encode(nacl.sign.detached(Buffer.from(`jejakplastik:backup:v1:${phone}:${verifier}`), kp.secretKey));
  return {
    address: kp.publicKey.toBase58(),
    phone,
    salt: salt.toString('base64'),
    authToken: authToken.toString('base64'),
    nonce: nonce.toString('base64'),
    box: Buffer.from(nacl.secretbox(kp.secretKey, nonce, encKey)).toString('base64'),
    signature,
  };
};

const main = async () => {
  const kp = Keypair.generate();
  const phone = `628${Math.floor(1e9 + Math.random() * 9e9)}`;
  const local = `0${phone.slice(2)}`;

  assert.equal((await call('POST', '/backups', backupBody(kp, phone, '246810'))).status, 200);
  console.log('  ok  backup saved for', local);
  assert.equal((await call('GET', `/backups/status/${kp.publicKey.toBase58()}`)).json.hasBackup, true);

  // Someone else cannot take the same number, nor forge a backup for this wallet.
  const other = Keypair.generate();
  assert.equal((await call('POST', '/backups', backupBody(other, phone, '111111'))).status, 409);
  const forged = { ...backupBody(other, `628${Math.floor(1e9 + Math.random() * 9e9)}`, '111111'), address: kp.publicKey.toBase58() };
  assert.equal((await call('POST', '/backups', forged)).status, 403);
  console.log('  ok  number taken -> 409, forged signature -> 403');

  // New phone: salt by number (any format), then wrong PINs count down.
  const { salt } = (await call('GET', `/backups/salt?phone=${encodeURIComponent(local)}`)).json;
  const wrong = await call('POST', '/backups/unlock', { phone: local, authToken: derive('000000', Buffer.from(salt, 'base64')).authToken.toString('base64') });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.json.attemptsLeft, 4);
  console.log('  ok  wrong PIN -> 401, attempts left', wrong.json.attemptsLeft);

  const { encKey, authToken } = derive('246810', Buffer.from(salt, 'base64'));
  const ok = await call('POST', '/backups/unlock', { phone: `+${phone}`, authToken: authToken.toString('base64') });
  assert.equal(ok.status, 200);
  const secret = nacl.secretbox.open(Buffer.from(ok.json.box, 'base64'), Buffer.from(ok.json.nonce, 'base64'), encKey);
  assert.ok(secret, 'box opens with the PIN key');
  assert.equal(Keypair.fromSecretKey(secret).publicKey.toBase58(), kp.publicKey.toBase58());
  console.log('  ok  right PIN restores the same wallet', ok.json.address);

  // Lockout after 5 wrong PINs.
  let last;
  for (let i = 0; i < 5; i += 1) {
    last = await call('POST', '/backups/unlock', { phone, authToken: derive(`99999${i}`, Buffer.from(salt, 'base64')).authToken.toString('base64') });
  }
  assert.equal(last.status, 429);
  assert.equal((await call('POST', '/backups/unlock', { phone, authToken: authToken.toString('base64') })).status, 429);
  console.log('  ok  5 wrong PINs -> locked (even the right PIN waits 15 min)');

  console.log('\nAll PIN sign-in checks passed.');
};

main().catch(e => {
  console.error('\nFAILED:', e.message);
  process.exitCode = 1;
});
