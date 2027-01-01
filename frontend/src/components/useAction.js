import { useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { describeError } from "../chain/errors";
import { loadElection } from "../store/electionSlice";

/** Runs something the user started: blocks a second click and shows failures as a toast. */
export function useAction(action) {
  const [pending, setPending] = useState(false);

  const run = async (...args) => {
    setPending(true);
    try {
      await action(...args);
    } catch (error) {
      toast.error(describeError(error));
    } finally {
      setPending(false);
    }
  };

  return [run, pending];
}

/** The same for actions that touch the contract. The election is read again even after a failure. */
export function useElectionAction(action) {
  const dispatch = useDispatch();
  return useAction(async (...args) => {
    try {
      await action(...args);
    } finally {
      await dispatch(loadElection());
    }
  });
}
