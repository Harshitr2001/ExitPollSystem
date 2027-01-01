import ElectionData from "../components/ElectionData";
import PartyCard from "../components/PartyCard";
import { Message } from "../components/Status";

export default function Parties() {
  return (
    <>
      <h1>Parties</h1>
      <ElectionData>
        {({ parties }) =>
          parties.length === 0 ? (
            <Message title="No parties yet">
              <p>The admin adds them during the registration phase.</p>
            </Message>
          ) : (
            <ul className="party-grid">
              {parties.map((party) => (
                <PartyCard key={party.id} party={party} />
              ))}
            </ul>
          )
        }
      </ElectionData>
    </>
  );
}
