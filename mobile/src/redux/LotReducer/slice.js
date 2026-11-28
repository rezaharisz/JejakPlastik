import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  myLots: [], // Lots I hold (ACTIVE, OFFERED, FLAGGED)
  incomingOffers: [], // Lots offered to me
  isFetching: false,
};

const lotSlice = createSlice({
  name: 'lot',
  initialState,
  reducers: {
    setLots: (state, action) => {
      state.myLots = action.payload.myLots;
      state.incomingOffers = action.payload.incomingOffers;
    },
    setIsFetching: (state, action) => {
      state.isFetching = action.payload;
    },
    clearLots: () => initialState,
  },
});

export const { setLots, setIsFetching, clearLots } = lotSlice.actions;
export default lotSlice.reducer;
