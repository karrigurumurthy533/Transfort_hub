import { CreditCard, FileBarChart2, Truck, UserPlus } from "lucide-react";
import toast from "react-hot-toast";

const quickActions = [
  { label: "Add user", icon: UserPlus },
  { label: "Add service", icon: Truck },
  { label: "View reports", icon: FileBarChart2 },
  { label: "Payments", icon: CreditCard },
];

export function QuickActions() {
  return (
    <section className="rounded-2xl border border-[#e8edf4] bg-white shadow-[0_3px_12px_#19375f06]">
      <div className="border-b border-[#edf1f6] px-5 py-4"><h2 className="text-[14px] font-bold text-[#19365b]">Quick actions</h2><p className="mt-1 text-[11px] text-[#95a1b2]">Shortcuts to common tasks</p></div>
      <div className="grid grid-cols-2 gap-2.5 p-4 sm:p-5">{quickActions.map(({ label, icon: Icon }) => <button key={label} onClick={() => toast(`${label} is ready`)} className="group flex min-h-[82px] flex-col items-center justify-center gap-2 rounded-xl border border-[#e9edf4] bg-white text-[#4b6689] transition hover:border-[#f0ca80] hover:bg-[#fffbf3] hover:text-[#bd7d07]"><Icon size={19} /><span className="text-[10px] font-semibold">{label}</span></button>)}</div>
    </section>
  );
}
