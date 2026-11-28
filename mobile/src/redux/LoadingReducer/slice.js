import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  isLoading: false,
  isLoadingModal: false,
};

const loadingSlice = createSlice({
  name: 'loading',
  initialState,
  reducers: {
    setIsLoading: (state, action) => {
      state.isLoading = action.payload;
    },
    setIsLoadingModal: (state, action) => {
      state.isLoadingModal = action.payload;
    },
  },
});

export const { setIsLoading, setIsLoadingModal } = loadingSlice.actions;
export default loadingSlice.reducer;
