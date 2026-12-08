// Solana client for the JejakPlastik program.
// The server is the fee payer for every transaction. Other signers (bank sampah, resident,
// pengepul, recycler) are phone-held keys: the server builds the transaction, sends the
// message bytes to each phone, collects their signatures, adds its own and submits.
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { AnchorProvider, BN, Program } from '@anchor-lang/core';
import { Connection, PublicKey, Transaction } from '@solana/web3.js';
import bs58 from 'bs58';

const idl = JSON.parse(readFileSync(new URL('../idl/jejak_plastik.json', import.meta.url), 'utf8'));

export const PROGRAM_ID = new PublicKey(idl.address);
export const MIXED_AREA = 0xffffffff;

// IDL enum <-> API string
const ENUMS = {
  role: { BANK_SAMPAH: 'bankSampah', PENGEPUL: 'pengepul', RECYCLER: 'recycler' },
  material: { PET: 'pet', HDPE: 'hdpe', PP: 'pp', LDPE: 'ldpe', MIXED: 'mixed' },
  status: { ACTIVE: 'active', OFFERED: 'offered', MERGED: 'merged', SPLIT: 'split', FLAGGED: 'flagged', RECYCLED: 'recycled' },
  confirmedBy: { RESIDENT_PHONE: 'residentPhone', OPERATOR: 'operator' },
};
const toEnum = (group, value) => {
  if (group === 'material' && /^CUSTOM:[0-9a-f]{64}$/.test(value)) {
    return { custom: { id: [...Buffer.from(value.slice(7), 'hex')] } };
  }
  const variant = ENUMS[group][value];
  if (!variant) throw new Error(`Unknown ${group}: ${value}`);
  return { [variant]: {} };
};
const fromEnum = (group, obj) => {
  const variant = Object.keys(obj)[0];
  if (group === 'material' && variant === 'custom') {
    return `CUSTOM:${Buffer.from(obj.custom.id).toString('hex')}`;
  }
  return Object.keys(ENUMS[group]).find(k => ENUMS[group][k] === variant);
};

export const newLotId = () => randomBytes(16);
export const newNonce = () => new BN(randomBytes(8).toString('hex'), 16);

export const configPda = () => PublicKey.findProgramAddressSync([Buffer.from('config')], PROGRAM_ID)[0];
export const participantPda = authority =>
  PublicKey.findProgramAddressSync([Buffer.from('participant'), new PublicKey(authority).toBuffer()], PROGRAM_ID)[0];
export const lotPda = lotId => PublicKey.findProgramAddressSync([Buffer.from('lot'), Buffer.from(lotId)], PROGRAM_ID)[0];

