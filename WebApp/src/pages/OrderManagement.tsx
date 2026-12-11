import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

type OrderStatus = "Pending" | "Assigned" | "In transit" | "Delivered";
export type Order = {
  id: string;
  customer: string;
  item: string;
  pickup: string;
  destination: string;
  driver?: string;
  driverPhone?: string;
  vehicleName?: string;
  vehicleNumber?: string;
  vehicleType?: string;
  eta?: string;
  progress?: number;
  lastUpdate?: string;
  date: string;
  status: OrderStatus;
};

export const initialOrders: Order[] = [
  {
    id: "TH-2048",
    customer: "Naveen Kumar",
    item: "Grocery · 4 bags",
    pickup: "D-Mart, Kukatpally",
    destination: "Miyapur, Hyderabad",
    date: "11 Dec 2026",
    status: "Pending",
  },
  {
    id: "TH-2047",
    customer: "Sravani Reddy",
    item: "Home essentials · 2 boxes",
    pickup: "D-Mart, Gachibowli",
    destination: "Kondapur, Hyderabad",
    date: "11 Dec 2026",
    status: "Assigned",
    driver: "Suresh Reddy",
    driverPhone: "+91 98765 43212",
    vehicleName: "Tata Ace Gold",
    vehicleNumber: "TS 09 AB 4821",
    vehicleType: "Light commercial vehicle",
    eta: "Today, 6:30 PM",
    progress: 35,
    lastUpdate: "Driver assigned · 3:24 PM",
  },
  {
    id: "TH-2046",
    customer: "Imran Ali",
    item: "Grocery · 3 bags",
    pickup: "D-Mart, Madhapur",
    destination: "HITEC City, Hyderabad",
    date: "10 Dec 2026",
    status: "In transit",
    driver: "Ravi Kumar",
    driverPhone: "+91 98765 43310",
    vehicleName: "Tata Ace HT",
    vehicleNumber: "TS 09 CD 7316",
    vehicleType: "Light commercial vehicle",
    eta: "Today, 5:45 PM",
    progress: 68,
    lastUpdate: "Near Madhapur Main Road · 3:52 PM",
  },
  {
    id: "TH-2045",
    customer: "Lakshmi Devi",
    item: "Household items · 1 box",
    pickup: "D-Mart, KPHB",
    destination: "Pragathi Nagar, Hyderabad",
    date: "10 Dec 2026",
    status: "Delivered",
    driver: "Arun Kumar",
    driverPhone: "+91 98765 43008",
    vehicleName: "Mahindra Jeeto",
    vehicleNumber: "TS 09 EF 9042",
    vehicleType: "Mini truck",
    eta: "Delivered · 2:40 PM",
    progress: 100,
    lastUpdate: "Delivery completed · 2:40 PM",
  },
];

