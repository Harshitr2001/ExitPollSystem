import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getBalance } from "../chain/election";
import { requestAccount } from "../chain/wallet";
import { accountChanged } from "../store/walletSlice";
import { useAction } from "./useAction";

function Balance({ address }) {
  const [balance, setBalance] = useState("…");

  useEffect(() => {
    let current = true;
    getBalance(address)
      .then((value) => current && setBalance(`${value} ETH`))
      .catch(() => current && setBalance("Not available"));
    return () => {
      current = false;
    };
  }, [address]);

  return balance;
}

export default function WalletCard() {
  const dispatch = useDispatch();
  const address = useSelector((state) => state.wallet.address);
  const [connect, connecting] = useAction(async () =>
    dispatch(accountChanged(await requestAccount())),
  );

  return (
    <section className="card">
      <h2>Wallet</h2>
      {address ? (
        <dl className="details">
          <dt>Address</dt>
          <dd className="address">{address}</dd>
          <dt>Balance</dt>
          <dd>
            <Balance key={address} address={address} />
          </dd>
        </dl>
      ) : (
        <>
          <p className="muted">Registering, voting and running the election each need a wallet.</p>
          <button type="button" className="button" onClick={connect} disabled={connecting}>
            {connecting ? "Check your wallet" : "Connect to MetaMask"}
          </button>
        </>
      )}
    </section>
  );
}
