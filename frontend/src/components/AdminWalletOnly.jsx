import { useSelector } from "react-redux";
import ElectionData from "./ElectionData";
import { Message } from "./Status";
import WalletCard from "./WalletCard";

/** Explains why the controls are missing unless the connected wallet deployed the contract. */
export default function AdminWalletOnly({ children }) {
  const wallet = useSelector((state) => state.wallet.address);
  if (!wallet) return <WalletCard />;

  return (
    <ElectionData>
      {(election) =>
        election.isAdminWallet ? (
          children(election)
        ) : (
          <Message title="This is not the admin wallet">
            <p>Switch to the wallet that deployed the election contract.</p>
          </Message>
        )
      }
    </ElectionData>
  );
}
