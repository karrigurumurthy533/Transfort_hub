import { ArrowLeft, CalendarDays, MapPin, Truck, UploadCloud, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";

export function AssignVehiclePage({ onBack }: { onBack: () => void }) {
  const [document, setDocument] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    toast("Vehicle assignment form is ready to connect to submission.");
  };

  return (
    <section className="w-full overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_12px_36px_#10295712]">
      <header className="flex items-center gap-3 border-b border-[#e8edf5] px-5 py-4 sm:px-8"><button type="button" onClick={onBack} aria-label="Back to Vehicles" className="grid size-9 place-items-center rounded-lg border border-[#dfe6f1] text-[#536987] hover:bg-slate-50"><ArrowLeft size={17}/></button><div><h2 className="text-lg font-extrabold text-[#102957]">Assign Vehicle</h2><p className="mt-0.5 text-xs text-[#71819d]">Add vehicle details and assign it to a driver</p></div></header>
      <form onSubmit={submit} className="grid lg:grid-cols-[340px_minmax(0,1fr)]">
        <aside className="bg-[#f3f7ff] p-5 sm:p-7 lg:border-r lg:border-[#e8edf5]">
          <div className="mb-4 flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-blue-100 text-blue-700"><Truck size={19}/></span><div><h3 className="text-sm font-extrabold text-[#102957]">Vehicle document</h3><p className="mt-1 text-[11px] text-[#71819d]">Upload registration or insurance</p></div></div>
          <label onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); setDocument(event.dataTransfer.files[0] || null); }} className={`flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition ${dragging ? "border-blue-500 bg-blue-100" : "border-[#b9cbe8] bg-white hover:border-blue-400 hover:bg-blue-50/60"}`}>
            {document ? <><span className="mb-3 grid size-12 place-items-center rounded-xl bg-emerald-100 text-emerald-700"><Truck size={22}/></span><b className="max-w-full break-all text-xs text-[#102957]">{document.name}</b><span className="mt-1 text-[10px] text-[#71819d]">{(document.size / 1024 / 1024).toFixed(2)} MB</span><button type="button" onClick={(event) => { event.preventDefault(); setDocument(null); }} className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-rose-600"><X size={13}/> Remove</button></> : <><span className="mb-3 grid size-12 place-items-center rounded-xl bg-blue-100 text-blue-700"><UploadCloud size={22}/></span><b className="text-sm text-[#102957]">Upload a document</b><span className="mt-1 text-[11px] text-[#71819d]">Drop a file here or browse</span><span className="mt-4 rounded-lg bg-[#2563eb] px-4 py-2 text-[11px] font-bold text-white">Choose file</span></>}
            <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" className="sr-only" onChange={(event) => setDocument(event.target.files?.[0] || null)}/>
          </label>
          <p className="mt-3 text-[10px] leading-5 text-[#71819d]">Attach the vehicle registration certificate or insurance document.</p>
        </aside>
        <div className="p-5 sm:p-7 lg:p-9">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-semibold text-[#536987]">Vehicle number<input required placeholder="Enter registration number" className="w-full rounded-xl border border-[#dfe6f1] px-3 py-3 text-sm text-[#102957] outline-none focus:border-blue-500"/></label>
            <label className="grid gap-1.5 text-xs font-semibold text-[#536987]">Vehicle type<select required defaultValue="" className="w-full rounded-xl border border-[#dfe6f1] bg-white px-3 py-3 text-sm text-[#102957] outline-none focus:border-blue-500"><option value="" disabled>Select vehicle type</option><option>Heavy Truck</option><option>Medium Truck</option><option>Cargo Van</option><option>Mini Truck</option></select></label>
            <label className="grid gap-1.5 text-xs font-semibold text-[#536987]">Assign driver<select required defaultValue="" className="w-full rounded-xl border border-[#dfe6f1] bg-white px-3 py-3 text-sm text-[#102957] outline-none focus:border-blue-500"><option value="" disabled>Select a driver</option><option>Ramesh Kumar</option><option>Suresh Babu</option><option>Mahesh Naidu</option><option>Raj Kumar</option><option>Venkatesh</option></select></label>
            <label className="grid gap-1.5 text-xs font-semibold text-[#536987]">Assignment date<span className="relative"><CalendarDays size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-cyan-600"/><input required type="date" className="w-full rounded-xl border border-[#dfe6f1] py-3 pl-9 pr-3 text-sm text-[#102957] outline-none focus:border-cyan-500"/></span></label>
            <label className="grid gap-1.5 text-xs font-semibold text-[#536987] sm:col-span-2">Assigned unit / route<span className="relative"><MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-600"/><input required placeholder="Enter unit or route" className="w-full rounded-xl border border-[#dfe6f1] py-3 pl-9 pr-3 text-sm text-[#102957] outline-none focus:border-emerald-500"/></span></label>
            <label className="grid gap-1.5 text-xs font-semibold text-[#536987] sm:col-span-2">Notes<textarea rows={2} placeholder="Optional assignment notes" className="w-full resize-y rounded-xl border border-[#dfe6f1] px-3 py-3 text-sm text-[#102957] outline-none focus:border-blue-500"/></label>
          </div>
          <div className="mt-6 flex justify-end"><button type="submit" className="rounded-xl bg-[#13a45b] px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-emerald-900/15 transition hover:bg-[#08783e]">Assign Vehicle</button></div>
        </div>
      </form>
    </section>
  );
}
