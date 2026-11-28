// Demo data through the public API, like real phones would: 3 bank sampah in 3 real Semarang
// kelurahan, 9 residents, a pengepul and a recycler; 12 deposits (some with several plastic types),
// bags merged per bank, handed over with re-weighing, one weight mismatch left FLAGGED, and one
// bag that reaches the recycler and is marked recycled. Every step is a real devnet transaction.
//
// Usage: API_URL=https://jejakplastik-production.up.railway.app node scripts/seed-demo.js
//        (refuses to run twice on the same server unless FORCE=1)
// The demo keypairs are saved to data/seed-<host>.json (git-ignored), in case you want them later.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Keypair } from '@solana/web3.js';
import nacl from 'tweetnacl';
import bs58 from 'bs58';
import { DATA_DIR } from '../src/paths.js';
import { signedHeaders } from '../src/auth.js';

const API = process.env.API_URL ?? 'http://localhost:8787';

// Real Kota Semarang kelurahan (Kepmendagri codes)
const AREA = {
  kedungmundu: '33.74.10.1009', // Kec. Tembalang
  gajahmungkur: '33.74.09.1005', // Kec. Gajahmungkur
  kalicari: '33.74.06.1012', // Kec. Pedurungan
};
const POSTAL = { kedungmundu: '50273', gajahmungkur: '50232', kalicari: '50198' };

// Requests are signed by the account they act for, like the app does (see src/auth.js).
const secrets = new Map();
const actorOf = (path, body) => body?.address ?? body?.bank ?? body?.holder ?? body?.receiver ?? path.match(/[1-9A-HJ-NP-Za-km-z]{32,44}/)?.[0];

