import { useState } from "react";
import { FiMenu, FiX } from "react-icons/fi";
import { useDispatch, useSelector } from "react-redux";
import { Link, NavLink, Outlet } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import { logout } from "../store/authSlice";

const LINKS = {
  guest: [
    ["/", "Home"],
    ["/login", "Login"],
    ["/signup", "Register"],
  ],
  user: [
    ["/welcome", "Welcome"],
    ["/candidates", "Parties"],
    ["/voter-registration", "Voter registration"],
    ["/voting", "Voting"],
    ["/result", "Result"],
  ],
  admin: [
    ["/admin-welcome", "Welcome"],
    ["/candidates", "Parties"],
    ["/add-candidates", "Add party"],
    ["/voters", "Voters"],
    ["/change-phase", "Change phase"],
    ["/result", "Result"],
  ],
};

export default function Layout() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <header className="site-header">
        <Link to="/" className="brand" onClick={closeMenu}>
          Exit Poll System
        </Link>
        <button
          type="button"
          className="menu-button"
          aria-expanded={menuOpen}
          aria-controls="site-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <FiX /> : <FiMenu />}
        </button>
        <nav id="site-menu" className={menuOpen ? "open" : undefined} aria-label="Main">
          {LINKS[user?.role ?? "guest"].map(([to, label]) => (
            <NavLink key={to} to={to} end onClick={closeMenu}>
              {label}
            </NavLink>
          ))}
          {user && (
            <button
              type="button"
              onClick={() => {
                closeMenu();
                dispatch(logout());
              }}
            >
              Logout
            </button>
          )}
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
      <ToastContainer theme="dark" position="bottom-right" autoClose={5000} />
    </>
  );
}
