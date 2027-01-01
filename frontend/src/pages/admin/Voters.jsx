import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { api } from "../../api/client";
import Field from "../../components/Field";
import { LoadError, Loading } from "../../components/Status";
import { useAction } from "../../components/useAction";

const shortAddress = (address) => `${address.slice(0, 6)}…${address.slice(-4)}`;

const voterStatus = ({ registered, voted }) => {
  if (voted) return "Voted";
  return registered ? "Registered" : "Not on this election";
};

function VoterTable({ voters }) {
  if (voters.length === 0) return <p className="muted">No voter has registered yet.</p>;
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Age</th>
            <th scope="col">Place</th>
            <th scope="col">Voter card</th>
            <th scope="col">Aadhaar</th>
            <th scope="col">Wallet</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {voters.map((voter) => (
            <tr key={voter.id}>
              <td>{voter.name}</td>
              <td>{voter.age}</td>
              <td>
                {voter.city}, {voter.state}
              </td>
              <td>{voter.cardNumber}</td>
              <td>•••• {voter.aadhaarLast4}</td>
              <td title={voter.wallet}>{shortAddress(voter.wallet)}</td>
              <td>
                <span className={voter.registered ? "badge on" : "badge"}>
                  {voterStatus(voter)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RollTable({ cards }) {
  if (cards.length === 0) return <p className="muted">The roll is empty.</p>;
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Voter card</th>
            <th scope="col">Aadhaar</th>
          </tr>
        </thead>
        <tbody>
          {cards.map((card) => (
            <tr key={card.id}>
              <td>{card.name}</td>
              <td>{card.cardNumber}</td>
              <td>•••• {card.aadhaarLast4}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CardForm({ onAdded }) {
  const [submit, pending] = useAction(async (form) => {
    await api.addVoterCard(Object.fromEntries(new FormData(form)));
    toast.success("The card is on the roll.");
    form.reset();
    await onAdded();
  });

  return (
    <form
      className="inline-form"
      onSubmit={(event) => {
        event.preventDefault();
        submit(event.currentTarget);
      }}
    >
      <Field label="Name on the card" name="name" maxLength={60} autoComplete="off" />
      <Field label="Voter card number" name="cardNumber" maxLength={20} autoComplete="off" />
      <Field
        label="Aadhaar number"
        name="aadhaarNumber"
        inputMode="numeric"
        pattern="[0-9 ]{12,14}"
        title="12 digits"
        autoComplete="off"
      />
      <button type="submit" className="button" disabled={pending}>
        Add to roll
      </button>
    </form>
  );
}

const fetchLists = () => Promise.all([api.voters(), api.voterCards()]);

export default function Voters() {
  const [lists, setLists] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(
    () =>
      fetchLists().then(
        ([{ voters }, { cards }]) => {
          setLists({ voters, cards });
          setError(null);
        },
        ({ message }) => setError(message),
      ),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <h1>Voters</h1>
      {error && <LoadError message={error} onRetry={load} />}
      {!error && !lists && <Loading />}
      {!error && lists && (
        <div className="stack">
          <section className="card">
            <h2>Voters with a checked card</h2>
            <VoterTable voters={lists.voters} />
          </section>
          <section className="card">
            <h2>Voter roll</h2>
            <p className="muted">
              Only people on this list can register. Aadhaar numbers are stored as a keyed hash and
              cannot be shown in full.
            </p>
            <CardForm onAdded={load} />
            <RollTable cards={lists.cards} />
          </section>
        </div>
      )}
    </>
  );
}
