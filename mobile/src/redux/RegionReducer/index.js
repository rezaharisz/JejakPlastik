import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api';
import { getRegionsFromDB, saveRegionsToDB } from '../../database/helpers/regionHelpers';
import { setRegionError, setRegionList, setRegionLoading } from './slice';

// Region lists: Redux (in memory) -> WatermelonDB (on the phone) -> server (wilayah.id behind it).
// Codes change only when Kemendagri updates them, so a list fetched once is kept.
export const fetchRegions = createAsyncThunk('region/fetch', async (parentCode = '', { dispatch, getState }) => {
  if (getState().region.lists[parentCode]) return getState().region.lists[parentCode];
  dispatch(setRegionLoading({ parentCode, loading: true }));
  try {
    let list = await getRegionsFromDB(parentCode).catch(() => null);
    if (!list) {
      list = await api.regions(parentCode);
      await saveRegionsToDB(parentCode, list).catch(() => {}); // cache is a bonus, not required
    }
    dispatch(setRegionList({ parentCode, list }));
    return list;
  } catch (e) {
    dispatch(setRegionError({ parentCode, error: e.message }));
    return [];
  } finally {
    dispatch(setRegionLoading({ parentCode, loading: false }));
  }
});

export * from './slice';
export { default } from './slice';
