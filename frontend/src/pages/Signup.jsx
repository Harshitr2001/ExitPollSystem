import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { api } from "../api/client";
import Field from "../components/Field";
import { useAction } from "../components/useAction";

export default function Signup() {
  const navigate = useNavigate();
  const [submit, pending] = useAction(async (form) => {
    await api.register(Object.fromEntries(new FormData(form)));
    toast.success("Account created. You can log in now.");
    navigate("/login");
  });

  return (
    <section className="card narrow">
      <h1>Create an account</h1>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit(event.currentTarget);
        }}
      >
        <div className="field-row">
          <Field label="First name" name="firstName" autoComplete="given-name" maxLength={60} />
          <Field label="Last name" name="lastName" autoComplete="family-name" maxLength={60} />
        </div>
        <Field
          label="Phone number"
          name="phone"
          type="tel"
          autoComplete="tel"
          pattern="\+?[0-9]{10,15}"
          title="10 to 15 digits"
        />
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          hint="At least 8 characters"
        />
        <button type="submit" className="button" disabled={pending}>
          {pending ? "Creating account" : "Create account"}
        </button>
      </form>
      <p className="muted">
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </section>
  );
}
