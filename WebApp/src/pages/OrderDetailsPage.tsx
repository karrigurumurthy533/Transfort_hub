import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { Order } from "./OrderManagement";
import { getOrderDetailsApi, type OrderDetailsResponse } from "../api/api.js";
import { OrderTrackingMap } from "../components/OrderTrackingMap";
import { geocodeOrderAddress, type MapCoordinate } from "../services/order-map-location";

function OrderDetailIcon({ name }: { name: "back" | "pin" | "person" | "phone" | "box" | "truck" | "clock" | "check" | "navigation" }) {
  const paths: Record<typeof name, React.ReactNode> = {
    back: <path d="M19 12H5m7 7-7-7 7-7" />,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    person: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
    phone: <path d="M7 3H5a2 2 0 0 0-2 2c0 8.8 7.2 16 16 16a2 2 0 0 0 2-2v-2l-5-2-2 3a14 14 0 0 1-7-7l3-2-3-5Z"/>,
    box: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v8l9 5 9-5V8M12 13v8"/></>,
    truck: <><path d="M3 6h11v12H3zM14 10h4l3 3v5h-7"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="17.5" cy="18" r="1.5"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    check: <><circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/></>,
    navigation: <><path d="m3 11 18-8-8 18-2-8-8-2Z"/><path d="m11 13 4-4"/></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

const timelineLabels = ["Order received", "Driver assigned", "Picked up", "Out for delivery", "Delivered"];

function orderStep(status: Order["status"]) {
  return status === "Pending" ? 0 : status === "Assigned" ? 1 : status === "In transit" ? 3 : status === "Cancelled" ? 1 : 4;
}

function orderStatus(tracking: string | undefined, assigned: boolean): Order["status"] {
  const value = tracking?.toUpperCase();
  if (value === "ACTIVE" || value === "IN_TRANSIT") return "In transit";
  if (value === "COMPLETED" || value === "DELIVERED") return "Delivered";
  if (value === "CANCELLED" || value === "CANCELED") return "Cancelled";
  return assigned ? "Assigned" : "Pending";
}

export function OrderDetailsPage() {
  const { orderId = "" } = useParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [resolvedPickup, setResolvedPickup] = useState<MapCoordinate | null>(null);
  const [resolvedDestination, setResolvedDestination] = useState<MapCoordinate | null>(null);
  const [resolvingLocations, setResolvingLocations] = useState(false);
  const [locationError, setLocationError] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setResolvedPickup(null);
    setResolvedDestination(null);
    setLocationError("");
    getOrderDetailsApi(decodeURIComponent(orderId))
      .then((data: OrderDetailsResponse) => {
        if (!active) return;
        const { order: details, customer, driver, vehicle } = data;
        const itemDescription = details.items?.map((item) => [item.item_name || item.item_code || "Item", item.quantity != null ? `qty ${item.quantity}` : ""].filter(Boolean).join(" ")).join(", ") || "Order details unavailable";
        setOrder({
          id: details.external_order_id || details.id,
          recordId: details.id,
          customer: customer?.full_name || "—",
          customerPhone: customer?.mobile_number || undefined,
          item: itemDescription,
          pickup: details.pickup_location || "—",
          pickupLatitude: details.pickup_latitude ?? undefined,
          pickupLongitude: details.pickup_longitude ?? undefined,
          pickupPincode: details.pickup_pincode ?? undefined,
          destination: details.drop_location || "—",
          destinationLatitude: details.drop_latitude ?? undefined,
          destinationLongitude: details.drop_longitude ?? undefined,
          destinationPincode: details.drop_pincode ?? undefined,
          trackingStatus: details.tracking_status ?? data.tracking?.status,
          trackingPath: data.tracking?.path ?? [],
          driverLocation: data.tracking?.location ?? null,
          driver: driver?.full_name,
          driverPhone: driver?.mobile_number,
          driverCode: driver?.user_code,
          driverEmail: driver?.email,
          driverGender: driver?.gender,
          driverJoinedAt: driver?.joined_at,
          driverPhotoUrl: driver?.profile_photo_url || undefined,
          vehicleName: vehicle ? vehicle.vehicle_type || vehicle.vehicle_number || "Registered vehicle" : undefined,
          vehicleType: vehicle?.vehicle_type || undefined,
          vehicleNumber: vehicle?.vehicle_number,
          vehicleStatus: vehicle?.status,
          vehicleRcUrl: vehicle?.rc_document_url,
          eta: details.scheduled_window || "Awaiting delivery schedule",
          date: details.approved_at ? new Date(details.approved_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—",
          status: orderStatus(details.tracking_status ?? data.tracking?.status, Boolean(driver)),
        });
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : "Could not load order details.");
        setOrder(null);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [orderId]);

  useEffect(() => {
    if (!order) return;
    const needsPickup = order.pickupLatitude == null || order.pickupLongitude == null;
    const needsDestination = order.destinationLatitude == null || order.destinationLongitude == null;
    if (!needsPickup && !needsDestination) { setResolvingLocations(false); setLocationError(""); return; }
    const controller = new AbortController();
    setResolvingLocations(true);
    setLocationError("");
    const tasks: Promise<{ kind: "pickup" | "destination"; point: MapCoordinate }>[] = [];
    if (needsPickup) tasks.push(geocodeOrderAddress(order.pickup, order.pickupPincode, controller.signal).then((point) => ({ kind: "pickup", point })));
    if (needsDestination) tasks.push(geocodeOrderAddress(order.destination, order.destinationPincode, controller.signal).then((point) => ({ kind: "destination", point })));
    Promise.allSettled(tasks).then((results) => {
      if (controller.signal.aborted) return;
      const failures: string[] = [];
      for (const result of results) {
        if (result.status === "fulfilled") {
          if (result.value.kind === "pickup") setResolvedPickup(result.value.point);
          else setResolvedDestination(result.value.point);
        } else failures.push(result.reason instanceof Error ? result.reason.message : "An order address could not be located.");
      }
      setLocationError(failures.length ? failures.join(" ") : "");
    }).finally(() => { if (!controller.signal.aborted) setResolvingLocations(false); });
    return () => controller.abort();
  }, [order?.id, order?.pickup, order?.pickupPincode, order?.pickupLatitude, order?.pickupLongitude, order?.destination, order?.destinationPincode, order?.destinationLatitude, order?.destinationLongitude]);

  useEffect(() => {
    const trackingState = order?.trackingStatus?.toUpperCase();
    if (!order?.driver || trackingState === "COMPLETED" || trackingState === "DELIVERED" || trackingState === "CANCELLED" || trackingState === "CANCELED") return;
    let active = true;
    const refreshTracking = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const data = await getOrderDetailsApi(decodeURIComponent(orderId));
        if (!active) return;
        setOrder((current) => current ? {
          ...current,
          trackingStatus: data.tracking?.status ?? data.order.tracking_status,
          status: orderStatus(data.tracking?.status ?? data.order.tracking_status, Boolean(current.driver)),
          trackingPath: data.tracking?.path ?? current.trackingPath,
          driverLocation: data.tracking?.location ?? current.driverLocation,
        } : current);
      } catch {
        // Keep the last received GPS point visible while the tracking endpoint reconnects.
      }
    };
    const timer = window.setInterval(() => void refreshTracking(), 7_000);
    return () => { active = false; window.clearInterval(timer); };
  }, [order?.driver, order?.trackingStatus, orderId]);

  if (loading) return <div className="order-details-page order-details-loading"><span className="small-center-spinner" role="status" aria-label="Loading order details" /></div>;
  if (!order) return <div className="order-details-page"><section className="order-info-card order-not-found"><h1>Order details unavailable</h1><p>{error || "The order could not be found."}</p><Link className="orders-primary-button" to="/orders"><OrderDetailIcon name="back"/>Back to orders</Link></section></div>;

  const currentStep = orderStep(order.status);
  const initials = order.driver?.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  const pickupPoint = order.pickupLatitude != null && order.pickupLongitude != null ? { latitude: order.pickupLatitude, longitude: order.pickupLongitude } : resolvedPickup;
  const destinationPoint = order.destinationLatitude != null && order.destinationLongitude != null ? { latitude: order.destinationLatitude, longitude: order.destinationLongitude } : resolvedDestination;
  const pickupDirections = pickupPoint
    ? `https://www.google.com/maps/dir/?api=1&destination=${pickupPoint.latitude},${pickupPoint.longitude}&travelmode=driving`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${order.pickup}, India`)}`;
  const trackingSummary = (
    <div className="order-map-route-card">
      <div className="order-map-sheet-handle" />
      <div className="order-map-pickup-card">
        <div className="order-map-pickup-copy">
          <small>PICKUP POINT{order.pickupPincode ? ` · ${order.pickupPincode}` : ""}</small>
          <h3>Meet your driver at pickup</h3>
          <p>{order.pickup}</p>
          <a href={pickupDirections} target="_blank" rel="noreferrer">Get directions <span>›</span></a>
        </div>
        {order.driver ? (
          <a className="order-map-driver-thumb" href={order.driverPhone ? `tel:${order.driverPhone}` : undefined} aria-label={order.driverPhone ? `Call ${order.driver}` : order.driver}>
            {order.driverPhotoUrl ? <img src={order.driverPhotoUrl} alt="" /> : <span>{initials || "D"}</span>}
            {order.driverPhone ? <i>Call</i> : null}
          </a>
        ) : <div className="order-map-driver-thumb unavailable"><span>—</span></div>}
      </div>
      <div className="order-map-destination-row"><span>D</span><div><small>DESTINATION{order.destinationPincode ? ` · ${order.destinationPincode}` : ""}</small><b title={order.destination}>{order.destination}</b></div></div>
      <div className="order-map-driver-status">
        <span className={`order-map-driver-status-icon${order.driverLocation ? " live" : ""}`}>⌖</span>
        <div><b>{order.driverLocation ? "Driver location received" : order.driver ? "Waiting for driver GPS" : "Driver not assigned"}</b><small>{order.driverLocation ? `Last update ${new Date(order.driverLocation.recorded_at).toLocaleTimeString()}` : "The planned road route stays visible while GPS connects."}</small></div>
        {order.vehicleNumber ? <strong>{order.vehicleNumber}</strong> : null}
      </div>
    </div>
  );

  return <div className="order-details-page">
    <Link to="/orders" className="order-details-back"><OrderDetailIcon name="back"/>Back to orders</Link>
    <div className="order-details-heading"><div><span className="order-details-eyebrow">ORDER OVERVIEW</span><h1>{order.id}</h1><p>Created {order.date} <span>·</span> {order.item}</p></div><span className={`orders-status ${order.status.toLowerCase().replace(" ", "-")}`}>{order.status}</span></div>
    <section className="order-summary-strip"><div><span className="order-summary-icon"><OrderDetailIcon name="box"/></span><div><small>Customer</small><b>{order.customer}</b></div></div><div><span className="order-summary-icon"><OrderDetailIcon name="pin"/></span><div><small>Delivery destination</small><b>{order.destination}</b></div></div><div><span className="order-summary-icon"><OrderDetailIcon name="clock"/></span><div><small>Estimated delivery</small><b>{order.eta ?? "Awaiting driver assignment"}</b></div></div></section>
    <div className="order-details-layout">
      <main className="order-details-main">
        <section className="order-info-card"><header><span className="order-info-icon"><OrderDetailIcon name="person"/></span><div><h2>Customer details</h2><p>Customer information for this delivery</p></div></header><div className="order-detail-grid"><div><small>Customer name</small><b>{order.customer}</b></div><div><small>Contact number</small><b>{order.customerPhone ?? "Not provided"}</b></div></div></section>
        <section className="order-info-card"><header><span className="order-info-icon"><OrderDetailIcon name="box"/></span><div><h2>Order details</h2><p>Customer request and delivery information</p></div></header><div className="order-detail-grid"><div><small>Order number</small><b>{order.id}</b></div><div><small>Order type & contents</small><b>{order.item}</b></div><div><small>Customer</small><b>{order.customer}</b></div><div><small>Order date</small><b>{order.date}</b></div></div></section>
        <section className="order-info-card order-tracking-route-card"><header><span className="order-info-icon"><OrderDetailIcon name="navigation"/></span><div><h2>Live delivery tracking</h2><p>{order.trackingStatus === "ACTIVE" ? "Vehicle GPS and route update automatically" : "Road route from pickup to destination"}</p></div><span className={`order-tracking-state${order.trackingStatus === "ACTIVE" ? " active" : ""}`}><i />{order.status.toUpperCase()}</span></header><OrderTrackingMap pickup={pickupPoint} destination={destinationPoint} driverPath={order.trackingPath ?? []} driverLocation={order.driverLocation ?? null} vehicleLabel={order.vehicleNumber} pickupLabel={order.pickup} destinationLabel={order.destination} trackingStatus={order.trackingStatus} assigned={Boolean(order.driver)} locationResolving={resolvingLocations} locationError={locationError} />{trackingSummary}</section>
      </main>
      <aside className="order-details-aside"><section className="order-info-card order-driver-card"><header><span className="order-info-icon"><OrderDetailIcon name="person"/></span><div><h2>Driver details</h2><p>Assigned delivery partner</p></div></header>{order.driver ? <><div className="order-driver-profile">{order.driverPhotoUrl ? <img src={order.driverPhotoUrl} alt={`${order.driver} profile`} /> : <span>{initials}</span>}<div><b>{order.driver}</b><small>{order.driverCode || "Assigned driver"}</small></div></div><div className="order-info-rows"><div><small>Email</small><b>{order.driverEmail || "Not provided"}</b></div><div><small>Joined on</small><b>{order.driverJoinedAt ? new Date(order.driverJoinedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" }) : "Not provided"}</b></div><div><small>Gender</small><b>{order.driverGender || "Not provided"}</b></div><div><small>Phone number</small><a href={`tel:${order.driverPhone ?? ""}`}>{order.driverPhone || "Not provided"}</a></div></div></> : <div className="order-pending-box"><OrderDetailIcon name="clock"/><b>Driver not assigned</b><small>Driver details will appear here after assignment.</small></div>}</section>
        <section className="order-info-card order-vehicle-card"><header><span className="order-info-icon"><OrderDetailIcon name="truck"/></span><div><h2>Vehicle details</h2><p>Vehicle assigned to this delivery</p></div></header>{order.vehicleName ? <div className="order-info-rows"><div><small>Vehicle number</small><b>{order.vehicleNumber || "Not provided"}</b></div><div><small>Vehicle type</small><b>{order.vehicleType || "Not provided"}</b></div><div><small>Status</small><b>{order.vehicleStatus || "Not provided"}</b></div><div><small>RC document</small>{order.vehicleRcUrl ? <a href={order.vehicleRcUrl} target="_blank" rel="noreferrer">View document</a> : <b>Not provided</b>}</div></div> : <div className="order-pending-box"><OrderDetailIcon name="truck"/><b>Vehicle not assigned</b><small>Vehicle details will appear here after driver assignment.</small></div>}</section>
        <section className="order-info-card order-tracking-updates-card"><header><span className="order-info-icon"><OrderDetailIcon name="clock"/></span><div><h2>Tracking updates</h2><p>Order status timeline</p></div></header><ol className="order-timeline">{timelineLabels.map((label, index) => { const complete = index <= currentStep; const reached = index === currentStep; return <li className={`${complete ? "complete" : ""}${reached ? " current" : ""}`} key={label}><span className="order-timeline-marker">{complete ? <OrderDetailIcon name="check"/> : <i/>}</span><div><b>{label}</b><small>{index === currentStep ? order.lastUpdate ?? "Waiting for update" : index < currentStep ? `${order.date} · ${["10:12 AM", "10:28 AM", "11:05 AM", "11:22 AM", "12:10 PM"][index]}` : "Waiting"}</small></div></li>; })}</ol></section>
      </aside>
    </div>
  </div>;
}
