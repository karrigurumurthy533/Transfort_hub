import appIcon from "../Assets/AppIcon.png";

export function Brand() {
  return (
    <div className="flex h-[76px] shrink-0 items-center gap-2.5 border-b border-[#233c68] px-4 py-0">
      <img src={appIcon} alt="Srirangam" className="size-11 shrink-0 rounded-lg object-contain" />
      <div className="min-w-0">
        <p className="text-[17px] font-extrabold leading-tight tracking-[-.04em] text-white">Srirangam</p>
        <p className="mt-0.5 whitespace-nowrap text-[8px] font-bold tracking-[.08em] text-[#ff9a12]">BULK DELIVERY</p>
      </div>
    </div>
  );
}
