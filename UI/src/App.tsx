import { useSelector } from "react-redux";
import { Home } from "./pages/Home";
import { Login } from "./pages/Login";
import { Dashboard } from "./pages/Dashboard";
import { DashboardLayout } from "./components/DashboardLayout";
import type { RootState } from "./store/store";

export default function App() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  const { accessToken, user } = useSelector((state: RootState) => state.auth);
  if (path === "/login") return <Login />;
  if (path === "/dashboard") {
    const page = new URLSearchParams(window.location.search).get("page") || "Dashboard";
    return accessToken && user ? <DashboardLayout role={user.role} initialPage={page}><Dashboard /></DashboardLayout> : <Login />;
  }
  return <Home />;
}
