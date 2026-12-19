import { useEffect, useState } from "react";
import { ArrowLeft, BadgeCheck, Box, CalendarDays, MapPin, Package, Phone, Truck, UserRound } from "lucide-react";
import { useSelector } from "react-redux";
import type { RootState } from "../store/store";

type AnyRecord = Record<string, any>;

export function OrderDetailsPage({ orderId, onBack, onDriverClick }: { orderId: string; onBack: () => void; onDriverClick: (id: string) => void }) {
  const { accessToken } = useSelector((state: RootState) => state.auth);
  const [orderData, setOrderData] = useState<AnyRecord | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    const apiBase = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1").replace(/\/$/, "");
    fetch(`${apiBase}/orders/getOrder/${encodeURIComponent(orderId)}`, { headers: { Authorization: `Bearer ${accessToken}` } })
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body?.message || body?.error?.message || "Could not load this order.");
        return body;
      })
      .then((body) => { if (active) setOrderData(body); })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load this order."); });
    return () => { active = false; };
  }, [accessToken, orderId]);

  const order = orderData?.order ?? orderData;
  const customer = orderData?.customer ?? {};
  const driver = orderData?.driver ?? order?.assigned_driver ?? {};
  const vehicle = orderData?.vehicle ?? {};
  const tracking = orderData?.tracking ?? {};
  const trackingLocation = tracking.location ?? null;
  const latitude = Number(trackingLocation?.latitude);
  const longitude = Number(trackingLocation?.longitude);
  const hasLocation = Number.isFinite(latitude) && Number.isFinite(longitude);
  const items: AnyRecord[] = Array.isArray(order?.items) ? order.items : [];
  const itemQuantity = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const quantity = order?.order_quantity ?? order?.quantity ?? (itemQuantity || items.length);
  const show = (value: unknown) => value === undefined || value === null || value === "" ? "Not provided" : String(value);

  const infoCard = (label: string, value: unknown, iconColor = "#2563eb", Icon: typeof Package = Package) => (
    <article key={label} style={{ borderColor: "#e3eaf4" }} className="flex min-w-0 items-center gap-3 rounded-xl border bg-white px-3.5 py-3 shadow-[0_2px_8px_#10295708]">
      <span style={{ color: iconColor, backgroundColor: `${iconColor}14` }} className="grid size-10 shrink-0 place-items-center rounded-xl"><Icon size={17}/></span>
      <div className="min-w-0"><p className="text-[10px] text-[#71819d]">{label}</p><p className="mt-1 break-words text-xs font-bold text-[#102957]">{show(value)}</p></div>
    </article>
  );

  return <main className="mx-auto w-full max-w-[1180px] space-y-4 pb-6">
    {error ? <><button onClick={onBack} className="inline-flex items-center gap-2 rounded-lg border border-[#dce5f2] bg-white px-3 py-2 text-xs font-bold text-[#18365d]"><ArrowLeft size={14}/>Back to Orders</button><div style={{ borderColor: "#fecdd3" }} className="rounded-xl border bg-white p-6 text-sm text-rose-700">{error}</div></> : !order ? <div style={{ borderColor: "#e2e8f0" }} className="rounded-xl border bg-white p-6 text-sm text-slate-500">Loading order details...</div> : <>
      <section style={{ borderColor: "#d7e3f2", background: "linear-gradient(105deg, #082b70 0%, #0754b8 58%, #1684df 100%)" }} className="relative overflow-hidden rounded-2xl border shadow-[0_8px_24px_#10295718]">
        <div className="relative flex min-h-[100px] flex-wrap items-center gap-3 px-4 py-4 pr-36 text-white sm:px-6">
          <div className="grid size-12 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/10"><Package size={23}/></div>
          <div className="z-10 min-w-0"><p className="text-[9px] font-bold uppercase tracking-[.16em] text-blue-100">Order details</p><h1 className="mt-0.5 truncate text-lg font-extrabold sm:text-xl">{show(order.external_order_id || orderId)}</h1><p className="mt-1 text-[10px] text-blue-100">Shipment information and tracking details</p></div>
          <span className="z-10 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-[10px] font-bold capitalize">{show(order.status || order.order_status)}</span>
          <button onClick={onBack} className="absolute right-3 top-3 z-20 inline-flex items-center gap-1 rounded-full border border-white/30 bg-white/15 px-2.5 py-1.5 text-[9px] font-bold text-white hover:bg-white/25"><ArrowLeft size={11}/>Back to Orders</button>
          <Truck aria-hidden="true" size={120} strokeWidth={1.2} style={{ color: "rgba(255,255,255,.16)" }} className="absolute -bottom-8 right-2 h-28 w-28 sm:right-10 sm:h-32 sm:w-32"/>
        </div>
      </section>

      <div className="grid items-stretch gap-3 md:grid-cols-3">
        <section style={{ borderColor: "#d7e3f2" }} className="overflow-hidden rounded-2xl border bg-white shadow-sm">
          <h2 style={{ backgroundColor: "#0757c8" }} className="flex items-center gap-2 px-4 py-2.5 text-xs font-extrabold text-white"><Package size={15}/>Order Information</h2>
          <div className="grid gap-2 p-3">{infoCard("Order ID", order.external_order_id || orderId, "#2563eb", Package)}{infoCard("Customer", order.recipient_name || customer.full_name, "#7c3aed", UserRound)}{infoCard("Customer phone", order.recipient_phone || customer.mobile_number, "#0891b2", Phone)}{infoCard("Order quantity", quantity, "#d97706", Box)}{infoCard("Scheduled window", order.scheduled_window || order.scheduled_time || order.delivery_window, "#059669", CalendarDays)}</div>
        </section>

        <section style={{ borderColor: "#b8e4c4", backgroundColor: "#effaf2" }} className="flex flex-col overflow-hidden rounded-2xl border shadow-sm">
          <h2 style={{ backgroundColor: "#12833f" }} className="flex items-center gap-2 px-4 py-2.5 text-xs font-extrabold text-white"><MapPin size={15}/>Shipment Route</h2>
          <div className="flex flex-1 flex-col gap-1.5 p-3">
            <article style={{ borderColor: "#d8ebdd" }} className="flex min-h-[92px] min-w-0 items-start gap-3 rounded-xl border bg-white p-3.5 shadow-[0_2px_8px_#10295708]"><span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700"><MapPin size={17}/></span><div className="min-w-0"><p className="text-[10px] font-bold text-emerald-700">PICKUP</p><p className="mt-1 break-words text-xs font-bold leading-5 text-[#102957]">{show(order.pickup_location)}</p><p className="mt-1 text-[10px] text-[#71819d]">Pincode: {show(order.pickup_pincode)}</p></div></article>
            <div className="relative mx-auto min-h-8 flex-1 w-0.5 bg-[#4caf70]"><span className="absolute left-1/2 top-1/2 grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-[#168a45] text-white shadow-sm"><Truck size={14}/></span></div>
            <article style={{ borderColor: "#f0dce3" }} className="mt-auto flex min-h-[92px] min-w-0 items-start gap-3 rounded-xl border bg-white p-3.5 shadow-[0_2px_8px_#10295708]"><span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-rose-50 text-rose-600"><MapPin size={17}/></span><div className="min-w-0"><p className="text-[10px] font-bold text-rose-600">DESTINATION</p><p className="mt-1 break-words text-xs font-bold leading-5 text-[#102957]">{show(order.drop_location)}</p><p className="mt-1 text-[10px] text-[#71819d]">Pincode: {show(order.drop_pincode)}</p></div></article>
          </div>
        </section>

        <section style={{ borderColor: "#f1d0a6", backgroundColor: "#fff6e9" }} className="overflow-hidden rounded-2xl border shadow-sm">
          <h2 style={{ backgroundColor: "#e8790b" }} className="flex items-center gap-2 px-4 py-2.5 text-xs font-extrabold text-white"><Truck size={15}/>Driver and Vehicle</h2>
          <div className="grid gap-2 p-3">{infoCard("Assigned driver", driver.full_name || order.driver_name, "#2563eb", UserRound)}{infoCard("Driver phone", driver.mobile_number || order.driver_phone, "#059669", Phone)}{infoCard("Vehicle number", vehicle.vehicle_number || vehicle.registration_number, "#d97706", Truck)}{infoCard("Vehicle type", vehicle.vehicle_type || vehicle.type, "#7c3aed", BadgeCheck)}</div>
          {(driver.id || driver._id) && <div className="px-3 pb-3"><button onClick={() => onDriverClick(String(driver.id || driver._id))} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-[11px] font-bold text-white hover:bg-blue-700"><UserRound size={14}/>View Driver Profile</button></div>}
        </section>
      </div>

      <section style={{ borderColor: "#d7e3f2" }} className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e8edf5] px-4 py-3"><div className="flex items-center gap-2"><MapPin size={16} className="text-blue-600"/><div><h2 className="text-sm font-extrabold text-[#102957]">Live Tracking Map</h2><p className="mt-0.5 text-[10px] text-[#71819d]">{tracking.status || order.tracking_status || "Latest driver location"}</p></div></div>{hasLocation && <span className="text-[10px] text-[#71819d]">{latitude.toFixed(5)}, {longitude.toFixed(5)}</span>}</header>
        {hasLocation ? <iframe title="Order driver tracking map" className="block h-[300px] w-full border-0 sm:h-[380px]" loading="lazy" src={`https://www.openstreetmap.org/export/embed.html?bbox=${longitude - 0.02}%2C${latitude - 0.02}%2C${longitude + 0.02}%2C${latitude + 0.02}&layer=mapnik&marker=${latitude}%2C${longitude}`}/> : <div className="grid min-h-[180px] place-items-center bg-[#f7f9fc] px-4 text-center"><div><span className="mx-auto grid size-10 place-items-center rounded-full bg-blue-50 text-blue-600"><MapPin size={18}/></span><p className="mt-2 text-xs font-bold text-[#18365d]">Driver location not available yet</p><p className="mt-1 text-[10px] text-[#71819d]">The map will show the latest position when tracking data is received.</p></div></div>}
        {trackingLocation?.recorded_at && <p className="border-t border-[#e8edf5] px-4 py-2 text-[10px] text-[#71819d]">Last updated: {new Date(trackingLocation.recorded_at).toLocaleString()}</p>}
      </section>

    </>}
  </main>;
}
