import { useId } from "react";

export default function Field({ label, hint, ...input }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-describedby={hint && `${id}-hint`} required {...input} />
      {hint && <small id={`${id}-hint`}>{hint}</small>}
    </div>
  );
}
