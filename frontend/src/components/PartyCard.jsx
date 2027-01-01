import { logoUrl } from "../api/client";

export default function PartyCard({ party, children }) {
  return (
    <li className="card party">
      <img src={logoUrl(party.logo)} alt="" width="160" height="160" />
      <h2>{party.name}</h2>
      {children}
    </li>
  );
}
