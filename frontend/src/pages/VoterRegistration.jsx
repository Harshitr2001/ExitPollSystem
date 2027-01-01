import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { api } from "../api/client";
import { registerVoter } from "../chain/election";
import ElectionData from "../components/ElectionData";
import Field from "../components/Field";
import { Message } from "../components/Status";
import { useElectionAction } from "../components/useAction";
import WalletCard from "../components/WalletCard";

const MINIMUM_AGE = 18;

function latestBirthDate() {
  const date = new Date();
  date.setFullYear(date.getFullYear() - MINIMUM_AGE);
  return date.toISOString().slice(0, 10);
}

function RegistrationForm({ wallet }) {
  const [submit, pending] = useElectionAction(async (form) => {
    const details = Object.fromEntries(new FormData(form));
    const { cardKey, signature } = await api.registerVoter({ ...details, wallet });
    await registerVoter(cardKey, signature);
    toast.success("You are registered to vote.");
  });

  return (
    <section className="card">
      <h2>Your details</h2>
      <p className="muted">
        The server checks these against the voter roll. Your wallet then records the registration on
        the blockchain, without your name or ID numbers.
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit(event.currentTarget);
        }}
      >
        <div className="field-row">
          <Field label="Voter card number" name="cardNumber" maxLength={20} autoComplete="off" />
          <Field
            label="Aadhaar number"
            name="aadhaarNumber"
            inputMode="numeric"
            pattern="[0-9 ]{12,14}"
            title="12 digits"
            autoComplete="off"
          />
        </div>
        <Field
          label="Birth date"
          name="birthDate"
          type="date"
          max={latestBirthDate()}
          hint={`Voters must be at least ${MINIMUM_AGE}`}
        />
        <div className="field-row">
          <Field label="State" name="state" autoComplete="address-level1" maxLength={80} />
          <Field label="City" name="city" autoComplete="address-level2" maxLength={80} />
        </div>
        <Field label="Address" name="address" autoComplete="street-address" maxLength={300} />
        <button type="submit" className="button" disabled={pending}>
          {pending ? "Confirm in your wallet" : "Register to vote"}
        </button>
      </form>
    </section>
  );
}

function RegistrationContent({ phase, voter }) {
  const wallet = useSelector((state) => state.wallet.address);

  if (phase !== "registration") {
    return (
      <Message title="Registration is closed">
        <p>It opens again when the next election starts.</p>
      </Message>
    );
  }
  if (voter.registered) {
    return (
      <Message title="You are registered">
        <p>This wallet can vote once voting starts.</p>
      </Message>
    );
  }
  return (
    <div className="stack">
      <WalletCard />
      {wallet && <RegistrationForm wallet={wallet} />}
    </div>
  );
}

export default function VoterRegistration() {
  return (
    <>
      <h1>Voter registration</h1>
      <ElectionData>{(election) => <RegistrationContent {...election} />}</ElectionData>
    </>
  );
}
