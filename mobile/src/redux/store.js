import { configureStore } from '@reduxjs/toolkit';
import loadingReducer from './LoadingReducer';
import userReducer from './UserReducer';
import lotReducer from './LotReducer';
import regionReducer from './RegionReducer';

export const store = configureStore({
  reducer: {
    loading: loadingReducer,
    user: userReducer,
    lot: lotReducer,
    region: regionReducer,
  },
});
