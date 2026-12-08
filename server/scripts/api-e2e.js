// API-level end-to-end: four simulated phones talk to the running server over HTTP.
// Usage: API_URL=http://localhost:8787 node scripts/api-e2e.js
import assert from 'node:assert/strict';
import { Keypair } from '@solana/web3.js';
import nacl from 'tweetnacl';
import bs58 from 'bs58';
import { signedHeaders } from '../src/auth.js';

const API = process.env.API_URL ?? 'http://localhost:8787';
// Real Kota Semarang kelurahan (Kepmendagri codes)
const KEDUNGMUNDU = '33.74.10.1009'; // Kec. Tembalang
const GAJAHMUNGKUR = '33.74.09.1005'; // Kec. Gajahmungkur
const KALICARI = '33.74.06.1012'; // Kec. Pedurungan

// Every simulated phone's key, so requests are signed by the account they act for (like the app).
const keys = new Map();
const actorOf = (path, body) => body?.address ?? body?.bank ?? body?.holder ?? body?.receiver ?? path.match(/[1-9A-HJ-NP-Za-km-z]{32,44}/)?.[0];

const call = async (method, path, body, { as, unsigned = false } = {}) => {
  const text = body ? JSON.stringify(body) : '';
  const secret = unsigned ? null : keys.get(as ?? actorOf(path, body));
  const res = await fetch(API + path, {
    method,
    headers: { 'content-type': 'application/json', ...(secret ? signedHeaders(secret, method, path.split('?')[0], text) : {}) },
    body: body ? text : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(`${method} ${path} -> ${res.status}: ${json.error}`), { status: res.status, json });
  return json;
};

const phone = name => {
  const kp = Keypair.generate();
  keys.set(kp.publicKey.toBase58(), kp.secretKey);
  return {
    name,
    address: kp.publicKey.toBase58(),
    sign: message => bs58.encode(nacl.sign.detached(Buffer.from(message, 'base64'), kp.secretKey)),
  };
};

const signAll = async (action, phones) => {
  let a = action;
  for (const p of phones) {
    if (a.signers.includes(p.address) && !a.signed.includes(p.address)) {
      a = await call('POST', `/actions/${a.id}/sign`, { address: p.address, signature: p.sign(a.message) });
    }
  }
  assert.equal(a.status, 'SUBMITTED', `${a.kind}: ${a.status} ${a.error ?? ''}`);
  console.log(`  ok  ${a.kind.padEnd(8)} ${JSON.stringify(a.result).slice(0, 110)}`);
  return a.result;
};

const register = async (p, role, extra = {}) => {
  const { user, action } = await call('POST', '/users', { address: p.address, role, name: p.name, phone: '081234567890', regionCode: KEDUNGMUNDU, street: { line: `Jl. Contoh No. ${Math.floor(Math.random() * 99) + 1}`, rt: '3', rw: '07', postalCode: '50275' }, ...extra });
  if (action) await signAll(action, [p]);
  return user;
};

const main = async () => {
  console.log(`API ${API}`, await call('GET', '/health'));
  const ibuSari = phone('Ibu Sari');
  const pakBudi = phone('Pak Budi');
  const bank = phone('Mawar operator');
  const pengepul = phone('Pengepul operator');
  const recycler = phone('Recycler operator');

  await register(ibuSari, 'RESIDENT');
  await register(pakBudi, 'RESIDENT', { regionCode: GAJAHMUNGKUR });
  await register(bank, 'BANK_SAMPAH', { orgName: 'Bank Sampah Mawar' });
  await register(pengepul, 'PENGEPUL', { orgName: 'Pengepul Jaya', regionCode: GAJAHMUNGKUR });
  await register(recycler, 'RECYCLER', { orgName: 'PT Daur Ulang Semarang', regionCode: KALICARI });
  const catalog = await call('GET', `/banks/${bank.address}/prices`);
  assert.equal(catalog.items.length, 5);
  const createdCustom = await call('POST', `/banks/${bank.address}/materials`, { name: 'PET trays', rpPerKg: 2100 });
  const customMaterial = createdCustom.items.find(item => item.name === 'PET trays');
  assert.match(customMaterial.material, /^CUSTOM:[0-9a-f]{64}$/);
  assert.equal(customMaterial.enabled, true);
  assert.equal(customMaterial.archived, false);
  assert.equal(customMaterial.history.length, 1);
  await assert.rejects(
    call('POST', `/banks/${bank.address}/materials`, { name: 'pet trays', rpPerKg: 2100 }),
    /already exists/,
  );
  await assert.rejects(
    call('POST', `/banks/${bank.address}/materials`, { name: 'Wrong owner', rpPerKg: 2100 }, { as: pengepul.address }),
    /403/,
  );
  const updatedCatalog = catalog.items.map(item => ({
    material: item.material,
    rpPerKg: item.material === 'PET' ? 4000 : item.rpPerKg,
    enabled: item.material !== 'MIXED',
  }));
  updatedCatalog.push({ material: customMaterial.material, rpPerKg: customMaterial.rpPerKg, enabled: true });
  const savedCatalog = await call('PUT', `/banks/${bank.address}/prices`, { items: updatedCatalog });
  assert.equal(savedCatalog.items.find(item => item.material === 'PET').rpPerKg, 4000);
  assert.ok(savedCatalog.items.find(item => item.material === 'PET').history.length >= 2);
  await assert.rejects(
    call('DELETE', `/banks/${bank.address}/materials/${customMaterial.material}`, undefined, { as: pengepul.address }),
    /403/,
  );
  const removedCatalog = await call('DELETE', `/banks/${bank.address}/materials/${customMaterial.material}`);
  assert.equal(removedCatalog.items.find(item => item.material === customMaterial.material).archived, true);
  await assert.rejects(
    call(
      'POST',
      '/deposits',
      { bank: bank.address, resident: ibuSari.address, items: [{ material: customMaterial.material, grams: 500 }] },
    ),
    /not accepted/,
  );
  const restored = await call('POST', `/banks/${bank.address}/materials/${customMaterial.material}/restore`);
  assert.equal(restored.items.find(item => item.material === customMaterial.material).archived, false);
  const restoredItems = restored.items.map(item => ({
    material: item.material,
    rpPerKg: item.rpPerKg,
    enabled: item.material === customMaterial.material || item.enabled,
  }));
  const catalogAfterRestore = await call('PUT', `/banks/${bank.address}/prices`, { items: restoredItems });
  await assert.rejects(call('PUT', `/banks/${bank.address}/prices`, { items: updatedCatalog }, { as: pengepul.address }), /403/);
  assert.ok(catalogAfterRestore.items.find(item => item.material === customMaterial.material).enabled);
  console.log('  ok  custom materials, archive/restore, bank-only catalog, per-bank prices and history');
  assert.ok((await call('GET', '/participants?role=PENGEPUL')).some(p => p.address === pengepul.address));
  const sari = await call('GET', `/users/${ibuSari.address}`);
  assert.deepEqual(sari.street, { line: sari.street.line, rt: '003', rw: '007', postalCode: '50275' });
  await assert.rejects(call('POST', '/users', { address: phone('No address').address, role: 'RESIDENT', name: 'X', phone: '081234567891', regionCode: KEDUNGMUNDU }), /Address is required/);
  console.log('  ok  address stored (RT/RW padded), missing address refused');

  // Signed requests: private data only for its owner; actions only by the account they act for.
  const seenByBank = await call('GET', `/users/${ibuSari.address}`, undefined, { as: bank.address });
  assert.equal(seenByBank.name, 'Ibu Sari');
  assert.ok(!('phone' in seenByBank) && !('street' in seenByBank) && !('balanceRp' in seenByBank));
  await assert.rejects(call('POST', '/deposits', { bank: bank.address, resident: ibuSari.address, items: [{ material: 'PET', grams: 1 }] }, { unsigned: true }), /401/);
  await assert.rejects(call('POST', '/deposits', { bank: bank.address, resident: ibuSari.address, items: [{ material: 'PET', grams: 1 }] }, { as: pengepul.address }), /403/);
  await assert.rejects(call('GET', `/residents/${ibuSari.address}/deposits`, undefined, { as: pakBudi.address }), /403/);
  console.log('  ok  unsigned or wrong-account requests refused; others see no phone, street or balance');

  const customDeposit = await call('POST', '/deposits', {
    bank: bank.address,
    resident: ibuSari.address,
    items: [{ material: customMaterial.material, grams: 500 }],
  });
  assert.equal(customDeposit.items[0].materialName, 'PET trays');
  await call('POST', `/actions/${customDeposit.id}/reject`, { address: ibuSari.address });
  console.log('  ok  custom type is available to deposit flow with its bank-defined label');

  // 1. Deposit with resident confirming on her phone
  const dep = await call('POST', '/deposits', { bank: bank.address, resident: ibuSari.address, material: 'PET', grams: 3200 });
  assert.equal(dep.status, 'AWAITING_RESIDENT');
  assert.equal(dep.items[0].rpPerKg, 4000);
  const priceChanged = savedCatalog.items.map(item => ({
    material: item.material,
    rpPerKg: item.material === 'PET' ? 5000 : item.rpPerKg,
    enabled: item.enabled,
  }));
  await call('PUT', `/banks/${bank.address}/prices`, { items: priceChanged });
  await assert.rejects(
    call('POST', '/deposits', { bank: bank.address, resident: ibuSari.address, material: 'MIXED', grams: 1000 }),
    /not accepted/,
  );
  const pending = await call('GET', `/residents/${ibuSari.address}/pending`);
  assert.equal(pending[0].id, dep.id);
  assert.equal(pending[0].bankName, 'Bank Sampah Mawar');
  assert.equal(pending[0].items[0].rpPerKg, 4000);
  const built = await call('POST', `/actions/${dep.id}/confirm`, { address: ibuSari.address });
  const r1 = await signAll(built, [ibuSari, bank]);
  assert.equal(r1.amountRp, 12800);
  assert.equal((await call('GET', `/users/${ibuSari.address}`)).balanceRp, 12800);
  assert.deepEqual(await call('GET', `/residents/${ibuSari.address}/balances`), [
    { bank: bank.address, bankName: 'Bank Sampah Mawar', balanceRp: 12800 },
  ]);

  // 2. Deposit from a printed member card (operator confirms)
  const dep2 = await call('POST', '/deposits', { bank: bank.address, resident: pakBudi.address, material: 'PET', grams: 1500, residentHasPhone: false });
  await signAll(dep2, [bank]);

  // 3. Merge both into a bag
  const lots = await call('GET', `/holders/${bank.address}/lots`);
  assert.equal(lots.length, 2);
  const merged = await signAll(await call('POST', '/lots/merge', { holder: bank.address, lots: lots.map(l => l.address) }), [bank]);

  // Old deposit code now says "Already merged into ..."
  const old = await call('GET', `/codes/${r1.code}`);
  assert.equal(old.lotData.status, 'MERGED');

  // 4. Offer bag to pengepul -> short code
  const offer = await signAll(await call('POST', '/lots/offer', { holder: bank.address, lot: merged.lot, receiver: pengepul.address }), [bank]);
  assert.match(offer.code, /^SMG-[2-9A-Z]{4}-[2-9A-Z]{2}$/);
  assert.equal((await call('GET', `/receivers/${pengepul.address}/offers`))[0].address, merged.lot);

  // 5. Pengepul types the short code (lower case, no dashes) and accepts 4.65 kg
  const accept = await signAll(
    await call('POST', '/lots/accept', { receiver: pengepul.address, code: offer.code.toLowerCase().replace(/-/g, ''), receivedGrams: 4650 }),
    [pengepul],
  );
  assert.equal(accept.status, 'ACTIVE');

  // 6. Same code again is refused before anything goes on-chain
  await assert.rejects(call('POST', '/lots/accept', { receiver: pengepul.address, code: offer.code, receivedGrams: 4650 }), /already been used/);
  const used = await call('GET', `/codes/${offer.code}`);
  assert.equal(used.usable, false);
  console.log('  ok  reused offer code refused:', used.reason);

  // 7. Hand over to recycler with QR (lot + nonce) and trace it
  const offer2 = await signAll(await call('POST', '/lots/offer', { holder: pengepul.address, lot: merged.lot, receiver: recycler.address }), [pengepul]);
  const [, , lot, nonce] = offer2.qr.split(':');
  await signAll(await call('POST', '/lots/accept', { receiver: recycler.address, lot, nonce, receivedGrams: 4600 }), [recycler]);

  const tree = await call('GET', `/lots/${merged.lot}/trace`);
  assert.equal(tree.holderName, 'PT Daur Ulang Semarang');
  assert.equal(tree.parentLots.length, 2);
  assert.ok(tree.parentLots.every(p => p.deposit?.bankName === 'Bank Sampah Mawar'));
  assert.ok(!JSON.stringify(tree).includes('Ibu Sari'), 'trace must not leak resident names');
  console.log('  ok  trace has 2 deposits, no personal names');
  assert.deepEqual(tree.handovers.map(h => h.toName), ['Pengepul Jaya', 'PT Daur Ulang Semarang']);
  console.log('  ok  trace lists both handovers with re-weighed grams', tree.handovers.map(h => h.grams));

  // 8. Resident view: "where did my plastic go?"
  const journey = await call('GET', `/lots/${r1.lot}/journey`);
  assert.equal(journey.childLots[0].address, merged.lot);
  assert.equal(journey.childLots[0].holderName, 'PT Daur Ulang Semarang');
  console.log('  ok  journey from Ibu Sari\'s deposit ends at the recycler');

  const html = await (await fetch(`${API}/t/${merged.code}`)).text();
  assert.match(html, /Kedungmundu/);
  assert.equal(tree.parentLots[0].origin.kecamatan, 'Tembalang');
  console.log(`  ok  public trace page ${API}/t/${merged.code}`);

  console.log('\nAll API checks passed.');
};

main().catch(e => {
  console.error('\nFAILED:', e.message);
  process.exitCode = 1;
});
