import { motion } from "motion/react";
import type { SummaryItem } from "../data/dashboard";

const cardTone: Record<SummaryItem["tone"], string> = {
  blue: "bg-[#13a45b]",
  violet: "bg-[#7627df]",
  amber: "bg-[#ff971a]",
  rose: "bg-[#ec398a]",
  purple: "bg-[#263b92]",
};

const sparkHeights = ["h-3", "h-5", "h-4", "h-7", "h-6", "h-9", "h-11"];

export function StatCard({ item, index }: { item: SummaryItem; index: number }) {
  const Icon = item.icon;
  return (
    <motion.article initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.045 }} className={`relative min-h-[104px] overflow-hidden rounded-xl border border-white/20 ${cardTone[item.tone]} px-4 py-3 text-white shadow-[0_8px_20px_#132b4817] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_13px_25px_#132b4824]`}>
      <div className="relative z-10 flex items-start gap-3">
        <Icon size={26} strokeWidth={1.8} className="mt-1 shrink-0 text-white" />
        <div className="min-w-0"><p className="text-[12px] font-bold leading-tight text-white/90">{item.label}</p><p className="mt-2 truncate text-[21px] font-bold leading-none tracking-[-.03em] text-white">{item.value}</p></div>
      </div>
    </motion.article>
  );
}











