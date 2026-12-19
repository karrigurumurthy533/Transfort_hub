import { useState } from "react";
import { Bell, ChevronDown, LogOut, Menu, Search } from "lucide-react";
import toast from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../store/store";
import { clearAuth } from "../store/authSlice";

type HeaderProps = {
  title: string;
  onMenu: () => void;
  onNotifications: () => void;
  onProfile: () => void;
  onSearch: (value: string) => void;
};

export function Header({ title, onMenu, onSearch, onNotifications, onProfile }: HeaderProps) {
  const [query, setQuery] = useState("");
  const dispatch = useDispatch<AppDispatch>();
  const user = useSelector((state: RootState) => state.auth.user);
  const signOut = () => { dispatch(clearAuth()); window.location.assign("/login"); };

  return (
    <header className="sticky top-0 z-30 flex h-[76px] items-center gap-3 border-b border-[#e8edf4] bg-[#f8f9fe]/95 px-3 backdrop-blur-xl sm:gap-5 sm:px-7 lg:px-9">
      <button className="grid size-10 shrink-0 place-items-center rounded-xl text-[#19375f] hover:bg-[#f3f6fb] lg:hidden" onClick={onMenu} aria-label="Open navigation"><Menu size={21}/></button>
      <div className="min-w-0 flex-1"><h1 className="truncate text-[18px] font-bold tracking-[-.03em] text-[#102957] sm:text-[20px]">{title}</h1></div>
      <label className="hidden h-11 w-[min(38vw,460px)] items-center gap-3 rounded-full border border-[#dfe6f1] bg-white px-4 text-[#38537d] shadow-[0_4px_15px_#1029570c] transition focus-within:border-[#8ca9d8] focus-within:shadow-[0_0_0_4px_#2365e815] md:flex">
        <Search size={18} className="shrink-0 text-[#294a7d]"/><input className="w-full bg-transparent text-[12px] font-medium text-[#18365d] outline-none placeholder:text-[#8a98af]" placeholder="Search orders, drivers, or units..." value={query} onChange={(event) => { setQuery(event.target.value); onSearch(event.target.value); }} aria-label="Search"/>
      </label>
      <button className="relative grid size-10 shrink-0 place-items-center rounded-xl text-[#49688f] transition hover:bg-[#fff7e8] hover:text-[#df9000]" aria-label="Notifications" onClick={onNotifications}><Bell size={20}/><span className="absolute -right-0.5 -top-0.5 grid size-[18px] place-items-center rounded-full border-2 border-white bg-rose-600 text-[9px] font-bold text-white">3</span></button>
      <button onClick={onProfile} className="flex shrink-0 items-center gap-2.5 rounded-xl p-1 text-left transition hover:bg-[#f7f9fc]" aria-label="Profile">
        <span className="grid size-9 place-items-center rounded-full bg-[#102957] text-[13px] font-bold text-[#ffb42d] ring-1 ring-[#102957]">{user?.full_name?.charAt(0).toUpperCase() || "U"}</span>
        <span className="hidden sm:block"><b className="block text-[12px] font-semibold text-[#18365d]">{user?.full_name || "User"}</b><small className="mt-0.5 block text-[10px] text-[#8b98aa]">{user?.role?.replaceAll("_", " ") || "Account"}</small></span>
        <ChevronDown size={14} className="hidden text-[#94a0b0] sm:block"/>
      </button>
      <button type="button" onClick={signOut} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-rose-600 bg-rose-600 px-2.5 text-[10px] font-bold text-white transition hover:border-rose-700 hover:bg-rose-700 sm:px-3" aria-label="Sign out" title="Sign out"><LogOut size={15}/><span className="hidden md:inline">Sign out</span></button>
    </header>
  );
}
