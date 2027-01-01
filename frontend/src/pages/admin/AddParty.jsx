import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { api } from "../../api/client";
import { addParty } from "../../chain/election";
import AdminWalletOnly from "../../components/AdminWalletOnly";
import Field from "../../components/Field";
import { Message } from "../../components/Status";
import { useElectionAction } from "../../components/useAction";

function PartyForm({ parties }) {
  const navigate = useNavigate();
  const [submit, pending] = useElectionAction(async (form) => {
    const data = new FormData(form);
    const name = data.get("name").trim();
    if (parties.some((party) => party.name.toLowerCase() === name.toLowerCase())) {
      throw new Error("A party with this name was already added.");
    }
    const { logo } = await api.uploadLogo(data.get("logo"));
    await addParty(name, logo);
    toast.success(`${name} is added.`);
    navigate("/candidates");
  });

  return (
    <section className="card form-card">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit(event.currentTarget);
        }}
      >
        <Field
          label="Party name"
          name="name"
          maxLength={60}
          pattern=".*\S.*"
          title="Enter a name"
        />
        <Field
          label="Party logo"
          name="logo"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hint="PNG, JPEG or WebP, up to 2 MB"
        />
        <button type="submit" className="button" disabled={pending}>
          {pending ? "Confirm in your wallet" : "Add party"}
        </button>
      </form>
    </section>
  );
}

export default function AddParty() {
  return (
    <>
      <h1>Add a party</h1>
      <AdminWalletOnly>
        {({ phase, parties }) =>
          phase === "registration" ? (
            <PartyForm parties={parties} />
          ) : (
            <Message title="The registration phase is over">
              <p>Parties can be added again after the election is reset.</p>
            </Message>
          )
        }
      </AdminWalletOnly>
    </>
  );
}
