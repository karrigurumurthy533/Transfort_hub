import { useEffect, useState, type FormEvent } from "react";
import { useSelector } from "react-redux";
import { ArrowLeft, Truck, UploadCloud, X } from "lucide-react";
import toast from "react-hot-toast";
import type { RootState } from "../store/store";

type DriverOption = { id: string; user_code: string; full_name: string; kyc_status: string; has_assigned_vehicle: boolean };

export function AssignVehiclePage({ onBack }: { onBack: () => void }) {
  const { accessToken } = useSelector((state: RootState) => state.auth);
  const apiBase = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1").replace(/\/$/, "");
  const [document, setDocument] = useState<File | null>(null);
  const [drivers, setDrivers] = useState<DriverOption[]>([]);
  const [driversLoading, setDriversLoading] = useState(true);
  const [driversError, setDriversError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [ownerType, setOwnerType] = useState<"COMPANY" | "CEMENT_FACTORY">("COMPANY");

  useEffect(() => {
    let active = true;
    fetch(`${apiBase}/admin/listVehicleDrivers?owner_type=${ownerType}`, { headers: { Authorization: `Bearer ${accessToken}` } })
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.message || "Could not load drivers");
        return body;
      })
      .then((body) => { if (active) setDrivers(Array.isArray(body.drivers) ? body.drivers : []); })
      .catch((error) => { if (active) setDriversError(error instanceof Error ? error.message : "Could not load drivers"); })
      .finally(() => { if (active) setDriversLoading(false); });
    return () => { active = false; };
  }, [accessToken, apiBase, ownerType]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!document) { toast.error("Upload the vehicle RC document"); return; }
    const form = event.currentTarget;
    const formData = new FormData(form);
    formData.set("vehicle_rc", document);
    setSubmitting(true);
    try {
      const registerResponse = await fetch(`${apiBase}/admin/registerVehicle`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}` },
        body: formData,
      });
      const registerBody = await registerResponse.json().catch(() => ({}));
      if (!registerResponse.ok) throw new Error(registerBody.message || "Could not register vehicle");

      toast.success("Vehicle registered and assigned successfully");
      onBack();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not assign vehicle");
    } finally {
      setSubmitting(false);
    }
  }

  const availableDrivers = drivers.filter((driver) => !driver.has_assigned_vehicle && driver.kyc_status === "APPROVED");

  return (
    <section className="w-full overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_12px_36px_#10295712]">
      <header className="flex items-center gap-3 border-b border-[#e8edf5] px-5 py-4 sm:px-8">
        <button type="button" onClick={onBack} aria-label="Back to Vehicles" className="grid size-9 place-items-center rounded-lg border border-[#dfe6f1] text-[#536987] hover:bg-slate-50"><ArrowLeft size={17}/></button>
        <div><h2 className="text-lg font-extrabold text-[#102957]">Assign Vehicle</h2><p className="mt-0.5 text-xs text-[#71819d]">Register the vehicle and assign it to an eligible driver</p></div>
      </header>
      <form onSubmit={submit} className="grid lg:grid-cols-[340px_minmax(0,1fr)]">
        <aside className="bg-[#f3f7ff] p-5 sm:p-7 lg:border-r lg:border-[#e8edf5]">
          <div className="mb-4 flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-blue-100 text-blue-700"><Truck size={19}/></span><div><h3 className="text-sm font-extrabold text-[#102957]">Vehicle RC document</h3><p className="mt-1 text-[11px] text-[#71819d]">PDF, PNG, JPG, or WEBP</p></div></div>
          <label onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); setDocument(event.dataTransfer.files[0] || null); }} className={`flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition ${dragging ? "border-blue-500 bg-blue-100" : "border-[#b9cbe8] bg-white hover:border-blue-400 hover:bg-blue-50/60"}`}>
            {document ? <><span className="mb-3 grid size-12 place-items-center rounded-xl bg-emerald-100 text-emerald-700"><Truck size={22}/></span><b className="max-w-full break-all text-xs text-[#102957]">{document.name}</b><span className="mt-1 text-[10px] text-[#71819d]">{(document.size / 1024 / 1024).toFixed(2)} MB</span><button type="button" onClick={(event) => { event.preventDefault(); setDocument(null); }} className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-rose-600"><X size={13}/>Remove</button></> : <><span className="mb-3 grid size-12 place-items-center rounded-xl bg-blue-100 text-blue-700"><UploadCloud size={22}/></span><b className="text-sm text-[#102957]">Upload a document</b><span className="mt-1 text-[11px] text-[#71819d]">Drop a file here or browse</span><span className="mt-4 rounded-lg bg-[#2563eb] px-4 py-2 text-[11px] font-bold text-white">Choose file</span></>}
            <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" className="sr-only" onChange={(event) => setDocument(event.target.files?.[0] || null)}/>
          </label>
        </aside>
        <div className="p-5 sm:p-7 lg:p-9">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-semibold text-[#536987]">Vehicle supplied by<select name="owner_type" value={ownerType} onChange={(event) => setOwnerType(event.target.value as "COMPANY" | "CEMENT_FACTORY")} className="w-full rounded-xl border border-[#dfe6f1] bg-white px-3 py-3 text-sm text-[#102957] outline-none focus:border-blue-500"><option value="COMPANY">Company / D-Mart</option><option value="CEMENT_FACTORY">Cement factory</option></select></label>
            <label className="grid gap-1.5 text-xs font-semibold text-[#536987]">Vehicle number<input name="vehicle_number" required placeholder="Enter registration number" className="w-full rounded-xl border border-[#dfe6f1] px-3 py-3 text-sm text-[#102957] outline-none focus:border-blue-500"/></label>
            <label className="grid gap-1.5 text-xs font-semibold text-[#536987]">Vehicle type<select name="vehicle_type" required defaultValue="" className="w-full rounded-xl border border-[#dfe6f1] bg-white px-3 py-3 text-sm text-[#102957] outline-none focus:border-blue-500"><option value="" disabled>Select vehicle type</option><option>Heavy Truck</option><option>Medium Truck</option><option>Cargo Van</option><option>Mini Truck</option></select></label>
            <label className="grid gap-1.5 text-xs font-semibold text-[#536987]">Vehicle model<input name="vehicle_model" placeholder="Optional model" className="w-full rounded-xl border border-[#dfe6f1] px-3 py-3 text-sm text-[#102957] outline-none focus:border-blue-500"/></label>
            <label className="grid gap-1.5 text-xs font-semibold text-[#536987]">Assign driver<select name="driver_id" required defaultValue="" disabled={driversLoading || Boolean(driversError)} className="w-full rounded-xl border border-[#dfe6f1] bg-white px-3 py-3 text-sm text-[#102957] outline-none focus:border-blue-500 disabled:bg-slate-100"><option value="">{driversLoading ? "Loading drivers…" : driversError ? "Drivers unavailable" : "Select an eligible driver"}</option>{availableDrivers.map((driver) => <option key={driver.id} value={driver.id}>{driver.full_name} ({driver.user_code})</option>)}</select>{driversError && <span role="alert" className="text-[11px] text-rose-600">{driversError}</span>}{!driversLoading && !driversError && availableDrivers.length === 0 && <span className="text-[11px] text-amber-700">No unassigned drivers with approved KYC are available.</span>}</label>
          </div>
          <p className="mt-4 text-[11px] leading-5 text-[#71819d]">The admin registers the supplied vehicle and assigns it to an eligible driver. Drivers may have one company vehicle and one cement factory vehicle. Assignment requires approved driving license and identity documents.</p>
          <div className="mt-6 flex justify-end"><button type="submit" disabled={submitting || driversLoading || Boolean(driversError) || availableDrivers.length === 0} className="rounded-xl bg-[#13a45b] px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-emerald-900/15 transition hover:bg-[#08783e] disabled:cursor-not-allowed disabled:opacity-60">{submitting ? "Submitting…" : "Register and assign vehicle"}</button></div>
        </div>
      </form>
    </section>
  );
}
