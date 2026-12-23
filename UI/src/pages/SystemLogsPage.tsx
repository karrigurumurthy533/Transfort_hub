import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { AlertTriangle, CheckCircle2, CircleAlert, ShieldAlert } from 'lucide-react';
import type { RootState } from '../store/store';

type LogItem = {
  id: string; source: string; event_name: string; severity: string; service: string; environment: string;
  message: string; error_code: string | null; request_id: string | null;
  correlation_id: string | null; user_id: string | null; user_role: string | null; http_method: string | null;
  http_status: number | null; module: string | null; function_name: string | null; metadata: Record<string, unknown>;
  timestamp: string | null;
};
type LogsResponse = { data: LogItem[]; pagination: { page: number; limit: number; total: number; pages: number }; summary: { success: number; error: number; warning: number; critical: number; security: number; services: Record<string, number>; environments: string[] } };
const SEVERITIES = ['', 'SUCCESS', 'INFO', 'DEBUG', 'WARNING', 'ERROR', 'CRITICAL', 'SECURITY'];
const emptyResponse: LogsResponse = { data: [], pagination: { page: 1, limit: 25, total: 0, pages: 0 }, summary: { success: 0, error: 0, warning: 0, critical: 0, security: 0, services: {}, environments: [] } };

export function SystemLogsPage() {
  const { accessToken } = useSelector((state: RootState) => state.auth);
  const apiBase = useMemo(() => (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1').replace(/\/$/, ''), []);
  const [logs, setLogs] = useState<LogsResponse>(emptyResponse);
  const [page, setPage] = useState(1);
  const [severity, setSeverity] = useState('');
  const [environment, setEnvironment] = useState('');
  const [search, setSearch] = useState('');
  const [requestId, setRequestId] = useState('');
  const [correlationId, setCorrelationId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [selected, setSelected] = useState<LogItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!accessToken) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ page: String(page), limit: '25' });
    if (severity) query.set('severity', severity);
    if (environment) query.set('environment', environment);
    if (search.trim()) query.set('search', search.trim());
    if (requestId.trim()) query.set('requestId', requestId.trim());
    if (correlationId.trim()) query.set('correlationId', correlationId.trim());
    if (from) query.set('from', from);
    if (to) query.set('to', to);
    setLoading(true); setError('');
    fetch(`${apiBase}/system-logs?${query}`, { headers: { Authorization: `Bearer ${accessToken}` }, signal: controller.signal })
      .then(async (response) => { const body = await response.json().catch(() => ({})); if (!response.ok) throw new Error(body.error?.message || 'Could not load system logs'); return body as LogsResponse; })
      .then(setLogs).catch((reason: unknown) => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Could not load system logs'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [accessToken, apiBase, page, severity, environment, search, requestId, correlationId, from, to]);

  const cards = [
    { label: 'Success', value: logs.summary.success, Icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-50' },
    { label: 'Errors', value: logs.summary.error, Icon: CircleAlert, color: 'text-rose-700 bg-rose-50' },
    { label: 'Warnings', value: logs.summary.warning, Icon: AlertTriangle, color: 'text-amber-700 bg-amber-50' },
    { label: 'Critical', value: logs.summary.critical, Icon: CircleAlert, color: 'text-red-800 bg-red-100' },
    { label: 'Security', value: logs.summary.security, Icon: ShieldAlert, color: 'text-violet-700 bg-violet-50' },
  ];
  const inputClass = 'h-9 min-w-0 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-blue-500';
  return <div className="space-y-4">
    <header><p className="text-xs font-bold uppercase tracking-[.18em] text-blue-600">Operations</p><h1 className="mt-1 text-2xl font-black text-[#18365d]">System Logs</h1><p className="mt-1 text-sm text-slate-500">Structured application, access, error and audit events.</p></header>
    {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5" aria-label="Log totals">
      {cards.map(({ label, value, Icon, color }) => <article key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><span className="text-xs font-bold text-slate-500">{label} count</span><span className={`rounded-lg p-2 ${color}`}><Icon size={16} /></span></div><strong className="mt-2 block text-2xl text-[#18365d]">{value.toLocaleString()}</strong></article>)}
    </section>
    <section className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 xl:grid-cols-4">
      <input className={inputClass} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search event or message" aria-label="Search event or message" />
      <input className={inputClass} value={requestId} onChange={(event) => { setRequestId(event.target.value); setPage(1); }} placeholder="Request ID" aria-label="Request ID" />
      <input className={inputClass} value={correlationId} onChange={(event) => { setCorrelationId(event.target.value); setPage(1); }} placeholder="Correlation ID" aria-label="Correlation ID" />
      <select className={inputClass} value={severity} onChange={(event) => { setSeverity(event.target.value); setPage(1); }} aria-label="Severity"><option value="">All severities</option>{SEVERITIES.slice(1).map((value) => <option key={value}>{value}</option>)}</select>
      <select className={inputClass} value={environment} onChange={(event) => { setEnvironment(event.target.value); setPage(1); }} aria-label="Environment"><option value="">All environments</option>{logs.summary.environments.map((value) => <option key={value}>{value}</option>)}</select>
      <input className={inputClass} type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1); }} aria-label="From date" />
      <input className={inputClass} type="date" value={to} onChange={(event) => { setTo(event.target.value); setPage(1); }} aria-label="To date" />
      <div className="flex items-center gap-2 overflow-hidden text-xs text-slate-500"><span className="shrink-0 font-bold">Services</span>{Object.entries(logs.summary.services).slice(0, 3).map(([name, count]) => <span key={name} className="truncate rounded-md bg-slate-100 px-2 py-1">{name}: {count}</span>)}</div>
    </section>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><h2 className="text-sm font-extrabold text-[#18365d]">Events</h2><span className="text-xs text-slate-500">{loading ? 'Loading…' : `${logs.pagination.total.toLocaleString()} records`}</span></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-xs"><thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Time (UTC)</th><th className="px-4 py-3">Severity</th><th className="px-4 py-3">Event</th><th className="px-4 py-3">Service</th><th className="px-4 py-3">HTTP</th><th className="px-4 py-3">Request / Correlation</th><th className="px-4 py-3">Inspect</th></tr></thead><tbody className="divide-y divide-slate-100">{logs.data.map((item) => <tr key={`${item.source}-${item.id}`} className="hover:bg-slate-50"><td className="whitespace-nowrap px-4 py-3">{item.timestamp ? new Date(item.timestamp).toLocaleString() : '—'}</td><td className="px-4 py-3"><span className="rounded-full bg-slate-100 px-2 py-1 font-bold">{item.severity}</span></td><td className="max-w-[280px] px-4 py-3"><strong className="block truncate">{item.event_name}</strong><span className="block truncate text-slate-500">{item.message}</span></td><td className="px-4 py-3">{item.service}<span className="block text-slate-400">{item.environment}</span></td><td className="px-4 py-3">{item.http_method || '—'} {item.http_status || ''}</td><td className="px-4 py-3"><span className="block">{item.request_id || '—'}</span><span className="text-slate-400">{item.correlation_id || '—'}</span></td><td className="px-4 py-3"><button className="font-bold text-blue-700 hover:underline" onClick={() => setSelected(item)}>Details</button></td></tr>)}{!loading && logs.data.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500">No log events match these filters.</td></tr>}</tbody></table></div>
      <footer className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs"><span className="text-slate-500">Page {logs.pagination.page} of {Math.max(1, logs.pagination.pages)}</span><div className="flex gap-2"><button className="rounded-lg border px-3 py-1.5 disabled:opacity-40" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Previous</button><button className="rounded-lg border px-3 py-1.5 disabled:opacity-40" disabled={page >= logs.pagination.pages || loading} onClick={() => setPage((value) => value + 1)}>Next</button></div></footer>
    </section>
    {selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}><section role="dialog" aria-modal="true" aria-labelledby="log-detail-title" className="max-h-[90vh] w-full max-w-3xl overflow-auto rounded-2xl bg-white p-5 shadow-2xl"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase text-blue-600">{selected.source} log · {selected.severity}</p><h2 id="log-detail-title" className="mt-1 text-lg font-black text-[#18365d]">{selected.event_name}</h2></div><button onClick={() => setSelected(null)} className="rounded-lg border px-3 py-1 text-sm">Close</button></div><p className="mt-3 text-sm text-slate-700">{selected.message}</p><dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">{[['Timestamp', selected.timestamp], ['Service / environment', `${selected.service} / ${selected.environment}`], ['Request ID', selected.request_id], ['Correlation ID', selected.correlation_id], ['Actor', `${selected.user_role || 'unknown'} · ${selected.user_id || '—'}`], ['HTTP', `${selected.http_method || '—'} ${selected.http_status || ''}`], ['Module / function', `${selected.module || '—'} / ${selected.function_name || '—'}`], ['Error code', selected.error_code]].map(([label, value]) => <div key={label}><dt className="font-bold text-slate-500">{label}</dt><dd className="mt-1 break-all text-slate-800">{value || '—'}</dd></div>)}</dl><h3 className="mt-5 text-xs font-extrabold uppercase text-slate-500">Sanitized metadata</h3><pre className="mt-2 overflow-auto rounded-xl bg-slate-950 p-4 text-xs text-emerald-100">{JSON.stringify(selected.metadata, null, 2)}</pre></section></div>}
  </div>;
}
