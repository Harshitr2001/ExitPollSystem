import { Link } from "react-router-dom";
import ElectionData from "../components/ElectionData";
import PhaseSteps from "../components/PhaseSteps";

export default function Home() {
  return (
    <>
      <section className="hero">
        <h1>
          The Next Generation of Voting Based On <span className="accent">Blockchain</span>
        </h1>
        <p>
          Registered voters cast one vote each from their own wallet, and a smart contract counts
          them.
        </p>
        <div className="actions">
          <Link to="/login" className="button">
            Login
          </Link>
          <Link to="/signup" className="button secondary">
            Create an account
          </Link>
        </div>
      </section>
      <section className="card">
        <h2>Current election</h2>
        <ElectionData>
          {({ phase, parties, votersCount }) => (
            <>
              <PhaseSteps current={phase} />
              <p className="muted">
                {parties.length} parties and {votersCount} registered voters
              </p>
            </>
          )}
        </ElectionData>
      </section>
    </>
  );
}
