// Signed requests: the phone signs every API call with its wallet key, so the server knows which
// account is asking. Off-chain data (profiles, deposit requests, histories) can then only be
// changed or read by its owner. On-chain changes were already safe: they need the phone's
// signature on the Solana transaction itself.
//
// Headers: x-jp-address (wallet address), x-jp-time (unix seconds), x-jp-signature (base58
// ed25519 signature of requestMessage(...)). The same message is built by the app
// (mobile/src/utils/wallet) and by the scripts in server/scripts.
import nacl from 'tweetnacl';
import bs58 from 'bs58';
import { PublicKey } from '@solana/web3.js';
import { httpError } from './actions.js';

const WINDOW_SECONDS = 10 * 60; // allowed clock difference between phone and server
const seen = new Map(); // signature -> expiry, so a captured request cannot be sent again

/** Text the phone signs: method, path (no query), time and a SHA-512 hash of the raw body. */
export const requestMessage = (method, path, time, bodyText = '') =>
  [
    'JejakPlastik request v1',
    method.toUpperCase(),
    path,
    String(time),
    Buffer.from(nacl.hash(Buffer.from(bodyText, 'utf8'))).toString('hex'),
  ].join('\n');

/** Headers for a signed request (used by the scripts; the app has its own copy). */
export const signedHeaders = (secretKey, method, path, bodyText = '') => {
  const time = Math.floor(Date.now() / 1000);
  const message = Buffer.from(requestMessage(method, path, time, bodyText), 'utf8');
  return {
    'x-jp-address': bs58.encode(secretKey.slice(32)),
    'x-jp-time': String(time),
    'x-jp-signature': bs58.encode(nacl.sign.detached(message, secretKey)),
  };
};

const isAddress = v => {
  try {
    return Boolean(v) && new PublicKey(v).toBase58() === v;
  } catch {
    return false;
  }
};

/** The verified wallet address behind a request, or null when it is not signed. */
export const signerOf = async c => {
  const address = c.req.header('x-jp-address');
  const time = Number(c.req.header('x-jp-time'));
  const signature = c.req.header('x-jp-signature');
  if (!address && !signature) return null;
  if (!isAddress(address) || !Number.isInteger(time) || !signature) throw httpError(401, 'Request not signed');

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - time) > WINDOW_SECONDS) throw httpError(401, 'Request signature expired');

  const bodyText = c.req.method === 'GET' || c.req.method === 'HEAD' ? '' : await c.req.text();
  let ok = false;
  try {
    ok = nacl.sign.detached.verify(
      Buffer.from(requestMessage(c.req.method, c.req.path, time, bodyText), 'utf8'),
      bs58.decode(signature),
      bs58.decode(address),
    );
  } catch {
    ok = false;
  }
  if (!ok) throw httpError(401, 'Request not signed');

  for (const [sig, expiry] of seen) if (expiry < nowSeconds) seen.delete(sig);
  if (seen.has(signature)) throw httpError(401, 'Request already used');
  seen.set(signature, nowSeconds + 2 * WINDOW_SECONDS);
  return address;
};

/**
 * Route guard: the request must be signed by the account it acts for.
 * `pick(c, body)` returns that account (e.g. body.bank, or the :address in the path).
 * When pick finds no valid address, the route's own validation answers (400).
 */
export const signedBy = pick => async (c, next) => {
  let body = null;
  if (c.req.method !== 'GET') {
    try {
      body = JSON.parse(await c.req.text());
    } catch {
      body = null;
    }
  }
  const expected = pick(c, body);
  if (isAddress(expected)) {
    const signer = await signerOf(c);
    if (!signer) throw httpError(401, 'Request not signed');
    if (signer !== expected) throw httpError(403, 'Not allowed for this account');
  }
  await next();
};

/** The verified signer if the request is signed, else null (for routes that show more to the owner). */
export const optionalSigner = async c => {
  try {
    return await signerOf(c);
  } catch {
    return null;
  }
};
