import { PHASES } from "../chain/election";

const LABELS = { registration: "Registration", voting: "Voting", result: "Result", reset: "Reset" };

export const phaseLabel = (phase) => LABELS[phase];

export default function PhaseSteps({ current }) {
  return (
    <ol className="phases" aria-label="Election phases">
      {PHASES.map((phase, index) => (
        <li key={phase} aria-current={phase === current ? "step" : undefined}>
          <span className="phase-number">{index + 1}</span>
          {LABELS[phase]}
        </li>
      ))}
    </ol>
  );
}
