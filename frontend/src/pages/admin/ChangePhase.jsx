import { toast } from "react-toastify";
import { advancePhase, resetElection } from "../../chain/election";
import AdminWalletOnly from "../../components/AdminWalletOnly";
import PhaseSteps, { phaseLabel } from "../../components/PhaseSteps";
import { useElectionAction } from "../../components/useAction";

const NEXT_STEP = {
  registration: {
    button: "Start voting",
    effect: "Closes registration and the party list. At least two parties are needed.",
  },
  voting: {
    button: "Close voting and publish result",
    effect: "Stops voting and shows the counts to everyone.",
  },
  result: { button: "Move to reset", effect: "Hides the result and prepares a new election." },
  reset: {
    button: "Reset and start a new election",
    effect: "Starts with no parties, voters or votes. Voters must register again.",
  },
};

function PhaseControl({ phase }) {
  const { button, effect } = NEXT_STEP[phase];
  const [moveOn, pending] = useElectionAction(async () => {
    await (phase === "reset" ? resetElection() : advancePhase(phase));
    toast.success("The phase has changed.");
  });

  return (
    <section className="card">
      <h2>Current phase: {phaseLabel(phase)}</h2>
      <PhaseSteps current={phase} />
      <p className="muted">{effect} This cannot be undone.</p>
      <button type="button" className="button" onClick={moveOn} disabled={pending}>
        {pending ? "Confirm in your wallet" : button}
      </button>
    </section>
  );
}

export default function ChangePhase() {
  return (
    <>
      <h1>Change phase</h1>
      <AdminWalletOnly>{({ phase }) => <PhaseControl phase={phase} />}</AdminWalletOnly>
    </>
  );
}
