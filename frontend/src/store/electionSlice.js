import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { readElection } from "../chain/election";
import { describeError } from "../chain/errors";
import { accountChanged } from "./walletSlice";

export const loadElection = createAsyncThunk(
  "election/load",
  async (_, { getState, rejectWithValue }) => {
    try {
      return await readElection(getState().wallet.address);
    } catch (error) {
      return rejectWithValue(describeError(error));
    }
  },
);

const electionSlice = createSlice({
  name: "election",
  initialState: { data: null, error: null, latestRequest: null },
  extraReducers: (builder) => {
    builder
      .addCase(loadElection.pending, (state, { meta }) => {
        state.latestRequest = meta.requestId;
      })
      // A slow answer for a previous wallet must not replace a newer one.
      .addCase(loadElection.fulfilled, (state, { payload, meta }) => {
        if (meta.requestId !== state.latestRequest) return;
        state.data = payload;
        state.error = null;
      })
      .addCase(loadElection.rejected, (state, { payload, meta }) => {
        if (meta.requestId !== state.latestRequest) return;
        // Older data stays on screen, so one failed refresh does not empty a half-filled form.
        state.error = payload;
      })
      // The voter status belongs to the previous wallet.
      .addCase(accountChanged, (state) => {
        state.data = null;
      });
  },
});

export default electionSlice.reducer;
