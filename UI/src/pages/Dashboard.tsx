import { useSelector } from "react-redux";
import type { RootState } from "../store/store";
import { summaryItems } from "../data/dashboard";
import { StatCard } from "../components/StatCard";
import { OrderAnalytics } from "../components/OrderAnalytics";
import { DeliveryStatus } from "../components/DeliveryStatus";

import { DashboardBottomPanels } from "../components/DashboardBottomPanels";

export function Dashboard() {
  const role = useSelector((state: RootState) => state.auth.user?.role);
  return (
    <div className="space-y-3">
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5" aria-label={`${role ?? "Admin"} dashboard metrics`}>
        {summaryItems.map((item, index) => <StatCard key={item.label} item={item} index={index} />)}
      </section>
      <section className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-[1.75fr_1fr] 2xl:grid-cols-[1.72fr_.95fr]">
        <OrderAnalytics />
        <DeliveryStatus />

      </section>
      <DashboardBottomPanels />
    </div>
  );
}


