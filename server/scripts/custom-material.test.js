import assert from 'node:assert/strict';
import test from 'node:test';
import { BN, BorshAccountsCoder, BorshCoder, convertIdlToCamelCase } from '@anchor-lang/core';
import { Keypair } from '@solana/web3.js';
import idl from '../idl/jejak_plastik.json' with { type: 'json' };
import { createChain, CUSTOM_MATERIAL_TAG, LOT_LAYOUTS, MATERIAL_TAG_OFFSET } from '../src/chain.js';
import { renderTracePage } from '../src/trace-page.js';

const coder = new BorshCoder(convertIdlToCamelCase(idl));

test('existing material variants retain their on-chain tags', () => {
  const variants = ['pet', 'hdpe', 'pp', 'ldpe', 'mixed'];
  variants.forEach((variant, tag) => {
    assert.deepEqual([...coder.types.encode('material', { [variant]: {} })], [tag]);
  });
});

test('custom material IDs encode and decode as a 32-byte payload', () => {
  const id = Array.from({ length: 32 }, (_, index) => index);
  const encoded = coder.types.encode('material', { custom: { id } });

  assert.equal(encoded.length, 33);
  assert.equal(encoded[0], 5);
  const decoded = coder.types.decode('material', encoded);
  assert.deepEqual([...decoded.custom.id], id);
});

test('holder and offered_to lookup offsets match both Lot layouts', async () => {
  const accounts = new BorshAccountsCoder(convertIdlToCamelCase(idl));
  const holder = Keypair.generate().publicKey;
  const receiver = Keypair.generate().publicKey;
  const lot = material => ({
    lotId: Array(16).fill(1),
    material,
    weightGrams: new BN(1000),
    originArea: 7,
    holder,
    status: { offered: {} },
    offeredTo: receiver,
    nonce: new BN(0),
    pendingGrams: new BN(0),
    parents: [],
    children: [],
    evidenceHash: Array(32).fill(0),
    confirmedBy: { operator: {} },
    createdAt: new BN(0),
    bump: 255,
  });

  for (const layout of LOT_LAYOUTS) {
    const material = layout.custom ? { custom: { id: Array(32).fill(9) } } : { pet: {} };
    const data = await accounts.encode('lot', lot(material));
    assert.equal(data[MATERIAL_TAG_OFFSET] === CUSTOM_MATERIAL_TAG, layout.custom);
    assert.deepEqual(data.subarray(layout.holder, layout.holder + 32), holder.toBuffer());
    assert.equal(data[layout.offeredTo], 1);
    assert.deepEqual(data.subarray(layout.offeredTo + 1, layout.offeredTo + 33), receiver.toBuffer());
  }
});

test('deposit instruction builder accepts a bank-specific custom material ID', async () => {
  const chain = createChain({ rpcUrl: 'http://127.0.0.1:8899', feePayer: Keypair.generate() });
  const id = Buffer.from(Array.from({ length: 32 }, (_, index) => 255 - index));
  const instruction = await chain.ix.createDeposit({
    lotId: Buffer.alloc(16, 0x11),
    bank: Keypair.generate().publicKey,
    resident: Keypair.generate().publicKey,
    material: `CUSTOM:${id.toString('hex')}`,
    weightGrams: 500,
    evidenceHash: Buffer.alloc(32),
  });
  const data = Buffer.from(instruction.data);

  assert.equal(data[24], 5);
  assert.deepEqual(data.subarray(25, 57), id);
});

test('public statistics show custom names without exposing the internal ID', () => {
  const material = `CUSTOM:${'ab'.repeat(32)}`;
  const html = renderTracePage({
    code: '',
    tree: null,
    stats: [{ code: 'area', material, materialName: 'PET <trays>', grams: 1000, deposits: 1, name: 'Kelurahan' }],
  });

  assert.ok(html.includes('PET &lt;trays&gt;'));
  assert.ok(!html.includes(material));
});