export const createChain = ({ rpcUrl, feePayer }) => {
  const connection = new Connection(rpcUrl, 'confirmed');
  // Read-only wallet: the provider is only used to build instructions and fetch accounts.
  const wallet = {
    publicKey: feePayer.publicKey,
    signTransaction: async tx => tx,
    signAllTransactions: async txs => txs,
  };
  const provider = new AnchorProvider(connection, wallet, { commitment: 'confirmed' });
  const program = new Program(idl, provider);
  const payer = feePayer.publicKey;
  const pk = v => new PublicKey(v);

  // --- instruction builders ------------------------------------------------

  const ix = {
    initialize: ({ admin }) =>
      program.methods.initialize().accountsPartial({ config: configPda(), admin: pk(admin), payer }).instruction(),

    registerParticipant: ({ authority, admin, role, areaCode }) =>
      program.methods
        .registerParticipant(toEnum('role', role), areaCode)
        .accountsPartial({
          config: configPda(),
          participant: participantPda(authority),
          authority: pk(authority),
          admin: pk(admin),
          payer,
        })
        .instruction(),

    createDeposit: ({ lotId, bank, resident, material, weightGrams, evidenceHash }) =>
      program.methods
        .createDeposit([...lotId], toEnum('material', material), new BN(weightGrams), [
          ...(evidenceHash ?? Buffer.alloc(32)),
        ])
        .accountsPartial({
          lot: lotPda(lotId),
          bankParticipant: participantPda(bank),
          bank: pk(bank),
          resident: resident ? pk(resident) : null,
          payer,
        })
        .instruction(),

    offerLot: ({ lot, holder, receiver, nonce }) =>
      program.methods.offerLot(pk(receiver), nonce).accountsPartial({ lot: pk(lot), holder: pk(holder) }).instruction(),

    cancelOffer: ({ lot, holder, nonce }) =>
      program.methods.cancelOffer(nonce).accountsPartial({ lot: pk(lot), holder: pk(holder) }).instruction(),

    acceptLot: ({ lot, receiver, nonce, receivedGrams }) =>
      program.methods
        .acceptLot(new BN(nonce), new BN(receivedGrams))
        .accountsPartial({ lot: pk(lot), receiverParticipant: participantPda(receiver), receiver: pk(receiver) })
        .instruction(),

    resolveFlag: ({ lot, holder, agree, nonce }) =>
      program.methods.resolveFlag(agree, nonce).accountsPartial({ lot: pk(lot), holder: pk(holder) }).instruction(),

    mergeLots: ({ lotId, holder, inputs }) =>
      program.methods
        .mergeLots([...lotId])
        .accountsPartial({ lot: lotPda(lotId), holder: pk(holder), payer })
        .remainingAccounts(inputs.map(a => ({ pubkey: pk(a), isWritable: true, isSigner: false })))
        .instruction(),

    splitLot: ({ source, holder, lotAId, lotBId, gramsA, gramsB }) =>
      program.methods
        .splitLot([...lotAId], [...lotBId], new BN(gramsA), new BN(gramsB))
        .accountsPartial({
          source: pk(source),
          lotA: lotPda(lotAId),
          lotB: lotPda(lotBId),
          holder: pk(holder),
          payer,
        })
        .instruction(),

    markRecycled: ({ lot, holder }) =>
      program.methods
        .markRecycled()
        .accountsPartial({ lot: pk(lot), holderParticipant: participantPda(holder), holder: pk(holder) })
        .instruction(),
  };

  // --- transactions --------------------------------------------------------

  /** Builds an unsigned transaction; `message` (base64) is what each phone signs. */
  const prepare = async instructions => {
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
    const tx = new Transaction({ feePayer: payer, blockhash, lastValidBlockHeight }).add(...instructions);
    const required = tx.compileMessage().accountKeys.slice(0, tx.compileMessage().header.numRequiredSignatures);
    return {
      tx,
      message: tx.serializeMessage().toString('base64'),
      signers: required.map(k => k.toBase58()).filter(k => k !== payer.toBase58()),
    };
  };

  /** Adds phone signatures ({ address: base58Signature }), signs as fee payer, submits. */
  const submit = async (tx, signatures = {}) => {
    Object.entries(signatures).forEach(([address, sig]) => tx.addSignature(pk(address), Buffer.from(bs58.decode(sig))));
    tx.partialSign(feePayer);
    const raw = tx.serialize();
    const signature = await connection.sendRawTransaction(raw, { skipPreflight: false });
    await confirmByPolling(signature, tx.lastValidBlockHeight);
    return signature;
  };

  // Polls instead of using websocket subscriptions, which are unreliable on hosted RPCs.
  const confirmByPolling = async (signature, lastValidBlockHeight) => {
    for (;;) {
      const { value } = await connection.getSignatureStatuses([signature]);
      const status = value[0];
      if (status?.err) {
        const error = new Error(`Transaction failed: ${JSON.stringify(status.err)}`);
        error.signature = signature;
        throw error;
      }
      if (status?.confirmationStatus === 'confirmed' || status?.confirmationStatus === 'finalized') return;
      if ((await connection.getBlockHeight('confirmed')) > lastValidBlockHeight) {
        throw new Error(`Transaction expired before confirmation: ${signature}`);
      }
      await new Promise(r => setTimeout(r, 800));
    }
  };

  /** Convenience for keys the server holds itself (admin, demo seed accounts). */
  const sendSignedBy = async (instructions, keypairs = []) => {
    const { tx } = await prepare(instructions);
    tx.partialSign(...keypairs);
    return submit(tx);
  };

  // --- reads ---------------------------------------------------------------

  const formatLot = (address, a) => ({
    address: address.toBase58(),
    lotId: Buffer.from(a.lotId).toString('hex'),
    material: fromEnum('material', a.material),
    weightGrams: a.weightGrams.toNumber(),
    originArea: a.originArea === MIXED_AREA ? 'MIXED_AREA' : a.originArea,
    holder: a.holder.toBase58(),
    status: fromEnum('status', a.status),
    offeredTo: a.offeredTo ? a.offeredTo.toBase58() : null,
    nonce: a.nonce.toString(),
    pendingGrams: a.pendingGrams.toNumber(),
    parents: a.parents.map(p => p.toBase58()),
    children: a.children.map(c => c.toBase58()),
    evidenceHash: Buffer.from(a.evidenceHash).toString('hex'),
    confirmedBy: fromEnum('confirmedBy', a.confirmedBy),
    createdAt: a.createdAt.toNumber(),
  });

  const fetchLot = async address => {
    const key = pk(address);
    const a = await program.account.lot.fetchNullable(key);
    return a ? formatLot(key, a) : null;
  };

  const fetchParticipant = async authority => {
    const a = await program.account.participant.fetchNullable(participantPda(authority));
    return a
      ? { authority: a.authority.toBase58(), role: fromEnum('role', a.role), areaCode: a.areaCode, verified: a.verified }
      : null;
  };

  const fetchConfig = () => program.account.config.fetchNullable(configPda());

  // Lot layout offsets (after 8-byte discriminator): lot_id 16, material 1, weight 8, origin 4,
  // holder 32 @37, status 1 @69, offered_to Option<Pubkey> @70 (tag) / @71 (key).
  const HOLDER_OFFSET = 37;
  const OFFERED_TO_OFFSET = 70;

  const lotsByHolder = async holder => {
    const rows = await program.account.lot.all([{ memcmp: { offset: HOLDER_OFFSET, bytes: pk(holder).toBase58() } }]);
    return rows.map(r => formatLot(r.publicKey, r.account));
  };

  const offersTo = async receiver => {
    const bytes = bs58.encode(Buffer.concat([Buffer.from([1]), pk(receiver).toBuffer()]));
    const rows = await program.account.lot.all([{ memcmp: { offset: OFFERED_TO_OFFSET, bytes } }]);
    return rows.map(r => formatLot(r.publicKey, r.account)).filter(l => l.status === 'OFFERED' || l.status === 'FLAGGED');
  };

  /** Full origin tree: the Lot and, recursively, its parents. */
  const traceLot = async (address, depth = 0) => {
    const lot = await fetchLot(address);
    if (!lot || depth > 12) return lot;
    lot.parentLots = await Promise.all(lot.parents.map(p => traceLot(p, depth + 1)));
    return lot;
  };

  /** Where a Lot went: the Lot and, recursively, the Lots it was merged or split into. */
  const followLot = async (address, depth = 0) => {
    const lot = await fetchLot(address);
    if (!lot || depth > 12) return lot;
    lot.childLots = await Promise.all(lot.children.map(c => followLot(c, depth + 1)));
    return lot;
  };

  return {
    connection,
    followLot,
    program,
    ix,
    prepare,
    submit,
    sendSignedBy,
    fetchLot,
    fetchParticipant,
    fetchConfig,
    traceLot,
    lotsByHolder,
    offersTo,
  };
};
