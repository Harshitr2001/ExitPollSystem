import { Link } from "react-router-dom";
import AdminWalletOnly from "../../components/AdminWalletOnly";
import ElectionData from "../../components/ElectionData";
import PhaseSteps from "../../components/PhaseSteps";
import WalletCard from "../../components/WalletCard";
import { useSelector } from "react-redux";

export default function AdminDashboard() {
  const wallet = useSelector((state) => state.wallet.address);

  return (
    <>
      <h1>Welcome, admin</h1>
      <div className="stack">
        <WalletCard />
        <section className="card">
          <h2>Election</h2>
          <ElectionData>
            {({ electionId, phase, parties, votersCount, votesCount }) => (
              <>
                <PhaseSteps current={phase} />
                <dl className="stats">
                  {[
                    ["Election", `#${electionId}`],
                    ["Parties", parties.length],
                    ["Registered voters", votersCount],
                    ["Votes cast", votesCount],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </ElectionData>
        </section>
        {wallet && (
          <AdminWalletOnly>
            {({ phase }) => (
              <section className="card">
                <h2>Admin access</h2>
                <div className="actions">
                  {phase === "registration" && (
                    <Link to="/add-candidates" className="button">
                      Add a party
                    </Link>
                  )}
                  <Link to="/change-phase" className="button secondary">
                    Change phase
                  </Link>
                </div>
              </section>
            )}
          </AdminWalletOnly>
        )}
      </div>
    </>
  );
}
