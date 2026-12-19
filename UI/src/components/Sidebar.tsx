import type { NavigationItem } from "../data/navigation";
import { Brand } from "./Brand";

type SidebarProps = {
  activePage: string;
  items: NavigationItem[];
  onNavigate: (page: string) => void;
};

export function Sidebar({ activePage, items, onNavigate }: SidebarProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[224px] flex-col border-r border-[#233a59] bg-[#0d2342] lg:flex">
      <Brand />
      <div className="px-4 pt-3">
        <nav className="space-y-0" aria-label="Main navigation">
          {items.map(({ label, icon: Icon, count }) => (
            <button key={label} onClick={() => onNavigate(label)} className={`group flex h-9 w-full items-center gap-3 rounded-xl px-3 text-left text-[10px] font-bold transition ${activePage === label ? "bg-white text-[#102957] shadow-[inset_3px_0_#1d5fe3]" : "text-[#d2dbea] hover:bg-white hover:text-[#102957]"}`}>
              <Icon size={17} strokeWidth={1.8} className={`transition-colors ${activePage === label ? "text-[#102957]" : "text-white group-hover:text-[#102957]"}`} />
              <span className="flex-1">{label}</span>
              {count && <small className="rounded-md bg-[#f1f4f8] px-1.5 py-0.5 text-[9px] text-[#7e8ca0]">{count}</small>}
            </button>
          ))}
        </nav>
      </div>
    </aside>
  );
}
