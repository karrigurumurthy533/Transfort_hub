import { Building2, CheckCircle2, CircleUserRound, PackageCheck, Truck, UserPlus, Zap } from "lucide-react";

type TopDriver = { driver_id: string; driver_name: string; driver_code: string; deliveries: number };
type UnitMetric = { unit_name: string; orders: number; success_rate: number };
type Activity = { kind: string; text: string; date: string };

function PanelHeader({ icon: Icon, title, tone = "text-blue-600" }: { icon: typeof Building2; title: string; tone?: string }) {
  return <header className="flex items-center justify-between gap-2 border-b border-[#edf1fa] px-4 py-3 sm:px-5"><h2 className="flex items-center gap-2.5 text-[13px] font-extrabold text-[#102957]"><Icon size={18} className={tone} />{title}</h2><span className="text-[10px] text-[#7d8ba6]">Live data</span></header>;
}

function relativeTime(value: string) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (!Number.isFinite(seconds)) return "";
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export function DashboardBottomPanels({ topDrivers, unitPerformance, activities }: { topDrivers: TopDriver[]; unitPerformance: UnitMetric[]; activities: Activity[] }) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-[1.2fr_1.15fr_1.3fr]">
      <section className="dash-panel min-w-0 overflow-hidden"><PanelHeader icon={Truck} title="Top Performing Drivers" tone="text-orange-500" />
        <table className="w-full table-fixed text-left text-[11px]"><thead className="bg-[#f6f8fd] text-[#283b61]"><tr><th className="w-[65%] px-3 py-2.5">Driver</th><th className="w-[35%] px-3 py-2.5 text-right">Delivered orders</th></tr></thead><tbody>{topDrivers.map((driver) => <tr key={driver.driver_id} className="border-t border-[#eef1f7]"><td className="px-3 py-2"><span className="inline-flex max-w-full items-center gap-2 font-semibold text-[#16294d]"><i className="grid size-6 shrink-0 place-items-center rounded-full bg-[#e6edf9] text-[8px] not-italic text-[#38537d]"><CircleUserRound size={15}/></i><span className="truncate">{driver.driver_name}<small className="ml-1 text-[#71819d]">{driver.driver_code}</small></span></span></td><td className="px-3 py-2 text-right font-semibold text-[#26395f]">{driver.deliveries}</td></tr>)}{topDrivers.length === 0 && <tr><td colSpan={2} className="px-3 py-6 text-center text-[#71819d]">No completed orders yet.</td></tr>}</tbody></table>
      </section>
      <section className="dash-panel min-w-0 overflow-hidden"><PanelHeader icon={Building2} title="Unit Performance" />
        <div className="grid grid-cols-[1.3fr_.55fr_1fr_.6fr] bg-[#f6f8fd] px-3 py-2.5 text-[9px] font-semibold text-[#283b61]"><span>Unit</span><span className="text-right">Orders</span><span></span><span className="text-right">Delivered</span></div>
        <div className="px-3">{unitPerformance.map((unit) => <div key={unit.unit_name} className="grid grid-cols-[1.3fr_.55fr_1fr_.6fr] items-center gap-2 border-t border-[#eef1f7] py-3 text-[9px]"><b className="truncate text-[11px] text-[#16294d]">{unit.unit_name}</b><span className="text-right font-semibold text-[#26395f]">{unit.orders}</span><span className="h-2 overflow-hidden rounded-full bg-[#e7ebf3]"><i className="block h-full rounded-full bg-emerald-500" style={{ width: `${unit.success_rate}%` }}/></span><b className="text-right text-emerald-700">{unit.success_rate}%</b></div>)}{unitPerformance.length === 0 && <p className="py-6 text-center text-[11px] text-[#71819d]">No unit order data yet.</p>}</div>
      </section>
      <section className="dash-panel min-w-0 overflow-hidden"><PanelHeader icon={Zap} title="Recent Activities" tone="text-amber-500" />
        <div className="px-4">{activities.map((activity, index) => { const Icon = activity.kind === "payment" ? CheckCircle2 : activity.kind === "driver" ? UserPlus : PackageCheck; const tone = activity.kind === "payment" ? "text-emerald-600 bg-emerald-50" : activity.kind === "driver" ? "text-blue-600 bg-blue-50" : "text-indigo-600 bg-indigo-50"; return <div key={`${activity.kind}-${activity.date}-${index}`} className="flex items-center gap-2.5 border-b border-[#eef1f7] py-3 last:border-0"><span className={`grid size-7 shrink-0 place-items-center rounded-full ${tone}`}><Icon size={15}/></span><p className="min-w-0 flex-1 truncate text-[11px] font-medium text-[#16294d]">{activity.text}</p><time className="shrink-0 text-[9px] text-[#75839b]">{relativeTime(activity.date)}</time></div>; })}{activities.length === 0 && <p className="py-6 text-center text-[11px] text-[#71819d]">No recent activity.</p>}</div>
      </section>
    </div>
  );
}
