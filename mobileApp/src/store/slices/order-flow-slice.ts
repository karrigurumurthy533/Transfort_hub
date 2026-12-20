import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

type DeliveryStatus = 'In Progress' | 'Completed' | 'Cancelled' | 'Paused';
interface OrderFlowState { statuses: Record<string, DeliveryStatus>; pauseReasons: Record<string, string>; pauseAudioUris: Record<string, string>; issues: Record<string, { issue: string; note: string }>; issueAudioUris: Record<string, string>; }
const initialState: OrderFlowState = { statuses: {}, pauseReasons: {}, pauseAudioUris: {}, issues: {}, issueAudioUris: {} };
const orderFlowSlice = createSlice({
  name: 'orderFlow',
  initialState,
  reducers: {
    startOrder(state, action: PayloadAction<string>) { state.statuses[action.payload] = 'In Progress'; },
    completeOrder(state, action: PayloadAction<string>) { state.statuses[action.payload] = 'Completed'; },
    cancelOrder(state, action: PayloadAction<string>) { state.statuses[action.payload] = 'Cancelled'; },
    pauseOrder(state, action: PayloadAction<{ orderId: string; reason: string; audioUri?: string }>) { state.statuses[action.payload.orderId] = 'Paused'; state.pauseReasons[action.payload.orderId] = action.payload.reason; if (action.payload.audioUri) state.pauseAudioUris[action.payload.orderId] = action.payload.audioUri; },
    resumeOrder(state, action: PayloadAction<string>) { state.statuses[action.payload] = 'In Progress'; delete state.pauseReasons[action.payload]; delete state.pauseAudioUris[action.payload]; },
    raiseOrderIssue(state, action: PayloadAction<{ orderId: string; issue: string; note: string; audioUri?: string }>) { state.issues[action.payload.orderId] = { issue: action.payload.issue, note: action.payload.note }; if (action.payload.audioUri) state.issueAudioUris[action.payload.orderId] = action.payload.audioUri; },
  },
});
export const { startOrder, completeOrder, cancelOrder, pauseOrder, resumeOrder, raiseOrderIssue } = orderFlowSlice.actions;
export default orderFlowSlice.reducer;
