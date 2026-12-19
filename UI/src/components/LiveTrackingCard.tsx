import { MapPin, Truck } from "lucide-react";

export function LiveTrackingCard() {
  return (
    <section className="dash-panel min-w-0 overflow-hidden">
      <header className="flex items-center justify-between gap-2 border-b border-[#edf1fa] px-4 py-3 sm:px-5"><div className="flex items-center gap-2"><span className="h-5 w-1 rounded-full bg-blue-600"/><h2 className="dash-panel-title">Live Tracking</h2></div><button type="button" className="rounded-lg bg-[#102957] px-3 py-2 text-[10px] font-semibold text-white shadow-sm">View Live Map →</button></header>
      <div className="tracking-map relative m-2 h-[260px] overflow-hidden rounded-xl sm:m-3">
        <svg viewBox="0 0 500 300" className="absolute inset-0 h-full w-full" preserveAspectRatio="none" aria-hidden="true">
          <rect width="500" height="300" fill="#e6f1e9" />
          <path d="M-20 45 120 86 235 62 360 104 520 72M-10 225 95 180 190 199 300 161 510 210M72 -20 108 320M240 -20 218 320M382 -20 344 320M0 142 500 132" fill="none" stroke="#fff" strokeWidth="13" />
          <path d="M-20 45 120 86 235 62 360 104 520 72M-10 225 95 180 190 199 300 161 510 210M72 -20 108 320M240 -20 218 320M382 -20 344 320M0 142 500 132" fill="none" stroke="#d3ddd5" strokeWidth="2" />
          <path d="M42 231 C120 211 138 165 205 171 S300 209 348 150 S415 126 464 80" fill="none" stroke="#1681ff" strokeWidth="5" strokeLinecap="round" />
          <path d="M46 231 C120 211 138 165 205 171 S300 209 348 150 S415 126 464 80" fill="none" stroke="#fff" strokeWidth="1.5" strokeDasharray="5 8" />
          <circle cx="43" cy="231" r="8" fill="#08a65a" stroke="white" strokeWidth="4"/><circle cx="464" cy="80" r="9" fill="#ef3340" stroke="white" strokeWidth="4"/>
        </svg>
        <span className="absolute left-[8%] top-[68%] rounded-full bg-[#08a65a] p-1.5 text-white shadow-md"><MapPin size={17} fill="currentColor" /></span>
        <span className="absolute right-[5%] top-[15%] rounded-full bg-[#ef3340] p-1.5 text-white shadow-md"><MapPin size={18} fill="currentColor" /></span>
        <span className="absolute left-[55%] top-[54%] grid size-9 place-items-center rounded-xl bg-[#ff9b0b] text-white shadow-lg ring-2 ring-white"><Truck size={21} fill="currentColor" /></span>
        <div className="absolute right-3 top-3 flex items-center gap-2 rounded-xl border border-white/80 bg-white/95 px-3 py-2 shadow-lg"><span className="grid size-7 place-items-center rounded-lg bg-[#fff1dc] text-[#eb7c00]"><Truck size={16} /></span><span><b className="block text-[10px] text-[#12264a]">On the way...</b><small className="block text-[9px] text-[#75839b]">ETA: 12 min</small></span></div>
        <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[9px] font-semibold text-[#304668] shadow">Order #ORD-1248</span>
      </div>
    </section>
  );
}
