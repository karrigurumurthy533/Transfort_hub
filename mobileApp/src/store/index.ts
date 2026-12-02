import { configureStore } from '@reduxjs/toolkit';

import sessionReducer from '@/store/slices/session-slice';
import orderFlowReducer from '@/store/slices/order-flow-slice';

export const store = configureStore({
  reducer: {
    session: sessionReducer,
    orderFlow: orderFlowReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
