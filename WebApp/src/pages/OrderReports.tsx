import React, { useEffect, useState } from 'react';
import { getOrderOperationsReportApi } from '../api/api.js';
import type { OrderOperationsReportResponse } from '../api/api.js';
import '../styles/order-reports.css';

function localDateInputValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function csvCell(value: unknown) {
  const text = value === null || value === undefined ? '' : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

function formatDateTime(value: string) {
  return value ? new Date(value).toLocaleString() : '—';
}

export function OrderReports() {
  const [from, setFrom] = useState(localDateInputValue());
  const [to, setTo] = useState(localDateInputValue());
  const [report, setReport] = useState<OrderOperationsReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadReport(start = from, end = to) {
    setLoading(true);
    setError('');
    try {
      const data = await getOrderOperationsReportApi({ from: start, to: end });
      setReport(data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load order report.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadReport(); }, []);

  function exportCsv() {
    if (!report) return;
    const columns = [
      'External Order ID', 'Import Date', 'Import File', 'Import Status', 'Order Status', 'Unit ID',
      'Recipient', 'Recipient Phone', 'Assigned Driver', 'Driver Code', 'Driver Phone', 'Assignment Status',
      'Delivery Status', 'Pickup Photo Uploaded', 'Destination Photo Uploaded', 'Scheduled Window', 'Pickup Location', 'Drop Location',
    ];
    const lines = [columns.map(csvCell).join(','), ...report.orders.map((order) => [
      order.external_order_id, formatDateTime(order.import_date), order.source_file_name, order.import_status,
      order.order_status, order.unit_id, order.recipient_name, order.recipient_phone, order.assigned_driver_name,
      order.assigned_driver_code, order.assigned_driver_phone, order.assignment_status, order.dispatch_status,
      order.pickup_proof_uploaded ? 'Yes' : 'No', order.destination_photo_uploaded ? 'Yes' : 'No',
      order.scheduled_window, order.pickup_location, order.drop_location,
    ].map(csvCell).join(','))];
    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `dmart-orders-${from}-to-${to}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const summary = report?.summary;
  return <main className="order-reports-page">
    <header className="order-reports-heading">
      <div><span>OPERATIONS REPORTS</span><h1>D-Mart order report</h1><p>Review imported orders, driver assignments and dispatch progress for the selected period.</p></div>
      <button type="button" onClick={exportCsv} disabled={!report || loading || report.orders.length === 0}>Export CSV</button>
    </header>

    <section className="order-report-filter-card">
      <label>From<input type="date" value={from} max={to} onChange={(event) => setFrom(event.target.value)} /></label>
      <label>To<input type="date" value={to} min={from} onChange={(event) => setTo(event.target.value)} /></label>
      <button type="button" onClick={() => void loadReport()} disabled={loading || !from || !to}>{loading ? 'Loading…' : 'Apply filter'}</button>
      <small>Date filter uses when the D-Mart file was imported (India time).</small>
    </section>

    {error && <p className="order-report-error" role="alert">{error}</p>}
    <section className="order-report-summary-grid" aria-label="Order totals">
      {[
        ['Total orders', summary?.total_orders ?? '—', `${summary?.total_imports ?? '—'} D-Mart imports`],
        ['Assigned orders', summary?.assigned_orders ?? '—', `${summary?.assigned_driver_count ?? '—'} drivers with orders`],
        ['Pending assignment', summary?.pending_assignment_orders ?? '—', 'Orders without an assigned driver'],
        ['Pending pickup', summary?.pending_pickup_orders ?? '—', 'Assigned, no pickup photo'],
        ['In transit', summary?.in_transit_orders ?? '—', 'Pickup photo, no destination photo'],
        ['Delivered', summary?.delivered_orders ?? '—', 'Destination photo uploaded'],
      ].map(([label, value, hint]) => <article key={label}><small>{label}</small><strong>{value}</strong><span>{hint}</span></article>)}
    </section>

    <section className="order-report-panel">
      <header><div><h2>Orders assigned by driver</h2><p>Order count by pickup and delivery status</p></div></header>
      <div className="order-report-table-wrap"><table><thead><tr><th>Driver</th><th>Driver code</th><th>Phone</th><th>Assigned orders</th><th>Pending pickup</th><th>In transit</th><th>Delivered</th></tr></thead><tbody>
        {(report?.drivers ?? []).map((driver) => <tr key={driver.driver_id}><td>{driver.driver_name}</td><td>{driver.driver_code || '—'}</td><td>{driver.driver_phone || '—'}</td><td>{driver.assigned_orders}</td><td>{driver.pending_pickup}</td><td>{driver.in_transit}</td><td>{driver.delivered}</td></tr>)}
        {!loading && !report?.drivers.length && <tr><td colSpan={6} className="order-report-empty">No assigned drivers in this date range.</td></tr>}
      </tbody></table></div>
    </section>

    <section className="order-report-panel">
      <header><div><h2>Order details</h2><p>{report?.orders.length ?? 0} orders in the selected date range</p></div></header>
      <div className="order-report-table-wrap"><table><thead><tr><th>Order ID</th><th>Import date</th><th>Recipient</th><th>Unit</th><th>Assigned driver</th><th>Assignment</th><th>Delivery status</th><th>Pickup photo</th><th>Destination photo</th><th>Order state</th><th>Drop location</th></tr></thead><tbody>
        {(report?.orders ?? []).map((order) => <tr key={order.id}><td><strong>{order.external_order_id || '—'}</strong><small>{order.source_file_name}</small></td><td>{formatDateTime(order.import_date)}</td><td>{order.recipient_name || '—'}<small>{order.recipient_phone || ''}</small></td><td>{order.unit_id || '—'}</td><td>{order.assigned_driver_name || '—'}<small>{order.assigned_driver_code || ''}</small></td><td><span className={`order-report-pill${order.assigned_driver_id ? ' is-ok' : ' is-pending'}`}>{order.assignment_status}</span></td><td><span className={`order-report-pill${order.dispatch_status === 'Delivered' ? ' is-ok' : order.dispatch_status === 'Pending assignment' || order.dispatch_status === 'Pending pickup' ? ' is-pending' : ''}`}>{order.dispatch_status}</span></td><td>{order.pickup_proof_uploaded ? 'Yes' : 'No'}</td><td>{order.destination_photo_uploaded ? 'Yes' : 'No'}</td><td>{order.import_status === 'DRAFT' ? 'Pending approval' : order.order_status}</td><td className="order-report-location">{order.drop_location || '—'}</td></tr>)}
        {!loading && !report?.orders.length && <tr><td colSpan={11} className="order-report-empty">No D-Mart orders found for this date range.</td></tr>}
        {loading && <tr><td colSpan={11} className="order-report-empty">Loading report…</td></tr>}
      </tbody></table></div>
    </section>
  </main>;
}
