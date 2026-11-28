// Landing page at '/': what JejakPlastik is, how it works, APK download, "Track a Lot" box.
// Indonesian and English like the trace page (same pageLang rules). Links come from .env:
// APK_URL, VIDEO_URL, REPO_URL. Without APK_URL, server/public/jejakplastik.apk is used if it exists.
// Screenshots: any .png/.jpg/.webp in server/public/screens/, shown in file-name order.
import { existsSync, readdirSync } from 'node:fs';
import { LANGS } from './trace-page.js';
import { PROGRAM_ID } from './chain.js';

const PUBLIC_DIR = new URL('../public/', import.meta.url);

const STRINGS = {
  id: {
    locale: 'id-ID',
    title: 'JejakPlastik: jejak plastik dari rumah sampai pendaur ulang',
    badge: 'Dibangun di Solana · devnet',
    headline: 'Setiap kilo plastik punya jejak.',
    lead:
      'Nasabah menyetor plastik di bank sampah, lalu plastik berpindah ke pengepul dan pendaur ulang. Di setiap serah terima, plastik ditimbang ulang dan kedua pihak menandatangani di HP. Siapa saja bisa melacak satu Lot sampai ke kelurahan asalnya.',
    download: 'Unduh APK Android',
    downloadSoon: 'APK segera tersedia',
    trackCta: 'Lacak Lot',
    watch: 'Tonton demo',
    numbersTitle: 'Sejauh ini',
    kgCollected: 'plastik tercatat',
    deposits: 'setoran',
    areas: 'kelurahan',
    howTitle: 'Cara kerjanya',
    flowNotes: ['setor, konfirmasi di HP', 'timbang per jenis → Lot', 'timbang ulang · 2 tanda tangan', 'timbang ulang · didaur ulang'],
    steps: [
      ['Nasabah', 'Memilah plastik di rumah dan membawanya ke bank sampah. Setoran dikonfirmasi di HP nasabah sendiri.'],
      ['Bank sampah', 'Menimbang tiap jenis plastik. Setiap jenis menjadi satu Lot di Solana, lengkap dengan berat dan kelurahan asal.'],
      ['Pengepul', 'Menerima Lot lewat QR atau kode sekali pakai, menimbang ulang, lalu menggabungkan Lot kecil menjadi satu.'],
      ['Pendaur ulang', 'Menimbang ulang saat menerima dan menandai Lot sudah didaur ulang. Rantainya tertutup.'],
    ],
    trustTitle: 'Kenapa bisa dipercaya',
    trust: [
      ['Dua tanda tangan', 'Pengirim dan penerima sama-sama menandatangani setiap serah terima. Tidak ada yang bisa memindahkan Lot sendirian.'],
      ['Kode sekali pakai', 'Kode serah terima hanya berlaku sekali, jadi satu Lot tidak bisa dijual dua kali.'],
      ['Timbang ulang, selisih ditandai', 'Penerima menimbang ulang. Selisih lebih dari 3% membuat Lot ditandai sampai kedua pihak menyelesaikannya.'],
      ['Data pribadi tetap di luar', 'Nama, nomor HP, alamat dan saldo rupiah tidak pernah disimpan di blockchain.'],
      ['Tanpa kripto untuk pengguna', 'Nasabah dan operator tidak perlu SOL atau dompet. Server membayar biaya transaksi.'],
      ['Bisa dicek siapa saja', 'Setiap Lot dan transaksinya bisa dibuka di Solana Explorer, tanpa lewat server JejakPlastik.'],
    ],
    screensTitle: 'Aplikasinya',
    trackTitle: 'Lacak sebuah Lot',
    trackText: 'Masukkan kode yang tertulis di struk atau karung, misalnya SMG-7K2P-4A.',
    codeLabel: 'Kode lot',
    track: 'Lacak',
    codeRequired: 'Masukkan kode lot, mis. SMG-7K2P-4A',
    allAreas: 'Lihat ringkasan per kelurahan',
    chainTitle: 'Di Solana',
    chainText:
      'Program Anchor (Rust) menyimpan Peserta dan Lot: jenis plastik, berat, kelurahan asal, pemegang saat ini, serta Lot induk setelah digabung atau dipecah.',
    programLabel: 'Alamat program (devnet)',
    limitsTitle: 'Batasannya, terus terang',
    limits:
      'Blockchain membuktikan siapa menandatangani apa dan bahwa kode hanya dipakai sekali. Blockchain tidak membuktikan plastiknya ada atau timbangannya jujur; karena itu penerima menimbang ulang di setiap serah terima. Ini purwarupa hackathon di devnet.',
    source: 'Kode sumber',
    footer: 'Dibuat untuk Semarang.',
  },
  en: {
    locale: 'en-GB',
    title: 'JejakPlastik: tracing plastic from home to recycler',
    badge: 'Built on Solana · devnet',
    headline: 'Every kilo of plastic leaves a trace.',
    lead:
      "Residents hand in plastic at a bank sampah (community waste bank), and it moves on to a collector and a recycler. At every handover the plastic is re-weighed and both sides sign on their phones. Anyone can trace a Lot back to the neighbourhood it came from.",
    download: 'Download Android APK',
    downloadSoon: 'APK coming soon',
    trackCta: 'Track a Lot',
    watch: 'Watch the demo',
    numbersTitle: 'So far',
    kgCollected: 'of plastic recorded',
    deposits: 'deposits',
    areas: 'kelurahan',
    howTitle: 'How it works',
    flowNotes: ['hands in, confirms on phone', 'weighs each type → Lot', 're-weighs · 2 signatures', 're-weighs · recycled'],
    steps: [
      ['Resident', 'Sorts plastic at home and brings it to the bank sampah. The deposit is confirmed on their own phone.'],
      ['Bank sampah', 'Weighs each plastic type. Each type becomes a Lot on Solana with its weight and kelurahan of origin.'],
      ['Pengepul (collector)', 'Receives Lots by QR or a one-time code, re-weighs them, and merges small Lots into one.'],
      ['Recycler', 'Re-weighs on arrival and marks the Lot as recycled. The chain is closed.'],
    ],
    trustTitle: 'Why you can trust it',
    trust: [
      ['Two signatures', 'Sender and receiver both sign every handover. Nobody can move a Lot alone.'],
      ['One-time codes', 'A handover code works once, so the same Lot cannot be sold twice.'],
      ['Re-weighed, mismatches flagged', 'The receiver re-weighs. More than 3% off flags the Lot until both sides resolve it.'],
      ['Personal data stays off-chain', 'Names, phone numbers, addresses and rupiah balances are never stored on the blockchain.'],
      ['No crypto for users', 'Residents and operators need no SOL and no wallet app. The server pays the fees.'],
      ['Anyone can verify', 'Every Lot and transaction opens in Solana Explorer, without going through our server.'],
    ],
    screensTitle: 'The app',
    trackTitle: 'Track a Lot',
    trackText: 'Enter the code printed on the receipt or the sack, e.g. SMG-7K2P-4A.',
    codeLabel: 'Lot code',
    track: 'Track',
    codeRequired: 'Enter a Lot code, e.g. SMG-7K2P-4A',
    allAreas: 'See totals per kelurahan',
    chainTitle: 'On Solana',
    chainText:
      'An Anchor (Rust) program stores Participants and Lots: plastic type, weight, kelurahan of origin, current holder, and parent Lots after a merge or split.',
    programLabel: 'Program address (devnet)',
    limitsTitle: 'Honest limits',
    limits:
      'The blockchain proves who signed what and that each code was used once. It does not prove the plastic exists or that a scale is honest; that is why the receiver re-weighs at every handover. This is a hackathon prototype on devnet.',
    source: 'Source code',
    footer: 'Made for Semarang.',
  },
};

