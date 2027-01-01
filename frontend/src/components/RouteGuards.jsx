import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";
import { Loading } from "./Status";

const homeOf = (user) => (user.role === "admin" ? "/admin-welcome" : "/welcome");

/** Hides pages that do not apply. The server and the contract check every request themselves. */
export function RequireLogin({ role }) {
  const { user, ready } = useSelector((state) => state.auth);
  if (!ready) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to={homeOf(user)} replace />;
  return <Outlet />;
}

export function GuestOnly() {
  const { user, ready } = useSelector((state) => state.auth);
  if (!ready) return <Loading />;
  return user ? <Navigate to={homeOf(user)} replace /> : <Outlet />;
}
