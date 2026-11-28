// One-time: create server keys and initialize the program's Config with our admin key.
// Usage: node scripts/init-chain.js            (prints addresses; fund the fee payer first)
//        RPC_URL=... node scripts/init-chain.js
import 'dotenv/config';
import { LAMPORTS_PER_SOL } from '@solana/web3.js';
import { createChain, configPda } from '../src/chain.js';
import { adminKeypair, feePayerKeypair } from '../src/keys.js';

const rpcUrl = process.env.RPC_URL ?? 'https://api.devnet.solana.com';
const feePayer = feePayerKeypair();
const admin = adminKeypair();
const chain = createChain({ rpcUrl, feePayer });

console.log(`RPC        ${rpcUrl}`);
console.log(`Fee payer  ${feePayer.publicKey.toBase58()}`);
console.log(`Admin      ${admin.publicKey.toBase58()}`);
const balance = await chain.connection.getBalance(feePayer.publicKey);
console.log(`Balance    ${balance / LAMPORTS_PER_SOL} SOL`);

const existing = await chain.fetchConfig();
if (existing) {
  const ok = existing.admin.equals(admin.publicKey);
  console.log(`Config     ${configPda().toBase58()} admin=${existing.admin.toBase58()} ${ok ? '(ours)' : '(NOT OURS!)'}`);
  process.exitCode = ok ? 0 : 1;
} else if (balance === 0) {
  console.log('\nFund the fee payer, then run again.');
  process.exitCode = 1;
} else {
  const sig = await chain.sendSignedBy([await chain.ix.initialize({ admin: admin.publicKey })], [admin]);
  console.log(`Initialized config ${configPda().toBase58()}  tx ${sig}`);
}
