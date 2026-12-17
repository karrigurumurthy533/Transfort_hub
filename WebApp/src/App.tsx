import React from "react";
import { useSelector } from "react-redux";
import "./index.css";
import "./public-pages.css";
import { AppRoutes } from "./routes/AppRoutes";
import type { RootState } from "./store/store";

export function App() {
  const role = useSelector((state: RootState) => state.auth.user?.role);
  const className =
    role === "admin"
      ? "role-admin"
      : role === "project_manager"
      ? "role-project-manager"
      : role === "unit_manager"
        ? "role-unit-manager"
        : undefined;
  return (
    <div className={className}>
      <AppRoutes />
    </div>
  );
}
