import constants from '../constants';

export const gramsToKg = grams => Number(grams ?? 0) / 1000;

export const formatKg = grams =>
  `${gramsToKg(grams).toLocaleString('id-ID', { maximumFractionDigits: 2 })} kg`;

export const kgInputToGrams = text => {
  const kg = Number(String(text).replace(',', '.'));
  return Number.isFinite(kg) && kg > 0 ? Math.round(kg * 1000) : 0;
};

export const formatRupiah = amount =>
  `Rp${Number(amount ?? 0).toLocaleString('id-ID', { maximumFractionDigits: 0 })}`;

export const shortAddress = address =>
  address ? `${address.slice(0, 4)}…${address.slice(-4)}` : '';

export const encodeLotQr = (lotAddress, nonce) =>
  [constants.qr.prefix, constants.qr.version, lotAddress, nonce].join(':');

export const encodeMemberQr = walletAddress =>
  [constants.qr.memberPrefix, constants.qr.version, walletAddress].join(':');

export const formatDate = unixSeconds =>
  unixSeconds
    ? new Date(unixSeconds * 1000).toLocaleString('id-ID', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

/** Returns the wallet address from a member card QR, or null. */
export const decodeMemberQr = text => {
  const parts = String(text ?? '').split(':');
  if (parts.length !== 3 || parts[0] !== constants.qr.memberPrefix || parts[1] !== constants.qr.version) {
    return null;
  }
  return parts[2];
};

/** Returns { lotAddress, nonce } or null when the QR is not a JejakPlastik code. */
export const decodeLotQr = text => {
  const parts = String(text ?? '').split(':');
  if (parts.length !== 4 || parts[0] !== constants.qr.prefix || parts[1] !== constants.qr.version) {
    return null;
  }
  return { lotAddress: parts[2], nonce: parts[3] };
};
