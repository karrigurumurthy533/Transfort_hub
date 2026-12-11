import React from "react";
import { Link, useParams } from "react-router-dom";
import { initialOrders, type Order } from "./OrderManagement";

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

function readOrders(): Order[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem("unit-manager-orders") ?? "[]") as Order[];
    return [...saved, ...initialOrders];
  } catch {
    return initialOrders;
  }
}

const timelineLabels = ["Order received", "Driver assigned", "Picked up", "Out for delivery", "Delivered"];

function orderStep(status: Order["status"]) {
  return status === "Pending" ? 0 : status === "Assigned" ? 1 : status === "In transit" ? 3 : 4;
}

export function OrderDetailsPage() {
  const { orderId = "" } = useParams();
  const order = readOrders().find((item) => item.id === decodeURIComponent(orderId));

  if (!order) return <div className="order-details-page"><section className="order-info-card order-not-found"><h1>Order not found</h1><p>This demo order is no longer available in this browser session.</p><Link className="orders-primary-button" to="/orders"><OrderDetailIcon name="back"/>Back to orders</Link></section></div>;

  const currentStep = orderStep(order.status);
  const initials = order.driver?.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();

  return <div className="order-details-page">
    <Link to="/orders" className="order-details-back"><OrderDetailIcon name="back"/>Back to orders</Link>
    <div className="order-details-heading"><div><span className="order-details-eyebrow">ORDER OVERVIEW · DEMO RECORD</span><h1>{order.id}</h1><p>Created {order.date} <span>·</span> {order.item}</p></div><span className={`orders-status ${order.status.toLowerCase().replace(" ", "-")}`}>{order.status}</span></div>
    <section className="order-summary-strip"><div><span className="order-summary-icon"><OrderDetailIcon name="box"/></span><div><small>Customer</small><b>{order.customer}</b></div></div><div><span className="order-summary-icon"><OrderDetailIcon name="pin"/></span><div><small>Delivery destination</small><b>{order.destination}</b></div></div><div><span className="order-summary-icon"><OrderDetailIcon name="clock"/></span><div><small>Estimated delivery</small><b>{order.eta ?? "Awaiting driver assignment"}</b></div></div></section>
    <div className="order-details-layout">
      <main className="order-details-main">
        <section className="order-info-card"><header><span className="order-info-icon"><OrderDetailIcon name="person"/></span><div><h2>Customer details</h2><p>Customer information for this delivery</p></div></header><div className="order-detail-grid"><div><small>Customer name</small><b>{order.customer}</b></div><div><small>Contact number</small><b>Not available in this demo order</b></div></div></section>
        <section className="order-info-card"><header><span className="order-info-icon"><OrderDetailIcon name="box"/></span><div><h2>Order details</h2><p>Customer request and delivery locations</p></div></header><div className="order-detail-grid"><div><small>Order number</small><b>{order.id}</b></div><div><small>Order type & contents</small><b>{order.item}</b></div><div><small>Customer</small><b>{order.customer}</b></div><div><small>Order date</small><b>{order.date}</b></div></div><div className="order-route-addresses"><div><span className="order-route-dot pickup"/><section><small>Pickup location</small><b>{order.pickup}</b></section></div><div className="order-route-connector"/><div><span className="order-route-dot destination"/><section><small>Delivery location</small><b>{order.destination}</b></section></div></div></section>
        <section className="order-info-card"><header><span className="order-info-icon"><OrderDetailIcon name="navigation"/></span><div><h2>Live tracking</h2><p>Delivery route and latest order progress</p></div><span className="order-tracking-demo"><i/>Demo preview</span></header><div className="order-map-preview"><div className="order-map-grid"/><svg className="order-map-route" viewBox="0 0 800 280" preserveAspectRatio="none" aria-label="Illustrative pickup to delivery route"><path className="map-road" d="M-10 70C100 75 91 178 226 165S347 50 459 107 568 238 650 190 723 94 814 108"/><path className="map-route-shadow" d="M-10 70C100 75 91 178 226 165S347 50 459 107 568 238 650 190 723 94 814 108"/><path className="map-route-progress" style={{ strokeDasharray: 760, strokeDashoffset: 760 * (1 - (order.progress ?? 0) / 100) }} d="M-10 70C100 75 91 178 226 165S347 50 459 107 568 238 650 190 723 94 814 108"/></svg><div className="order-map-location start"><span><OrderDetailIcon name="pin"/></span><b>Pickup</b><small>{order.pickup}</small></div><div className="order-map-location end"><span><OrderDetailIcon name="pin"/></span><b>Delivery</b><small>{order.destination}</small></div>{order.driver && <span className="order-map-vehicle"><OrderDetailIcon name="truck"/></span>}<div className="order-map-disclaimer">Illustrative route · live GPS isn’t connected</div></div><div className="order-tracking-progress"><div><span>Route progress</span><b>{order.progress ?? 0}%</b></div><div className="order-progress-track"><i style={{ width: `${order.progress ?? 0}%` }}/></div><p>{order.lastUpdate ?? "Waiting for a driver to accept this order."}</p></div></section>
      </main>
      <aside className="order-details-aside"><section className="order-info-card order-driver-card"><header><span className="order-info-icon"><OrderDetailIcon name="person"/></span><div><h2>Driver details</h2><p>Assigned delivery partner</p></div></header>{order.driver ? <><div className="order-driver-profile"><span>{initials}</span><div><b>{order.driver}</b><small>Assigned driver</small></div></div><a className="order-driver-phone" href={`tel:${order.driverPhone ?? ""}`}><OrderDetailIcon name="phone"/>{order.driverPhone ?? "Phone unavailable"}</a></> : <div className="order-pending-box"><OrderDetailIcon name="clock"/><b>Driver not assigned</b><small>Driver details will appear here after assignment.</small></div>}</section>
        <section className="order-info-card order-vehicle-card"><header><span className="order-info-icon"><OrderDetailIcon name="truck"/></span><div><h2>Vehicle details</h2><p>Vehicle assigned to this delivery</p></div></header>{order.vehicleName ? <div className="order-vehicle-details"><div className="order-vehicle-illustration"><OrderDetailIcon name="truck"/></div><b>{order.vehicleName}</b><span className="order-vehicle-number">{order.vehicleNumber}</span><div><small>Vehicle type</small><strong>{order.vehicleType}</strong></div></div> : <div className="order-pending-box"><OrderDetailIcon name="truck"/><b>Vehicle not assigned</b><small>Vehicle details will appear here after driver assignment.</small></div>}</section>
        <section className="order-info-card order-tracking-updates-card"><header><span className="order-info-icon"><OrderDetailIcon name="clock"/></span><div><h2>Tracking updates</h2><p>Order status timeline</p></div></header><ol className="order-timeline">{timelineLabels.map((label, index) => { const complete = index <= currentStep; const reached = index === currentStep; return <li className={`${complete ? "complete" : ""}${reached ? " current" : ""}`} key={label}><span className="order-timeline-marker">{complete ? <OrderDetailIcon name="check"/> : <i/>}</span><div><b>{label}</b><small>{index === currentStep ? order.lastUpdate ?? "Waiting for update" : index < currentStep ? `${order.date} · ${["10:12 AM", "10:28 AM", "11:05 AM", "11:22 AM", "12:10 PM"][index]}` : "Waiting"}</small></div></li>; })}</ol></section>
      </aside>
    </div>
  </div>;
}