const call = async (method, path, body) => {
  const text = body ? JSON.stringify(body) : '';
  const secret = secrets.get(actorOf(path, body));
  const res = await fetch(API + path, {
    method,
    headers: { 'content-type': 'application/json', ...(secret ? signedHeaders(secret, method, path.split('?')[0], text) : {}) },
    body: body ? text : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${json.error}`);
  return json;
};

const keys = {};
const phone = (name, area) => {
  const kp = Keypair.generate();
  keys[name] = [...kp.secretKey];
  secrets.set(kp.publicKey.toBase58(), kp.secretKey);
  return {
    name,
    area,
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
  if (a.status !== 'SUBMITTED') throw new Error(`${a.kind}: ${a.status} ${a.error ?? ''}`);
  return a.result;
};

let phoneNo = 812345000;
const register = async (p, role, { street, ...extra } = {}) => {
  phoneNo += 7;
  const { action } = await call('POST', '/users', {
    address: p.address,
    role,
    name: p.name,
    phone: `0${phoneNo}`,
    regionCode: AREA[p.area],
    street: { line: street ?? `Jl. ${p.area[0].toUpperCase()}${p.area.slice(1)} Raya No. ${(phoneNo % 90) + 1}`, postalCode: POSTAL[p.area] },
    ...extra,
  });
  if (action) await signAll(action, [p]);
  console.log(`  ok  ${role.padEnd(11)} ${extra.orgName ?? p.name} (${p.area})`);
};

const kg = g => `${(g / 1000).toFixed(2)} kg`;

const deposit = async (bank, resident, items, { residentHasPhone = true } = {}) => {
  const action = await call('POST', '/deposits', { bank: bank.address, resident: resident.address, residentHasPhone, items });
  const built = residentHasPhone ? await call('POST', `/actions/${action.id}/confirm`, { address: resident.address }) : action;
  const result = await signAll(built, [resident, bank]);
  console.log(`  ok  DEPOSIT     ${bank.org} <- ${resident.name}: ${items.map(i => `${i.material} ${kg(i.grams)}`).join(', ')}`);
  return result.items; // [{ lot, code, material, grams }]
};

const merge = async (holder, lots, label) => {
  const r = await signAll(await call('POST', '/lots/merge', { holder: holder.address, lots: lots.map(l => l.lot ?? l) }), [holder]);
  console.log(`  ok  MERGE       ${holder.org}: ${label} -> ${r.code}`);
  return r;
};

const handOver = async (from, to, lot, receivedGrams, note = '') => {
  const offer = await signAll(await call('POST', '/lots/offer', { holder: from.address, lot, receiver: to.address }), [from]);
  // Alternate the two ways a receiver can accept: typed short code and scanned QR.
  const how = receivedGrams % 2 ? { code: offer.code } : { lot, nonce: offer.qr.split(':')[3] };
  const r = await signAll(await call('POST', '/lots/accept', { receiver: to.address, receivedGrams, ...how }), [to]);
  console.log(`  ok  HANDOVER    ${from.org} -> ${to.org}, re-weighed ${kg(receivedGrams)} -> ${r.status}${note}`);
  return r;
};

const main = async () => {
  const health = await call('GET', '/health');
  console.log(`API ${API} (${health.cluster})`);
  const existing = await call('GET', '/participants');
  if (existing.some(p => p.orgName === 'Bank Sampah Mawar Kedungmundu') && process.env.FORCE !== '1') {
    console.log('Demo data is already on this server. Run with FORCE=1 to add another copy.');
    return;
  }

  // --- participants ---------------------------------------------------------
  const org = (p, name) => Object.assign(p, { org: name });
  const mawar = org(phone('Bu Ratna (operator)', 'kedungmundu'), 'Bank Sampah Mawar Kedungmundu');
  const asri = org(phone('Pak Hendro (operator)', 'gajahmungkur'), 'Bank Sampah Gajah Asri');
  const resik = org(phone('Bu Wulan (operator)', 'kalicari'), 'Bank Sampah Resik Kalicari');
  const pengepul = org(phone('Pak Slamet (operator)', 'gajahmungkur'), 'Pengepul Sinar Jaya');
  const recycler = org(phone('Mas Dimas (operator)', 'kalicari'), 'PT Daur Ulang Semarang');

  const residents = {
    sari: phone('Ibu Sari', 'kedungmundu'),
    budi: phone('Pak Budi', 'kedungmundu'),
    lestari: phone('Ibu Lestari', 'kedungmundu'),
    agus: phone('Pak Agus', 'kedungmundu'),
    rina: phone('Ibu Rina', 'gajahmungkur'),
    joko: phone('Pak Joko', 'gajahmungkur'),
    dewi: phone('Ibu Dewi', 'gajahmungkur'),
    yanto: phone('Pak Yanto', 'kalicari'),
    siti: phone('Ibu Siti', 'kalicari'),
  };

  console.log('\nParticipants');
  for (const b of [mawar, asri, resik]) await register(b, 'BANK_SAMPAH', { orgName: b.org });
  await register(pengepul, 'PENGEPUL', { orgName: pengepul.org });
  await register(recycler, 'RECYCLER', { orgName: recycler.org, street: 'Kawasan Industri Kalicari Blok C-4' });
  for (const r of Object.values(residents)) await register(r, 'RESIDENT');

  // --- deposits (12 visits) -------------------------------------------------
  console.log('\nDeposits');
  const R = residents;
  const lots = { mawar: [], asri: [], resik: [] };
  const add = (bank, items) => lots[bank].push(...items);

  add('mawar', await deposit(mawar, R.sari, [{ material: 'PET', grams: 3200 }, { material: 'LDPE', grams: 850 }]));
  add('mawar', await deposit(mawar, R.budi, [{ material: 'PET', grams: 2450 }]));
  add('mawar', await deposit(mawar, R.lestari, [{ material: 'PET', grams: 1800 }, { material: 'HDPE', grams: 1250 }, { material: 'PP', grams: 600 }]));
  add('mawar', await deposit(mawar, R.agus, [{ material: 'PET', grams: 4100 }], { residentHasPhone: false }));
  add('mawar', await deposit(mawar, R.sari, [{ material: 'HDPE', grams: 950 }]));

  add('asri', await deposit(asri, R.rina, [{ material: 'PET', grams: 2900 }, { material: 'PP', grams: 1100 }]));
  add('asri', await deposit(asri, R.joko, [{ material: 'PET', grams: 3600 }]));
  add('asri', await deposit(asri, R.dewi, [{ material: 'PET', grams: 1500 }, { material: 'LDPE', grams: 1200 }]));
  add('asri', await deposit(asri, R.joko, [{ material: 'HDPE', grams: 2200 }]));

  add('resik', await deposit(resik, R.yanto, [{ material: 'PET', grams: 2700 }, { material: 'HDPE', grams: 1600 }]));
  add('resik', await deposit(resik, R.siti, [{ material: 'PET', grams: 3300 }]));
  add('resik', await deposit(resik, R.yanto, [{ material: 'PP', grams: 1400 }], { residentHasPhone: false }));

  const of = (bank, material) => lots[bank].filter(l => l.material === material);
  const sum = list => list.reduce((s, l) => s + (l.grams ?? 0), 0);

  // --- bank sampah: bag PET (and HDPE at Mawar), hand over to the pengepul --
  console.log('\nBags and handovers');
  const bagMawarPet = await merge(mawar, of('mawar', 'PET'), `${of('mawar', 'PET').length} PET deposits`);
  const bagAsriPet = await merge(asri, of('asri', 'PET'), `${of('asri', 'PET').length} PET deposits`);
  const bagResikPet = await merge(resik, of('resik', 'PET'), `${of('resik', 'PET').length} PET deposits`);
  const bagMawarHdpe = await merge(mawar, of('mawar', 'HDPE'), `${of('mawar', 'HDPE').length} HDPE deposits`);

  // Re-weighed within 3% (a little water and dirt shaken out): the Lot moves.
  const petMawar = sum(of('mawar', 'PET'));
  const petAsri = sum(of('asri', 'PET'));
  const petResik = sum(of('resik', 'PET'));
  await handOver(mawar, pengepul, bagMawarPet.lot, Math.round(petMawar * 0.985));
  await handOver(asri, pengepul, bagAsriPet.lot, Math.round(petAsri * 0.99) + 1);
  await handOver(resik, pengepul, bagResikPet.lot, Math.round(petResik * 0.98));
  // More than 3% short: the program FLAGS it until both sides resolve (left open for the demo).
  await handOver(mawar, pengepul, bagMawarHdpe.lot, Math.round(sum(of('mawar', 'HDPE')) * 0.9) + 1, ' (over 3% short, left flagged)');

  // --- pengepul: one big PET lot to the recycler, recycled -------------------
  console.log('\nPengepul to recycler');
  const big = await merge(pengepul, [bagMawarPet.lot, bagAsriPet.lot, bagResikPet.lot], '3 PET bags from 3 kelurahan');
  const bigLot = await call('GET', `/lots/${big.lot}`);
  await handOver(pengepul, recycler, big.lot, Math.round(bigLot.weightGrams * 0.99));
  const recycled = await signAll(await call('POST', '/lots/recycle', { holder: recycler.address, lot: big.lot }), [recycler]);
  console.log(`  ok  RECYCLED    ${recycler.org}: ${recycled.code ?? big.code}`);

  // Asri's HDPE stays at the bank sampah (not yet collected), so the demo also shows an active Lot.

  mkdirSync(DATA_DIR, { recursive: true });
  const file = join(DATA_DIR, `seed-${new URL(API).host.replace(/[^a-z0-9.-]/gi, '_')}.json`);
  writeFileSync(file, JSON.stringify({ api: API, createdAt: new Date().toISOString(), keys }, null, 2));

  console.log(`\nDone. Demo keys saved to ${file}`);
  console.log(`Full trace (12 deposits -> 3 kelurahan -> pengepul -> recycler): ${API}/t/${big.code}`);
  console.log(`Flagged handover: ${API}/t/${bagMawarHdpe.code}`);
  console.log(`Landing page: ${API}/`);
};

main().catch(e => {
  console.error('\nFAILED:', e.message);
  process.exitCode = 1;
});
