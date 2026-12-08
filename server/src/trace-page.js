// Public trace page: anyone can open a Lot by its short code, no login. No personal names.
// Indonesian and English; the language comes from ?lang=, else the browser (see pageLang).
export const KELURAHAN = { 1: 'Tembalang', 2: 'Gajahmungkur', 3: 'Pedurungan Kidul' };

export const LANGS = ['id', 'en'];

/** ?lang=id|en wins (the app passes it); else the browser's first language; else Indonesian. */
export const pageLang = (queryLang, acceptLanguage) => {
  if (LANGS.includes(queryLang)) return queryLang;
  const first = String(acceptLanguage ?? '').split(',')[0].trim().toLowerCase();
  if (!first || first.startsWith('id') || first.startsWith('ms')) return 'id';
  return 'en';
};

// Same wording as the app (mobile/src/i18n/locales/*.json).
const STRINGS = {
  id: {
    locale: 'id-ID',
    tagline: 'Jejak plastik dari bank sampah sampai pendaur ulang · Semarang',
    codeLabel: 'Kode lot',
    track: 'Lacak',
    currentWeight: 'berat sekarang',
    sourceDeposits: () => 'setoran asal',
    originAreas: 'kelurahan asal',
    notFound: code => `Kode <b>${code}</b> tidak ditemukan.`,
    enterCode: 'Masukkan kode lot untuk melihat asal plastiknya.',
    codeRequired: 'Masukkan kode lot, mis. SMG-7K2P-4A',
    status: { ACTIVE: 'Aktif', OFFERED: 'Ditawarkan', MERGED: 'Digabung', SPLIT: 'Dipecah', FLAGGED: 'Selisih berat', RECYCLED: 'Sudah didaur ulang' },
    kindDeposit: 'Setoran',
    kindSplit: 'Pecahan',
    kindMerge: 'Gabungan',
    confirmedResident: 'Dikonfirmasi di HP nasabah',
    confirmedOperator: 'Dikonfirmasi operator',
    heldBy: 'Dipegang',
    at: 'di',
    weighed: 'ditimbang',
    proofTitle: 'Bukti di Solana',
    proofText:
      'Data Lot: jenis, berat, kelurahan dan pemegang saat ini, tersimpan di Solana. Transaksi: siapa yang menandatangani perubahan dan kapan. Keduanya bisa dicek siapa saja tanpa server JejakPlastik.',
    lotData: 'Data Lot',
    depositTx: 'Transaksi setoran',
    handoverTx: 'Transaksi serah terima',
    recycledTx: 'Transaksi daur ulang',
    recycledBy: name => `Sudah didaur ulang oleh ${name}`,
    statsTitle: 'Terkumpul per kelurahan',
    kelurahan: 'Kelurahan',
    total: 'Total',
    deposits: 'Setoran',
    note: 'Catatan berat, jenis plastik, kelurahan dan setiap serah terima disimpan di Solana (devnet) dan tidak bisa diubah oleh siapa pun. Agar beratnya jujur, penerima menimbang ulang plastik di setiap serah terima, dan selisih lebih dari 3% ditandai. Nama dan data pribadi tidak disimpan di blockchain.',
    material: {
      PET: 'Botol bening',
      HDPE: 'Botol tebal',
      PP: 'Plastik keras / gelas',
      LDPE: 'Plastik lemas / kresek',
      MIXED: 'Campuran',
    },
    customType: 'Kustom',
  },
  en: {
    locale: 'en-GB',
    tagline: 'Tracing plastic from bank sampah to recycler · Semarang',
    codeLabel: 'Lot code',
    track: 'Track',
    currentWeight: 'current weight',
    sourceDeposits: n => (n === 1 ? 'source deposit' : 'source deposits'),
    originAreas: 'origin kelurahan',
    notFound: code => `Code <b>${code}</b> was not found.`,
    enterCode: 'Enter a Lot code to see where the plastic came from.',
    codeRequired: 'Enter a Lot code, e.g. SMG-7K2P-4A',
    status: { ACTIVE: 'Active', OFFERED: 'Offered', MERGED: 'Merged', SPLIT: 'Split', FLAGGED: 'Weight mismatch', RECYCLED: 'Recycled' },
    kindDeposit: 'Deposit',
    kindSplit: 'Split part',
    kindMerge: 'Merged',
    confirmedResident: "Confirmed on the resident's phone",
    confirmedOperator: 'Confirmed by the operator',
    heldBy: 'Held by',
    at: 'at',
    weighed: 'weighed',
    proofTitle: 'Proof on Solana',
    proofText:
      'Lot data: type, weight, kelurahan and current holder, stored on Solana. Transaction: who signed each change and when. Anyone can check both without the JejakPlastik server.',
    lotData: 'Lot data',
    depositTx: 'Deposit transaction',
    handoverTx: 'Handover transaction',
    recycledTx: 'Recycling transaction',
    recycledBy: name => `Recycled by ${name}`,
    statsTitle: 'Collected per kelurahan',
    kelurahan: 'Kelurahan',
    total: 'Total',
    deposits: 'Deposits',
    note: 'Weight, plastic type, kelurahan and every handover are stored on Solana (devnet) and can\'t be edited afterwards by anyone. To keep the weight honest, the receiver re-weighs the plastic at every handover, and differences over 3% are flagged. Names and personal data are not stored on the blockchain.',
    material: {
      PET: 'Clear bottles',
      HDPE: 'Thick bottles',
      PP: 'Hard plastic / cups',
      LDPE: 'Soft plastic / bags',
      MIXED: 'Mixed',
    },
    customType: 'Custom',
  },
};

