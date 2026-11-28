// Server keypairs. Order: env var (hosting: FEE_PAYER_KEY / ADMIN_KEY, the JSON array from the key
// file), else <DATA_DIR>/<name>.json, created on first use (git-ignored).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Keypair } from '@solana/web3.js';
import { DATA_DIR } from './paths.js';

const fromJson = text => Keypair.fromSecretKey(Uint8Array.from(JSON.parse(text)));

export const loadOrCreateKeypair = (name, envVar) => {
  if (envVar && process.env[envVar]) return fromJson(process.env[envVar]);
  mkdirSync(DATA_DIR, { recursive: true });
  const file = join(DATA_DIR, `${name}.json`);
  if (existsSync(file)) return fromJson(readFileSync(file, 'utf8'));
  const kp = Keypair.generate();
  writeFileSync(file, JSON.stringify([...kp.secretKey]));
  return kp;
};

export const feePayerKeypair = () => loadOrCreateKeypair('fee-payer', 'FEE_PAYER_KEY');
export const adminKeypair = () => loadOrCreateKeypair('admin', 'ADMIN_KEY');
