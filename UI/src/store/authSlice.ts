import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

export interface AuthUser {
  id: string;
  user_code?: string;
  full_name?: string;
  email: string;
  role: "admin" | "project_manager" | "unit_manager" | "driver";
  is_first_login?: boolean;
  [key: string]: unknown;
}

interface AuthState {
  accessToken: string | null;
  user: AuthUser | null;
  status: "idle" | "loading";
  error: string | null;
}

interface Credentials { email: string; password: string; }

function readStoredUser(): AuthUser | null {
  try {
    const stored = localStorage.getItem("transforthub-user");
    return stored ? JSON.parse(stored) as AuthUser : null;
  } catch {
    return null;
  }
}

const initialState: AuthState = {
  accessToken: localStorage.getItem("transforthub-access-token"),
  user: readStoredUser(),
  status: "idle",
  error: null,
};

export const signIn = createAsyncThunk<
  { accessToken: string; user: AuthUser },
  Credentials,
  { rejectValue: string }
>("auth/signIn", async (credentials, { rejectWithValue }) => {
  const apiBase = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1").replace(/\/$/, "");
  try {
    const response = await fetch(`${apiBase}/user/signin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });
    const body = await response.json().catch(() => null) as Record<string, unknown> | null;
    const payload = (body?.data && typeof body.data === "object" ? body.data : body) as Record<string, unknown> | null;
    if (!response.ok) {
      const error = body?.error as { message?: string } | undefined;
      return rejectWithValue(error?.message || (typeof body?.message === "string" ? body.message : "Email or password is incorrect."));
    }
    const accessToken = payload?.access_token ?? payload?.accessToken ?? payload?.token;
    const user = payload?.user as AuthUser | undefined;
    if (typeof accessToken !== "string" || !user) {
      return rejectWithValue("The sign-in response did not include an access token and user.");
    }
    localStorage.setItem("transforthub-access-token", accessToken);
    localStorage.setItem("transforthub-user", JSON.stringify(user));
    return { accessToken, user };
  } catch {
    return rejectWithValue("Unable to reach the server. Check the API URL and try again.");
  }
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearAuthError(state) { state.error = null; },
    updateProfile(state, action: { payload: Partial<AuthUser> }) {
      if (!state.user) return;
      state.user = { ...state.user, ...action.payload };
      localStorage.setItem("transforthub-user", JSON.stringify(state.user));
    },
    clearAuth(state) {
      state.accessToken = null;
      state.user = null;
      state.status = "idle";
      state.error = null;
      localStorage.removeItem("transforthub-access-token");
      localStorage.removeItem("transforthub-user");
    },
  },
  extraReducers(builder) {
    builder
      .addCase(signIn.pending, (state) => { state.status = "loading"; state.error = null; })
      .addCase(signIn.fulfilled, (state, action) => {
        state.status = "idle";
        state.accessToken = action.payload.accessToken;
        state.user = action.payload.user;
      })
      .addCase(signIn.rejected, (state, action) => {
        state.status = "idle";
        state.error = action.payload || "Unable to sign in.";
      });
  },
});

export const { clearAuth, clearAuthError, updateProfile } = authSlice.actions;
export default authSlice.reducer;
