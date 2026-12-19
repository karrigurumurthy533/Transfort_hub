import { ArrowRight, Building2, CheckCircle2, CircleUserRound, PackageCheck, Truck, Zap } from "lucide-react";

const drivers = [
  ["Ramesh Kumar", "142", "₹25,000"],
  ["Suresh Babu", "128", "₹22,000"],
  ["Mahesh Naidu", "121", "₹20,000"],
  ["Raj Kumar", "118", "₹18,000"],
  ["Venkatesh", "110", "₹16,000"],
];
const units = [["Chennai Unit", "420", 96.5], ["Coimbatore Unit", "380", 94], ["Madurai Unit", "320", 92.8], ["Trichy Unit", "290", 91.2]];
const activities = [
  { icon: CheckCircle2, tone: "text-emerald-600 bg-emerald-50", text: "Order #ORD-1248 delivered successfully", time: "2 min ago" },
  { icon: Truck, tone: "text-orange-600 bg-orange-50", text: "Order #ORD-1247 assigned to Driver Ramesh", time: "5 min ago" },
  { icon: CircleUserRound, tone: "text-blue-600 bg-blue-50", text: "New Driver registered: Suresh Babu", time: "12 min ago" },
  { icon: Zap, tone: "text-violet-600 bg-violet-50", text: "Salary processed for 120 drivers", time: "1 hour ago" },
  { icon: PackageCheck, tone: "text-indigo-600 bg-indigo-50", text: "New Order #ORD-1246 received", time: "1 hour ago" },
];

function PanelHeader({ icon: Icon, title, tone = "text-blue-600" }: { icon: typeof Building2; title: string; tone?: string }) {
  return <header className="flex items-center justify-between gap-2 border-b border-[#edf1fa] px-4 py-3 sm:px-5"><h2 className="flex items-center gap-2.5 text-[13px] font-extrabold text-[#102957]"><Icon size={18} className={tone} fill="currentColor" />{title}</h2><button type="button" className="flex items-center gap-1 whitespace-nowrap text-[11px] font-semibold text-[#102957]">View All <ArrowRight size={12} /></button></header>;
}

export function DashboardBottomPanels() {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-[1.2fr_1.15fr_1.3fr]">
      <section className="dash-panel min-w-0 overflow-hidden"><PanelHeader icon={Truck} title="Top Performing Drivers" tone="text-orange-500" />
        <table className="w-full table-fixed text-left text-[11px]"><thead className="bg-[#f6f8fd] text-[#283b61]"><tr><th className="w-[48%] px-3 py-2.5">Driver Name</th><th className="w-[22%] px-2 py-2.5 text-right">Deliveries</th><th className="w-[30%] px-3 py-2.5 text-right">Incentive</th></tr></thead><tbody>{drivers.map(([name, count, pay]) => <tr key={name} className="border-t border-[#eef1f7]"><td className="px-3 py-2"><span className="inline-flex max-w-full items-center gap-2 font-semibold text-[#16294d]"><i className="grid size-6 shrink-0 place-items-center rounded-full bg-[#e6edf9] text-[8px] not-italic text-[#38537d]"><CircleUserRound size={15}/></i><span className="truncate">{name}</span></span></td><td className="px-2 py-2 text-right font-semibold text-[#26395f]">{count}</td><td className="px-3 py-2 text-right font-bold text-emerald-700">{pay}</td></tr>)}</tbody></table>      </section>
      <section className="dash-panel min-w-0 overflow-hidden"><PanelHeader icon={Building2} title="Unit Performance" />
        <div className="grid grid-cols-[1.3fr_.55fr_1fr_.6fr] bg-[#f6f8fd] px-3 py-2.5 text-[9px] font-semibold text-[#283b61]"><span>Unit Name</span><span className="text-right">Orders</span><span></span><span className="text-right">Success</span></div>
        <div className="px-3">{units.map(([name, orders, rate]) => <div key={name} className="grid grid-cols-[1.3fr_.55fr_1fr_.6fr] items-center gap-2 border-t border-[#eef1f7] py-3 text-[9px]"><b className="truncate text-[11px] text-[#16294d]">{name}</b><span className="text-right font-semibold text-[#26395f]">{orders}</span><span className="h-2 overflow-hidden rounded-full bg-[#e7ebf3]"><i className="block h-full rounded-full bg-emerald-500" style={{ width: `${rate}%` }}/></span><b className="text-right text-emerald-700">{rate}%</b></div>)}</div>
      </section>
      <section className="dash-panel min-w-0 overflow-hidden"><PanelHeader icon={Zap} title="Recent Activities" tone="text-amber-500" />
        <div className="px-4">{activities.map(({ icon: Icon, tone, text, time }) => <div key={text} className="flex items-center gap-2.5 border-b border-[#eef1f7] py-3 last:border-0"><span className={`grid size-7 shrink-0 place-items-center rounded-full ${tone}`}><Icon size={15}/></span><p className="min-w-0 flex-1 truncate text-[11px] font-medium text-[#16294d]">{text}</p><time className="shrink-0 text-[9px] text-[#75839b]">{time}</time></div>)}</div>
      </section>
    </div>
  );
}






