import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { loadElection } from "../store/electionSlice";
import { LoadError, Loading } from "./Status";

const REFRESH_MS = 10_000;

/** Reads the current election, keeps it fresh while the page is open and renders children(election). */
export default function ElectionData({ children }) {
  const dispatch = useDispatch();
  const wallet = useSelector((state) => state.wallet.address);
  const { data, error } = useSelector((state) => state.election);

  useEffect(() => {
    dispatch(loadElection());
    const timer = setInterval(() => {
      if (!document.hidden) dispatch(loadElection());
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [dispatch, wallet]);

  if (data) return children(data);
  if (error) return <LoadError message={error} onRetry={() => dispatch(loadElection())} />;
  return <Loading label="Reading the election from the blockchain" />;
}
