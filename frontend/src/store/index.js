import { configureStore } from "@reduxjs/toolkit";
import auth from "./authSlice";
import election from "./electionSlice";
import wallet from "./walletSlice";

export const store = configureStore({ reducer: { auth, election, wallet } });
