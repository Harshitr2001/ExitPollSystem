import { useDispatch } from "react-redux";
import { Link } from "react-router-dom";
import Field from "../components/Field";
import { useAction } from "../components/useAction";
import { login } from "../store/authSlice";

export default function Login() {
  const dispatch = useDispatch();
  // The route guard moves on to the right dashboard once the user is in the store.
  const [submit, pending] = useAction((form) =>
    dispatch(login(Object.fromEntries(new FormData(form)))).unwrap(),
  );

  return (
    <section className="card narrow">
      <h1>Login</h1>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit(event.currentTarget);
        }}
      >
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field label="Password" name="password" type="password" autoComplete="current-password" />
        <button type="submit" className="button" disabled={pending}>
          {pending ? "Logging in" : "Login"}
        </button>
      </form>
      <p className="muted">
        Not registered yet? <Link to="/signup">Create an account</Link>
      </p>
    </section>
  );
}
