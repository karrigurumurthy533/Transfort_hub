import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
interface SessionState {
  accessToken: string | null;
  demoDriverName: string | null;
  language: string | null;
}
const initialState: SessionState = { accessToken: null, demoDriverName: null, language: null };
const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    setAccessToken(state, action: PayloadAction<string | null>) { state.accessToken = action.payload; },
    setDemoDriverName(state, action: PayloadAction<string>) { state.demoDriverName = action.payload; },
    setLanguage(state, action: PayloadAction<string>) { state.language = action.payload; },
    clearDemoDriverName(state) { state.demoDriverName = null; },
  },
});
export const { setAccessToken, setDemoDriverName, clearDemoDriverName, setLanguage } = sessionSlice.actions;
export default sessionSlice.reducer;
