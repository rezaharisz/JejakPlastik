import { scryptAsync } from '@noble/hashes/scrypt';
import * as Crypto from 'expo-crypto';
import nacl from 'tweetnacl';
import { Buffer } from 'buffer';
import api from '../../api';
import { getSecretKey, getWalletAddress, importWallet, signText } from '../wallet';

// Password sign-in. The password never leaves the phone:
//   scrypt(password, salt) -> encKey (locks the wallet key) | authToken (proves the password to the server)
// The server keeps the locked key, the salt and a hash of authToken. See server/src/backups.js.
// N = 2^14 keeps this to a few seconds on a mid-range phone; the server's retry limit guards
// against online guessing, the password length against offline guessing.
// (Function and thunk names still say "pin"; the secret is a password since Nov 2026.)
const SCRYPT = { N: 2 ** 14, r: 8, p: 1, dkLen: 64 };
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 64;

const b64 = bytes => Buffer.from(bytes).toString('base64');
const fromB64 = text => new Uint8Array(Buffer.from(text, 'base64'));

// scryptAsync only yields to microtasks, so React cannot render while it runs. Wait one real
// timer tick first so the loading overlay is on screen before the JS thread gets busy.
const yieldToUi = () => new Promise(resolve => setTimeout(resolve, 50));

const derive = async (pin, salt) => {
  await yieldToUi();
  const out = await scryptAsync(new TextEncoder().encode(pin), salt, SCRYPT);
  return { encKey: out.slice(0, 32), authToken: out.slice(32) };
};

export const isValidPassword = password =>
  typeof password === 'string' && password.length >= PASSWORD_MIN && password.length <= PASSWORD_MAX;

/** TextField props shared by every password input. */
export const passwordInputProps = {
  secureTextEntry: true,
  autoCapitalize: 'none',
  autoCorrect: false,
  maxLength: PASSWORD_MAX,
  placeholder: '••••••••',
};

/** Locks this phone's wallet key with the PIN and stores it on the server under the phone number. */
export const createBackup = async (phone, pin) => {
  const salt = Crypto.getRandomBytes(16);
  const nonce = Crypto.getRandomBytes(nacl.secretbox.nonceLength);
  const { encKey, authToken } = await derive(pin, salt);
  const box = nacl.secretbox(await getSecretKey(), nonce, encKey);

  // The server checks this signature so nobody can attach their backup to someone else's wallet.
  const normalized = normalizePhone(phone);
  const verifier = Buffer.from(await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, authToken)).toString('hex');
  const signature = await signText(`jejakplastik:backup:v1:${normalized}:${verifier}`);

  return api.saveBackup({
    address: await getWalletAddress(),
    phone: normalized,
    salt: b64(salt),
    authToken: b64(authToken),
    nonce: b64(nonce),
    box: b64(box),
    signature,
  });
};

/** Downloads the locked key for this phone number, unlocks it with the PIN and makes it this phone's wallet. */
export const restoreFromBackup = async (phone, pin) => {
  const { salt } = await api.backupSalt(phone);
  const { encKey, authToken } = await derive(pin, fromB64(salt));
  const { address, nonce, box } = await api.unlockBackup({ phone, authToken: b64(authToken) });
  const secretKey = nacl.secretbox.open(fromB64(box), fromB64(nonce), encKey);
  if (!secretKey) throw new Error('Wrong password');
  const restored = await importWallet(secretKey);
  if (restored !== address) throw new Error('Backup does not match this account');
  return address;
};

/** Same rule as the server: 0812... / +62812... / 62812... -> 62812... */
export const normalizePhone = input => {
  const digits = String(input ?? '').replace(/\D/g, '');
  const national = digits.startsWith('62') ? digits.slice(2) : digits.startsWith('0') ? digits.slice(1) : digits;
  return `62${national}`;
};
