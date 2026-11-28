import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api';
import { getData, removeData, storeData } from '../../utils/localstorage';
import { getWalletAddress, resetWallet } from '../../utils/wallet';
import { createBackup, restoreFromBackup } from '../../utils/keybackup';
import { signAndWait } from '../../utils/action';
import { showError } from '../../utils/errors';
import constants from '../../utils/constants';
import { setIsLoading } from '../LoadingReducer';
import { clearLots } from '../LotReducer/slice';
import { setProfile, setWalletAddress, setIsHydrated, setBalanceRp, setHasBackup, clearUser } from './slice';

// Account model: the wallet key on this phone IS the account (see utils/wallet).
//   Keluar (signOut)  -> deletes the key and profile from this phone. The account itself stays on
//                        the server and on Solana; the password backup brings it back.
//   signInWithPin     -> restores the key on any phone from the password backup.
// (Thunk and helper names still say "pin"; the secret is a password.)

// Registers (or updates) the user on the server. Businesses also get an on-chain
// Participant: the server builds the transaction and this phone signs it.
const register = async (profile, address) => {
  const { user, action } = await api.registerUser({
    address,
    role: profile.role,
    name: profile.name,
    orgName: profile.organizationName,
    phone: profile.phone,
    regionCode: profile.regionCode,
    street: profile.street,
  });
  if (action) await signAndWait(action);
  return user;
};

/** Server user -> the profile shape the app keeps. */
export const profileFromUser = user => ({
  role: user.role,
  name: user.name,
  organizationName: user.orgName ?? null,
  phone: user.phone,
  regionCode: user.regionCode,
  street: user.street,
  area: user.area,
});

const finishSignIn = async (dispatch, user) => {
  const profile = profileFromUser(user);
  await storeData(constants.storageKey.profile, profile);
  dispatch(setBalanceRp(user.balanceRp));
  dispatch(setProfile(profile));
  dispatch(refreshUser());
  return profile;
};

export const hydrateUser = createAsyncThunk('user/hydrate', async (_, { dispatch }) => {
  const [profile, address] = await Promise.all([
    getData(constants.storageKey.profile),
    getWalletAddress(),
  ]);
  dispatch(setWalletAddress(address));
  dispatch(setProfile(profile));
  dispatch(setIsHydrated(true));
  if (profile) dispatch(refreshUser());
  return profile;
});

/** Pulls balance and backup status; registers again if the server lost this user. */
export const refreshUser = createAsyncThunk('user/refresh', async (_, { dispatch, getState }) => {
  const { profile, walletAddress } = getState().user;
  if (!profile || !walletAddress) return null;
  api
    .backupStatus(walletAddress)
    .then(s => dispatch(setHasBackup(s.hasBackup)))
    .catch(() => {});
  try {
    const user = await api.getUser(walletAddress);
    dispatch(setBalanceRp(user.balanceRp));
    if (profile.role !== constants.role.resident && !user.onChain) await register(profile, walletAddress);
    return user;
  } catch (e) {
    if (e.status === 404) {
      const user = await register(profile, walletAddress);
      dispatch(setBalanceRp(user.balanceRp));
      return user;
    }
    return null; // offline: keep what we have
  }
});

/** New account: register, then lock the key with the PIN so it can be restored on another phone. */
export const saveProfile = createAsyncThunk(
  'user/saveProfile',
  async ({ profile, pin }, { dispatch, rejectWithValue }) => {
    dispatch(setIsLoading(true));
    try {
      const user = await register(profile, await getWalletAddress());
      await createBackup(profile.phone, pin);
      dispatch(setHasBackup(true));
      await storeData(constants.storageKey.profile, profile);
      dispatch(setBalanceRp(user.balanceRp));
      dispatch(setProfile(profile));
      return profile;
    } catch (e) {
      showError(e);
      return rejectWithValue(e.message);
    } finally {
      dispatch(setIsLoading(false));
    }
  },
);

/** Restores an account on this phone from its PIN backup. */
export const signInWithPin = createAsyncThunk(
  'user/signInWithPin',
  async ({ phone, pin }, { dispatch, rejectWithValue }) => {
    dispatch(setIsLoading(true));
    try {
      const address = await restoreFromBackup(phone, pin);
      dispatch(setWalletAddress(address));
      dispatch(setHasBackup(true));
      return await finishSignIn(dispatch, await api.getUser(address));
    } catch (e) {
      return rejectWithValue({ message: e.message, status: e.status, attemptsLeft: e.attemptsLeft });
    } finally {
      dispatch(setIsLoading(false));
    }
  },
);

/** Adds or changes the PIN for the signed-in account. */
export const setPin = createAsyncThunk('user/setPin', async (pin, { dispatch, getState, rejectWithValue }) => {
  dispatch(setIsLoading(true));
  try {
    await createBackup(getState().user.profile.phone, pin);
    dispatch(setHasBackup(true));
    return true;
  } catch (e) {
    showError(e);
    return rejectWithValue(e.message);
  } finally {
    dispatch(setIsLoading(false));
  }
});

/**
 * Keluar: deletes the key and profile from this phone, so getting back in needs phone + password.
 * Callers must check hasBackup first: without a backup the account cannot come back.
 */
export const signOut = createAsyncThunk('user/signOut', async (_, { dispatch }) => {
  await removeData(constants.storageKey.profile);
  await resetWallet();
  dispatch(clearUser({ keepWallet: false }));
  dispatch(clearLots());
  dispatch(setWalletAddress(await getWalletAddress()));
});

export * from './slice';
export { default } from './slice';
