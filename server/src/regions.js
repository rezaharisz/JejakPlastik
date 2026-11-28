// Indonesian administrative regions (Kepmendagri 2025 codes) from wilayah.id, cached in SQLite.
//   level 1 provinsi  "33"            level 3 kecamatan "33.74.01"
//   level 2 kab/kota  "33.74"         level 4 kelurahan/desa "33.74.01.1001"
//
// On-chain area code: the program stores a u32, but the 10-digit kelurahan code (3374011001) does not
// fit for provinces 43 and up (e.g. Bali 51, Papua 9x). So it is packed, reversibly:
//   provinsi 7 bits | kab/kota 7 bits | kecamatan 7 bits | kind 1 bit (1 kelurahan, 2 desa) | village 10 bits
// 0xFFFFFFFF stays reserved for MIXED_AREA (would need provinsi 127, which does not exist).
import { db, now } from './db.js';
import { httpError } from './actions.js';

const SOURCE = process.env.REGIONS_URL ?? 'https://wilayah.id/api';
const CACHE_DAYS = 30;

db.exec(`
  CREATE TABLE IF NOT EXISTS regions (
    code   TEXT PRIMARY KEY,
    parent TEXT,
    level  INTEGER NOT NULL,
    name   TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS regions_parent ON regions(parent);
  CREATE TABLE IF NOT EXISTS region_lists (
    parent     TEXT PRIMARY KEY,   -- '' for the list of provinces
    fetched_at INTEGER NOT NULL
  );
`);

export const levelOf = code => (code ? code.split('.').length : 0);
const parentOf = code => (levelOf(code) > 1 ? code.split('.').slice(0, -1).join('.') : '');
const listUrl = parent =>
  ({
    0: `${SOURCE}/provinces.json`,
    1: `${SOURCE}/regencies/${parent}.json`,
    2: `${SOURCE}/districts/${parent}.json`,
    3: `${SOURCE}/villages/${parent}.json`,
  })[levelOf(parent)];

const VALID = /^\d{2}(\.\d{2}(\.\d{2}(\.\d{4})?)?)?$/;

/** Children of `parent` ('' = provinces), from cache or wilayah.id. */
export const childrenOf = async (parent = '') => {
  if (parent && !VALID.test(parent)) throw httpError(400, 'Invalid region code');
  if (levelOf(parent) >= 4) return [];
  const cached = db.prepare('SELECT fetched_at FROM region_lists WHERE parent = ?').get(parent);
  if (!cached || cached.fetched_at < now() - CACHE_DAYS * 86400) {
    try {
      const res = await fetch(listUrl(parent), { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`wilayah.id ${res.status}`);
      const { data } = await res.json();
      const insert = db.prepare(
        'INSERT INTO regions (code, parent, level, name) VALUES (?, ?, ?, ?) ON CONFLICT(code) DO UPDATE SET name = excluded.name',
      );
      db.exec('BEGIN');
      data.forEach(r => insert.run(r.code, parent || null, levelOf(r.code), r.name));
      db.prepare('INSERT OR REPLACE INTO region_lists (parent, fetched_at) VALUES (?, ?)').run(parent, now());
      db.exec('COMMIT');
    } catch (e) {
      if (db.isTransaction) db.exec('ROLLBACK');
      if (!cached) throw httpError(502, `Region data unavailable: ${e.message}`);
      // stale cache is better than nothing
    }
  }
  return db
    .prepare('SELECT code, name FROM regions WHERE parent IS ? ORDER BY name')
    .all(parent || null)
    .map(r => ({ code: r.code, name: r.name }));
};

const cachedName = code => db.prepare('SELECT name FROM regions WHERE code = ?').get(code)?.name ?? null;

/** Makes sure every level above and including `code` is cached; returns the path, top first. */
export const resolvePath = async code => {
  if (!VALID.test(code ?? '')) throw httpError(400, 'Invalid region code');
  const parts = code.split('.');
  const path = [];
  for (let i = 1; i <= parts.length; i += 1) {
    const c = parts.slice(0, i).join('.');
    if (!cachedName(c)) await childrenOf(parentOf(c));
    const name = cachedName(c);
    if (!name) throw httpError(400, `Unknown region ${c}`);
    path.push({ code: c, name, level: i });
  }
  return path;
};

/** Synchronous names from cache (filled when users register): { kelurahan, kecamatan, kota, provinsi }. */
export const namesOf = code => {
  if (!code) return null;
  const parts = String(code).split('.');
  const at = n => (parts.length >= n ? cachedName(parts.slice(0, n).join('.')) : null);
  return { provinsi: at(1), kota: at(2), kecamatan: at(3), kelurahan: at(4) };
};

// --- on-chain area code ------------------------------------------------------

export const packArea = code => {
  const m = /^(\d{2})\.(\d{2})\.(\d{2})\.([12])(\d{3})$/.exec(code ?? '');
  if (!m) throw httpError(400, 'A kelurahan/desa code is required');
  const [prov, kab, kec, kind, village] = m.slice(1).map(Number);
  if (prov > 127 || kab > 127 || kec > 127) throw httpError(400, 'Region code out of range');
  return ((prov << 25) | (kab << 18) | (kec << 11) | ((kind - 1) << 10) | village) >>> 0;
};

export const unpackArea = area => {
  if (typeof area !== 'number' || area === 0xffffffff) return null;
  if (area < 1000) return null; // legacy demo codes 1..3
  const prov = (area >>> 25) & 0x7f;
  const kab = (area >>> 18) & 0x7f;
  const kec = (area >>> 11) & 0x7f;
  const kind = ((area >>> 10) & 1) + 1;
  const village = area & 0x3ff;
  const two = n => String(n).padStart(2, '0');
  return `${two(prov)}.${two(kab)}.${two(kec)}.${kind}${String(village).padStart(3, '0')}`;
};
