import { useState, type FormEvent } from "react";
import { ArrowLeft, Building2, Mail, MapPin, Phone, UploadCloud, UserRound, X } from "lucide-react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { API_BASE_URL } from "../config/api";
import type { RootState } from "../store/store";

type ManagerRole = "project_manager" | "unit_manager";

export function CreateManagerPage({ role, onBack, onCreated }: { role: ManagerRole; onBack: () => void; onCreated: () => void }) {
  const { accessToken } = useSelector((state: RootState) => state.auth);
  const [files, setFiles] = useState<{ aadhaar: File | null; pan: File | null }>({ aadhaar: null, pan: null });
  const [submitting, setSubmitting] = useState(false);
  const isProjectManager = role === "project_manager";
  const title = isProjectManager ? "Project Manager" : "Unit Manager";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accessToken) return void toast.error("Your session has expired. Please sign in again.");
    const form = new FormData(event.currentTarget);
    const payload = new FormData();
    ["full_name", "email", "mobile_number", "gender", "full_address"].forEach((field) => payload.append(field, String(form.get(field) || "")));
    if (files.aadhaar) payload.append("aadhaar", files.aadhaar);
    if (files.pan) payload.append("pan", files.pan);
    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/user/${isProjectManager ? "createProjectManagers" : "createUnitManagers"}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}` },
        body: payload,
      });
      const result = await response.json().catch(() => null) as { message?: string; error?: { message?: string } } | null;
      if (!response.ok) throw new Error(result?.error?.message || result?.message || `Could not create ${title.toLowerCase()}.`);
      toast.success(result?.message || `${title} created successfully.`);
      onCreated();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : `Could not create ${title.toLowerCase()}.`);
    } finally {
      setSubmitting(false);
    }
  }

  return <section className="w-full overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_12px_36px_#10295712]">
    <header className="flex items-center gap-3 border-b border-[#e8edf5] px-5 py-4 sm:px-8">
      <button type="button" onClick={onBack} aria-label={`Back to ${title}s`} className="grid size-9 place-items-center rounded-lg border border-[#dfe6f1] text-[#536987] hover:bg-slate-50"><ArrowLeft size={17}/></button>
      <div><h2 className="text-lg font-extrabold text-[#102957]">Create {title}</h2><p className="mt-0.5 text-xs text-[#71819d]">Enter manager details and attach identity documents</p></div>
    </header>
    <form onSubmit={(event) => void submit(event)} className="grid lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="grid content-start gap-4 p-5 sm:grid-cols-2 sm:p-7 lg:p-9">
        <label className="grid gap-1.5 text-xs font-semibold text-[#536987]">Full name<span className="relative"><UserRound size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-500"/><input name="full_name" required maxLength={160} autoComplete="name" placeholder="Enter full name" className="w-full rounded-xl border border-[#dfe6f1] py-3 pl-9 pr-3 text-sm text-[#102957] outline-none focus:border-blue-500"/></span></label>
        <label className="grid gap-1.5 text-xs font-semibold text-[#536987]">Email address<span className="relative"><Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-500"/><input name="email" required type="email" maxLength={254} autoComplete="email" placeholder="name@example.com" className="w-full rounded-xl border border-[#dfe6f1] py-3 pl-9 pr-3 text-sm text-[#102957] outline-none focus:border-blue-500"/></span></label>
        <label className="grid gap-1.5 text-xs font-semibold text-[#536987]">Mobile number<span className="relative"><Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-500"/><input name="mobile_number" type="tel" autoComplete="tel" placeholder="Enter mobile number" className="w-full rounded-xl border border-[#dfe6f1] py-3 pl-9 pr-3 text-sm text-[#102957] outline-none focus:border-blue-500"/></span></label>
        <label className="grid gap-1.5 text-xs font-semibold text-[#536987]">Gender<select name="gender" defaultValue="" className="w-full rounded-xl border border-[#dfe6f1] bg-white px-3 py-3 text-sm text-[#102957] outline-none focus:border-blue-500"><option value="">Select gender</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></label>
        <label className="grid gap-1.5 text-xs font-semibold text-[#536987] sm:col-span-2">Address<span className="relative"><MapPin size={15} className="absolute left-3 top-3.5 text-blue-500"/><textarea name="full_address" rows={3} maxLength={2000} placeholder="Enter address" className="w-full resize-y rounded-xl border border-[#dfe6f1] py-3 pl-9 pr-3 text-sm text-[#102957] outline-none focus:border-blue-500"/></span></label>
        <div className="flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-[11px] leading-5 text-blue-800 sm:col-span-2"><Building2 size={16} className="mt-0.5 shrink-0"/><p>A temporary password will be generated and emailed to the manager after the account is created.</p></div>
      </div>
      <aside className="grid content-start gap-3 bg-[#f3f7ff] p-5 sm:p-7 lg:border-l lg:border-[#e8edf5]">
        <div className="mb-1"><h3 className="text-sm font-extrabold text-[#102957]">Identity documents</h3><p className="mt-1 text-[11px] text-[#71819d]">Optional PDF, JPG, or PNG files</p></div>
        {(["aadhaar", "pan"] as const).map((kind) => <label key={kind} className="grid min-h-28 cursor-pointer content-center gap-2 rounded-xl border-2 border-dashed border-[#b9cbe8] bg-white p-4 text-center transition hover:border-blue-400 hover:bg-blue-50/60">
          {files[kind] ? <><span className="break-all text-xs font-bold text-[#102957]">{files[kind]?.name}</span><button type="button" aria-label={`Remove ${kind} file`} onClick={(event) => { event.preventDefault(); setFiles((current) => ({ ...current, [kind]: null })); }} className="mx-auto inline-flex items-center gap-1 text-[11px] font-bold text-rose-600"><X size={13}/>Remove</button></> : <><UploadCloud size={22} className="mx-auto text-blue-600"/><b className="text-xs text-[#102957]">Upload {kind === "aadhaar" ? "Aadhaar" : "PAN"}</b><span className="text-[10px] text-[#71819d]">Click to browse</span></>}
          <input type="file" accept="image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf" className="sr-only" onChange={(event) => setFiles((current) => ({ ...current, [kind]: event.target.files?.[0] || null }))}/>
        </label>)}
        <p className="text-[10px] leading-5 text-[#71819d]">Each file must be 5 MB or smaller.</p>
      </aside>
      <footer className="flex flex-wrap justify-end gap-2 border-t border-[#e8edf5] p-4 sm:px-8 lg:col-span-2"><button type="button" onClick={onBack} disabled={submitting} className="rounded-lg border border-[#dfe6f1] px-4 py-2.5 text-xs font-bold text-[#536987] hover:bg-slate-50 disabled:opacity-50">Cancel</button><button type="submit" disabled={submitting} className="rounded-lg bg-[#1d4ed8] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1e40af] disabled:cursor-wait disabled:opacity-60">{submitting ? "Creating..." : `Create ${title}`}</button></footer>
    </form>
  </section>;
}
