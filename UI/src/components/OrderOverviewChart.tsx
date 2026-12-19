import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const orderData = [
  { month: "Jan", delivered: 360, active: 42, pending: 18 },
  { month: "Feb", delivered: 430, active: 56, pending: 24 },
  { month: "Mar", delivered: 398, active: 45, pending: 22 },
  { month: "Apr", delivered: 520, active: 76, pending: 34 },
  { month: "May", delivered: 485, active: 72, pending: 33 },
  { month: "Jun", delivered: 590, active: 88, pending: 42 },
  { month: "Jul", delivered: 552, active: 86, pending: 42 },
  { month: "Aug", delivered: 665, active: 96, pending: 49 },
  { month: "Sep", delivered: 620, active: 92, pending: 48 },
  { month: "Oct", delivered: 740, active: 108, pending: 52 },
  { month: "Nov", delivered: 706, active: 108, pending: 46 },
  { month: "Dec", delivered: 835, active: 128, pending: 57 },
];

export function OrderOverviewChart() {
  return (
    <section className="min-w-0 rounded-2xl border border-[#e8edf4] bg-white shadow-[0_3px_12px_#19375f06]">
      <div className="border-b border-[#edf1f6] px-5 py-4 sm:px-6">
        <h2 className="text-[14px] font-bold text-[#19365b]">Order Overview This Month</h2>
        <p className="mt-1 text-[11px] text-[#95a1b2]">Monthly order status · January to December</p>
      </div>
      <div className="h-[280px] min-w-0 px-2 pb-3 pt-4 sm:px-5">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={orderData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="#edf1f6" strokeDasharray="4 4" vertical={false} />
            <XAxis dataKey="month" tick={{ fill: "#8794a7", fontSize: 10 }} axisLine={false} tickLine={false} interval={0} />
            <YAxis tick={{ fill: "#a4afbd", fontSize: 9 }} axisLine={false} tickLine={false} width={40} />
            <Tooltip cursor={{ fill: "#f7f9fc" }} contentStyle={{ border: "1px solid #e8edf4", borderRadius: 12, fontSize: 11, boxShadow: "0 8px 24px #19375f12" }} />
            <Legend verticalAlign="top" align="right" height={28} iconType="circle" wrapperStyle={{ fontSize: 10, color: "#526985" }} />
            <Bar dataKey="delivered" name="Delivered" stackId="orders" fill="#2563eb" />
            <Bar dataKey="active" name="Active" stackId="orders" fill="#f59e0b" />
            <Bar dataKey="pending" name="Pending" stackId="orders" fill="#16a34a" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