const TONE = { ACTIVE: 'ok', OFFERED: 'info', MERGED: 'muted', SPLIT: 'muted', FLAGGED: 'warn', RECYCLED: 'ok' };

const esc = v =>
  String(v ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const explorer = (kind, id) => `https://explorer.solana.com/${kind}/${id}?cluster=devnet`;

const countDeposits = n => (n.parentLots.length ? n.parentLots.reduce((s, p) => s + countDeposits(p), 0) : 1);
const areas = (n, set = new Set()) => {
  if (!n.parentLots.length && n.originAreaName) set.add(n.originAreaName);
  n.parentLots.forEach(p => areas(p, set));
  return set;
};

// All text and number formats for one language.
const helpersFor = lang => {
  const s = STRINGS[lang];
  return {
    s,
    kg: g => `${(Number(g ?? 0) / 1000).toLocaleString(s.locale, { maximumFractionDigits: 2 })} kg`,
    date: t =>
      t ? new Date(t * 1000).toLocaleString(s.locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }) : '',
    material: (m, name) =>
      String(m ?? '').startsWith('CUSTOM:')
        ? name || s.customType
        : s.material[m]
          ? `${s.material[m]} (${m})`
          : String(m ?? ''),
  };
};

// Links to the Solana explorer, folded away: most visitors only need the story above; anyone who
// wants to verify it (recycler, auditor, judge) opens this and checks the chain directly.
const renderProof = (n, h) => {
  const link = (href, label) => `<a href="${href}" target="_blank" rel="noopener">${esc(label)} ↗</a>`;
  const links = [
    link(explorer('address', n.address), h.s.lotData),
    n.deposit?.tx ? link(explorer('tx', n.deposit.tx), h.s.depositTx) : '',
    ...(n.handovers ?? []).map(x => link(explorer('tx', x.tx), `${h.s.handoverTx} ${h.date(x.createdAt)}`)),
    n.recycled?.tx ? link(explorer('tx', n.recycled.tx), h.s.recycledTx) : '',
  ].filter(Boolean);
  return `
        <details class="proof">
          <summary>${esc(h.s.proofTitle)}</summary>
          <p>${esc(h.s.proofText)}</p>
          <div class="links">${links.join('')}</div>
        </details>`;
};

const renderNode = (n, h) => {
  const { s } = h;
  const label = s.status[n.status] ?? n.status;
  const tone = TONE[n.status] ?? 'muted';
  const isDeposit = n.parentLots.length === 0;
  const kind = isDeposit ? s.kindDeposit : n.parentLots.length === 1 ? s.kindSplit : s.kindMerge;
  const confirm = n.confirmedBy === 'RESIDENT_PHONE' ? s.confirmedResident : s.confirmedOperator;
  return `
    <li>
      <div class="node">
        <div class="row">
          <span class="code">${esc(n.code)}</span>
          <span class="pill ${tone}">${esc(label)}</span>
        </div>
        <div class="row big">
          <strong>${h.kg(n.weightGrams)}</strong> <span class="mat">${esc(h.material(n.material, n.materialName))}</span>
          <span class="muted">${esc(kind)}</span>
        </div>
        <div class="meta">
          ${n.originAreaName ? `<span>📍 ${esc(n.originAreaName)}</span>` : ''}
          ${n.holderName ? `<span>${esc(s.heldBy)}: ${esc(n.holderName)}</span>` : ''}
          <span>${esc(h.date(n.createdAt))}</span>
          ${isDeposit ? `<span>${esc(confirm)}</span>` : ''}
          ${isDeposit && n.deposit?.bankName ? `<span>${esc(s.at)} ${esc(n.deposit.bankName)}</span>` : ''}
        </div>
        ${(n.handovers ?? [])
          .map(x => `<div class="hand">↪ ${esc(x.fromName)} → <b>${esc(x.toName)}</b> · ${esc(s.weighed)} ${h.kg(x.grams)} · ${esc(h.date(x.createdAt))}</div>`)
          .join('')}
        ${n.status === 'RECYCLED'
          ? `<div class="hand">♻ <b>${esc(s.recycledBy(n.holderName ?? '-'))}</b>${n.recycled?.at ? ` · ${esc(h.date(n.recycled.at))}` : ''}</div>`
          : ''}
        ${renderProof(n, h)}
      </div>
      ${n.parentLots.length ? `<ul>${n.parentLots.map(p => renderNode(p, h)).join('')}</ul>` : ''}
    </li>`;
};

