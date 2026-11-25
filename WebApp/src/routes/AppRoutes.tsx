import React from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AnalyticsDashboard as Dashboard } from "../pages/AnalyticsDashboard";
import { Login } from "../pages/Login";
import { Settings } from "../pages/Settings";
import { NotificationsPage } from "../pages/NotificationsPage";
import { Users } from "../pages/Users";
import { Profile } from "../pages/Profile";
import { MainLayout } from "../layouts/MainLayout";
import { WorkspacePage } from "../pages/WorkspacePage";

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="users" element={<Users />} />
          <Route path="profile" element={<Profile />} />
          <Route path="settings" element={<Settings />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="*" element={<WorkspacePage />} />
        </Route>
        <Route path="login" element={<Login />} />
        <Route path="*" element={<Dashboard />} />
      </Routes>
    </BrowserRouter>
  );
}

