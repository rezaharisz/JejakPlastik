import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import nacl from 'tweetnacl';
import bs58 from 'bs58';
import { Buffer } from 'buffer';
import constants from '../constants';

// Embedded wallet: an ed25519 keypair created on the phone and kept in SecureStore.
// No seed phrase is shown. The server builds every transaction and pays the fee;
// the phone only signs the transaction message.
nacl.setPRNG((x, n) => {
  const bytes = Crypto.getRandomBytes(n);
  for (let i = 0; i < n; i += 1) x[i] = bytes[i];
});

let cached = null;

export const getOrCreateWallet = async () => {
  if (cached) return cached;
  const stored = await SecureStore.getItemAsync(constants.storageKey.walletSecret);
  const keyPair = stored
    ? nacl.sign.keyPair.fromSecretKey(bs58.decode(stored))
    : nacl.sign.keyPair();
  if (!stored) {
    await SecureStore.setItemAsync(constants.storageKey.walletSecret, bs58.encode(keyPair.secretKey));
  }
  cached = { keyPair, address: bs58.encode(keyPair.publicKey) };
  return cached;
};

export const getWalletAddress = async () => (await getOrCreateWallet()).address;

/** Signs a base64 transaction message from the server; returns a base58 signature. */
export const signMessageBase64 = async messageBase64 => {
  const { keyPair } = await getOrCreateWallet();
  const message = Buffer.from(messageBase64, 'base64');
  return bs58.encode(nacl.sign.detached(message, keyPair.secretKey));
};

/** True when this phone already holds a wallet (signing out keeps it). */
export const hasWallet = async () =>
  Boolean(cached) || Boolean(await SecureStore.getItemAsync(constants.storageKey.walletSecret));

/** 64-byte secret key, only for locking it into a PIN backup. */
export const getSecretKey = async () => (await getOrCreateWallet()).keyPair.secretKey;

/** Signs a UTF-8 text message (not a transaction); returns a base58 signature. */
export const signText = async text => {
  const { keyPair } = await getOrCreateWallet();
  return bs58.encode(nacl.sign.detached(Buffer.from(text, 'utf8'), keyPair.secretKey));
};

/** Replaces this phone's wallet with one restored from a PIN backup. */
export const importWallet = async secretKey => {
  const keyPair = nacl.sign.keyPair.fromSecretKey(Uint8Array.from(secretKey));
  await SecureStore.setItemAsync(constants.storageKey.walletSecret, bs58.encode(keyPair.secretKey));
  cached = { keyPair, address: bs58.encode(keyPair.publicKey) };
  return cached.address;
};

export const resetWallet = async () => {
  cached = null;
  await SecureStore.deleteItemAsync(constants.storageKey.walletSecret);
};
