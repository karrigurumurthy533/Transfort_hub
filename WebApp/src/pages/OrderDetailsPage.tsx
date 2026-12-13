import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { Order } from "./OrderManagement";
import { getOrderDetailsApi, type OrderDetailsResponse } from "../api/api.js";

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
  return status === "Pending" ? 0 : status === "Assigned" ? 1 : status === "In transit" ? 3 : 4;
}

export function OrderDetailsPage() {
  const { orderId = "" } = useParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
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
          destination: details.drop_location || "—",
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
          status: driver ? "Assigned" : "Pending",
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

  if (loading) return <div className="order-details-page order-details-loading"><span className="small-center-spinner" role="status" aria-label="Loading order details" /></div>;
  if (!order) return <div className="order-details-page"><section className="order-info-card order-not-found"><h1>Order details unavailable</h1><p>{error || "The order could not be found."}</p><Link className="orders-primary-button" to="/orders"><OrderDetailIcon name="back"/>Back to orders</Link></section></div>;

  const currentStep = orderStep(order.status);
  const initials = order.driver?.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  const indiaAddress = (address: string) => /\bindia\b/i.test(address) ? address : `${address}, India`;
  const pickupInIndia = indiaAddress(order.pickup);
  const destinationInIndia = indiaAddress(order.destination);
  const trackingMapUrl = `https://maps.google.com/maps?output=embed&hl=en&gl=IN&region=IN&ll=20.5937,78.9629&z=5&saddr=${encodeURIComponent(pickupInIndia)}&daddr=${encodeURIComponent(destinationInIndia)}`;
  const openTrackingMapUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(pickupInIndia)}&destination=${encodeURIComponent(destinationInIndia)}&region=IN`;

  return <div className="order-details-page">
    <Link to="/orders" className="order-details-back"><OrderDetailIcon name="back"/>Back to orders</Link>
    <div className="order-details-heading"><div><span className="order-details-eyebrow">ORDER OVERVIEW</span><h1>{order.id}</h1><p>Created {order.date} <span>·</span> {order.item}</p></div><span className={`orders-status ${order.status.toLowerCase().replace(" ", "-")}`}>{order.status}</span></div>
    <section className="order-summary-strip"><div><span className="order-summary-icon"><OrderDetailIcon name="box"/></span><div><small>Customer</small><b>{order.customer}</b></div></div><div><span className="order-summary-icon"><OrderDetailIcon name="pin"/></span><div><small>Delivery destination</small><b>{order.destination}</b></div></div><div><span className="order-summary-icon"><OrderDetailIcon name="clock"/></span><div><small>Estimated delivery</small><b>{order.eta ?? "Awaiting driver assignment"}</b></div></div></section>
    <div className="order-details-layout">
      <main className="order-details-main">
        <section className="order-info-card"><header><span className="order-info-icon"><OrderDetailIcon name="person"/></span><div><h2>Customer details</h2><p>Customer information for this delivery</p></div></header><div className="order-detail-grid"><div><small>Customer name</small><b>{order.customer}</b></div><div><small>Contact number</small><b>{order.customerPhone ?? "Not provided"}</b></div></div></section>
        <section className="order-info-card"><header><span className="order-info-icon"><OrderDetailIcon name="box"/></span><div><h2>Order details</h2><p>Customer request and delivery information</p></div></header><div className="order-detail-grid"><div><small>Order number</small><b>{order.id}</b></div><div><small>Order type & contents</small><b>{order.item}</b></div><div><small>Customer</small><b>{order.customer}</b></div><div><small>Order date</small><b>{order.date}</b></div></div></section>
        <section className="order-info-card order-tracking-route-card"><header><span className="order-info-icon"><OrderDetailIcon name="navigation"/></span><div><h2>Live tracking route</h2><p>Pickup to destination · India</p></div><a href={openTrackingMapUrl} target="_blank" rel="noreferrer">Open in Google Maps</a></header><div className="order-tracking-map"><iframe title="Live tracking route from pickup to destination in India" src={trackingMapUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen /><div className="order-map-stop pickup"><span>P</span><div><small>PICKUP</small><b>{order.pickup}</b></div></div><div className="order-map-stop destination"><span>D</span><div><small>DESTINATION</small><b>{order.destination}</b></div></div></div></section>
      </main>
      <aside className="order-details-aside"><section className="order-info-card order-driver-card"><header><span className="order-info-icon"><OrderDetailIcon name="person"/></span><div><h2>Driver details</h2><p>Assigned delivery partner</p></div></header>{order.driver ? <><div className="order-driver-profile">{order.driverPhotoUrl ? <img src={order.driverPhotoUrl} alt={`${order.driver} profile`} /> : <span>{initials}</span>}<div><b>{order.driver}</b><small>{order.driverCode || "Assigned driver"}</small></div></div><div className="order-info-rows"><div><small>Email</small><b>{order.driverEmail || "Not provided"}</b></div><div><small>Joined on</small><b>{order.driverJoinedAt ? new Date(order.driverJoinedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" }) : "Not provided"}</b></div><div><small>Gender</small><b>{order.driverGender || "Not provided"}</b></div><div><small>Phone number</small><a href={`tel:${order.driverPhone ?? ""}`}>{order.driverPhone || "Not provided"}</a></div></div></> : <div className="order-pending-box"><OrderDetailIcon name="clock"/><b>Driver not assigned</b><small>Driver details will appear here after assignment.</small></div>}</section>
        <section className="order-info-card order-vehicle-card"><header><span className="order-info-icon"><OrderDetailIcon name="truck"/></span><div><h2>Vehicle details</h2><p>Vehicle assigned to this delivery</p></div></header>{order.vehicleName ? <div className="order-info-rows"><div><small>Vehicle number</small><b>{order.vehicleNumber || "Not provided"}</b></div><div><small>Vehicle type</small><b>{order.vehicleType || "Not provided"}</b></div><div><small>Status</small><b>{order.vehicleStatus || "Not provided"}</b></div><div><small>RC document</small>{order.vehicleRcUrl ? <a href={order.vehicleRcUrl} target="_blank" rel="noreferrer">View document</a> : <b>Not provided</b>}</div></div> : <div className="order-pending-box"><OrderDetailIcon name="truck"/><b>Vehicle not assigned</b><small>Vehicle details will appear here after driver assignment.</small></div>}</section>
        <section className="order-info-card order-tracking-updates-card"><header><span className="order-info-icon"><OrderDetailIcon name="clock"/></span><div><h2>Tracking updates</h2><p>Order status timeline</p></div></header><ol className="order-timeline">{timelineLabels.map((label, index) => { const complete = index <= currentStep; const reached = index === currentStep; return <li className={`${complete ? "complete" : ""}${reached ? " current" : ""}`} key={label}><span className="order-timeline-marker">{complete ? <OrderDetailIcon name="check"/> : <i/>}</span><div><b>{label}</b><small>{index === currentStep ? order.lastUpdate ?? "Waiting for update" : index < currentStep ? `${order.date} · ${["10:12 AM", "10:28 AM", "11:05 AM", "11:22 AM", "12:10 PM"][index]}` : "Waiting"}</small></div></li>; })}</ol></section>
      </aside>
    </div>
  </div>;
}
