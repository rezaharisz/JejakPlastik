# JejakPlastik

**Plastic traceability on Solana, from household to recycler.** Built for Semarang, Indonesia.

A resident hands in sorted plastic at a *bank sampah* (community waste bank). The bank sampah weighs
it, and the resident confirms the deposit on their phone. From there the plastic moves in **Lots** to
a *pengepul* (collector) and then to a recycler. At every handover the receiver re-weighs the Lot and
both sides sign. Every handover code works only once, and every kilogram can be traced back to the
*kelurahan* (neighbourhood) it came from. Anyone can check a Lot on a public trace page.

Trace records live on Solana. Names, phone numbers, addresses and rupiah balances stay off-chain.
Residents and operators never hold SOL or see a wallet: the server pays every fee.

| | |
| --- | --- |
| Live demo | https://jejakplastik-production.up.railway.app (landing page; public trace page at [`/t`](https://jejakplastik-production.up.railway.app/t)) |
| Android APK | [Download from Google Drive](https://drive.google.com/file/d/1EO1GTvYvx9apS1_VfJCbow3FRVOyHflW/view?usp=sharing) (sideload; allow installing unknown apps) |
| Network | Solana **devnet** |

## Devnet deployment

| What | Address |
| --- | --- |
| **Program** | [`FdsC9rJL6rfsAZVPJqtzxXrcni4hXZhmGPs2nypyVh4T`](https://explorer.solana.com/address/FdsC9rJL6rfsAZVPJqtzxXrcni4hXZhmGPs2nypyVh4T?cluster=devnet) |
| Config (PDA) | [`AY8Cgh5JR8g7LJykwtGFnCJTzTx1gNiY7cFcaFuAF82d`](https://explorer.solana.com/address/AY8Cgh5JR8g7LJykwtGFnCJTzTx1gNiY7cFcaFuAF82d?cluster=devnet) |
| Admin (registers participants) | `AA7p8fpC7HaUnB1336beMN8maQvzM4gU2ZEQLmnF9nPa` |
| Fee payer (server) | `5ne1ypo9seHDAbYvurDVDzWpqjnUZb5dybPqBC2HUckc` |
| Upgrade authority | `CGPr3dusi3moF9pjm4r3cDpcipXxmSGsPXq2DRfRQoke` |

## How it works

```
resident ──deposit──▶ bank sampah ──handover──▶ pengepul ──handover──▶ recycler
            (both sign)            (re-weigh, both sign)   (re-weigh, both sign)
```

1. **Deposit.** The bank sampah scans the resident's QR, chooses an accepted plastic type and enters
   its weight. Bank Sampah users manage accepted types and per-kg prices in the app, and can add
   custom types or archive them without losing historical labels. Up to five types can be recorded
   per visit. Each type becomes its own Lot, recorded in one transaction the resident confirms on
   their phone. Savings are tracked separately per bank sampah, and each deposit keeps the price
   that was active when recorded.
2. **Merge / split.** Operators combine small Lots into one bigger Lot (or split one) before selling.
   A merged Lot keeps links to all its parent Lots.
3. **Handover.** The sender offers a Lot to a receiver with a one-time QR or typed short code. The
   receiver re-weighs: within 3% the Lot moves; beyond 3% it is **FLAGGED** until both sides resolve it.
4. **Trace.** Anyone opens a Lot's public page and sees the whole tree: which kelurahan, which banks,
   which handovers, with links to each transaction on Solana Explorer.

## Solana program

Rust, [Anchor](https://www.anchor-lang.com/) 1.2.2. Source: [program/programs/jejak_plastik/src/lib.rs](program/programs/jejak_plastik/src/lib.rs).

| Instruction | What it does |
| --- | --- |
| `initialize` | Creates the Config PDA with the admin key |
| `register_participant` | Admin registers a bank sampah, pengepul or recycler with its role and area |
| `create_deposit` | Bank sampah + resident create a Lot (weight, plastic type, kelurahan) |
| `offer_lot` / `cancel_offer` | Sender offers a Lot to a receiver with a one-time nonce |
| `accept_lot` | Receiver accepts with the re-weighed grams; more than 3% off sets FLAGGED |
| `resolve_flag` | Both sides agree or reject a flagged handover |
| `merge_lots` | Combines Lots into a new Lot that records its parents |
| `split_lot` | Splits a Lot into parts that record their parent |
| `mark_recycled` | Recycler closes the Lot's journey |

Accounts: `Config`, `Participant` (PDA per wallet), `Lot` (PDA per Lot id). A Lot's origin is a
`u32`: the 10-digit Kepmendagri kelurahan code packed reversibly as provinsi 7 bits | kab/kota 7 |
kecamatan 7 | kelurahan/desa 1 | number 10 (`packArea` / `unpackArea` in
[server/src/regions.js](server/src/regions.js)). `0xFFFFFFFF` means mixed areas after a merge.

The five built-in `Material` variants keep their existing on-chain tags. A custom type adds a
32-byte ID as a new, appended variant; its human-readable name stays in the server catalog. New
Lots therefore need 32 more allocated bytes. The source, generated IDL, and devnet program support
custom types. The upgraded devnet program, the hosted API and the current APK all support custom
types. The project is currently using devnet; no mainnet deployment has been made.

### Solana libraries used

- **Program:** `anchor-lang` (accounts, PDAs, constraints).
- **Server** ([server/src/chain.js](server/src/chain.js)): `@anchor-lang/core` (IDL client, instruction
  builders, account fetches), `@solana/web3.js` (connection, transactions, fee payer, partial signing),
  `tweetnacl` + `bs58` (signature checks).
- **App** ([mobile/src/utils/wallet](mobile/src/utils/wallet)): `tweetnacl` ed25519 keypair per phone,
  signs the transaction message the server builds; `bs58` addresses.

## Repository layout

| Folder | What |
| --- | --- |
| `program/` | Anchor program (Rust) |
| `server/` | Node.js API: fee payer, transaction builder, accounts, locations, public trace page |
| `mobile/` | React Native (Expo) Android app for residents, bank sampah, pengepul and recycler |
| `scripts/` | Toolchain setup (WSL) |

Code rules for the app: [mobile/STRUCTURE.md](mobile/STRUCTURE.md).

## Setup

To try the app, the quickest way is the **live demo** and **APK** above. To run everything yourself,
follow the steps below.

> **Why you deploy your own copy:** registering participants needs the admin key, and that key is
> kept on our server, not in git. So a fresh clone deploys its own program to devnet (about 10 minutes).

### Prerequisites

| Tool | Version | For |
| --- | --- | --- |
| Node.js | 24 (tested on 24.16) | server, app |
| Rust + Solana CLI + Anchor | Anchor 1.2.2 | program (on Windows: inside WSL Ubuntu) |
| Android Studio | SDK + an emulator, JDK 17 | app |

On Windows, install the Solana toolchain into WSL once:

```sh
wsl -d Ubuntu -- bash /mnt/d/Projects/JejakPlastik/scripts/setup-wsl.sh
```

It installs build tools, Rust, the Solana CLI, Anchor 1.2.2 (via `avm`), points the CLI at devnet and
creates a deployer key at `~/.config/solana/id.json`. On macOS/Linux, run the same script directly.
(Change the `/mnt/d/Projects/JejakPlastik` path in the commands below to where you cloned the repo.)

### 1. Build and deploy the program

```sh
cd program
anchor build            # creates target/deploy/jejak_plastik-keypair.json (your program id)
anchor keys sync        # writes your program id into lib.rs and Anchor.toml
anchor build
solana airdrop 2        # or https://faucet.solana.com; a deploy needs about 3 SOL
solana program deploy --url devnet --program-id target/deploy/jejak_plastik-keypair.json target/deploy/jejak_plastik.so
```

From Windows, wrap each command: `wsl -d Ubuntu -- bash -lc "cd /mnt/d/Projects/JejakPlastik/program && anchor build"`.

### 2. Start the API server

```sh
cd server
npm install
cp .env.example .env              # set RPC_URL (devnet; the public https://api.devnet.solana.com works)
npm run sync-idl                  # copies the IDL (with your program id) from program/target
node scripts/init-chain.js        # creates server/data/fee-payer.json + admin.json, prints the fee payer
solana airdrop 2 <FEE_PAYER> --url devnet
node scripts/init-chain.js        # run again: initializes Config with your admin key
npm start                         # http://localhost:8787
```

Keys in `server/data/` are git-ignored. Check it runs: `http://localhost:8787/health`, the landing
page at `http://localhost:8787/` and the public trace page at `http://localhost:8787/t`.

Landing page extras (optional): set `APK_URL` in `.env`, or drop the
release APK at `server/public/jejakplastik.apk` (git-ignored). Screenshots placed in
`server/public/screens/` (png/jpg/webp, shown in file-name order) appear in an "App" section.

Tests: `npm run e2e` (whole Lot flow on chain; local validator by default, or set
`RPC_URL=https://api.devnet.solana.com`), `node scripts/api-e2e.js` and `node scripts/backup-e2e.js`
(API, with the server running).

### 3. Run the Android app

Native build (no Expo Go).

```sh
cd mobile
npm install
npm run android:setup:staging   # generates android/ for "JejakPlastik Beta" (com.rezadev.jejakplastikbeta)
npm run android                 # builds, installs and opens on the emulator / connected phone
```

- The emulator reaches the server on your PC at `http://10.0.2.2:8787` (the staging default).
- On a real phone, put your PC's Wi-Fi address in `mobile/.env.local`, e.g.
  `EXPO_PUBLIC_API_URL=http://192.168.1.37:8787` (find it with `ipconfig` / `ip addr`).
- `npm run android:setup:prod` builds "JejakPlastik" (`com.rezadev.jejakplastik`) instead.
- `npm start` runs Metro only, when the app is already installed and only JS changed.
- `npm run android:release` builds a release APK (JS bundled in, no Metro) for the flavor set up
  last, into `mobile/dist/`. It is signed with the debug key: fine for demo phones, not for the Play
  Store. For the hosted server: `npm run android:setup:prod`, then `npm run android:release`.
- `npm run set-version` adds 1 to the build number (Android versionCode / iOS buildNumber);
  `npm run set-version -- 1.1.0` sets the app version instead, and `--build <n>` sets the build
  number. Run the setup command again afterwards.
- `npm run clean:android` removes `android/` to start over. `android/` and `.native-config.json`
  are generated; change `app.config.js` and rerun the setup command.
- Run Metro from a normal terminal. With `CI=1` Metro does not watch files.

### Trying the flow

1. Sign up one phone (or emulator) as **Bank sampah** and another as **Resident**, both with a real
   kelurahan (e.g. Kota Semarang → Tembalang → Kedungmundu).
2. Bank sampah: scan the resident's QR (Home → My QR), enter weights per plastic type. The resident
   confirms on their phone.
3. Sign up a **Pengepul**, hand a Lot over by QR or short code, accept with the re-weighed weight.
4. Open the Lot's trace in the app or at `http://<server>/t/<code>`, and follow the Explorer links.

### Daily use and troubleshooting

Start the server first (`cd server && npm start`), then the app (`cd mobile && npm start`). If the
server is not running, the location picker shows "Could not load the list" and other screens show
network errors.

Stop with `Ctrl+C`. If port 8787 or 8081 is still taken (Windows PowerShell):

```powershell
Get-NetTCPConnection -LocalPort 8787 -State Listen | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }   # server
Get-NetTCPConnection -LocalPort 8081 -State Listen | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }   # Metro
```

Redeploy after a program change:

```sh
cd program && anchor build && solana program deploy --url devnet --program-id target/deploy/jejak_plastik-keypair.json target/deploy/jejak_plastik.so
cd ../server && npm run sync-idl
```

## Locations

Provinsi → kabupaten/kota → kecamatan → kelurahan/desa use the official Kepmendagri codes (e.g.
`33.74.10.1009` = Kedungmundu, Kec. Tembalang, Kota Semarang), from the free
[wilayah.id](https://wilayah.id) API. The server caches them in SQLite (`/regions?parent=`). The app
caches them again in WatermelonDB, so the picker works offline after the first load.

## Wallet design

Each phone creates an ed25519 keypair on first launch and keeps it in SecureStore (no seed phrase).
The server builds every transaction and pays the fee; phones only sign the message.

The key is the account. **Keluar** (sign out) deletes the key from the phone; the account stays on
the server and on Solana. **Signing in** on any phone uses phone number + password (8+ characters):

- On the phone, `scrypt(password, random salt)` gives two values: one locks the wallet key
  (`nacl.secretbox`), the other is an auth token.
- The server stores the phone number, salt, locked key and `sha256(auth token)`, never the password or
  the key. It hands out the locked key only for the right token, with 5 tries and then a 15-minute lock.
- Attaching a backup to a number needs a signature from the wallet itself, and one number belongs to
  one account.

**Signed API requests.** The phone signs every API call with the same wallet key (method, path,
time and a hash of the body; [server/src/auth.js](server/src/auth.js)). The server only accepts a
deposit from its bank sampah, an offer or merge from the Lot's holder, an accept from the receiver,
and so on; a resident's deposits, a bank's history and anyone's handovers can only be read by their
owner. Others reading a profile see the role, name and kelurahan, never the phone number, street
address or balance. Signatures older than 10 minutes, or sent twice, are refused. Public data (trace
pages, Lots, which are on Solana anyway, location lists) stays open.

## Honest limits

- Solana proves who signed what and that a code was used once. It does not prove the plastic existed
  or that the scale was honest. Re-weighing at every handover with the 3% flag catches mismatches;
  collusion and resale loops remain, so a real product needs spot checks and audits.
