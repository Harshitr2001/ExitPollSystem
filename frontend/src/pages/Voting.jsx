import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { vote } from "../chain/election";
import ElectionData from "../components/ElectionData";
import PartyCard from "../components/PartyCard";
import { Message } from "../components/Status";
import { useElectionAction } from "../components/useAction";
import WalletCard from "../components/WalletCard";

function Ballot({ parties }) {
  const [castVote, pending] = useElectionAction(async (party) => {
    await vote(party.id);
    toast.success(`Your vote for ${party.name} is counted.`);
  });

  return (
    <>
      <p className="muted">
        You have one vote and cannot change it. Anyone who knows your wallet address can look up
        your choice on the blockchain.
      </p>
      <ul className="party-grid">
        {parties.map((party) => (
          <PartyCard key={party.id} party={party}>
            <button
              type="button"
              className="button"
              disabled={pending}
              aria-label={`Vote for ${party.name}`}
              onClick={() => castVote(party)}
            >
              Vote
            </button>
          </PartyCard>
        ))}
      </ul>
      {pending && <p role="status">Confirm in your wallet and wait for the vote to be saved.</p>}
    </>
  );
}

function VotingContent({ phase, parties, voter }) {
  const wallet = useSelector((state) => state.wallet.address);

  if (phase === "registration") {
    return (
      <Message title="Voting has not started">
        <p>Voters can still register in this phase.</p>
      </Message>
    );
  }
  if (phase !== "voting") {
    return (
      <Message title="Voting is over">
        <Link to="/result" className="button secondary">
          Go to the result
        </Link>
      </Message>
    );
  }
  if (!wallet) return <WalletCard />;
  if (voter.voted) {
    return (
      <Message title="You have voted">
        <p>The result appears when the admin closes voting.</p>
      </Message>
    );
  }
  if (!voter.registered) {
    return (
      <Message title="This wallet is not registered">
        <p>Switch to the wallet you registered with. Registration closed when voting started.</p>
      </Message>
    );
  }
  return <Ballot parties={parties} />;
}

export default function Voting() {
  return (
    <>
      <h1>Voting</h1>
      <ElectionData>{(election) => <VotingContent {...election} />}</ElectionData>
    </>
  );
}
