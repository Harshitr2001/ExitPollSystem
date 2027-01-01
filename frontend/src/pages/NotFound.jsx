import { Link } from "react-router-dom";
import { Message } from "../components/Status";

export default function NotFound() {
  return (
    <Message title="Page not found">
      <Link to="/" className="button secondary">
        Go home
      </Link>
    </Message>
  );
}
