import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import ElectionData from "../components/ElectionData";
import PhaseSteps from "../components/PhaseSteps";
import WalletCard from "../components/WalletCard";

function NextStep({ phase, voter }) {
  if (phase === "registration") {
    return voter.registered ? (
      <p>This wallet is registered. Voting has not started yet.</p>
    ) : (
      <>
        <p>Register with your voter card to take part.</p>
        <Link to="/voter-registration" className="button">
          Register to vote
        </Link>
      </>
    );
  }
  if (phase === "voting") {
    if (voter.voted) return <p>Your vote is counted. Results come when voting closes.</p>;
    if (!voter.registered) return <p>This wallet is not registered, so it cannot vote.</p>;
    return (
      <>
        <p>Voting is open.</p>
        <Link to="/voting" className="button">
          Vote now
        </Link>
      </>
    );
  }
  if (phase === "result") {
    return (
      <>
        <p>Voting has closed.</p>
        <Link to="/result" className="button">
          See the result
        </Link>
      </>
    );
  }
  return <p>This election is finished. The next one starts soon.</p>;
}

export default function VoterDashboard() {
  const { firstName } = useSelector((state) => state.auth.user);
  const wallet = useSelector((state) => state.wallet.address);

  return (
    <>
      <h1>Welcome, {firstName}</h1>
      <div className="stack">
        <WalletCard />
        <section className="card">
          <h2>Election</h2>
          <ElectionData>
            {({ phase, voter }) => (
              <>
                <PhaseSteps current={phase} />
                {wallet ? (
                  <NextStep phase={phase} voter={voter} />
                ) : (
                  <p className="muted">Connect your wallet to see what you can do next.</p>
                )}
              </>
            )}
          </ElectionData>
        </section>
      </div>
    </>
  );
}
