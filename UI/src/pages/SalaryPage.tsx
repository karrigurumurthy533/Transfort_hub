import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { CircleAlert, Download } from "lucide-react";
import type { RootState } from "../store/store";

type Driver = { id: string; full_name: string; user_code: string };
type BankDetails = {
  account_holder_name: string;
  account_number: string;
  ifsc_code: string;
  bank_name: string;
  branch_name: string | null;
  upi_id: string | null;
};
type Payout = {
  id: string;
  driver_name: string | null;
  driver_code: string | null;
  period_start: string;
  period_end: string;
  amount: number;
  status: string;
  mode: string;
  razorpay_payout_id: string | null;
  utr: string | null;
  failure_reason: string | null;
  created_at: string;
};
type BulkDriver = {
  id: string; full_name: string; user_code: string; mobile_number: string;
  bank_details: { account_holder_name: string; account_number: string; ifsc_code: string; bank_name: string; branch_name: string | null } | null;
  existing_payout: { id: string; status: string; amount: number; razorpay_payout_id: string | null } | null;
};

const rupees = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(amount);

export function SalaryPage() {
  const { accessToken } = useSelector((state: RootState) => state.auth);
  const apiBase = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1").replace(/\/$/, "");
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [summary, setSummary] = useState({ total: 0, paid: 0, processing: 0, failed: 0 });
  const [loading, setLoading] = useState(false);
  const [driverId, setDriverId] = useState("");
  const [bankDetails, setBankDetails] = useState<BankDetails | null>(null);
  const [bankDetailsLoading, setBankDetailsLoading] = useState(false);
  const [bankDetailsError, setBankDetailsError] = useState("");
  const [amount, setAmount] = useState("");
  const [salaryMonth, setSalaryMonth] = useState("");
  const [bankExportMonth, setBankExportMonth] = useState(() => {
    const parts = new Intl.DateTimeFormat("en", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit" }).formatToParts(new Date());
    const year = parts.find((part) => part.type === "year")?.value;
    const month = parts.find((part) => part.type === "month")?.value;
    return `${year}-${month}`;
  });
  const [exportingBankFile, setExportingBankFile] = useState(false);
  const [mode, setMode] = useState("IMPS");
  const [confirmRecipient, setConfirmRecipient] = useState(false);
  const [payoutMode, setPayoutMode] = useState<"single" | "bulk">("single");
  const [bulkMonth, setBulkMonth] = useState("");
  const [bulkDrivers, setBulkDrivers] = useState<BulkDriver[]>([]);
  const [bulkAmounts, setBulkAmounts] = useState<Record<string, string>>({});
  const [bulkLoading, setBulkLoading] = useState(false);
  const [showBulkConfirm, setShowBulkConfirm] = useState(false);
  const [isCreatingPayoutPage, setIsCreatingPayoutPage] = useState(false);

  async function request(path: string, options: RequestInit = {}) {
    const response = await fetch(`${apiBase}${path}`, {
      ...options,
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json", ...(options.headers || {}) },
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error?.message || body.message || "Request failed");
    return body;
  }

  async function load() {
    setLoading(true);
    try {
      const [driverBody, payoutBody] = await Promise.all([
        request("/driver/getDriverProfile"),
        request("/payouts/list"),
      ]);
      setDrivers(Array.isArray(driverBody.drivers) ? driverBody.drivers : []);
      setPayouts(Array.isArray(payoutBody.payouts) ? payoutBody.payouts : []);
      setSummary(payoutBody.summary || { total: 0, paid: 0, processing: 0, failed: 0 });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load salary data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { if (accessToken) void load(); }, [accessToken]);

  async function selectDriver(id: string) {
    setDriverId(id);
    setBankDetails(null);
    setBankDetailsError("");
    setConfirmRecipient(false);
    if (!id) return;

    setBankDetailsLoading(true);
    try {
      const body = await request(`/payouts/drivers/${encodeURIComponent(id)}/bank-details`);
      setBankDetails(body.bank_details ?? null);
    } catch (error) {
      setBankDetailsError(error instanceof Error ? error.message : "Could not load driver bank details");
    } finally {
      setBankDetailsLoading(false);
    }
  }

  async function createPayout() {
    if (!driverId || !amount || !salaryMonth) {
      toast.error("Complete all payout fields");
      return;
    }
    if (!bankDetails || bankDetailsLoading || bankDetailsError) {
      toast.error("Load and verify the driver's bank details before creating the payout");
      return;
    }
    if (!confirmRecipient) {
      toast.error("Confirm the recipient bank account before creating the payout");
      return;
    }
    const [year, month] = salaryMonth.split("-").map(Number);
    const periodStart = new Date(Date.UTC(year, month - 1, 1)).toISOString();
    const periodEnd = new Date(Date.UTC(year, month, 0)).toISOString();
    setLoading(true);
    try {
      await request("/payouts/create", {
        method: "POST",
        body: JSON.stringify({ driver_id: driverId, amount: Number(amount), period_start: periodStart, period_end: periodEnd, mode }),
      });
      toast.success("Salary payout created");
      setAmount("");
      await load();
      setIsCreatingPayoutPage(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create payout");
    } finally {
      setLoading(false);
    }
  }

  async function processPayout(id: string) {
    setLoading(true);
    try {
      await request(`/payouts/${encodeURIComponent(id)}/process`, { method: "POST" });
      toast.success("Payout submitted to Razorpay");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not process payout");
      await load();
    } finally {
      setLoading(false);
    }
  }

  async function refreshPayout(id: string) {
    try {
      await request(`/payouts/${encodeURIComponent(id)}/refresh`, { method: "POST" });
      toast.success("Payout status refreshed");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not refresh payout");
    }
  }

  async function confirmPayoutBeneficiary(id: string) {
    setLoading(true);
    try {
      await request(`/payouts/${encodeURIComponent(id)}/beneficiary/confirm`, { method: "POST" });
      toast.success("Current bank details reviewed for this payout");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not review beneficiary details");
    } finally {
      setLoading(false);
    }
  }

  async function downloadBankUploadFile() {
    if (!accessToken || !bankExportMonth || exportingBankFile) return;
    setExportingBankFile(true);
    try {
      const query = new URLSearchParams({ month: bankExportMonth });
      const response = await fetch(`${apiBase}/payouts/bank-upload.xlsx?${query}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.message || "Could not export bank upload file");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `transforthub-monthly-salary-bank-sheet-${bankExportMonth}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("Bank upload Excel downloaded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not export bank upload file");
    } finally {
      setExportingBankFile(false);
    }
  }

  async function loadBulkPreview(month: string) {
    setBulkMonth(month);
    setBulkDrivers([]);
    setBulkAmounts({});
    if (!month) return;
    setBulkLoading(true);
    try {
      const body = await request(`/payouts/bulk/preview?month=${encodeURIComponent(month)}`);
      setBulkDrivers(Array.isArray(body.drivers) ? body.drivers : []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load bulk payout drivers");
    } finally {
      setBulkLoading(false);
    }
  }

  const selectedBulkRows = bulkDrivers.filter((driver) => bulkAmounts[driver.id] && !driver.existing_payout && driver.bank_details)
      .map((driver) => ({ driver_id: driver.id, amount: Number(bulkAmounts[driver.id]) }));

  async function processBulkPayouts() {
    const rows = selectedBulkRows;
    if (!rows.length || rows.some((row) => !Number.isFinite(row.amount) || row.amount < 1)) {
      toast.error("Enter a valid salary amount for at least one driver with complete bank details");
      return;
    }
    setShowBulkConfirm(false);
    setBulkLoading(true);
    try {
      const body = await request("/payouts/bulk/process", { method: "POST", body: JSON.stringify({ month: bulkMonth, mode, payouts: rows }) });
      toast.success(`Bulk run complete: ${body.submitted} submitted, ${body.failed} failed, ${body.skipped} skipped, ${body.uncertain || 0} need reconciliation`);
      await Promise.all([load(), loadBulkPreview(bulkMonth)]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not process bulk payouts");
    } finally {
      setBulkLoading(false);
    }
  }

  const statusClass = (status: string) =>
    status === "PROCESSED" ? "bg-emerald-100 text-emerald-700" :
    status === "FAILED" || status === "REVERSED" || status === "CANCELLED" || status === "REJECTED" ? "bg-red-100 text-red-700" :
    "bg-amber-100 text-amber-700";
  const selectedBulkTotal = selectedBulkRows.reduce((sum, row) => sum + (Number.isFinite(row.amount) ? row.amount : 0), 0);

  return (
    <main className="mx-auto w-full max-w-[1180px] space-y-5 pb-6">
      {!isCreatingPayoutPage && <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[["Total recorded", rupees(summary.total)], ["Paid", rupees(summary.paid)], ["Processing", String(summary.processing)], ["Failed", String(summary.failed)]].map(([label, value]) => (
          <article key={label} className={`relative min-h-[104px] overflow-hidden rounded-xl border border-white/20 p-4 text-white shadow-[0_8px_20px_#132b4817] ${label === "Total recorded" ? "bg-[#7627df]" : label === "Paid" ? "bg-[#13a45b]" : label === "Processing" ? "bg-[#ff971a]" : "bg-[#ec398a]"}`}><p className="text-[12px] font-bold text-white/90">{label}</p><strong className="mt-2 block truncate text-[21px] font-bold leading-none tracking-[-.03em]">{value}</strong></article>
        ))}
      </section>}

      {isCreatingPayoutPage && <section className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white p-4 shadow-[0_5px_18px_#1029570a] sm:p-6">
        <header className="mb-5 border-b border-[#edf1f7] pb-4"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-emerald-600">Payroll management</p><h2 id="create-payout-title" className="mt-1 text-lg font-extrabold text-[#102957]">Create salary payout</h2><p className="mt-1 text-xs text-[#71819d]">Choose a payout type and enter the transfer details.</p></header>
        <div className="grid gap-3 sm:grid-cols-2"><button type="button" onClick={() => setPayoutMode("single")} aria-pressed={payoutMode === "single"} className={`rounded-xl border p-3 text-left transition ${payoutMode === "single" ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100" : "border-[#e3eaf4] bg-white hover:border-blue-200 hover:bg-slate-50"}`}><span className="block text-xs font-extrabold text-[#18365d]">Single payout</span><span className="mt-1 block text-[10px] text-[#71819d]">Create one driver transfer</span></button><button type="button" onClick={() => setPayoutMode("bulk")} aria-pressed={payoutMode === "bulk"} className={`rounded-xl border p-3 text-left transition ${payoutMode === "bulk" ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100" : "border-[#e3eaf4] bg-white hover:border-blue-200 hover:bg-slate-50"}`}><span className="block text-xs font-extrabold text-[#18365d]">Bulk payouts</span><span className="mt-1 block text-[10px] text-[#71819d]">Prepare transfers for multiple drivers</span></button></div>
        {payoutMode === "single" ? <>
        <div className="mt-4 grid gap-4 rounded-xl border border-[#e7edf6] bg-[#f8faff] p-4 sm:grid-cols-2">
          <label className="grid gap-1.5"><span className="text-[11px] font-bold text-[#344b6c]">Driver</span><select value={driverId} onChange={(event) => void selectDriver(event.target.value)} className="h-10 rounded-lg border border-[#d7e0ee] bg-white px-3 text-xs text-[#18365d] outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"><option value="">Select driver</option>{drivers.map((driver) => <option key={driver.id} value={driver.id}>{driver.full_name} ({driver.user_code})</option>)}</select></label>
          <label className="grid gap-1.5"><span className="text-[11px] font-bold text-[#344b6c]">Amount (INR)</span><input type="number" min="1" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Enter amount" className="h-10 rounded-lg border border-[#d7e0ee] bg-white px-3 text-xs text-[#18365d] outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
          <label className="grid gap-1.5"><span className="text-[11px] font-bold text-[#344b6c]">Salary month</span><input type="month" value={salaryMonth} onChange={(event) => setSalaryMonth(event.target.value)} className="h-10 rounded-lg border border-[#d7e0ee] bg-white px-3 text-xs text-[#18365d] outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
          <label className="grid gap-1.5"><span className="text-[11px] font-bold text-[#344b6c]">Transfer mode</span><select value={mode} onChange={(event) => setMode(event.target.value)} className="h-10 rounded-lg border border-[#d7e0ee] bg-white px-3 text-xs text-[#18365d] outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"><option value="IMPS">IMPS</option><option value="NEFT">NEFT</option></select></label>
        </div>
        {driverId && <div className="mt-4 rounded-xl border border-[#dce9f8] bg-blue-50/60 p-4" aria-live="polite">
          <h3 className="text-xs font-extrabold text-[#18365d]">Recipient bank details</h3>
          {bankDetailsLoading ? <p className="mt-2 text-xs text-[#71819d]">Loading bank details…</p> :
            bankDetailsError ? <p className="mt-2 text-xs text-red-600">{bankDetailsError}</p> :
              bankDetails && <>
                <dl className="mt-2 grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-3">
                <div><dt className="text-[#71819d]">Account holder</dt><dd className="font-semibold">{bankDetails.account_holder_name}</dd></div>
                <div><dt className="text-[#71819d]">Account number</dt><dd className="font-semibold">{bankDetails.account_number}</dd></div>
                <div><dt className="text-[#71819d]">Bank</dt><dd className="font-semibold">{bankDetails.bank_name}</dd></div>
                <div><dt className="text-[#71819d]">IFSC</dt><dd className="font-semibold">{bankDetails.ifsc_code}</dd></div>
                {bankDetails.branch_name && <div><dt className="text-[#71819d]">Branch</dt><dd className="font-semibold">{bankDetails.branch_name}</dd></div>}
                {bankDetails.upi_id && <div><dt className="text-[#71819d]">UPI ID</dt><dd className="font-semibold">{bankDetails.upi_id}</dd></div>}
                </dl>
                <label className="mt-3 flex items-start gap-2 border-t border-[#e3eaf4] pt-3 text-xs text-[#18365d]">
                  <input type="checkbox" checked={confirmRecipient} onChange={(event) => setConfirmRecipient(event.target.checked)} className="mt-0.5 accent-blue-600" />
                  <span>I have verified this bank account as the intended recipient for this payout.</span>
                </label>
              </>}
        </div>}
        <button type="button" onClick={() => void createPayout()} disabled={loading || bankDetailsLoading || !bankDetails || !confirmRecipient} className="mt-4 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-60">Create payout</button>
        </> : <div className="mt-4">
          <p className="text-xs text-[#71819d]">Set a salary month, enter amounts for drivers with bank details, then submit the selected payouts through Razorpay.</p>
          <div className="mt-4 grid gap-3 rounded-xl border border-[#e7edf6] bg-[#f8faff] p-4 sm:grid-cols-2"><label className="grid gap-1.5"><span className="text-[11px] font-bold text-[#344b6c]">Salary month</span><input type="month" value={bulkMonth} onChange={(event) => void loadBulkPreview(event.target.value)} className="h-10 rounded-lg border border-[#d7e0ee] bg-white px-3 text-xs text-[#18365d] outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label><label className="grid gap-1.5"><span className="text-[11px] font-bold text-[#344b6c]">Transfer mode</span><select value={mode} onChange={(event) => setMode(event.target.value)} className="h-10 rounded-lg border border-[#d7e0ee] bg-white px-3 text-xs text-[#18365d] outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"><option value="IMPS">IMPS</option><option value="NEFT">NEFT</option></select></label></div>
          <div className="mt-4 max-h-[460px] overflow-auto rounded-lg border border-[#e3eaf4]"><table className="w-full min-w-[900px] text-left text-xs"><thead className="sticky top-0 bg-[#f8faff] text-[#71819d]"><tr><th className="px-3 py-2">Driver</th><th>Account holder / account</th><th>IFSC / bank</th><th>Existing payout</th><th className="px-3">Amount (INR)</th></tr></thead><tbody>
            {bulkLoading && <tr><td colSpan={5} className="px-3 py-6 text-center text-[#71819d]">Loading drivers…</td></tr>}
            {!bulkLoading && bulkDrivers.map((driver) => <tr key={driver.id} className="border-t border-[#edf1f7]"><td className="px-3 py-2"><strong className="block">{driver.full_name}</strong><span className="text-[10px] text-[#71819d]">{driver.user_code} · {driver.mobile_number}</span></td><td>{driver.bank_details ? <>{driver.bank_details.account_holder_name}<span className="block text-[10px] text-[#71819d]">{driver.bank_details.account_number}</span></> : <span className="text-red-600">Bank details missing</span>}</td><td>{driver.bank_details ? <>{driver.bank_details.ifsc_code}<span className="block text-[10px] text-[#71819d]">{driver.bank_details.bank_name}</span></> : "—"}</td><td>{driver.existing_payout ? `${driver.existing_payout.status} · ${rupees(driver.existing_payout.amount)}` : "None"}</td><td className="px-3"><input type="number" min="1" step="0.01" value={bulkAmounts[driver.id] || ""} disabled={!driver.bank_details || Boolean(driver.existing_payout)} onChange={(event) => setBulkAmounts((current) => ({ ...current, [driver.id]: event.target.value }))} aria-label={`Salary amount for ${driver.full_name}`} placeholder={driver.existing_payout ? "Already created" : "Enter amount"} className="h-8 w-32 rounded-md border border-[#dfe6f1] px-2" /></td></tr>)}
            {!bulkLoading && bulkMonth && bulkDrivers.length === 0 && <tr><td colSpan={5} className="px-3 py-6 text-center text-[#71819d]">No drivers found.</td></tr>}
          </tbody></table></div>
          <button type="button" onClick={() => setShowBulkConfirm(true)} disabled={bulkLoading || !bulkMonth || !selectedBulkRows.length} className="mt-3 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-60">Review and submit payouts</button>
        </div>}
        <div className="mt-5 flex flex-wrap items-end gap-3 rounded-xl border border-[#e7edf6] bg-slate-50 p-4">
          <div className="basis-full"><h3 className="text-xs font-extrabold text-[#18365d]">Bank upload file</h3><p className="mt-1 text-[10px] leading-4 text-[#71819d]">Download driver bank details for offline payroll preparation.</p></div>
          <label className="grid gap-1.5"><span className="text-[11px] font-bold text-[#344b6c]">Salary month</span><input type="month" value={bankExportMonth} onChange={(event) => setBankExportMonth(event.target.value)} className="h-10 rounded-lg border border-[#d7e0ee] bg-white px-3 text-xs text-[#18365d] outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
          <button type="button" onClick={() => void downloadBankUploadFile()} disabled={exportingBankFile || !bankExportMonth} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#102957] px-4 text-xs font-bold text-white transition hover:bg-[#1d477c] disabled:opacity-60"><Download size={14}/>{exportingBankFile ? "Preparing Excel…" : "Download bank upload Excel"}</button>
          <p className="basis-full text-[11px] text-[#71819d]">Downloads every driver and their saved bank details. The Amount (INR) column is blank for payroll to fill in. This sheet is independent of Razorpay.</p>
        </div>
      </section>}

      {!isCreatingPayoutPage && <section className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_5px_18px_#1029570a]">
        <div className="flex items-center justify-between border-b border-[#edf1f7] px-4 py-3"><h2 className="text-sm font-extrabold text-[#102957]">Salary payouts</h2><button type="button" onClick={() => setIsCreatingPayoutPage(true)} className="rounded-lg bg-[#13a45b] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#08783e]">Add Payout</button></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead className="border-b border-[#edf1f7] bg-[#f8faff] text-[#71819d]"><tr><th className="px-4 py-3">Driver</th><th>Period</th><th>Amount</th><th>Mode</th><th>Status</th><th>UTR / payout ID</th><th className="px-4">Actions</th></tr></thead>
            <tbody>
              {payouts.map((payout) => (
                <tr key={payout.id} className="border-b border-[#edf1f7] last:border-0">
                  <td className="px-4 py-3"><strong className="block text-[#18365d]">{payout.driver_name || "Unknown driver"}</strong><span className="text-[10px] text-[#71819d]">{payout.driver_code || "—"}</span></td>
                  <td>{new Date(payout.period_start).toLocaleDateString("en-IN")} – {new Date(payout.period_end).toLocaleDateString("en-IN")}</td>
                  <td className="font-bold">{rupees(payout.amount)}</td><td>{payout.mode}</td>
                  <td><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${statusClass(payout.status)}`}>{payout.status}</span>{payout.failure_reason && <small className="mt-1 block max-w-48 text-red-600">{payout.failure_reason}</small>}</td>
                  <td><span className="block">{payout.utr || "—"}</span><small className="text-[10px] text-[#71819d]">{payout.razorpay_payout_id || "Not submitted"}</small></td>
                  <td className="px-4"><div className="flex gap-2">{(payout.status === "DRAFT" || (["FAILED", "REJECTED", "CANCELLED"].includes(payout.status) && Boolean(payout.razorpay_payout_id))) && <button type="button" onClick={() => void processPayout(payout.id)} className="rounded-md bg-blue-600 px-2.5 py-1.5 text-[10px] font-bold text-white">{payout.status === "DRAFT" ? "Process" : "Retry failed payout"}</button>}{payout.status === "DRAFT" && payout.failure_reason?.includes("bank details changed") && <button type="button" onClick={() => void confirmPayoutBeneficiary(payout.id)} className="rounded-md border border-amber-300 px-2.5 py-1.5 text-[10px] font-bold">Review bank change</button>}{(Boolean(payout.razorpay_payout_id) || ["SUBMITTING", "FAILED"].includes(payout.status)) && <button type="button" onClick={() => void refreshPayout(payout.id)} className="rounded-md border border-[#dfe6f1] px-2.5 py-1.5 text-[10px] font-bold">Reconcile</button>}</div></td>
                </tr>
              ))}
              {!loading && payouts.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-[#71819d]">No salary payouts yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>}
      {showBulkConfirm && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10203b]/55 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !bulkLoading) setShowBulkConfirm(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="bulk-confirm-title" className="w-full max-w-md rounded-2xl border border-[#e3eaf4] bg-white p-5 shadow-2xl">
          <div className="flex items-start gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-700"><CircleAlert size={19}/></div><div><h2 id="bulk-confirm-title" className="text-base font-extrabold text-[#102957]">Review bulk salary payout</h2><p className="mt-1 text-xs leading-5 text-[#71819d]">Check these details before sending the payouts to Razorpay.</p></div></div>
          <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-[#f6f8fc] p-3 text-xs"><div><dt className="text-[#71819d]">Recipients</dt><dd className="mt-1 font-bold text-[#18365d]">{selectedBulkRows.length} drivers</dd></div><div><dt className="text-[#71819d]">Salary month</dt><dd className="mt-1 font-bold text-[#18365d]">{bulkMonth}</dd></div><div><dt className="text-[#71819d]">Transfer mode</dt><dd className="mt-1 font-bold text-[#18365d]">{mode}</dd></div><div><dt className="text-[#71819d]">Total amount</dt><dd className="mt-1 font-bold text-[#18365d]">{rupees(selectedBulkTotal)}</dd></div></dl>
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-4 text-amber-900">Each driver is sent as an individual Razorpay payout, one at a time. A payout already submitted cannot be undone here.</p>
          <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setShowBulkConfirm(false)} disabled={bulkLoading} className="rounded-lg border border-[#dfe6f1] px-4 py-2 text-xs font-bold text-[#536987] disabled:opacity-60">Go back</button><button type="button" onClick={() => void processBulkPayouts()} disabled={bulkLoading || !selectedBulkRows.length} className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-60">{bulkLoading ? "Submitting…" : "Confirm and submit"}</button></div>
        </section>
      </div>}
    </main>
  );
}
