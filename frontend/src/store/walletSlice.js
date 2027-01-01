import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { connectedAccount } from "../chain/wallet";

export const restoreWallet = createAsyncThunk("wallet/restore", connectedAccount);

const setAddress = (state, { payload }) => {
  state.address = payload;
};

const walletSlice = createSlice({
  name: "wallet",
  initialState: { address: null },
  reducers: { accountChanged: setAddress },
  extraReducers: (builder) => {
    builder.addCase(restoreWallet.fulfilled, setAddress);
  },
});

export const { accountChanged } = walletSlice.actions;
export default walletSlice.reducer;
