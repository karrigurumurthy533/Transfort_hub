import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3 } from "lucide-react";

export type MonthlyOrderMetric = { month: string; total: number; completed: number; pending: number };

export function OrderAnalytics({ data, year }: { data: MonthlyOrderMetric[]; year: number }) {
  return (
    <section className="dash-panel min-w-0 overflow-hidden">
      <header className="flex items-center justify-between gap-3 border-b border-[#edf1fa] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3"><BarChart3 size={21} className="text-blue-600" strokeWidth={2.6} /><div><h2 className="dash-panel-title">Order Analytics</h2><p className="dash-panel-subtitle">Order overview · Jan–Dec</p></div></div>
        <span className="rounded-lg border border-[#e8ecf5] bg-[#f8f9fe] px-3 py-2 text-[10px] font-semibold text-[#25365e]">{year}</span>
      </header>
      <div className="h-[272px] px-2 pb-2 pt-3 sm:px-3">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 9, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid stroke="#e8edf8" strokeDasharray="4 4" vertical={false} />
            <XAxis dataKey="month" tick={{ fill: "#4d5e7d", fontSize: 10, fontWeight: 600 }} axisLine={false} tickLine={false} interval={0} />
            <YAxis tick={{ fill: "#5a6b8a", fontSize: 9 }} axisLine={false} tickLine={false} width={39} />
            <Tooltip contentStyle={{ border: "1px solid #e1e7f1", borderRadius: 12, fontSize: 11, boxShadow: "0 10px 24px #12264a15" }} />
            <Legend verticalAlign="top" align="right" height={27} iconType="circle" wrapperStyle={{ fontSize: 9, color: "#26395f" }} />
            <Bar dataKey="total" name="Total Orders" fill="#1765f5" radius={[4, 4, 0, 0]} maxBarSize={27} />
            <Line type="monotone" dataKey="completed" name="Completed" stroke="#08a65a" strokeWidth={2.5} dot={{ r: 3, fill: "#08a65a" }} />
            <Line type="monotone" dataKey="pending" name="Pending" stroke="#ff8a00" strokeWidth={2.5} dot={{ r: 3, fill: "#ff8a00" }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}


