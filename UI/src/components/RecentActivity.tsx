import { ChevronRight, MoreHorizontal } from "lucide-react";
import toast from "react-hot-toast";
import { recentActivities } from "../data/dashboard";

export function RecentActivity() {
  return (
    <section className="rounded-2xl border border-[#e8edf4] bg-white shadow-[0_3px_12px_#19375f06]">
      <div className="flex items-center justify-between border-b border-[#edf1f6] px-5 py-4"><div><h2 className="text-[14px] font-bold text-[#19365b]">Recent activity</h2><p className="mt-1 text-[11px] text-[#95a1b2]">Latest updates from your team</p></div><button onClick={() => toast("You're viewing the latest activity")} aria-label="More activity options" className="grid size-8 place-items-center rounded-lg text-[#8998ab] hover:bg-[#f5f7fa]"><MoreHorizontal size={18} /></button></div>
      <div className="divide-y divide-[#f0f3f7] px-5">{recentActivities.map((activity) => <div className="flex items-center gap-3 py-3.5" key={activity.title}><span className={`grid size-9 shrink-0 place-items-center rounded-full text-[10px] font-bold ${activity.color}`}>{activity.initials}</span><div className="min-w-0 flex-1"><p className="truncate text-[11px] font-semibold text-[#344c6b]">{activity.title}</p><p className="mt-1 truncate text-[10px] text-[#95a1b1]">{activity.detail}</p></div><ChevronRight size={15} className="text-[#b2bdca]" /></div>)}</div>
      <button onClick={() => toast("All activity is up to date")} className="w-full border-t border-[#edf1f6] py-3 text-[10px] font-semibold text-[#5379a9] hover:bg-[#f9fbfd]">View all activity</button>
    </section>
  );
}
