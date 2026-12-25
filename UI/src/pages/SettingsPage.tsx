import { useEffect, useState, type ReactNode } from "react";
import { Bell, Building2, CreditCard, Package, ShieldAlert, Truck } from "lucide-react";

type Preferences = {
  emailAlerts: boolean;
  orderUpdates: boolean;
  driverUpdates: boolean;
  weeklySummary: boolean;
  autoAssign: boolean;
  requireKyc: boolean;
  defaultPriority: string;
  payoutCycle: string;
  workspaceName: string;
  contactEmail: string;
  timeZone: string;
};
const defaults: Preferences = { emailAlerts: true, orderUpdates: true, driverUpdates: true, weeklySummary: false, autoAssign: false, requireKyc: true, defaultPriority: "Standard", payoutCycle: "Weekly", workspaceName: "Srirangam Bulk Delivery", contactEmail: "admin@gmail.com", timeZone: "Asia/Colombo" };

export function SettingsPage({ onOpenSystemLogs, canViewSystemLogs }: { onOpenSystemLogs: () => void; canViewSystemLogs: boolean }) {
  const [settings, setSettings] = useState<Preferences>(defaults);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const stored = localStorage.getItem("transforthub-settings");
      if (stored) setSettings({ ...defaults, ...JSON.parse(stored) });
    } catch { /* Keep default settings if saved preferences are unavailable. */ }
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) localStorage.setItem("transforthub-settings", JSON.stringify(settings)); }, [settings, loaded]);
  const update = <K extends keyof Preferences>(key: K, value: Preferences[K]) => setSettings((current) => ({ ...current, [key]: value }));
  const toggle = (label: string, detail: string, key: "emailAlerts" | "orderUpdates" | "driverUpdates" | "weeklySummary" | "autoAssign" | "requireKyc") => <label key={key} className="flex cursor-pointer items-center justify-between gap-4 border-b border-[#edf1f7] py-3 last:border-0"><span className="min-w-0"><span className="block text-xs font-bold text-[#18365d]">{label}</span><span className="mt-1 block text-[10px] leading-4 text-[#71819d]">{detail}</span></span><input type="checkbox" checked={settings[key]} onChange={(event) => update(key, event.target.checked)} className="peer sr-only"/><span className={`relative h-5 w-9 shrink-0 rounded-full transition ${settings[key] ? "bg-blue-600" : "bg-slate-300"}`}><span className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition ${settings[key] ? "left-[18px]" : "left-0.5"}`}/></span></label>;
  const select = (label: string, key: "defaultPriority" | "payoutCycle" | "timeZone", options: string[]) => <label className="grid gap-1.5"><span className="text-xs font-bold text-[#18365d]">{label}</span><select value={settings[key]} onChange={(event) => update(key, event.target.value)} className="h-10 rounded-lg border border-[#dfe6f1] bg-white px-3 text-xs text-[#344b6c] outline-none focus:border-blue-400">{options.map((option) => <option key={option}>{option}</option>)}</select></label>;
  const section = (title: string, description: string, Icon: typeof Bell, color: string, children: ReactNode) => <section className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_5px_18px_#1029570a]"><header className="flex items-center gap-3 border-b border-[#edf1f7] px-4 py-3.5"><span className={`grid size-9 place-items-center rounded-xl ${color}`}><Icon size={17}/></span><span><h2 className="text-sm font-extrabold text-[#102957]">{title}</h2><p className="mt-0.5 text-[10px] text-[#71819d]">{description}</p></span></header><div className="px-4">{children}</div></section>;

  return <main className="mx-auto w-full max-w-[1180px] space-y-5 pb-6">
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        {section("Notifications", "Choose which updates you receive.", Bell, "bg-blue-50 text-blue-600", <>{toggle("Email notifications", "Receive important workspace alerts by email.", "emailAlerts")}{toggle("Order updates", "Get notified when order status changes.", "orderUpdates")}{toggle("Driver updates", "Get notified about driver registrations and status.", "driverUpdates")}{toggle("Weekly summary", "Receive a weekly operations summary.", "weeklySummary")}</>)}
        {section("Order preferences", "Set default behavior for new orders.", Package, "bg-emerald-50 text-emerald-600", <div className="space-y-3 py-4">{select("Default order priority", "defaultPriority", ["Standard", "High", "Urgent"])}{toggle("Require verified driver KYC", "Only verified drivers can be assigned to orders.", "requireKyc")}{toggle("Automatic driver assignment", "Automatically assign an available driver to new orders.", "autoAssign")}</div>)}
      </div>
      <div className="space-y-4">
        {section("Workspace profile", "Basic information for your operations workspace.", Building2, "bg-violet-50 text-violet-600", <div className="grid gap-3 py-4 sm:grid-cols-2"><label className="grid gap-1.5 sm:col-span-2"><span className="text-xs font-bold text-[#18365d]">Workspace name</span><input value={settings.workspaceName} onChange={(event) => update("workspaceName", event.target.value)} className="h-10 rounded-lg border border-[#dfe6f1] px-3 text-xs text-[#344b6c] outline-none focus:border-blue-400"/></label><label className="grid gap-1.5"><span className="text-xs font-bold text-[#18365d]">Contact email</span><input type="email" value={settings.contactEmail} onChange={(event) => update("contactEmail", event.target.value)} className="h-10 rounded-lg border border-[#dfe6f1] px-3 text-xs text-[#344b6c] outline-none focus:border-blue-400"/></label>{select("Time zone", "timeZone", ["Asia/Colombo", "Asia/Kolkata", "UTC"])}</div>)}
        {section("Payments", "Configure the default driver payout schedule.", CreditCard, "bg-amber-50 text-amber-600", <div className="space-y-3 py-4">{select("Payout cycle", "payoutCycle", ["Weekly", "Bi-weekly", "Monthly"])}<div className="rounded-lg border border-[#e9eef5] bg-[#f8faff] p-3"><p className="text-xs font-bold text-[#18365d]">Default currency</p><p className="mt-1 text-xs text-[#71819d]">Indian Rupee (INR - ₹)</p></div></div>)}
        {canViewSystemLogs && section("System Logs", "Review application, access, error and audit events.", ShieldAlert, "bg-rose-50 text-rose-600", <div className="py-4"><button type="button" onClick={onOpenSystemLogs} className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700">Open System Logs</button></div>)}
        {section("Fleet preferences", "Set fleet management defaults.", Truck, "bg-cyan-50 text-cyan-600", <div className="py-4"><p className="text-xs font-bold text-[#18365d]">Vehicle assignment</p><p className="mt-1 text-[10px] leading-4 text-[#71819d]">Vehicle availability and driver eligibility are checked when assigning a vehicle.</p></div>)}
      </div>
    </div>
  </main>;
}
