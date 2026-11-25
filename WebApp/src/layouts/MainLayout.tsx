import React from "react";
import { Outlet } from "react-router-dom";
import { HeaderBar as Header } from "../components/HeaderBar";
import { Sidebar } from "../components/Sidebar";

export function MainLayout() {
  return (
    <>
      <Sidebar />
      <main className="main-content">
        <Header />
        <div className="page-wrap">
          <Outlet />
        </div>
      </main>
    </>
  );
}
