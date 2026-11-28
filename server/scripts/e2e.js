// End-to-end check of the program: deposit -> offer -> accept -> merge -> split -> recycled,
// plus "code already used", flag on weight mismatch, holder checks and the final lock.
// Usage: node scripts/e2e.js                       local validator (fresh keys + airdrop)
//        RPC_URL=https://api.devnet.solana.com node scripts/e2e.js   devnet (server keys from data/)
import 'dotenv/config';
import assert from 'node:assert/strict';
import { Keypair, LAMPORTS_PER_SOL } from '@solana/web3.js';
import nacl from 'tweetnacl';
import bs58 from 'bs58';
import { createChain, newLotId, newNonce, lotPda } from '../src/chain.js';
import { adminKeypair, feePayerKeypair } from '../src/keys.js';

const rpcUrl = process.env.RPC_URL ?? 'http://127.0.0.1:8899';
const isLocal = /127\.0\.0\.1|localhost/.test(rpcUrl);
const feePayer = isLocal ? Keypair.generate() : feePayerKeypair();
const admin = isLocal ? Keypair.generate() : adminKeypair();
const bank = Keypair.generate();
const resident = Keypair.generate();
const pengepul = Keypair.generate();
const recycler = Keypair.generate();

const chain = createChain({ rpcUrl, feePayer });

// Phone-style signing: sign only the base64 message, like the mobile app does.
const phoneSign = (keypair, messageBase64) =>
  bs58.encode(nacl.sign.detached(Buffer.from(messageBase64, 'base64'), keypair.secretKey));

const run = async (label, ixPromise, phones = []) => {
  const { tx, message, signers } = await chain.prepare([await ixPromise]);
  const sigs = Object.fromEntries(phones.map(k => [k.publicKey.toBase58(), phoneSign(k, message)]));
  assert.deepEqual([...signers].sort(), Object.keys(sigs).sort(), `${label}: signer set`);
  const sig = await chain.submit(tx, sigs);
  console.log(`  ok  ${label}  ${sig.slice(0, 16)}…`);
  return sig;
};

const expectFail = async (label, ixPromise, phones, pattern) => {
  try {
    await run(label, ixPromise, phones);
  } catch (e) {
    const text = `${e.message} ${(e.logs ?? []).join(' ')}`;
    assert.match(text, pattern, `${label}: wrong error: ${text}`);
    console.log(`  ok  ${label} (rejected as expected)`);
    return;
  }
  throw new Error(`${label}: should have failed`);
};

