import React, { type ReactNode } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { useSelector } from "react-redux";
import { AnalyticsDashboard as Dashboard } from "../pages/AnalyticsDashboard";
import { Login } from "../pages/Login";
import { Landing } from "../pages/Landing";
import { Settings } from "../pages/Settings";
import { NotificationsPage } from "../pages/NotificationsPage";
import { Users } from "../pages/Users";
import { Profile } from "../pages/Profile";
import { MainLayout } from "../layouts/MainLayout";
import { WorkspacePage } from "../pages/WorkspacePage";
import { CreateProjectManager } from "../pages/CreateProjectManager";
import { CreateUnitManager } from "../pages/CreateUnitManager";
import { Services } from "../pages/Services";
import { CreateService } from "../pages/CreateService";
import { ForgotPassword } from "../pages/ForgotPassword";
import { ResetPassword } from "../pages/ResetPassword";
import { ChangePassword } from "../pages/ChangePassword";
import { CreateLeave } from "../pages/CreateLeave";
import { LeavesPage } from "../pages/LeavesPage";
import { OrderManagement } from "../pages/OrderManagement";
import { AssignOrder } from "../pages/AssignOrder";
import { OrderDetailsPage } from "../pages/OrderDetailsPage";
import { LiveTrackingPage } from "../pages/LiveTrackingPage";
import { VehicleManagement } from "../pages/VehicleManagement";
import { AttendanceManagement } from "../pages/AttendanceManagement";
import { OrderReports } from "../pages/OrderReports";
import type { RootState } from "../store/store";

function RequireAuth({ children }: { children: ReactNode }) {
  const token = useSelector((state: RootState) => state.auth.accessToken);
  const isFirstLogin = Boolean(useSelector((state: RootState) => state.auth.user?.is_first_login));
  const location = useLocation();
  if (token && isFirstLogin && location.pathname !== '/change-password') return <Navigate to="/change-password" replace />;
  return token ? (
    <>{children}</>
  ) : (
    <Navigate to="/login" replace state={{ from: location }} />
  );
}

function RequireAdmin({ children }: { children: ReactNode }) {
  const role = useSelector((state: RootState) => state.auth.user?.role);
  return role === "admin" ? <>{children}</> : <Navigate to="/dashboard" replace />;
}

function RequireAdminOrProjectManager({ children }: { children: ReactNode }) {
  const role = useSelector((state: RootState) => state.auth.user?.role);
  return role === "admin" || role === "project_manager" ? (
    <>{children}</>
  ) : (
    <Navigate to="/dashboard" replace />
  );
}

function RequireUnitManager({ children }: { children: ReactNode }) {
  const role = useSelector((state: RootState) => state.auth.user?.role);
  return role === "unit_manager" ? (
    <>{children}</>
  ) : (
    <Navigate to="/dashboard" replace />
  );
}

function RequireOperationsManager({ children }: { children: ReactNode }) {
  const role = useSelector((state: RootState) => state.auth.user?.role);
  return ["admin", "project_manager", "unit_manager"].includes(role || "") ? <>{children}</> : <Navigate to="/dashboard" replace />;
}

function GuestOnly({ children }: { children: ReactNode }) {
  const token = useSelector((state: RootState) => state.auth.accessToken);
  return token ? <Navigate to="/dashboard" replace /> : <>{children}</>;
}

function ServiceRoute() {
  const { pathname } = useLocation();
  return pathname.replace(/\/$/, "") === "/services" ? (
    <Services />
  ) : (
    <WorkspacePage />
  );
}

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route
          path="login"
          element={
            <GuestOnly>
              <Login />
            </GuestOnly>
          }
        />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route
          path="change-password"
          element={
            <RequireAuth>
              <ChangePassword />
            </RequireAuth>
          }
        />
        <Route
          element={
            <RequireAuth>
              <MainLayout />
            </RequireAuth>
          }
        >
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="tracking" element={<RequireAdmin><LiveTrackingPage /></RequireAdmin>} />
          <Route path="vehicles" element={<RequireAdmin><VehicleManagement /></RequireAdmin>} />
          <Route path="attendances" element={<RequireOperationsManager><AttendanceManagement /></RequireOperationsManager>} />
          <Route path="reports" element={<RequireOperationsManager><OrderReports /></RequireOperationsManager>} />
          <Route
            path="users/project-managers/new"
            element={
              <RequireAdmin>
                <CreateProjectManager />
              </RequireAdmin>
            }
          />
          <Route
            path="users/unit-managers/new"
            element={
              <RequireAdminOrProjectManager>
                <CreateUnitManager />
              </RequireAdminOrProjectManager>
            }
          />
          <Route path="users/*" element={<Users />} />
          <Route
            path="services/new"
            element={
              <RequireAdmin>
                <CreateService />
              </RequireAdmin>
            }
          />
          <Route
            path="services/*"
            element={
              <RequireAdmin>
                <ServiceRoute />
              </RequireAdmin>
            }
          />
          <Route path="profile" element={<Profile />} />
          <Route path="leaves" element={<LeavesPage />} />
          <Route path="leaves/new" element={<CreateLeave />} />
          <Route
            path="orders"
            element={
              <RequireUnitManager>
                <OrderManagement />
              </RequireUnitManager>
            }
          />
          <Route
            path="orders/assign"
            element={
              <RequireUnitManager>
                <AssignOrder />
              </RequireUnitManager>
            }
          />
          <Route
            path="orders/:orderId"
            element={
              <RequireUnitManager>
                <OrderDetailsPage />
              </RequireUnitManager>
            }
          />
          <Route path="settings" element={<Settings />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="*" element={<WorkspacePage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