function OrderIcon({
  name,
}: {
  name: "box" | "clock" | "check" | "truck" | "search" | "plus" | "arrow";
}) {
  const paths: Record<typeof name, React.ReactNode> = {
    box: (
      <>
        <path d="m12 3 9 5-9 5-9-5 9-5Z" />
        <path d="M3 8v8l9 5 9-5V8M12 13v8" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    check: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 2.5 2.5L16 9" />
      </>
    ),
    truck: (
      <>
        <path d="M3 6h11v12H3zM14 10h4l3 3v5h-7" />
        <circle cx="7.5" cy="18" r="1.5" />
        <circle cx="17.5" cy="18" r="1.5" />
      </>
    ),
    search: (
      <>
        <circle cx="10.8" cy="10.8" r="6.8" />
        <path d="m16 16 5 5" />
      </>
    ),
    plus: (
      <>
        <path d="M12 5v14M5 12h14" />
      </>
    ),
    arrow: (
      <>
        <path d="M5 12h14M13 6l6 6-6 6" />
      </>
    ),
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

export function OrderManagement() {
  const navigate = useNavigate();
  const [orders] = useState<Order[]>(() => {
    try {
      const saved = sessionStorage.getItem("unit-manager-orders");
      return saved
        ? [...(JSON.parse(saved) as Order[]), ...initialOrders]
        : initialOrders;
    } catch {
      return initialOrders;
    }
  });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All orders");
  const filtered = useMemo(
    () =>
      orders.filter(
        (order) =>
          (statusFilter === "All orders" || order.status === statusFilter) &&
          `${order.id} ${order.customer} ${order.destination}`
            .toLowerCase()
            .includes(search.toLowerCase()),
      ),
    [orders, search, statusFilter],
  );
  const counts = {
    total: orders.length,
    pending: orders.filter((o) => o.status === "Pending").length,
    active: orders.filter((o) => ["Assigned", "In transit"].includes(o.status))
      .length,
    delivered: orders.filter((o) => o.status === "Delivered").length,
  };

  return (
    <div className="unit-dashboard orders-page">
      <div className="orders-stats">
        <article>
          <span className="orders-stat-icon teal">
            <OrderIcon name="box" />
          </span>
          <div>
            <small>Total orders</small>
            <strong>{counts.total.toString().padStart(2, "0")}</strong>
            <span>Orders in your unit</span>
          </div>
        </article>
        <article>
          <span className="orders-stat-icon amber">
            <OrderIcon name="clock" />
          </span>
          <div>
            <small>Awaiting assignment</small>
            <strong>{counts.pending.toString().padStart(2, "0")}</strong>
            <span>Need a driver</span>
          </div>
        </article>
        <article>
          <span className="orders-stat-icon blue">
            <OrderIcon name="truck" />
          </span>
          <div>
            <small>Active deliveries</small>
            <strong>{counts.active.toString().padStart(2, "0")}</strong>
            <span>Assigned or in transit</span>
          </div>
        </article>
        <article>
          <span className="orders-stat-icon green">
            <OrderIcon name="check" />
          </span>
          <div>
            <small>Delivered today</small>
            <strong>{counts.delivered.toString().padStart(2, "0")}</strong>
            <span>Completed orders</span>
          </div>
        </article>
      </div>
      <section className="orders-table-card">
        <header className="orders-table-heading">
          <div>
            <h2>Recent orders</h2>
            <p>Review order details and delivery progress.</p>
          </div>
          <div className="orders-controls">
            <label className="orders-search">
              <OrderIcon name="search" />
              <input
                aria-label="Search orders"
                placeholder="Search orders"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <select
              aria-label="Filter by order status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option>All orders</option>
              <option>Pending</option>
              <option>Assigned</option>
              <option>In transit</option>
              <option>Delivered</option>
            </select>
            <Link className="orders-primary-button orders-table-assign" to="/orders/assign">
              <OrderIcon name="plus" />
              Assign order
            </Link>
          </div>
        </header>
        <div className="orders-table-scroll">
          <table className="orders-table">
            <thead>
              <tr>
                <th>ORDER</th>
                <th>CUSTOMER</th>
                <th>ORDER DETAILS</th>
                <th>DELIVERY ROUTE</th>
                <th>DRIVER</th>
                <th>DATE</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((order) => (
                <tr key={order.id} className="orders-clickable-row" tabIndex={0} onClick={() => navigate(`/orders/${encodeURIComponent(order.id)}`)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); navigate(`/orders/${encodeURIComponent(order.id)}`); } }}>
                  <td>
                    <b>{order.id}</b>
                  </td>
                  <td>{order.customer}</td>
                  <td>{order.item}</td>
                  <td>
                    <span>{order.pickup}</span>
                    <small className="orders-destination">
                      To {order.destination}
                    </small>
                  </td>
                  <td>{order.driver ?? "Not assigned"}</td>
                  <td>{order.date}</td>
                  <td>
                    <span
                      className={`orders-status ${order.status.toLowerCase().replace(" ", "-")}`}
                    >
                      {order.status}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td className="orders-empty" colSpan={7}>
                    No orders match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <footer className="orders-table-footer">
          Showing {filtered.length} of {orders.length} orders{" "}
          <span>Order updates are saved locally in this session</span>
        </footer>
      </section>
    </div>
  );
}

export function addLocalOrder(order: Order) {
  try {
    const saved = JSON.parse(
      sessionStorage.getItem("unit-manager-orders") ?? "[]",
    ) as Order[];
    sessionStorage.setItem(
      "unit-manager-orders",
      JSON.stringify([order, ...saved]),
    );
  } catch {
    /* Session storage may be unavailable; the form still confirms locally. */
  }
}
