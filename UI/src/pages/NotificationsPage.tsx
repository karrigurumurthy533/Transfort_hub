import { useState } from "react";
import { Bus, CircleDollarSign, FileBarChart2, Truck, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";

type Notice = { title: string; category: string; time: string; priority: string; unread: boolean; isNew: boolean; icon: LucideIcon; tone: string; iconTone: string };
const notices: Notice[] = [
  { title: "Order ORD-1248 delivered successfully", category: "Orders", time: "2 min ago", priority: "Normal", unread: true, isNew: true, icon: Truck, tone: "border-blue-200 bg-blue-50/70", iconTone: "bg-blue-100 text-blue-700" },
  { title: "New driver registered: Suresh Babu", category: "Drivers", time: "12 min ago", priority: "Normal", unread: true, isNew: true, icon: UserRound, tone: "border-violet-200 bg-violet-50/70", iconTone: "bg-violet-100 text-violet-700" },
  { title: "Salary batch processed for 120 drivers", category: "Salary", time: "1 hour ago", priority: "Low", unread: false, isNew: false, icon: CircleDollarSign, tone: "border-emerald-200 bg-emerald-50/70", iconTone: "bg-emerald-100 text-emerald-700" },
  { title: "Vehicle service due this week", category: "Vehicles", time: "3 hours ago", priority: "High", unread: true, isNew: false, icon: Bus, tone: "border-amber-200 bg-amber-50/70", iconTone: "bg-amber-100 text-amber-700" },
  { title: "Weekly operations report is ready", category: "Reports", time: "Yesterday", priority: "Low", unread: false, isNew: false, icon: FileBarChart2, tone: "border-rose-200 bg-rose-50/70", iconTone: "bg-rose-100 text-rose-700" },
];
type NotificationFilter = "All" | "Unread" | "New";

export function NotificationsPage({ search = "" }: { search?: string }) {
  const [filter, setFilter] = useState<NotificationFilter>("All");
  const unreadCount = notices.filter((notice) => notice.unread).length;
  const newCount = notices.filter((notice) => notice.isNew).length;
  const filteredNotices = notices.filter((notice) => {
    const matchesSearch = `${notice.title} ${notice.category} ${notice.priority}`.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === "All" || (filter === "Unread" ? notice.unread : notice.isNew);
    return matchesSearch && matchesFilter;
  });
  return (
    <div className="space-y-4">
      <nav className="flex flex-wrap items-center gap-2" aria-label="Notification filters">
        {(["All", "Unread", "New"] as const).map((item) => {
          const count = item === "All" ? notices.length : item === "Unread" ? unreadCount : newCount;
          return <button key={item} type="button" onClick={() => setFilter(item)} className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition ${filter === item ? item === "Unread" ? "border-[#c2410c] bg-[#c2410c] text-white" : item === "New" ? "border-[#15803d] bg-[#15803d] text-white" : "border-[#102957] bg-[#102957] text-white" : item === "Unread" ? "border-[#ea580c] bg-[#ea580c] text-white hover:bg-[#c2410c]" : item === "New" ? "border-[#16a34a] bg-[#16a34a] text-white hover:bg-[#15803d]" : "border-[#dfe6f1] bg-white text-[#536987] hover:border-[#9bb4d7]"}`}>{item}<span className={`rounded-full px-2 py-0.5 text-[10px] ${filter === item || item === "Unread" || item === "New" ? "bg-white/20" : "bg-[#f1f5fb]"}`}>{count}</span></button>;
        })}
      </nav>
      <section className="space-y-3" aria-label="Notification list">
        {filteredNotices.map(({ title, category, time, priority, unread, icon: Icon, tone, iconTone }) => <article key={title} className={`flex min-h-24 w-full items-center gap-4 rounded-2xl border p-4 shadow-[0_5px_18px_#10295708] transition hover:shadow-[0_10px_24px_#10295712] sm:px-5 ${tone}`}>
          <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${iconTone}`}><Icon size={21}/></span>
          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-bold text-[#536987]">{category}</span><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${priority === "High" ? "bg-rose-100 text-rose-700" : priority === "Normal" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-600"}`}>{priority}</span>{unread && <span className="size-2 rounded-full bg-[#2563eb]" aria-label="Unread"/>}</div><h3 className="mt-2 text-sm font-bold leading-snug text-[#102957]">{title}</h3><p className="mt-1 text-[11px] text-[#71819d]">{time}</p></div>
        </article>)}
        {filteredNotices.length === 0 && <div className="rounded-2xl border border-dashed border-[#dfe6f1] bg-white px-5 py-12 text-center text-sm text-[#71819d]">No matching notifications.</div>}
      </section>
    </div>
  );
}





