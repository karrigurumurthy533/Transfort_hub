import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import type { NavigationItem } from "../data/navigation";
import { Brand } from "./Brand";

type MobileSidebarProps = {
  open: boolean;
  activePage: string;
  items: NavigationItem[];
  reduceMotion: boolean | null;
  onClose: () => void;
  onNavigate: (page: string) => void;
};

export function MobileSidebar({ open, activePage, items, reduceMotion, onClose, onNavigate }: MobileSidebarProps) {
  return (
    <AnimatePresence>
      {open && <>
        <motion.button aria-label="Close navigation" className="fixed inset-0 z-40 bg-[#122b49]/35 backdrop-blur-[2px] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
        <motion.aside initial={reduceMotion ? false : { x: -240 }} animate={{ x: 0 }} exit={{ x: -240 }} transition={{ duration: reduceMotion ? 0 : 0.2, ease: "easeOut" }} className="fixed inset-y-0 left-0 z-50 flex w-[240px] flex-col border-r border-[#233a59] bg-[#0d2342] shadow-xl lg:hidden">
          <div className="flex items-center justify-between"><Brand /><button onClick={onClose} aria-label="Close menu" className="mr-4 grid size-9 place-items-center rounded-lg text-[#71829a] hover:bg-[#f4f6f9]"><X size={18} /></button></div>
          <nav className="space-y-0 px-4 pt-2" aria-label="Mobile navigation">
            {items.map(({ label, icon: Icon }) => <button key={label} onClick={() => onNavigate(label)} className={`group flex h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-[10px] font-bold transition ${activePage === label ? "bg-white text-[#102957]" : "text-[#d2dbea] hover:bg-white hover:text-[#102957]"}`}><Icon size={18} className={`transition-colors ${activePage === label ? "text-[#102957]" : "text-white group-hover:text-[#102957]"}`} />{label}</button>)}
          </nav>
        </motion.aside>
      </>}
    </AnimatePresence>
  );
}


















