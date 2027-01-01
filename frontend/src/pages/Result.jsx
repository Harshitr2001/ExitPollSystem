import { logoUrl } from "../api/client";
import ElectionData from "../components/ElectionData";
import { Message } from "../components/Status";

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

function Outcome({ parties, results }) {
  const { votes, winners } = results;
  if (winners.length === 0) {
    return (
      <section className="card outcome">
        <h2>No votes were cast</h2>
      </section>
    );
  }

  const leaders = winners.map((id) => parties[id]);
  const isTie = leaders.length > 1;
  return (
    <section className="card outcome">
      {leaders.map(({ id, logo }) => (
        <img key={id} src={logoUrl(logo)} alt="" width="120" height="120" />
      ))}
      <div>
        <p className="muted">{isTie ? "The election is a draw" : "Election winner"}</p>
        <h2>{leaders.map(({ name }) => name).join(" and ")}</h2>
        <p>
          {plural(votes[winners[0]], "vote")}
          {isTie && " each"}
        </p>
      </div>
    </section>
  );
}

function ResultTable({ parties, votes, votesCount }) {
  const rows = parties
    .map((party) => ({ ...party, votes: votes[party.id] }))
    .sort((a, b) => b.votes - a.votes);

  return (
    <div className="card table-scroll">
      <table>
        <thead>
          <tr>
            <th scope="col">Position</th>
            <th scope="col">Party</th>
            <th scope="col">Votes</th>
            <th scope="col">Share</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {/* Parties with equal votes share a position. */}
              <td>{rows.findIndex(({ votes: count }) => count === row.votes) + 1}</td>
              <td>{row.name}</td>
              <td>{row.votes}</td>
              <td>{votesCount ? `${Math.round((row.votes / votesCount) * 100)}%` : "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Result() {
  return (
    <>
      <h1>Result</h1>
      <ElectionData>
        {({ results, parties, votesCount, votersCount }) =>
          results ? (
            <div className="stack">
              <Outcome parties={parties} results={results} />
              <ResultTable parties={parties} votes={results.votes} votesCount={votesCount} />
              <p className="muted">
                {votesCount} of {plural(votersCount, "registered voter")} voted.
              </p>
            </div>
          ) : (
            <Message title="The result is not out yet">
              <p>It is published when the admin closes voting, and cleared by the next reset.</p>
            </Message>
          )
        }
      </ElectionData>
    </>
  );
}
