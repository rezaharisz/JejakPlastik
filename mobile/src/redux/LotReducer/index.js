import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api';
import { setIsFetching, setLots } from './slice';

export const fetchLots = createAsyncThunk('lot/fetch', async ({ silent = false } = {}, { dispatch, getState }) => {
  const address = getState().user.walletAddress;
  if (!address) return;
  if (!silent) dispatch(setIsFetching(true));
  try {
    const [myLots, incomingOffers] = await Promise.all([api.lotsOf(address), api.offersTo(address)]);
    dispatch(setLots({ myLots, incomingOffers }));
  } catch {
    // keep the last list when offline
  } finally {
    if (!silent) dispatch(setIsFetching(false));
  }
});

export * from './slice';
export { default } from './slice';
