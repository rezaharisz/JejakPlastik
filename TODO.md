# JejakPlastik: what's left

Deadline: **Sunday 29 Nov 2026, 13:00 WIB**. Updated: Fri 27 Nov 2026, 17:30.

**Note:** run Metro from a normal terminal (`npm run android` / `npm start`). With `CI=1` Metro
does not watch files, so edits never reach the app (that caused the earlier "stale code" problems).

**Note:** accounts made before the location change (e.g. "rezar") have no real kelurahan. Make new
test accounts; the demo seed will create clean data anyway.

Order of work: top to bottom. Tick items as they land; move anything cut to "Not doing".

## In progress

- [x] **Real locations** (provinsi → kab/kota → kecamatan → kelurahan)
  - [x] Server: `/regions?parent=` from wilayah.id (Kepmendagri 2025 codes), cached in SQLite
  - [x] On-chain area code: kelurahan code packed into the program's u32 (reversible, all provinces fit)
  - [x] App: regions cached in WatermelonDB, lists in Redux (`RegionReducer`), picker with
        `BottomSheetListing` (ported from scwms-app) in onboarding, Jawa Tengah / Kota Semarang preselected
  - [x] Real names in home, profile, deposit, Lot detail, receivers, trace, public page, stats
  - [x] Removed the 3 made-up demo kelurahan; API test uses real Semarang codes and passes
  - [x] Native rebuild with WatermelonDB + Reanimated + bottom sheet; picker tested on the emulator
        (search, Kota Semarang → Tembalang → Kedungmundu). Build fixes: WatermelonDB patch for AGP 9
        (`patches/`), CMake 3.31.6 for all native modules (`plugins/withCmakeVersion.js`)
  - [x] Full address typed by the user: postal code (optional, after kelurahan), then full address
        (required). RT/RW fields dropped. Stored only on the server, shown in Profile; never on-chain
  - [x] Postal code check fixed (regex was `^d{5}$`, so every 5-digit code was rejected)
  - [x] Password (8+ characters) instead of 6-digit PIN for sign-in on another phone; same scrypt backup
  - [x] Create an account on the emulator with a real kelurahan and address (your test)
  - [x] UI pass: More tab (replaces Profile tab) with profile summary, change password, sign out
        (no confirm); Profile page (read-only); Change password as its own page; resident QR
        in a modal from Home (QR tab removed); fixed back header on pushed pages; full-screen
        loading overlay; sign-in skips the "replace account" pop-up unless the old account has no
        password; Back closes the location sheet
  - [x] QR scanner as a full-screen modal (camera, flashlight, choose from gallery)
  - [x] Plastic types shown by everyday name with a short "e.g." line (app + public trace page)
  - [x] One deposit, several plastic types: each type is its own Lot, all in ONE transaction, so the
        resident confirms once (5 types = 952 of 1232 bytes, simulated on devnet). Tested on the
        emulator with operator confirm; resident-phone confirm needs two phones (two-device test)
  - [x] Bank sampah tabs: Home | Deposits (history, one row per deposit, reopen the receipt) | More;
        pengepul/recycler keep Home | Scan | More
  - [x] In-app web page for links (public trace page, Solana explorer) with refresh; added
        `react-native-webview` (native, needs the release APK rebuilt)
  - [x] Public trace page in Bahasa Indonesia + English (?lang=, else browser language; ID · EN
        switch); Solana links folded under "Bukti di Solana"; empty code shows a message, no 404

## Next

- [ ] **Demo seed data**: script that creates a bank sampah per kelurahan, a pengepul and a recycler,
      ~12 deposits across 3 real Semarang kelurahan, merges and handovers, so the trace tree looks real
- [ ] **Two-device test** of the whole flow in the app: deposit → resident confirms → merge →
      hand over (QR and typed code) → accept with re-weigh → flag case → trace
- [x] **Host the server**: Railway, https://jejakplastik-production.up.railway.app (volume at /data,
      keys in FEE_PAYER_KEY / ADMIN_KEY). Original note: so other phones and judges can reach it (Cloudflare tunnel or Render/Fly.io);
      public trace links must work outside our Wi-Fi
- [ ] **Release APK** pointing at the hosted server (HTTPS), installable on demo phones.
      Check cold start: no black screen after the splash (in debug it's black while the 16 MB bundle
      loads from Metro, because Android drops the splash after ~5 s; release has the bundle built in)
- [x] **Landing page** at `/` (`server/src/landing-page.js`). Still to do: set APK_URL / VIDEO_URL /
      REPO_URL in `.env` (or drop the APK in `server/public/`), add screenshots to `server/public/screens/`.
      Original plan: for the showcase (after hosting + release APK): what JejakPlastik is, how it
      works (resident → bank sampah → pengepul → recycler, every step on Solana), screenshots,
      **Download Android APK** button (link to the release APK), "Track a Lot" box (→ `/t`), link to
      the demo video and GitHub. Bahasa Indonesia + English like the trace page. Simplest: serve it
      from the same server at `/` (now redirects to `/t`), so judges get one URL
- [ ] **Demo video** (3 minutes, script in the draft, section 15)
- [ ] **Pitch deck**
- [ ] **README final pass**: setup, devnet addresses, honest limits, screenshots
- [ ] **Public GitHub repo**: create, push, set REPO_URL on Railway (submission requirement)

## Optional (cut first if short on time)

- [ ] Photo of the scale on deposit (hash stored on the Lot)
- [ ] Resident merges own deposits before handing in
- [ ] Split into 3–10 parts (now 2)
- [ ] Language switch in the app (now follows the phone)
- [ ] Hide the footer button while the keyboard is open

## Done

- [x] Solana program (deposit, offer, accept with 3% tolerance, cancel, flag/resolve, merge, split), deployed to devnet
- [x] Server: fee payer, API, short codes, handover history, public trace page with kelurahan summary
- [x] App flows for all roles: onboarding, member QR, scan (QR + typed code), deposit with resident
      confirmation, receipts + WhatsApp share, Lots, merge, hand over, accept + re-weigh, flags, split, trace
- [x] Password sign-in on any phone; Keluar deletes the key from the phone (password brings it back); no separate remove-account
- [x] Logo, app icons (prod + BETA), splash
- [x] Native builds like scwms-app: `npm run android:setup:<env>`, `npm run android`
- [x] Fixes: Windows long-path build (CMake 3.31.6), stale Metro cache, keyboard covering inputs

## Not doing (hackathon scope)

- SMS/WhatsApp one-time codes for sign-in (password only; limit stated in README)
- Request authentication on the API (on-chain changes still need the phone's signature)
- iOS build
