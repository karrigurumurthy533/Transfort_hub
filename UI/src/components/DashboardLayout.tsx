import { useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import toast, { Toaster } from "react-hot-toast";
import { Header } from "../components/Header";
import { Sidebar } from "../components/Sidebar";
import { MobileSidebar } from "../components/MobileSidebar";
import { SectionPage } from "../pages/SectionPage";
import { ProfilePage } from "../pages/ProfilePage";
import { NotificationsPage } from "../pages/NotificationsPage";
import { AssignOrderPage } from "../pages/AssignOrderPage";
import { AssignVehiclePage } from "../pages/AssignVehiclePage";
import { OrderDetailsPage } from "../pages/OrderDetailsPage";
import { DriverDetailsPage } from "../pages/DriverDetailsPage";
import { SettingsPage } from "../pages/SettingsPage";
import { SalaryPage } from "../pages/SalaryPage";
import { ReportsPage } from "../pages/ReportsPage";
import { SystemLogsPage } from "../pages/SystemLogsPage";
import { navigationItems } from "../data/navigation";

type DashboardRole = "admin" | "project_manager" | "unit_manager" | "driver";

export function DashboardLayout({ children, role }: { children: ReactNode; role: DashboardRole }) {
  const [activePage, setActivePage] = useState("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [selectedDriverId, setSelectedDriverId] = useState("");
  const reduceMotion = useReducedMotion();
  const roleTitle = role === "project_manager" ? "Project Manager Dashboard" : role === "unit_manager" ? "Unit Manager Dashboard" : role === "driver" ? "Driver Dashboard" : "Admin Dashboard";
  const title = activePage === "Dashboard" ? roleTitle : activePage;
  const navigate = (page: string) => { setActivePage(page); setMobileOpen(false); };
  const visibleNavigationItems = navigationItems.filter(({ label }) => {
    if (label === "Project Managers" && (role === "project_manager" || role === "unit_manager")) return false;
    if (label === "Unit Managers" && role === "unit_manager") return false;
    if (label === "System Logs" && role !== "admin") return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-[#18365d]">
      <Sidebar activePage={activePage} items={visibleNavigationItems} onNavigate={navigate} />
      <MobileSidebar open={mobileOpen} activePage={activePage} items={visibleNavigationItems} reduceMotion={reduceMotion} onClose={() => setMobileOpen(false)} onNavigate={navigate} />
      <div className="min-h-screen lg:pl-[224px]">
        <Header title={title} onMenu={() => setMobileOpen(true)} onSearch={setSearch} onNotifications={() => navigate("Notifications")} onProfile={() => navigate("Profile")} />
        <main className="mx-auto min-h-[calc(100vh-76px)] max-w-[1700px] px-3 py-3 sm:px-4 lg:px-5">
          {activePage === "Dashboard" ? children : activePage === "Profile" ? <ProfilePage /> : activePage === "Assign Order" ? <AssignOrderPage onBack={() => navigate("Orders")} /> : activePage === "Assign Vehicle" ? <AssignVehiclePage onBack={() => navigate("Vehicles")} /> : activePage === "Order Details" ? <OrderDetailsPage orderId={selectedOrderId} onBack={() => navigate("Orders")} onDriverClick={(id) => { setSelectedDriverId(id); navigate("Driver Details"); }} /> : activePage === "Driver Details" ? <DriverDetailsPage driverId={selectedDriverId} onBack={() => navigate("Drivers")} /> : activePage === "Salary" ? <SalaryPage /> : activePage === "Reports" ? <ReportsPage /> : activePage === "System Logs" && role === "admin" ? <SystemLogsPage /> : activePage === "Notifications" ? <NotificationsPage search={search} /> : activePage === "Settings" ? <SettingsPage /> : <SectionPage title={activePage} search={search} onSearch={setSearch} onAssignOrder={() => navigate("Assign Order")} onAssignVehicle={() => navigate("Assign Vehicle")} onOrderClick={(id) => { setSelectedOrderId(id); navigate("Order Details"); }} onDriverClick={(id) => { setSelectedDriverId(id); navigate("Driver Details"); }} />}
        </main>
      </div>
      <Toaster position="top-right" />
    </div>
  );
}









