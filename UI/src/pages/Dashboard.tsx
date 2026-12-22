import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import type { RootState } from "../store/store";
import { summaryItems } from "../data/dashboard";
import { StatCard } from "../components/StatCard";
import { OrderAnalytics, type MonthlyOrderMetric } from "../components/OrderAnalytics";
import { DeliveryStatus } from "../components/DeliveryStatus";
import { DashboardBottomPanels } from "../components/DashboardBottomPanels";

type DashboardPayload = {
  date: string;
  summary: {
    total_drivers: number; active_drivers: number; delivered_orders: number; active_orders: number;
    salary_paid_this_month_inr: number; salary_payments_this_month: number; total_users: number; attendance_present_today: number;
  };
  orders_by_month: MonthlyOrderMetric[];
  delivery_status: { name: string; value: number }[];
  top_drivers: { driver_id: string; driver_name: string; driver_code: string; deliveries: number }[];
  unit_performance: { unit_name: string; orders: number; success_rate: number }[];
  recent_activities: { kind: string; text: string; date: string }[];
};

const emptyDashboard: DashboardPayload = {
  date: "",
  summary: { total_drivers: 0, active_drivers: 0, delivered_orders: 0, active_orders: 0, salary_paid_this_month_inr: 0, salary_payments_this_month: 0, total_users: 0, attendance_present_today: 0 },
  orders_by_month: Array.from({ length: 12 }, (_, index) => ({ month: new Date(Date.UTC(new Date().getFullYear(), index, 1)).toLocaleString("en", { month: "short", timeZone: "UTC" }), total: 0, completed: 0, pending: 0 })),
  delivery_status: [{ name: "Delivered", value: 0 }, { name: "Active", value: 0 }, { name: "Pending", value: 0 }, { name: "Cancelled", value: 0 }],
  top_drivers: [], unit_performance: [], recent_activities: [],
};

export function Dashboard() {
  const { accessToken, user } = useSelector((state: RootState) => state.auth);
  const apiBase = useMemo(() => (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1").replace(/\/$/, ""), []);
  const [dashboard, setDashboard] = useState<DashboardPayload>(emptyDashboard);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    setLoading(true);
    fetch(`${apiBase}/dashboard`, { headers: { Authorization: `Bearer ${accessToken}` } })
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.message || "Could not load dashboard");
        return body as DashboardPayload;
      })
      .then((body) => { if (active) { setDashboard({ ...emptyDashboard, ...body }); setError(""); } })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load dashboard"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [accessToken, apiBase]);

  const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(dashboard.summary.salary_paid_this_month_inr);
  const summaryValues: Record<string, string> = {
    "Total Drivers": String(dashboard.summary.total_drivers),
    "Total Delivered Orders": String(dashboard.summary.delivered_orders),
    "Active Orders": String(dashboard.summary.active_orders),
    "Total Payment This Month": money,
    "Total Users": String(dashboard.summary.total_users),
  };
  const items = summaryItems.map((item) => ({ ...item, label: item.label === "Total Payment This Month" ? "Salary Paid This Month" : item.label, value: loading ? "…" : summaryValues[item.label] ?? "0" }));

  return (
    <div className="space-y-3">
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5" aria-label={`${user?.role ?? "Admin"} dashboard metrics`}>
        {items.map((item, index) => <StatCard key={item.label} item={item} index={index} />)}
      </section>
      <section className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-[1.75fr_1fr] 2xl:grid-cols-[1.72fr_.95fr]">
        <OrderAnalytics data={dashboard.orders_by_month} year={dashboard.date ? Number(dashboard.date.slice(0, 4)) : new Date().getFullYear()} />
        <DeliveryStatus statuses={dashboard.delivery_status} />
      </section>
      <DashboardBottomPanels topDrivers={dashboard.top_drivers} unitPerformance={dashboard.unit_performance} activities={dashboard.recent_activities} />
    </div>
  );
}
