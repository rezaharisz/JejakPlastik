import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  isHydrated: false,
  profile: null, // { name, phone, role, organizationName, regionCode, area: { kelurahan, kecamatan, kota, provinsi }, street: { line, rt, rw, postalCode } }
  walletAddress: null,
  balanceRp: 0,
  hasBackup: null, // PIN backup on the server: true | false | null (unknown)
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setProfile: (state, action) => {
      state.profile = action.payload;
    },
    setWalletAddress: (state, action) => {
      state.walletAddress = action.payload;
    },
    setIsHydrated: (state, action) => {
      state.isHydrated = action.payload;
    },
    setBalanceRp: (state, action) => {
      state.balanceRp = action.payload ?? 0;
    },
    setHasBackup: (state, action) => {
      state.hasBackup = action.payload;
    },
    clearUser: (state, action) => ({
      ...initialState,
      isHydrated: true,
      walletAddress: action.payload?.keepWallet ? state.walletAddress : null,
    }),
  },
});

export const { setProfile, setWalletAddress, setIsHydrated, setBalanceRp, setHasBackup, clearUser } =
  userSlice.actions;
export default userSlice.reducer;