const main = async () => {
  console.log(`RPC ${rpcUrl.replace(/api-key=[^&]+/, 'api-key=***')}`);
  if (isLocal) {
    const sig = await chain.connection.requestAirdrop(feePayer.publicKey, 10 * LAMPORTS_PER_SOL);
    await chain.connection.confirmTransaction(sig, 'confirmed');
  }

  // Setup
  if (!(await chain.fetchConfig())) await run('initialize', chain.ix.initialize({ admin: admin.publicKey }), [admin]);
  for (const [kp, role, area] of [[bank, 'BANK_SAMPAH', 1], [pengepul, 'PENGEPUL', 2], [recycler, 'RECYCLER', 3]]) {
    await run(`register ${role}`, chain.ix.registerParticipant({ authority: kp.publicKey, admin: admin.publicKey, role, areaCode: area }), [kp, admin]);
  }

  // 3 deposits: two resident-confirmed, one operator-confirmed
  const deposits = [];
  for (const [grams, withResident] of [[3200, true], [1500, true], [800, false]]) {
    const lotId = newLotId();
    await run(
      `deposit ${grams} g`,
      chain.ix.createDeposit({ lotId, bank: bank.publicKey, resident: withResident ? resident.publicKey : null, material: 'PET', weightGrams: grams }),
      withResident ? [bank, resident] : [bank],
    );
    deposits.push(lotPda(lotId).toBase58());
  }
  const d0 = await chain.fetchLot(deposits[0]);
  assert.equal(d0.status, 'ACTIVE');
  assert.equal(d0.holder, bank.publicKey.toBase58());
  assert.equal(d0.confirmedBy, 'RESIDENT_PHONE');
  assert.equal((await chain.fetchLot(deposits[2])).confirmedBy, 'OPERATOR');

  // Merge into one bag; the program computes the weight
  const bagId = newLotId();
  const bag = lotPda(bagId).toBase58();
  await run('merge 3 deposits', chain.ix.mergeLots({ lotId: bagId, holder: bank.publicKey, inputs: deposits }), [bank]);
  let bagLot = await chain.fetchLot(bag);
  assert.equal(bagLot.weightGrams, 5500);
  assert.equal(bagLot.parents.length, 3);
  assert.equal((await chain.fetchLot(deposits[0])).status, 'MERGED');

  // Merged deposit can no longer be offered (old code dead)
  await expectFail('offer merged deposit', chain.ix.offerLot({ lot: deposits[0], holder: bank.publicKey, receiver: pengepul.publicKey, nonce: newNonce() }), [bank], /NotActive|not active/i);

  // Offer bag to pengepul, pengepul re-weighs 5.42 kg (within 3%) and accepts
  const nonce1 = newNonce();
  await run('offer bag -> pengepul', chain.ix.offerLot({ lot: bag, holder: bank.publicKey, receiver: pengepul.publicKey, nonce: nonce1 }), [bank]);
  await expectFail('recycler accepts offer meant for pengepul', chain.ix.acceptLot({ lot: bag, receiver: recycler.publicKey, nonce: nonce1, receivedGrams: 5500 }), [recycler], /NotReceiver|not offered to you/i);
  await run('pengepul accepts 5420 g', chain.ix.acceptLot({ lot: bag, receiver: pengepul.publicKey, nonce: nonce1, receivedGrams: 5420 }), [pengepul]);
  bagLot = await chain.fetchLot(bag);
  assert.equal(bagLot.holder, pengepul.publicKey.toBase58());
  assert.equal(bagLot.weightGrams, 5420);

  // Same QR scanned again
  await expectFail('accept same code twice', chain.ix.acceptLot({ lot: bag, receiver: pengepul.publicKey, nonce: nonce1, receivedGrams: 5420 }), [pengepul], /CodeUsed|already been used/i);

  // Split 5420 g into 3000 + 2400 (20 g sorting loss)
  const aId = newLotId();
  const bId = newLotId();
  await run('split bag 3000 + 2400', chain.ix.splitLot({ source: bag, holder: pengepul.publicKey, lotAId: aId, lotBId: bId, gramsA: 3000, gramsB: 2400 }), [pengepul]);
  assert.equal((await chain.fetchLot(bag)).status, 'SPLIT');
  const partA = lotPda(aId).toBase58();
  await expectFail('split heavier than source', chain.ix.splitLot({ source: partA, holder: pengepul.publicKey, lotAId: newLotId(), lotBId: newLotId(), gramsA: 2000, gramsB: 1001 }), [pengepul], /SplitTooHeavy|weigh more/i);

  // Offer part A to recycler; recycler weighs 2.5 kg (>3% off) -> FLAGGED; pengepul rejects
  const nonce2 = newNonce();
  await run('offer part A -> recycler', chain.ix.offerLot({ lot: partA, holder: pengepul.publicKey, receiver: recycler.publicKey, nonce: nonce2 }), [pengepul]);
  await run('recycler accepts 2500 g (mismatch)', chain.ix.acceptLot({ lot: partA, receiver: recycler.publicKey, nonce: nonce2, receivedGrams: 2500 }), [recycler]);
  let a = await chain.fetchLot(partA);
  assert.equal(a.status, 'FLAGGED');
  assert.equal(a.pendingGrams, 2500);
  await run('pengepul agrees to 2500 g', chain.ix.resolveFlag({ lot: partA, holder: pengepul.publicKey, agree: true, nonce: newNonce() }), [pengepul]);
  a = await chain.fetchLot(partA);
  assert.equal(a.status, 'ACTIVE');
  assert.equal(a.holder, recycler.publicKey.toBase58());
  assert.equal(a.weightGrams, 2500);

  // Cancel flow: offer part B, cancel, old nonce must fail
  const partB = lotPda(bId).toBase58();
  const nonce3 = newNonce();
  await run('offer part B -> recycler', chain.ix.offerLot({ lot: partB, holder: pengepul.publicKey, receiver: recycler.publicKey, nonce: nonce3 }), [pengepul]);
  await run('cancel offer', chain.ix.cancelOffer({ lot: partB, holder: pengepul.publicKey, nonce: newNonce() }), [pengepul]);
  await expectFail('accept cancelled code', chain.ix.acceptLot({ lot: partB, receiver: recycler.publicKey, nonce: nonce3, receivedGrams: 2400 }), [recycler], /CodeUsed|already been used/i);

  // Trace: part A -> bag -> 3 deposits
  const tree = await chain.traceLot(partA);
  assert.equal(tree.parentLots[0].address, bag);
  assert.equal(tree.parentLots[0].parentLots.length, 3);
  assert.deepEqual(new Set(tree.parentLots[0].parentLots.map(d => d.originArea)), new Set([1]));
  console.log('  ok  trace part A -> bag -> 3 deposits (kelurahan 1)');

  // Final step: only the recycler holding an ACTIVE Lot can mark it RECYCLED; then it is locked
  await expectFail('pengepul marks part B recycled', chain.ix.markRecycled({ lot: partB, holder: pengepul.publicKey }), [pengepul], /WrongRole|wrong role/i);
  await run('recycler marks part A recycled', chain.ix.markRecycled({ lot: partA, holder: recycler.publicKey }), [recycler]);
  assert.equal((await chain.fetchLot(partA)).status, 'RECYCLED');
  await expectFail('mark recycled twice', chain.ix.markRecycled({ lot: partA, holder: recycler.publicKey }), [recycler], /NotActive|not active/i);
  await expectFail('offer recycled Lot', chain.ix.offerLot({ lot: partA, holder: recycler.publicKey, receiver: pengepul.publicKey, nonce: newNonce() }), [recycler], /NotActive|not active/i);
  await expectFail('split recycled Lot', chain.ix.splitLot({ source: partA, holder: recycler.publicKey, lotAId: newLotId(), lotBId: newLotId(), gramsA: 1000, gramsB: 1000 }), [recycler], /NotActive|not active/i);

  console.log('\nAll checks passed.');
};

main().catch(e => {
  console.error('\nFAILED:', e.message);
  if (e.logs) console.error(e.logs.join('\n'));
  process.exitCode = 1;
});
