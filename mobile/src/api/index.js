import axios from 'axios';
import { getEnvVars } from '../Environment';
import { signRequest } from '../utils/wallet';

// One client for the JejakPlastik server. Responses resolve to the JSON body; errors reject
// with `message` set to the server's error text (translated later by utils/errors).
const client = axios.create({
  baseURL: getEnvVars().apiUrl,
  // Signing the last signature waits for Solana confirmation, which can take several seconds.
  timeout: 90000,
  headers: { 'content-type': 'application/json' },
});

// Every request is signed with this phone's wallet key, so the server knows which account asks.
// The body is serialised here so the signed text is exactly what is sent.
client.interceptors.request.use(async config => {
  const bodyText =
    config.data === undefined || config.data === null ? '' : typeof config.data === 'string' ? config.data : JSON.stringify(config.data);
  if (bodyText) config.data = bodyText;
  const path = String(config.url ?? '').split('?')[0];
  const headers = await signRequest(config.method ?? 'get', path, bodyText);
  if (headers) Object.entries(headers).forEach(([key, value]) => config.headers.set(key, value));
  return config;
});

client.interceptors.response.use(
  response => response.data,
  error => {
    const responseStatus = error.response?.status;
    const message =
      error.response?.data?.error ??
      (error.response
        ? `HTTP ${responseStatus}${error.response.statusText ? ` ${error.response.statusText}` : ''}`
        : error.code === 'ECONNABORTED'
          ? 'timeout'
          : 'network');
    return Promise.reject(
      Object.assign(new Error(message), {
        status: error.response?.status,
        attemptsLeft: error.response?.data?.attemptsLeft,
      }),
    );
  },
);

// Public trace page. `lang` ('id' | 'en') is passed when the app opens it, so it matches the app;
// shared links leave it out and the recipient's browser language decides.
export const traceUrl = (code, lang) => `${getEnvVars().apiUrl}/t/${code}${lang ? `?lang=${lang}` : ''}`;
export const explorerTxUrl = tx => `https://explorer.solana.com/tx/${tx}?cluster=${getEnvVars().cluster}`;

export default {
  // reference data
  health: () => client.get('/health'),
  prices: () => client.get('/prices'),
  regions: parent => client.get('/regions', { params: { parent } }),

  // users
  registerUser: body => client.post('/users', body),
  getUser: address => client.get(`/users/${address}`),
  participants: role => client.get('/participants', { params: role ? { role } : {} }),

  // PIN sign-in
  saveBackup: body => client.post('/backups', body),
  backupSalt: phone => client.get('/backups/salt', { params: { phone } }),
  backupStatus: address => client.get(`/backups/status/${address}`),
  unlockBackup: body => client.post('/backups/unlock', body),

  // deposits
  createDeposit: body => client.post('/deposits', body),
  pendingDeposits: resident => client.get(`/residents/${resident}/pending`),
  residentDeposits: resident => client.get(`/residents/${resident}/deposits`),
  residentBalances: resident => client.get(`/residents/${resident}/balances`),
  bankCashBalances: bank => client.get(`/banks/${bank}/cash-balances`),
  residentCashHistory: (bank, resident) => client.get(`/banks/${bank}/cash-balances/${resident}`),
  recordCashPayment: (bank, resident, amountRp, note) =>
    client.post(`/banks/${bank}/cash-payments/${resident}`, { amountRp, note }),
  // since/until: unix seconds; omitted since = last 24 h, 0 = all history within the 300-row limit.
  bankDeposits: (bank, since, until) =>
    client.get(`/banks/${bank}/deposits`, {
      params: {
        ...(since == null ? {} : { since }),
        ...(until == null ? {} : { until }),
      },
    }),
  bankPrices: bank => client.get(`/banks/${bank}/prices`),
  saveBankPrices: (bank, items) => client.put(`/banks/${bank}/prices`, { items }),
  createBankMaterial: (bank, name, rpPerKg) => client.post(`/banks/${bank}/materials`, { name, rpPerKg }),
  removeBankMaterial: (bank, material) => client.delete(`/banks/${bank}/materials/${material}`),
  restoreBankMaterial: (bank, material) => client.post(`/banks/${bank}/materials/${material}/restore`),
  handovers: (address, since, until) =>
    client.get(`/participants/${address}/handovers`, {
      params: {
        ...(since == null ? {} : { since }),
        ...(until == null ? {} : { until }),
      },
    }),

  // actions (signing)
  getAction: id => client.get(`/actions/${id}`),
  confirmAction: (id, address) => client.post(`/actions/${id}/confirm`, { address }),
  rejectAction: (id, address) => client.post(`/actions/${id}/reject`, { address }),
  signAction: (id, address, signature) => client.post(`/actions/${id}/sign`, { address, signature }),

  // lots
  lotsOf: holder => client.get(`/holders/${holder}/lots`),
  offersTo: receiver => client.get(`/receivers/${receiver}/offers`),
  getLot: lot => client.get(`/lots/${lot}`),
  traceLot: lot => client.get(`/lots/${lot}/trace`),
  journeyOf: lot => client.get(`/lots/${lot}/journey`),
  lookupCode: code => client.get(`/codes/${encodeURIComponent(code)}`),
  offerLot: body => client.post('/lots/offer', body),
  cancelOffer: body => client.post('/lots/cancel', body),
  acceptLot: body => client.post('/lots/accept', body),
  resolveFlag: body => client.post('/lots/resolve', body),
  mergeLots: body => client.post('/lots/merge', body),
  splitLot: body => client.post('/lots/split', body),
  recycleLot: body => client.post('/lots/recycle', body),
};
