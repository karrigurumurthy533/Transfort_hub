import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';
import { signInApi, signOutApi, type AuthUser, type SignInCredentials } from '../api/api.js';

interface AuthState {
  accessToken: string | null;
  user: AuthUser | null;
  status: 'idle' | 'loading' | 'signingOut';
  error: string | null;
}

function readStoredUser(): AuthUser | null {
  try {
    const value = window.localStorage.getItem('transforthub-user');
    return value ? JSON.parse(value) as AuthUser : null;
  } catch {
    return null;
  }
}

const initialState: AuthState = {
  accessToken: window.localStorage.getItem('transforthub-access-token'),
  user: readStoredUser(),
  status: 'idle',
  error: null,
};

export const signIn = createAsyncThunk<
  { accessToken: string; user: AuthUser; isFirstLogin: boolean },
  SignInCredentials,
  { rejectValue: string }
>('auth/signIn', async (credentials, { rejectWithValue }) => {
  try {
    const response = await signInApi(credentials);
    if (!response.access_token) {
      const fields = Object.keys(response).join(', ') || 'empty response';
      return rejectWithValue(`Sign-in API responded without an access token (fields: ${fields}). Check the deployed backend response.`);
    }
    window.localStorage.setItem('transforthub-access-token', response.access_token);
    window.localStorage.setItem('transforthub-user', JSON.stringify(response.user));
    return { accessToken: response.access_token, user: { ...response.user, is_first_login: Boolean(response.is_first_login ?? response.user?.is_first_login) }, isFirstLogin: Boolean(response.is_first_login ?? response.user?.is_first_login) };
  } catch (error) {
    if (axios.isAxiosError<{ error?: { message?: string } }>(error)) {
      if (error.response) {
        const message = error.response.data?.error?.message || error.response.statusText || 'Request failed';
        return rejectWithValue(`Sign-in failed (${error.response.status}): ${message}`);
      }
      if (error.request) {
        return rejectWithValue('The API did not respond. Check that the Render backend is running and VITE_API_BASE_URL is correct.');
      }
      return rejectWithValue(error.message || 'Could not send the sign-in request.');
    }
    return rejectWithValue('Unable to sign in. Please try again.');
  }
});

export const signOut = createAsyncThunk<void, string | null, { rejectValue: string }>(
  'auth/signOut',
  async (accessToken, { rejectWithValue }) => {
    try {
      await signOutApi(accessToken);
    } catch (error) {
      if (axios.isAxiosError<{ error?: { message?: string } }>(error)) {
        return rejectWithValue(error.response?.data?.error?.message || 'Unable to contact the sign-out API.');
      }
      return rejectWithValue('Unable to contact the sign-out API.');
    }
  },
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuth(state) {
      state.accessToken = null;
      state.user = null;
      state.status = 'idle';
      state.error = null;
      window.localStorage.removeItem('transforthub-access-token');
      window.localStorage.removeItem('transforthub-user');
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(signIn.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(signIn.fulfilled, (state, action: PayloadAction<{ accessToken: string; user: AuthUser }>) => {
        state.accessToken = action.payload.accessToken;
        state.user = action.payload.user;
        state.status = 'idle';
      })
      .addCase(signIn.rejected, (state, action) => {
        state.status = 'idle';
        state.error = action.payload || action.error.message || 'Unable to sign in.';
      })
      .addCase(signOut.pending, (state) => {
        state.status = 'signingOut';
      })
      .addCase(signOut.fulfilled, (state) => {
        state.status = 'idle';
        state.error = null;
      })
      .addCase(signOut.rejected, (state, action) => {
        state.status = 'idle';
        state.error = action.payload || action.error.message || null;
      });
  },
});

export const { clearAuth, clearAuthError } = authSlice.actions;
export default authSlice.reducer;


