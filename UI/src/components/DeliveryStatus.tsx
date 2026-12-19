import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Truck } from "lucide-react";

const statuses = [
  { name: "Delivered", value: 942, color: "#08a65a", percent: "94.2%" },
  { name: "Pending", value: 48, color: "#ff9000", percent: "4.8%" },
  { name: "Failed", value: 10, color: "#ef3340", percent: "1.0%" },
];

export function DeliveryStatus() {
  return (
    <section className="dash-panel min-w-0 overflow-hidden">
      <header className="flex items-center gap-3 border-b border-[#edf1fa] px-4 py-3 sm:px-5"><Truck size={21} className="text-blue-600" strokeWidth={2.5} /><div><h2 className="dash-panel-title">Delivery Status</h2><p className="dash-panel-subtitle">Today's delivery summary</p></div></header>
      <div className="flex min-h-[272px] flex-col items-center justify-center gap-2 px-3 py-4 sm:flex-row sm:gap-0">
        <div className="relative h-[190px] w-full max-w-[220px] shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart><Pie data={statuses} dataKey="value" nameKey="name" innerRadius={61} outerRadius={88} paddingAngle={2} stroke="none">{statuses.map((item) => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip contentStyle={{ border: "1px solid #e1e7f1", borderRadius: 10, fontSize: 11 }} /></PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><strong className="text-[25px] font-extrabold text-[#102957]">94.2%</strong><span className="text-[10px] font-medium text-[#536585]">Success Rate</span></div>
        </div>
        <div className="grid w-full grid-cols-3 gap-2 sm:grid-cols-1 sm:gap-3">
          {statuses.map((item) => <div key={item.name} className="flex items-center gap-2 text-[10px]"><i className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} /><span className="min-w-0 flex-1 font-medium text-[#26395f]">{item.name}</span><strong className="text-[#12264a]">{item.value}</strong><span className="hidden text-[#7786a1] sm:inline">{item.percent}</span></div>)}
        </div>
      </div>
    </section>
  );
}