const esc = v =>
  String(v ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

// Same shapes as mobile/src/assets/app-icons/logo-mark.js (green bottle, white trail, yellow end).
const LOGO = `<svg viewBox="122 120 780 780" width="40" height="40" aria-hidden="true" class="logo">
  <g>
  <rect x="452" y="120" width="120" height="70" rx="18" fill="currentColor"/>
  <rect x="436" y="200" width="152" height="24" rx="12" fill="currentColor"/>
  <path d="M470 222 H554 V262 C554 300 680 318 680 400 V520 C680 548 662 560 662 590 C662 620 680 632 680 660 V836 Q680 900 616 900 H408 Q344 900 344 836 V660 C344 632 362 620 362 590 C362 560 344 548 344 520 V400 C344 318 470 300 470 262 Z" fill="currentColor"/>
  <path d="M420 822 C420 752 604 772 604 702 C604 612 512 572 512 452" fill="none" stroke="var(--logo-trail)" stroke-width="24" stroke-linecap="round" stroke-dasharray="0.1 44" stroke-dashoffset="-42"/>
  <circle cx="420" cy="822" r="34" fill="var(--logo-trail)"/><circle cx="604" cy="702" r="34" fill="var(--logo-trail)"/>
  <circle cx="512" cy="446" r="54" fill="#F2B705" stroke="var(--logo-trail)" stroke-width="16"/>
  </g></svg>`;

const apkHref = () => {
  if (process.env.APK_URL) return process.env.APK_URL;
  return existsSync(new URL('jejakplastik.apk', PUBLIC_DIR)) ? '/jejakplastik.apk' : '';
};

const screenshots = () => {
  try {
    return readdirSync(new URL('screens/', PUBLIC_DIR))
      .filter(f => /\.(png|jpe?g|webp)$/i.test(f))
      .sort();
  } catch {
    return [];
  }
};

/** stats: rows from kelurahanStats() ({ code, grams, deposits }) */
export const renderLandingPage = ({ stats = [], lang = 'id' }) => {
  const l = LANGS.includes(lang) ? lang : 'id';
  const s = STRINGS[l];
  const apk = apkHref();
  const video = process.env.VIDEO_URL ?? '';
  const repo = process.env.REPO_URL ?? '';
  const shots = screenshots();

  const grams = stats.reduce((sum, r) => sum + r.grams, 0);
  const deposits = stats.reduce((sum, r) => sum + r.deposits, 0);
  const areaCount = new Set(stats.map(r => r.code)).size;
  const kg = (grams / 1000).toLocaleString(s.locale, { maximumFractionDigits: grams >= 100000 ? 0 : 1 });
  const num = n => n.toLocaleString(s.locale);

  const switcher = LANGS.map(x => (x === l ? `<b>${x.toUpperCase()}</b>` : `<a href="/?lang=${x}">${x.toUpperCase()}</a>`)).join(' · ');
  const explorer = `https://explorer.solana.com/address/${PROGRAM_ID.toBase58()}?cluster=devnet`;

  return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>JejakPlastik</title>
<meta name="description" content="${esc(s.title)}">
<meta property="og:title" content="JejakPlastik">
<meta property="og:description" content="${esc(s.headline)} ${esc(s.badge)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  :root { --primary:#1E7F55; --primary-strong:#0F3D2A; --primary-soft:#E7F4EE; --accent:#F2B705; --dark:#0D0D0D; --muted:#5B6660; --border:#E3EEE8; --bg:#F7FAF8; --card:#fff; --danger:#DC2626; --logo-trail:#fff; }
  @media (prefers-color-scheme: dark) { :root { --primary:#4CC38A; --primary-strong:#0B2A1D; --primary-soft:#123326; --dark:#ECF3EF; --muted:#9AA8A0; --border:#243A2F; --bg:#0E1512; --card:#15201B; --danger:#F87171; --logo-trail:#0E1512; } }
  * { box-sizing:border-box; }
  html { scroll-behavior:smooth; }
  body { margin:0; font-family:Poppins, system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background:var(--bg); color:var(--dark); line-height:1.55; }
  a { color:var(--primary); }
  .wrap { max-width:1040px; margin:0 auto; padding:0 16px; }
  nav { display:flex; align-items:center; gap:10px; padding:14px 0; }
  nav .brand { display:flex; align-items:center; gap:10px; font-weight:700; font-size:18px; color:var(--dark); text-decoration:none; flex:1; }
  .logo { color:var(--primary); flex:none; }
  nav .lang { font-size:14px; color:var(--muted); white-space:nowrap; }
  .hero { padding:40px 0 48px; display:grid; gap:32px; grid-template-columns:1.2fr .8fr; align-items:center; }
  .badge { display:inline-block; background:var(--primary-soft); color:var(--primary); font-weight:600; font-size:13px; border-radius:99px; padding:4px 12px; }
  h1 { font-size:clamp(30px, 5.5vw, 48px); line-height:1.12; margin:14px 0 14px; letter-spacing:-.5px; }
  .lead { font-size:17px; color:var(--muted); margin:0 0 24px; max-width:58ch; }
  .ctas { display:flex; flex-wrap:wrap; gap:10px; }
  .btn { display:inline-flex; align-items:center; gap:8px; padding:12px 18px; border-radius:10px; font-weight:600; font-size:15px; text-decoration:none; border:1.5px solid var(--primary); }
  .btn.primary { background:var(--primary); color:#fff; } .btn.ghost { color:var(--primary); background:transparent; }
  @media (prefers-color-scheme: dark) { .btn.primary { color:#0E1512; } }
  .btn.disabled { opacity:.55; pointer-events:none; }
  .flow { background:linear-gradient(160deg, #26985F, #0F3D2A); color:#fff; border-radius:20px; padding:22px; }
  .flow ol { list-style:none; margin:0; padding:0; }
  .flow li { display:flex; gap:12px; align-items:center; padding:10px 0; position:relative; font-weight:600; }
  .flow li + li::before { content:''; position:absolute; left:17px; top:-10px; height:20px; border-left:2px dotted rgba(255,255,255,.6); }
  .flow .dot { width:36px; height:36px; border-radius:50%; background:rgba(255,255,255,.16); display:grid; place-items:center; font-size:18px; flex:none; }
  .flow li:last-child .dot { background:var(--accent); }
  .flow small { display:block; font-weight:400; opacity:.8; font-size:12px; }
  section { padding:40px 0; }
  h2 { font-size:clamp(22px, 3.5vw, 28px); margin:0 0 18px; }
  .numbers { display:grid; grid-template-columns:repeat(3, 1fr); gap:12px; }
  .num { background:var(--card); border:1px solid var(--border); border-radius:14px; padding:16px; }
  .num b { display:block; font-size:clamp(22px, 4vw, 32px); color:var(--primary); }
  .num span { color:var(--muted); font-size:14px; }
  .steps { display:grid; grid-template-columns:repeat(4, 1fr); gap:12px; counter-reset:step; }
  .card { background:var(--card); border:1px solid var(--border); border-radius:14px; padding:18px; }
  .card h3 { margin:0 0 6px; font-size:16px; }
  .card p { margin:0; color:var(--muted); font-size:14px; }
  .steps .card::before { counter-increment:step; content:counter(step); display:grid; place-items:center; width:30px; height:30px; border-radius:50%; background:var(--primary-soft); color:var(--primary); font-weight:700; margin-bottom:10px; }
  .trust { display:grid; grid-template-columns:repeat(3, 1fr); gap:12px; }
  .trust .card h3::before { content:'✓ '; color:var(--primary); }
  .shots { display:flex; gap:14px; overflow-x:auto; padding-bottom:8px; scroll-snap-type:x mandatory; }
  .shots img { height:440px; max-height:70vh; border-radius:18px; border:1px solid var(--border); scroll-snap-align:start; background:var(--card); }
  .track { background:var(--card); border:1px solid var(--border); border-radius:18px; padding:22px; }
  .track p { color:var(--muted); margin:0 0 14px; }
  .field { display:flex; gap:8px; }
  input { flex:1; min-width:0; padding:12px; border:1px solid var(--border); border-radius:10px; font:inherit; font-size:16px; background:var(--bg); color:var(--dark); text-transform:uppercase; }
  input[aria-invalid="true"] { border-color:var(--danger); outline-color:var(--danger); }
  button { padding:12px 18px; border:0; border-radius:10px; background:var(--primary); color:#fff; font:inherit; font-weight:600; font-size:16px; cursor:pointer; }
  @media (prefers-color-scheme: dark) { button { color:#0E1512; } }
  .form-error { margin:6px 2px 0; color:var(--danger); font-size:13px; }
  .track .more { display:inline-block; margin-top:12px; font-size:14px; }
  .chain code { font-family:ui-monospace, monospace; font-size:13px; word-break:break-all; background:var(--primary-soft); color:var(--primary); padding:2px 6px; border-radius:6px; }
  .chain p { color:var(--muted); margin:0 0 10px; max-width:70ch; }
  .limits { color:var(--muted); font-size:14px; max-width:75ch; }
  footer { border-top:1px solid var(--border); padding:20px 0 32px; color:var(--muted); font-size:14px; display:flex; flex-wrap:wrap; gap:8px 18px; }
  footer .grow { flex:1; }
  @media (max-width: 820px) {
    .hero { grid-template-columns:1fr; padding-top:20px; }
    .steps { grid-template-columns:repeat(2, 1fr); }
    .trust { grid-template-columns:1fr 1fr; }
  }
  @media (max-width: 520px) {
    .steps, .trust { grid-template-columns:1fr; }
    .numbers { gap:8px; } .num { padding:12px 10px; } .num span { font-size:12px; }
    .field { flex-direction:column; }
    .shots img { height:380px; }
  }
</style>
</head>
<body>
<div class="wrap">
  <nav>
    <a class="brand" href="/?lang=${l}">${LOGO}JejakPlastik</a>
    <span class="lang">${switcher}</span>
  </nav>

  <div class="hero">
    <div>
      <span class="badge">${esc(s.badge)}</span>
      <h1>${esc(s.headline)}</h1>
      <p class="lead">${esc(s.lead)}</p>
      <div class="ctas">
        ${
          apk
            ? `<a class="btn primary" href="${esc(apk)}" download>⬇ ${esc(s.download)}</a>`
            : `<span class="btn primary disabled" aria-disabled="true">${esc(s.downloadSoon)}</span>`
        }
        <a class="btn ghost" href="#track">${esc(s.trackCta)}</a>
        ${video ? `<a class="btn ghost" href="${esc(video)}" target="_blank" rel="noopener">▶ ${esc(s.watch)}</a>` : ''}
      </div>
    </div>
    <div class="flow" aria-label="${esc(s.howTitle)}">
      <ol>
        ${s.steps
          .map(([who], i) => `<li><span class="dot">${['🏠', '⚖️', '🚚', '♻️'][i]}</span><span>${esc(who)}<small>${esc(s.flowNotes[i])}</small></span></li>`)
          .join('')}
      </ol>
    </div>
  </div>
</div>

${
  deposits
    ? `<section><div class="wrap">
  <h2>${esc(s.numbersTitle)}</h2>
  <div class="numbers">
    <div class="num"><b>${kg} kg</b><span>${esc(s.kgCollected)}</span></div>
    <div class="num"><b>${num(deposits)}</b><span>${esc(s.deposits)}</span></div>
    <div class="num"><b>${num(areaCount)}</b><span>${esc(s.areas)}</span></div>
  </div>
</div></section>`
    : ''
}

<section><div class="wrap">
  <h2>${esc(s.howTitle)}</h2>
  <div class="steps">
    ${s.steps.map(([who, what]) => `<div class="card"><h3>${esc(who)}</h3><p>${esc(what)}</p></div>`).join('')}
  </div>
</div></section>

<section><div class="wrap">
  <h2>${esc(s.trustTitle)}</h2>
  <div class="trust">
    ${s.trust.map(([t, d]) => `<div class="card"><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join('')}
  </div>
</div></section>

${
  shots.length
    ? `<section><div class="wrap">
  <h2>${esc(s.screensTitle)}</h2>
  <div class="shots">${shots.map(f => `<img src="/screens/${encodeURIComponent(f)}" alt="" loading="lazy">`).join('')}</div>
</div></section>`
    : ''
}

<section id="track"><div class="wrap">
  <div class="track">
    <h2>${esc(s.trackTitle)}</h2>
    <p>${esc(s.trackText)}</p>
    <form id="track-form" novalidate>
      <div class="field">
        <input name="c" placeholder="SMG-XXXX-XX" aria-label="${esc(s.codeLabel)}" aria-describedby="code-error"
          autocomplete="off" autocapitalize="characters" spellcheck="false">
        <button>${esc(s.track)}</button>
      </div>
      <p id="code-error" class="form-error" role="alert" hidden>${esc(s.codeRequired)}</p>
    </form>
    <a class="more" href="/t?lang=${l}">${esc(s.allAreas)} →</a>
  </div>
</div></section>

<section class="chain"><div class="wrap">
  <h2>${esc(s.chainTitle)}</h2>
  <p>${esc(s.chainText)}</p>
  <p>${esc(s.programLabel)}: <a href="${explorer}" target="_blank" rel="noopener"><code>${PROGRAM_ID.toBase58()}</code> ↗</a></p>
  <h2 style="margin-top:28px">${esc(s.limitsTitle)}</h2>
  <p class="limits">${esc(s.limits)}</p>
</div></section>

<div class="wrap">
  <footer>
    <span class="grow">JejakPlastik · ${esc(s.footer)}</span>
    ${repo ? `<a href="${esc(repo)}" target="_blank" rel="noopener">GitHub · ${esc(s.source)}</a>` : ''}
    ${video ? `<a href="${esc(video)}" target="_blank" rel="noopener">${esc(s.watch)}</a>` : ''}
    <a href="${explorer}" target="_blank" rel="noopener">Solana Explorer</a>
  </footer>
</div>

<script>
  (function () {
    var form = document.getElementById('track-form'), input = form.c, error = document.getElementById('code-error');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var code = input.value.trim();
      if (!code) { error.hidden = false; input.setAttribute('aria-invalid', 'true'); input.focus(); return; }
      location.href = '/t/' + encodeURIComponent(code) + '?lang=${l}';
    });
    input.addEventListener('input', function () { error.hidden = true; input.removeAttribute('aria-invalid'); });
  })();
</script>
</body>
</html>`;
};
