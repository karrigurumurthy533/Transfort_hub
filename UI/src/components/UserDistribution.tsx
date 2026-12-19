const segments = [
  { name: "Staff", percent: "60%", color: "bg-[#1f456f]" },
  { name: "Supervisors", percent: "28%", color: "bg-[#ef9d13]" },
  { name: "Administrators", percent: "12%", color: "bg-[#cbd8ea]" },
];

export function UserDistribution() {
  return (
    <section className="rounded-2xl border border-[#e8edf4] bg-white shadow-[0_3px_12px_#19375f06]">
      <div className="border-b border-[#edf1f6] px-5 py-4"><h2 className="text-[14px] font-bold text-[#19365b]">User distribution</h2><p className="mt-1 text-[11px] text-[#95a1b2]">People across your workspace</p></div>
      <div className="flex flex-col items-center justify-center gap-6 px-5 py-6 sm:flex-row"><div className="relative grid size-36 shrink-0 place-items-center rounded-full" style={{ background: "conic-gradient(#1f456f 0 60%, #ef9d13 60% 88%, #cbd8ea 88% 100%)" }}><div className="grid size-[92px] place-items-center rounded-full bg-white text-center"><div><b className="block text-[22px] tracking-tight text-[#19365b]">2,480</b><small className="text-[9px] text-[#8f9caf]">Total users</small></div></div></div><div className="grid w-full gap-3 sm:max-w-[210px]">{segments.map((segment) => <div className="flex items-center justify-between" key={segment.name}><span className="flex items-center gap-2 text-[11px] text-[#667990]"><i className={`size-2 rounded-full ${segment.color}`} />{segment.name}</span><b className="text-[11px] text-[#304866]">{segment.percent}</b></div>)}</div></div>
    </section>
  );
}
