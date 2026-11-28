import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  lists: {}, // parentCode ('' = provinces) -> [{ code, name }]
  loading: {}, // parentCode -> true while loading
  errors: {}, // parentCode -> error message
};

const regionSlice = createSlice({
  name: 'region',
  initialState,
  reducers: {
    setRegionList: (state, action) => {
      const { parentCode, list } = action.payload;
      state.lists[parentCode] = list;
      delete state.errors[parentCode];
    },
    setRegionLoading: (state, action) => {
      const { parentCode, loading } = action.payload;
      if (loading) state.loading[parentCode] = true;
      else delete state.loading[parentCode];
    },
    setRegionError: (state, action) => {
      const { parentCode, error } = action.payload;
      state.errors[parentCode] = error;
    },
  },
});

export const { setRegionList, setRegionLoading, setRegionError } = regionSlice.actions;
export default regionSlice.reducer;