// Landing summary: kg collected per kelurahan and material (by the bank sampah's kelurahan).
const renderStats = (stats, h) => {
  if (!stats?.length) return '';
  const { s } = h;
  const materials = [...new Set(stats.map(x => x.material))].sort();
  const materialNames = new Map(stats.filter(x => x.materialName).map(x => [x.material, x.materialName]));
  const byArea = new Map();
  stats.forEach(x => {
    const row = byArea.get(x.code) ?? { name: x.name ?? `#${x.code}`, grams: {}, total: 0, deposits: 0 };
    row.grams[x.material] = x.grams;
    row.total += x.grams;
    row.deposits += x.deposits;
    byArea.set(x.code, row);
  });
  const rows = [...byArea.values()].sort((a, b) => b.total - a.total);
  return `<h2>${esc(s.statsTitle)}</h2>
    <div class="table-wrap"><table>
      <thead><tr><th>${esc(s.kelurahan)}</th>${materials.map(m => {
        const custom = m.startsWith('CUSTOM:');
        return `<th>${esc(custom ? materialNames.get(m) ?? s.customType : s.material[m] ?? m)}<br><small>${esc(custom ? s.customType : m)}</small></th>`;
      }).join('')}<th>${esc(s.total)}</th><th>${esc(s.deposits)}</th></tr></thead>
      <tbody>${rows
        .map(
          r => `<tr><td>${esc(r.name)}</td>${materials.map(m => `<td>${r.grams[m] ? h.kg(r.grams[m]) : '-'}</td>`).join('')}
            <td><b>${h.kg(r.total)}</b></td><td>${r.deposits}</td></tr>`,
        )
        .join('')}</tbody>
    </table></div>`;
};

