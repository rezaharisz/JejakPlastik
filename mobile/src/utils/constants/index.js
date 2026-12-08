export default {
  role: Object.freeze({
    resident: 'RESIDENT',
    bankSampah: 'BANK_SAMPAH',
    pengepul: 'PENGEPUL',
    recycler: 'RECYCLER',
  }),

  material: Object.freeze({
    pet: 'PET',
    hdpe: 'HDPE',
    pp: 'PP',
    ldpe: 'LDPE',
    mixed: 'MIXED',
  }),

  lotStatus: Object.freeze({
    active: 'ACTIVE',
    offered: 'OFFERED',
    merged: 'MERGED',
    split: 'SPLIT',
    flagged: 'FLAGGED',
    recycled: 'RECYCLED', // final: set by the recycler, locked on-chain
  }),

  // QR payload: jp:1:<lotAddress>:<nonce>
  // Member card QR: jpm:1:<walletAddress>
  qr: Object.freeze({
    prefix: 'jp',
    memberPrefix: 'jpm',
    version: '1',
  }),

  storageKey: Object.freeze({
    walletSecret: 'jp_wallet_secret',
    profile: 'jp_profile',
    appLanguage: 'jp_app_language',
  }),

  timing: Object.freeze({
    pollIntervalMs: 2000,
    listPollMs: 5000,
    // A bank may wait a while for the resident to tap Confirm.
    actionTimeoutMs: 5 * 60 * 1000,
    toastMs: 2500,
  }),

  // Same as TOLERANCE_BPS in the program (3%): a bigger difference flags the handover.
  weightTolerance: 0.03,
  maxDepositTypes: 5,

  variableLength: Object.freeze({
    nameMax: 60,
    phoneMax: 15,
    addressMax: 200,
    shortCode: 9, // 7K4Q-2M (without the SMG- prefix)
  }),
};
