import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { onAccountChange } from "./chain/wallet";
import Layout from "./components/Layout";
import { GuestOnly, RequireLogin } from "./components/RouteGuards";
import AddParty from "./pages/admin/AddParty";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ChangePhase from "./pages/admin/ChangePhase";
import Voters from "./pages/admin/Voters";
import Home from "./pages/Home";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import Parties from "./pages/Parties";
import Result from "./pages/Result";
import Signup from "./pages/Signup";
import VoterDashboard from "./pages/VoterDashboard";
import VoterRegistration from "./pages/VoterRegistration";
import Voting from "./pages/Voting";
import { loadUser } from "./store/authSlice";
import { accountChanged, restoreWallet } from "./store/walletSlice";

export default function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(loadUser());
    dispatch(restoreWallet());
    return onAccountChange((address) => dispatch(accountChanged(address)));
  }, [dispatch]);

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route element={<GuestOnly />}>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
          </Route>
          <Route element={<RequireLogin />}>
            <Route path="/candidates" element={<Parties />} />
            <Route path="/result" element={<Result />} />
          </Route>
          <Route element={<RequireLogin role="user" />}>
            <Route path="/welcome" element={<VoterDashboard />} />
            <Route path="/voter-registration" element={<VoterRegistration />} />
            <Route path="/voting" element={<Voting />} />
          </Route>
          <Route element={<RequireLogin role="admin" />}>
            <Route path="/admin-welcome" element={<AdminDashboard />} />
            <Route path="/add-candidates" element={<AddParty />} />
            <Route path="/change-phase" element={<ChangePhase />} />
            <Route path="/voters" element={<Voters />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