export const renderTracePage = ({ code, tree, stats, lang = 'id' }) => {
  const h = helpersFor(LANGS.includes(lang) ? lang : 'id');
  const { s } = h;
  const here = code ? `/t/${encodeURIComponent(code)}` : '/t';
  const switcher = LANGS.map(l =>
    l === lang ? `<b>${l.toUpperCase()}</b>` : `<a href="${here}?lang=${l}">${l.toUpperCase()}</a>`,
  ).join(' · ');
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Jejak ${esc(code || 'Plastik')}</title>
<style>
  :root { --primary:#1E7F55; --primary-soft:#E7F4EE; --dark:#0D0D0D; --muted:#6B7280; --border:#E3EEE8; --bg:#F7FAF8; --card:#fff; --warn:#B45309; --warn-soft:#FEF3C7; --info:#0A5EB0; --info-soft:#DAECF4; }
  @media (prefers-color-scheme: dark) { :root { --primary:#4CC38A; --primary-soft:#123326; --dark:#ECF3EF; --muted:#9AA8A0; --border:#243A2F; --bg:#0E1512; --card:#15201B; --warn:#F5B454; --warn-soft:#3A2A10; --info:#7DB7F0; --info-soft:#10273D; } }
  * { box-sizing: border-box; }
  body { margin:0; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background:var(--bg); color:var(--dark); }
  header { background:var(--primary); color:#fff; padding:20px 16px; }
  header .top { display:flex; align-items:baseline; gap:12px; }
  header h1 { margin:0; font-size:20px; flex:1; } header p { margin:4px 0 0; opacity:.85; font-size:14px; }
  .lang { font-size:13px; opacity:.9; white-space:nowrap; } .lang a { color:#fff; }
  main { max-width:760px; margin:0 auto; padding:16px; }
  form { margin-bottom:16px; }
  .field { display:flex; gap:8px; }
  input[aria-invalid="true"] { border-color:#DC2626; outline-color:#DC2626; }
  .form-error { margin:6px 2px 0; color:#DC2626; font-size:13px; }
  @media (prefers-color-scheme: dark) { .form-error { color:#F87171; } input[aria-invalid="true"] { border-color:#F87171; } }
  input { flex:1; min-width:0; padding:12px; border:1px solid var(--border); border-radius:8px; font-size:16px; background:var(--card); color:var(--dark); text-transform:uppercase; }
  button { padding:12px 16px; border:0; border-radius:8px; background:var(--primary); color:#fff; font-size:16px; cursor:pointer; }
  .summary { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:8px; margin-bottom:16px; }
  .stat { background:var(--card); border:1px solid var(--border); border-radius:12px; padding:12px; }
  .stat b { display:block; font-size:20px; } .stat span { color:var(--muted); font-size:13px; }
  ul { list-style:none; margin:0; padding-left:18px; border-left:2px solid var(--border); }
  main > ul { padding-left:0; border:0; }
  li { margin:10px 0; }
  .node { background:var(--card); border:1px solid var(--border); border-radius:12px; padding:12px; }
  .row { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
  .row.big { margin:6px 0; font-size:17px; }
  .code { font-family: ui-monospace, monospace; font-weight:600; letter-spacing:.5px; }
  .mat { background:var(--primary-soft); color:var(--primary); border-radius:4px; padding:1px 6px; font-size:13px; font-weight:600; }
  .pill { margin-left:auto; border-radius:99px; padding:2px 10px; font-size:12px; font-weight:600; }
  .pill.ok { background:var(--primary-soft); color:var(--primary); } .pill.warn { background:var(--warn-soft); color:var(--warn); }
  .pill.info { background:var(--info-soft); color:var(--info); } .pill.muted, .muted { color:var(--muted); }
  .meta { display:flex; flex-wrap:wrap; gap:4px 12px; color:var(--muted); font-size:13px; }
  .hand { margin-top:6px; font-size:13px; background:var(--primary-soft); border-radius:8px; padding:6px 8px; }
  a { color:var(--primary); }
  .proof { margin-top:8px; font-size:13px; color:var(--muted); }
  .proof summary { cursor:pointer; color:var(--primary); font-weight:600; list-style:none; padding:4px 0; }
  .proof summary::-webkit-details-marker { display:none; }
  .proof summary::after { content:' ▸'; } .proof[open] summary::after { content:' ▾'; }
  .proof p { margin:4px 0 6px; line-height:1.45; }
  .links { display:flex; flex-wrap:wrap; gap:6px 14px; }
  .note { color:var(--muted); font-size:13px; margin-top:24px; line-height:1.5; }
  h2 { font-size:17px; margin:24px 0 8px; }
  .table-wrap { overflow-x:auto; background:var(--card); border:1px solid var(--border); border-radius:12px; }
  table { width:100%; border-collapse:collapse; font-size:14px; }
  th, td { padding:8px 10px; text-align:left; border-bottom:1px solid var(--border); white-space:nowrap; }
  th { color:var(--muted); font-weight:600; font-size:12px; } tr:last-child td { border-bottom:0; }
  .empty { background:var(--card); border:1px dashed var(--border); border-radius:12px; padding:24px; text-align:center; color:var(--muted); }
</style>
</head>
<body>
<header>
  <div class="top"><h1>JejakPlastik</h1><span class="lang">${switcher}</span></div>
  <p>${esc(s.tagline)}</p>
</header>
<main>
  <form id="track" novalidate>
    <div class="field">
      <input name="c" placeholder="SMG-XXXX-XX" value="${esc(code)}" aria-label="${esc(s.codeLabel)}"
        aria-describedby="code-error" autocomplete="off" autocapitalize="characters" spellcheck="false">
      <button>${esc(s.track)}</button>
    </div>
    <p id="code-error" class="form-error" role="alert" hidden>${esc(s.codeRequired)}</p>
  </form>
  <script>
    // An empty code would open /t/ (nothing to track): say what is needed instead of leaving the page.
    (function () {
      var form = document.getElementById('track'), input = form.c, error = document.getElementById('code-error');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var code = input.value.trim();
        if (!code) { error.hidden = false; input.setAttribute('aria-invalid', 'true'); input.focus(); return; }
        location.href = '/t/' + encodeURIComponent(code) + '?lang=${lang}';
      });
      input.addEventListener('input', function () { error.hidden = true; input.removeAttribute('aria-invalid'); });
    })();
  </script>
  ${
    tree
      ? `<div class="summary">
           <div class="stat"><b>${h.kg(tree.weightGrams)}</b><span>${esc(h.material(tree.material, tree.materialName))} · ${esc(s.currentWeight)}</span></div>
           <div class="stat"><b>${countDeposits(tree)}</b><span>${esc(s.sourceDeposits(countDeposits(tree)))}</span></div>
           <div class="stat"><b>${esc([...areas(tree)].join(', ') || '-')}</b><span>${esc(s.originAreas)}</span></div>
         </div>
         <ul>${renderNode(tree, h)}</ul>`
      : `<div class="empty">${code ? s.notFound(esc(code)) : esc(s.enterCode)}</div>`
  }
  ${tree ? '' : renderStats(stats, h)}
  <p class="note">${esc(s.note)}</p>
</main>
</body>
</html>`;
};
