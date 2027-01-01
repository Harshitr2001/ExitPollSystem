import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { api, session } from "../api/client";

export const loadUser = createAsyncThunk("auth/loadUser", async () =>
  session.get() ? (await api.me()).user : null,
);

export const login = createAsyncThunk("auth/login", async (credentials) => {
  const { token, user } = await api.login(credentials);
  session.save(token);
  return user;
});

export const logout = createAsyncThunk("auth/logout", () => session.clear());

const authSlice = createSlice({
  name: "auth",
  // `ready` turns true once a saved login has been checked, so a reload does not bounce to /login.
  initialState: { user: null, ready: false },
  extraReducers: (builder) => {
    builder
      .addCase(loadUser.fulfilled, (state, { payload }) => {
        state.user = payload;
        state.ready = true;
      })
      .addCase(loadUser.rejected, (state) => {
        state.ready = true;
      })
      .addCase(login.fulfilled, (state, { payload }) => {
        state.user = payload;
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
      });
  },
});

export default authSlice.reducer;
