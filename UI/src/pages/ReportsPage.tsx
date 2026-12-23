import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Download, FileBarChart2 } from "lucide-react";
import type { RootState } from "../store/store";

type ReportRecord = Record<string, string | number | boolean | null | undefined>;
type ReportBlock = { summary: Record<string, number>; records: ReportRecord[] };
type ReportKey = "orders" | "drivers" | "attendance" | "leaves" | "vehicles" | "payments" | "managers" | "expenses" | "requests";

const reportLabels: Record<ReportKey, string> = {
  orders: "Orders", drivers: "Drivers", attendance: "Attendance", leaves: "Leaves",
  vehicles: "Vehicles", payments: "Salary payments", managers: "Managers", expenses: "Expense requests", requests: "Driver requests",
};

function indiaToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}
function daysAgo(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() - days);
  return value.toISOString().slice(0, 10);
}
function readableLabel(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}
function displayValue(value: ReportRecord[string]) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string" && /^\d{4}-\d\d-\d\dT/.test(value)) return new Date(value).toLocaleString("en-IN");
  return String(value);
}

export function ReportsPage() {
  const { accessToken } = useSelector((state: RootState) => state.auth);
  const apiBase = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1").replace(/\/$/, "");
  const today = useMemo(indiaToday, []);
  const [from, setFrom] = useState(() => daysAgo(today, 29));
  const [to, setTo] = useState(today);
  const [reportKey, setReportKey] = useState<ReportKey>("orders");
  const [search, setSearch] = useState("");
  const [reports, setReports] = useState<Partial<Record<ReportKey, ReportBlock>>>({});
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!accessToken || !from || !to || from > to) return;
    let active = true;
    setLoading(true);
    setError("");
    fetch(`${apiBase}/reports/overview?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, { headers: { Authorization: `Bearer ${accessToken}` } })
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.message || "Could not load reports");
        return body;
      })
      .then((body) => { if (active) setReports(body.reports ?? {}); })
      .catch((reason) => { if (active) { setReports({}); setError(reason instanceof Error ? reason.message : "Could not load reports"); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [accessToken, apiBase, from, to]);

  const report = reports[reportKey];
  const sourceRecords = report?.records ?? [];
  const records = sourceRecords.filter((record) => !search || Object.values(record).join(" ").toLowerCase().includes(search.toLowerCase()));
  const columns = sourceRecords.length ? Object.keys(sourceRecords[0]) : [];
  const metrics = Object.entries(report?.summary ?? {}).slice(0, 4);

  async function exportReport() {
    if (!accessToken || exporting || from > to) return;
    setExporting(true);
    setError("");
    try {
      const query = new URLSearchParams({ from, to, format: "xlsx", type: reportKey });
      const response = await fetch(`${apiBase}/reports/overview?${query}`, { headers: { Authorization: `Bearer ${accessToken}` } });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.message || "Could not export report");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `transforthub-${reportKey}-${from}-${to}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not export report");
    } finally {
      setExporting(false);
    }
  }

  return <main className="mx-auto w-full max-w-[1450px] space-y-4 pb-6">
    <section className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-[#e3eaf4] bg-white p-4 shadow-[0_5px_18px_#1029570a]">
      <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-600">Operations and administration</p><h1 className="mt-1 text-xl font-extrabold text-[#102957]">Reports</h1><p className="mt-1 text-xs text-[#71819d]">Review operational, driver, attendance, fleet, and payment data.</p></div>
      <div className="flex flex-wrap items-end gap-2"><label className="grid gap-1 text-[10px] font-bold text-[#536987]">Report type<select value={reportKey} onChange={(event) => { setReportKey(event.target.value as ReportKey); setSearch(""); }} className="h-9 rounded-lg border border-[#dfe6f1] bg-white px-2 text-xs">{Object.entries(reportLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label><label className="grid gap-1 text-[10px] font-bold text-[#536987]">From<input type="date" value={from} max={to} onChange={(event) => setFrom(event.target.value)} className="h-9 rounded-lg border border-[#dfe6f1] px-2 text-xs"/></label><label className="grid gap-1 text-[10px] font-bold text-[#536987]">To<input type="date" value={to} min={from} onChange={(event) => setTo(event.target.value)} className="h-9 rounded-lg border border-[#dfe6f1] px-2 text-xs"/></label><button type="button" onClick={exportReport} disabled={exporting || loading || !report || from > to} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#102957] px-3 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"><Download size={14}/>{exporting ? "Exporting…" : "Excel"}</button></div>
    </section>
    {from > to && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">The start date must be on or before the end date.</p>}
    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}
    <section className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4" aria-label={`${reportLabels[reportKey]} summary`}>
      {metrics.map(([key, value], index) => <article key={key} className={`flex min-h-[76px] items-center justify-between rounded-xl px-3 py-2.5 text-white ${["bg-blue-600", "bg-emerald-600", "bg-amber-500", "bg-rose-600"][index]}`}><div><p className="text-xs font-extrabold">{readableLabel(key)}</p><strong className="mt-1.5 block text-xl leading-none">{loading ? "…" : value}</strong></div><FileBarChart2 size={21}/></article>)}
      {!loading && metrics.length === 0 && <article className="rounded-xl bg-slate-100 px-3 py-4 text-xs text-slate-600">No summary values for this report.</article>}
    </section>
    <section className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_5px_18px_#1029570a]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf1fa] px-4 py-3"><div><h2 className="text-sm font-extrabold text-[#102957]">{reportLabels[reportKey]} report</h2><p className="mt-1 text-[11px] text-[#71819d]">{loading ? "Loading…" : `${records.length} of ${sourceRecords.length} records`}</p></div><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search report" aria-label="Search report" className="h-9 w-full max-w-xs rounded-lg border border-[#dfe6f1] px-3 text-xs outline-none focus:border-blue-400"/></header>
      <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="bg-[#f5f7fc] text-[#35496e]"><tr>{columns.map((column) => <th key={column} className="px-4 py-3 font-bold">{readableLabel(column)}</th>)}</tr></thead><tbody>
        {loading ? <tr><td colSpan={Math.max(columns.length, 1)} className="px-4 py-10 text-center text-[#71819d]">Loading report…</td></tr> : records.map((record, index) => <tr key={`${String(record.id ?? record.payment_id ?? record.order_id ?? index)}-${index}`} className="border-t border-[#edf1f7]">{columns.map((column) => <td key={column} className="max-w-[380px] px-4 py-3 text-[#526481]">{displayValue(record[column])}</td>)}</tr>)}
        {!loading && records.length === 0 && <tr><td colSpan={Math.max(columns.length, 1)} className="px-4 py-10 text-center text-[#71819d]">{error ? "Report data unavailable." : "No records found for this report and period."}</td></tr>}
      </tbody></table></div>
    </section>
  </main>;
}
