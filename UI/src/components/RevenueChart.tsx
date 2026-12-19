import { ChevronDown } from "lucide-react";
import { revenueMonths, revenueValues } from "../data/dashboard";

export function RevenueChart() {
  return (
    <section className="rounded-2xl border border-[#e8edf4] bg-white shadow-[0_3px_12px_#19375f06]">
      <div className="flex items-center justify-between border-b border-[#edf1f6] px-5 py-4 sm:px-6"><div><h2 className="text-[14px] font-bold text-[#19365b]">Revenue overview</h2><p className="mt-1 text-[11px] text-[#95a1b2]">Monthly revenue performance</p></div><button className="flex items-center gap-2 rounded-lg border border-[#e8edf4] px-3 py-2 text-[10px] font-semibold text-[#526985] hover:bg-[#f8fafd]">Last 6 months <ChevronDown size={13} /></button></div>
      <div className="px-5 pb-4 pt-5 sm:px-6"><div className="flex h-[205px] gap-3"><div className="flex flex-col justify-between pb-5 text-[9px] text-[#a4afbd]"><span>100k</span><span>75k</span><span>50k</span><span>25k</span><span>0</span></div><div className="relative grid flex-1 grid-cols-6 items-end gap-3 pb-6 sm:gap-7">{[0, 1, 2, 3, 4].map((row) => <span key={row} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[#edf1f6]" style={{ bottom: `${24 + row * 25}%` }} />)}{revenueValues.map((value, index) => <div key={revenueMonths[index]} className="z-10 flex h-full flex-col items-center justify-end gap-2"><span className="text-[10px] font-bold text-[#445772]">{value}k</span><div className={`w-full max-w-[44px] rounded-t-[8px] transition-all duration-300 hover:brightness-105 ${index === 5 ? "bg-[#eda326]" : "bg-[#f6c36c]"}`} style={{ height: `${value * 1.42}px` }} /><span className="absolute bottom-0 text-[9px] text-[#8794a7]">{revenueMonths[index]}</span></div>)}</div></div></div>
    </section>
  );
}
