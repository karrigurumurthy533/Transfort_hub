import { Activity, Bell, Bus, Check, Clock3, CreditCard, FileBarChart2, Gift, ChevronLeft, ChevronRight, PackagePlus, Search, Truck, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { UserPlus } from "lucide-react";

import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import type { RootState } from "../store/store";
import toast from "react-hot-toast";

type Metric = { label: string; value: string; icon: LucideIcon };
type SectionData = { description: string; metrics: Metric[]; columns: string[]; rows: string[][] };

const sectionData: Record<string, SectionData> = {
  Orders: {
    metrics: [{ label: "Total Orders", value: "1,248", icon: Truck }, { label: "Active Orders", value: "86", icon: Activity }, { label: "Completed", value: "942", icon: Check }, { label: "Pending", value: "48", icon: Clock3 }],

    description: "Review and manage shipment orders across your network.",
    columns: ["Order ID", "Customer", "Driver", "Route", "Status"],
    rows: [["ORD-1248", "Aarav Stores", "Ramesh Kumar", "Chennai to Salem", "Delivered"], ["ORD-1247", "Metro Supplies", "Suresh Babu", "Coimbatore to Erode", "On Route"], ["ORD-1246", "Green Mart", "Mahesh Naidu", "Madurai to Trichy", "Pending"], ["ORD-1245", "City Traders", "Raj Kumar", "Chennai to Vellore", "Delivered"], ["ORD-1244", "Fresh Basket", "Venkatesh", "Salem to Chennai", "Processing"]],
  },
  Drivers: {
    metrics: [{ label: "Total Drivers", value: "0", icon: Users }, { label: "Active", value: "0", icon: Truck }, { label: "Inactive", value: "0", icon: Check }, { label: "On Leave Today", value: "0", icon: Clock3 }],

    description: "Monitor driver availability, assignments, and delivery activity.",
    columns: ["Driver ID", "Driver", "Phone", "Vehicle", "Deliveries", "Status"],
    rows: [["DRV-1001", "Ramesh Kumar", "98765 43210", "TN 38 AB 1248", "142", "On Duty"], ["DRV-1002", "Suresh Babu", "98765 43211", "TN 66 CD 2841", "128", "On Duty"], ["DRV-1003", "Mahesh Naidu", "98765 43212", "TN 59 EF 1920", "121", "Available"], ["DRV-1004", "Raj Kumar", "98765 43213", "TN 22 GH 3360", "118", "On Duty"], ["DRV-1005", "Venkatesh", "98765 43214", "TN 45 JK 4591", "110", "On Leave"]],
  },
  Attendance: {
    description: "Track daily attendance and working hours across your network.",
    metrics: [{ label: "Present Today", value: "0", icon: Check }, { label: "Absent", value: "0", icon: Users }, { label: "On Leave", value: "0", icon: Clock3 }, { label: "Late Check-ins", value: "0", icon: Activity }],
    columns: ["Driver ID", "Driver", "Check In", "Check Out", "Hours", "Status"],
    rows: [["DRV-1001", "Ramesh Kumar", "08:42 AM", "05:18 PM", "8h 36m", "Present"], ["DRV-1002", "Suresh Babu", "09:12 AM", "05:30 PM", "8h 18m", "Late"], ["DRV-1003", "Mahesh Naidu", "08:55 AM", "05:10 PM", "8h 15m", "Present"], ["DRV-1004", "Raj Kumar", "N/A", "N/A", "N/A", "Absent"], ["DRV-1005", "Venkatesh", "N/A", "N/A", "N/A", "On Leave"]],
  },  Leaves: {
    description: "Review leave requests and approvals across your network.",
    metrics: [{ label: "Leave Requests", value: "38", icon: Users }, { label: "Approved", value: "24", icon: Check }, { label: "Pending Review", value: "8", icon: Clock3 }, { label: "Declined", value: "6", icon: Activity }],
    columns: ["Driver Name", "Period", "Leave Type", "Reason", "Status", "Actions"],
    rows: [["Ramesh Kumar", "21 Dec 2026", "Annual", "Family function", "Pending", "Actions"], ["Suresh Babu", "22 Dec 2026", "Medical", "Doctor appointment", "Pending", "Actions"], ["Mahesh Naidu", "23 Dec 2026", "Personal", "Personal work", "Pending", "Actions"], ["Raj Kumar", "24 Dec 2026", "Annual", "Family visit", "Pending", "Actions"], ["Venkatesh", "26 Dec 2026", "Medical", "Not feeling well", "Pending", "Actions"]],
  },
  Payments: {
    description: "Track payment processing and settlement status.",
    metrics: [{ label: "Total Payments", value: "0", icon: CreditCard }, { label: "Paid", value: "0", icon: Check }, { label: "Processing", value: "0", icon: Clock3 }, { label: "Needs Review", value: "0", icon: Activity }],
    columns: ["Payment ID", "Recipient", "Payment Date", "Method", "Amount", "Status"],
    rows: [["PAY-2048", "Ramesh Kumar", "20 Dec 2026", "Bank Transfer", "INR 25,000", "Paid"], ["PAY-2047", "Suresh Babu", "20 Dec 2026", "UPI", "INR 22,000", "Paid"], ["PAY-2046", "Mahesh Naidu", "19 Dec 2026", "Bank Transfer", "INR 20,000", "Processing"], ["PAY-2045", "Raj Kumar", "19 Dec 2026", "UPI", "INR 18,000", "Pending"], ["PAY-2044", "Venkatesh", "18 Dec 2026", "Bank Transfer", "INR 16,000", "Paid"]],
  },  "Project Managers": {
    description: "Manage project managers and their operational teams.",
    metrics: [{ label: "Total Managers", value: "0", icon: Users }, { label: "Active", value: "0", icon: Check }, { label: "Inactive", value: "0", icon: Clock3 }, { label: "Recently Added", value: "0", icon: Activity }],
    columns: ["Manager", "User Code", "Email", "Joined", "Status"],
    rows: [],
  },  "Unit Managers": {
    metrics: [{ label: "Total Managers", value: "0", icon: Users }, { label: "Active", value: "0", icon: Check }, { label: "Inactive", value: "0", icon: Clock3 }, { label: "Recently Added", value: "0", icon: Activity }],

    description: "View unit managers and the teams they coordinate.",
    columns: ["Manager", "User Code", "Email", "Joined", "Status"],
    rows: [],
  },
  Vehicles: {
    metrics: [{ label: "Total Vehicles", value: "0", icon: Bus }, { label: "Assigned", value: "0", icon: Truck }, { label: "Available", value: "0", icon: Check }, { label: "Maintenance", value: "0", icon: Clock3 }],

    description: "Track fleet status, vehicle assignments, and maintenance schedules.",
    columns: ["Vehicle ID", "Type", "Assigned Driver", "Model", "Status"],
    rows: [["TN 38 AB 1248", "Heavy Truck", "Ramesh Kumar", "12 Dec 2026", "On Route"], ["TN 66 CD 2841", "Cargo Van", "Suresh Babu", "10 Dec 2026", "Available"], ["TN 59 EF 1920", "Medium Truck", "Mahesh Naidu", "08 Dec 2026", "On Route"], ["TN 22 GH 3360", "Mini Truck", "Raj Kumar", "02 Dec 2026", "Service Due"], ["TN 45 JK 4591", "Heavy Truck", "Venkatesh", "28 Nov 2026", "Maintenance"]],
  },
  Salary: {
    metrics: [{ label: "Total This Month", value: "4,82,500", icon: CreditCard }, { label: "Drivers Paid", value: "120", icon: Check }, { label: "Processing", value: "8", icon: Clock3 }, { label: "Statements", value: "128", icon: FileBarChart2 }],

    description: "Review monthly salary processing and payment status.",
    columns: ["Driver", "Pay Period", "Amount", "Method", "Status"],
    rows: [["Ramesh Kumar", "Dec 2026", "25,000", "Bank Transfer", "Paid"], ["Suresh Babu", "Dec 2026", "22,000", "Bank Transfer", "Paid"], ["Mahesh Naidu", "Dec 2026", "20,000", "UPI", "Processing"], ["Raj Kumar", "Dec 2026", "18,000", "Bank Transfer", "Paid"], ["Venkatesh", "Dec 2026", "16,000", "UPI", "Pending"]],
  },
  "Driver Incentives": {
    metrics: [{ label: "Eligible Drivers", value: "120", icon: Users }, { label: "Total Incentives", value: "3,40,000", icon: Gift }, { label: "Processed", value: "96", icon: Check }, { label: "Awaiting Review", value: "24", icon: Clock3 }],

    description: "Track delivery incentives earned by drivers this month.",
    columns: ["Driver", "Deliveries", "On-Time Rate", "Incentive", "Status"],
    rows: [["Ramesh Kumar", "142", "98.2%", "25,000", "Processed"], ["Suresh Babu", "128", "96.8%", "22,000", "Processed"], ["Mahesh Naidu", "121", "95.4%", "20,000", "Review"], ["Raj Kumar", "118", "93.9%", "18,000", "Processed"], ["Venkatesh", "110", "91.5%", "16,000", "Pending"]],
  },
  Reports: {
    metrics: [{ label: "Available Reports", value: "48", icon: FileBarChart2 }, { label: "Generated This Month", value: "16", icon: Check }, { label: "Scheduled", value: "8", icon: Clock3 }, { label: "Report Types", value: "6", icon: Activity }],

    description: "Browse operational, driver, and financial reports.",
    columns: ["Report", "Category", "Period", "Generated", "Status"],
    rows: [["Monthly Orders", "Operations", "Dec 2026", "19 Dec 2026", "Ready"], ["Driver Performance", "Drivers", "Dec 2026", "18 Dec 2026", "Ready"], ["Unit Summary", "Units", "Nov 2026", "16 Dec 2026", "Ready"], ["Salary Register", "Finance", "Dec 2026", "15 Dec 2026", "Processing"], ["Vehicle Utilization", "Fleet", "Dec 2026", "14 Dec 2026", "Ready"]],
  },
  Notifications: {
    metrics: [{ label: "All Notifications", value: "28", icon: Bell }, { label: "Unread", value: "3", icon: Clock3 }, { label: "Orders", value: "14", icon: Truck }, { label: "Team Updates", value: "11", icon: Users }],

    description: "See recent updates and important operational alerts.",
    columns: ["Notification", "Category", "Received", "Priority", "Status"],
    rows: [["Order ORD-1248 delivered", "Orders", "2 min ago", "Normal", "Unread"], ["New driver registered", "Drivers", "12 min ago", "Normal", "Unread"], ["Salary batch processed", "Salary", "1 hour ago", "Low", "Read"], ["Vehicle service due", "Vehicles", "3 hours ago", "High", "Unread"], ["Weekly report generated", "Reports", "Yesterday", "Low", "Read"]],
  },
  Complaints: {
    description: "Review customer complaints and track their resolution.",
    metrics: [{ label: "Total Complaints", value: "18", icon: Activity }, { label: "Open", value: "6", icon: Bell }, { label: "In Review", value: "4", icon: Clock3 }, { label: "Resolved", value: "8", icon: Check }],
    columns: ["Complaint ID", "Customer", "Category", "Date", "Status"],
    rows: [["CMP-1048", "Aarav Stores", "Late delivery", "20 Dec 2026", "Pending"], ["CMP-1047", "Metro Supplies", "Damaged package", "19 Dec 2026", "Review"], ["CMP-1046", "Green Mart", "Order update", "19 Dec 2026", "Resolved"], ["CMP-1045", "City Traders", "Driver conduct", "18 Dec 2026", "Review"], ["CMP-1044", "Fresh Basket", "Missing item", "17 Dec 2026", "Resolved"]],
  },
  Support: {
    description: "View support requests and keep track of team responses.",
    metrics: [{ label: "Open Tickets", value: "12", icon: Bell }, { label: "In Progress", value: "5", icon: Clock3 }, { label: "Resolved", value: "48", icon: Check }, { label: "Response Time", value: "15 min", icon: Activity }],
    columns: ["Ticket ID", "Requester", "Topic", "Last Updated", "Status"],
    rows: [["SUP-2081", "Ramesh Kumar", "Login assistance", "20 Dec 2026", "Pending"], ["SUP-2080", "Priya Sharma", "Payment query", "20 Dec 2026", "Processing"], ["SUP-2079", "Suresh Babu", "Schedule update", "19 Dec 2026", "Resolved"], ["SUP-2078", "Anitha Kumar", "Vehicle issue", "19 Dec 2026", "Review"], ["SUP-2077", "Deepak Kumar", "Account access", "18 Dec 2026", "Resolved"]],
  },  Settings: {
    metrics: [{ label: "Profile Status", value: "Active", icon: Check }, { label: "Team Members", value: "24", icon: Users }, { label: "Alert Rules", value: "8", icon: Bell }, { label: "Preferences", value: "12", icon: Activity }],

    description: "Review workspace preferences and account configuration.",
    columns: ["Setting", "Description", "Last Updated", "Updated By", "Status"],
    rows: [["Company Profile", "Business details and contact info", "18 Dec 2026", "Admin", "Active"], ["Notifications", "Email and in-app alerts", "16 Dec 2026", "Admin", "Active"], ["Order Defaults", "Default delivery preferences", "14 Dec 2026", "Admin", "Active"], ["User Access", "Roles and permissions", "10 Dec 2026", "Admin", "Review"], ["Payment Methods", "Settlement configuration", "08 Dec 2026", "Admin", "Active"]],
  },
};

const metricColors = ["bg-[#1d4ed8]", "bg-[#13a45b]", "bg-[#ff971a]", "bg-[#be185d]"];

export function SectionPage({ title, search = "", onSearch, onAssignOrder, onAssignVehicle, onOrderClick, onDriverClick, onAddUser, canAddUser = false, managerListVersion = 0 }: { title: string; search?: string; onSearch: (value: string) => void; onAssignOrder?: () => void; onAssignVehicle?: () => void; onOrderClick?: (id: string) => void; onDriverClick?: (id: string) => void; onAddUser?: () => void; canAddUser?: boolean; managerListVersion?: number }) {
  const { accessToken } = useSelector((state: RootState) => state.auth);
  const [liveRows, setLiveRows] = useState<string[][] | null>(null);
  const [recordIds, setRecordIds] = useState<Record<string, string>>({});
  const [liveError, setLiveError] = useState("");
  const [liveLoading, setLiveLoading] = useState(false);
  const [ordersSummary, setOrdersSummary] = useState<{ total: number; active: number; completed: number; pending: number } | null>(null);
  const [driversSummary, setDriversSummary] = useState<{ total: number; active: number; inactive: number; on_leave: number } | null>(null);
  const [attendanceSummary, setAttendanceSummary] = useState<{ present: number; absent: number; on_leave: number; late_check_ins: number } | null>(null);
  const [vehiclesSummary, setVehiclesSummary] = useState<{ total: number; assigned: number; available: number; maintenance: number } | null>(null);
  const [paymentsSummary, setPaymentsSummary] = useState<{ total: number; paid: number; processing: number; needs_review: number } | null>(null);
  const [managerSummary, setManagerSummary] = useState<{ total: number; active: number; inactive: number; recent: number } | null>(null);
  useEffect(() => {
    const isManagerPage = title === "Project Managers" || title === "Unit Managers";
    if ((title !== "Orders" && title !== "Drivers" && title !== "Leaves" && title !== "Attendance" && title !== "Vehicles" && title !== "Payments" && !isManagerPage) || !accessToken) { setLiveRows(null); setRecordIds({}); setLiveError(""); setManagerSummary(null); return; }
    let active = true;
    setLiveLoading(true);
    setLiveError("");
    if (isManagerPage) setLiveRows([]);
    const apiBase = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1").replace(/\/$/, "");
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const endpoint = title === "Orders" ? "/orders/getAllOrders" : title === "Drivers" ? "/driver/getDriverProfile" : title === "Leaves" ? "/driver/listLeaves?limit=200&sortBy=start_date&sortOrder=desc" : title === "Attendance" ? `/attendance/list?from=${today}&to=${today}&limit=200` : title === "Vehicles" ? "/admin/listVehicles" : title === "Payments" ? "/payouts/payments?limit=200" : title === "Project Managers" ? "/admin/listProjectManagers?limit=200" : "/admin/listUnitManagers?limit=200";
    fetch(`${apiBase}${endpoint}`, { headers: { Authorization: `Bearer ${accessToken}` } }).then(async (response) => {
      if (!response.ok) throw new Error("Unable to load records");
      return response.json();
    }).then((body: any) => {
      if (!active) return;
      if (title === "Orders") {
        const records = Array.isArray(body.orders) ? body.orders : [];
        setOrdersSummary(body.summary ?? null);
        setLiveRows(records.map((item: any) => [String(item.external_order_id || item._id), String(item.recipient_name || "N/A"), String(item.driver_name || "Unassigned"), `${item.pickup_location || "N/A"} to ${item.drop_location || "N/A"}`, String(item.status || "Pending")]));
        setRecordIds(Object.fromEntries(records.map((item: any) => [String(item.external_order_id || item._id), String(item._id)])));
      } else if (title === "Drivers") {
        const records = Array.isArray(body.drivers) ? body.drivers : [];
        setDriversSummary(body.summary ?? null);
        setLiveRows(records.map((item: any) => [String(item.user_code || item.id), String(item.full_name || "N/A"), String(item.mobile_number || "N/A"), String(item.vehicle?.vehicle_number || "N/A"), String(item.deliveries_count ?? "0"), String(item.status || "Active")]));
        setRecordIds(Object.fromEntries(records.map((item: any) => [String(item.user_code || item.id), String(item.id)])));
      } else if (title === "Leaves") {
        const records = Array.isArray(body.leaves) ? body.leaves : [];
        setLiveRows(records.map((item: any) => [String(item.applicant_name || item.driver_name || "Unknown"), `${new Date(item.start_date).toLocaleDateString("en-IN")} to ${new Date(item.end_date).toLocaleDateString("en-IN")}`, String(item.leave_type || "Other"), String(item.reason || "N/A"), String(item.status || "pending").toLowerCase(), "Actions", String(item.id)]));
        setRecordIds({});
      } else if (title === "Attendance") {
        setAttendanceSummary(body.summary ?? null);
        const records = Array.isArray(body.attendance) ? body.attendance : [];
        setLiveRows(records.map((item: any) => {
          const checkedIn = item.check_in_at ? new Date(item.check_in_at) : null;
          const checkedOut = item.check_out_at ? new Date(item.check_out_at) : null;
          const duration = Number(item.duration_seconds);
          const hours = Number.isFinite(duration) ? `${Math.floor(duration / 3600)}h ${Math.floor((duration % 3600) / 60)}m` : "N/A";
          const [checkInHour = "0", checkInMinute = "0"] = checkedIn ? new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(checkedIn).split(":") : [];
          const late = checkedIn && (Number(checkInHour) > 9 || (Number(checkInHour) === 9 && Number(checkInMinute) > 0));
          return [String(item.driver?.user_code || item.driver?.id || "N/A"), String(item.driver?.full_name || "Unknown"), checkedIn?.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) || "N/A", checkedOut?.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) || "N/A", hours, late ? "Late" : checkedOut ? "Present" : "Checked In"];
        }));
      } else if (title === "Vehicles") {
        const records = Array.isArray(body.vehicles) ? body.vehicles : [];
        setVehiclesSummary(body.summary ?? null);
        setLiveRows(records.map((item: any) => [String(item.vehicle_number || "N/A"), String(item.vehicle_type || "N/A"), String(item.driver?.full_name || "Unassigned"), String(item.vehicle_model || "N/A"), String(item.status || "ACTIVE").replaceAll("_", " ")]));
        setRecordIds({});
      } else if (title === "Payments") {
        const records = Array.isArray(body.payments) ? body.payments : [];
        setPaymentsSummary(body.summary ?? null);
        setLiveRows(records.map((item: any) => [String(item.provider_payment_id || item.reference_id || item.id), String(item.recipient_name || "Unknown"), item.date ? new Date(item.date).toLocaleDateString("en-IN") : "—", String(item.method || "—"), new Intl.NumberFormat("en-IN", { style: "currency", currency: item.currency || "INR" }).format(Number(item.amount || 0)), String(item.status || "—")]));
        setRecordIds({});
      } else {
        const records = title === "Project Managers" ? body.project_managers : body.unit_managers;
        const managers = Array.isArray(records) ? records : [];
        setManagerSummary({ total: managers.length, active: managers.filter((item: any) => item.status === "active").length, inactive: managers.filter((item: any) => item.status !== "active").length, recent: managers.filter((item: any) => { const joinedAt = item.joined_at ? new Date(item.joined_at).getTime() : 0; return joinedAt > Date.now() - 30 * 24 * 60 * 60 * 1000; }).length });
        setLiveRows(managers.map((item: any) => [String(item.full_name || "—"), String(item.user_code || "—"), String(item.email || "—"), item.joined_at ? new Date(item.joined_at).toLocaleDateString("en-IN") : "—", String(item.status || "inactive")]));
        setRecordIds(Object.fromEntries(managers.map((item: any) => [String(item.full_name || "—"), String(item.id)])));
      }
    }).catch((reason) => { if (active) { setLiveRows([]); setRecordIds({}); setLiveError(reason instanceof Error ? reason.message : `${title} could not load from the API.`); } }).finally(() => { if (active) setLiveLoading(false); });
    return () => { active = false; };
  }, [title, accessToken, managerListVersion]);
  const data = sectionData[title] ?? sectionData.Orders;
  const rows = liveRows ?? data.rows;
  const filteredRows = rows.filter((row) => !search || row.join(" ").toLowerCase().includes(search.toLowerCase()));
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = ["Orders", "Payments", "Drivers", "Attendance", "Leaves", "Vehicles", "Project Managers", "Unit Managers", "Driver Incentives", "Complaints", "Support"].includes(title) ? 10 : 3;
  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const activePage = Math.min(currentPage, pageCount);
  const pageRows = filteredRows.slice((activePage - 1) * pageSize, activePage * pageSize);
  const updateSearch = (value: string) => { setCurrentPage(1); onSearch(value); };
  const displayMetrics = title === "Leaves" && liveRows
    ? data.metrics.map((metric, index) => ({ ...metric, value: String(index === 0 ? liveRows.length : index === 1 ? liveRows.filter((row) => row[4] === "approved").length : index === 2 ? liveRows.filter((row) => row[4] === "pending").length : liveRows.filter((row) => row[4] === "rejected").length) }))
    : title === "Orders" && ordersSummary
      ? data.metrics.map((metric, index) => ({ ...metric, value: String([ordersSummary.total, ordersSummary.active, ordersSummary.completed, ordersSummary.pending][index] ?? 0) }))
      : title === "Drivers" && driversSummary
        ? data.metrics.map((metric, index) => ({ ...metric, value: String([driversSummary.total, driversSummary.active, driversSummary.inactive, driversSummary.on_leave][index] ?? 0) }))
      : title === "Attendance" && attendanceSummary
        ? data.metrics.map((metric, index) => ({ ...metric, value: String([attendanceSummary.present, attendanceSummary.absent, attendanceSummary.on_leave, attendanceSummary.late_check_ins][index] ?? 0) }))
      : title === "Vehicles" && vehiclesSummary
        ? data.metrics.map((metric, index) => ({ ...metric, value: String([vehiclesSummary.total, vehiclesSummary.assigned, vehiclesSummary.available, vehiclesSummary.maintenance][index] ?? 0) }))
      : title === "Payments" && paymentsSummary
        ? data.metrics.map((metric, index) => ({ ...metric, value: String([paymentsSummary.total, paymentsSummary.paid, paymentsSummary.processing, paymentsSummary.needs_review][index] ?? 0) }))
      : (title === "Project Managers" || title === "Unit Managers") && managerSummary
        ? data.metrics.map((metric, index) => ({ ...metric, value: String([managerSummary.total, managerSummary.active, managerSummary.inactive, managerSummary.recent][index] ?? 0) }))
      : data.metrics;

  async function reviewLeave(leaveId: string, status: "approved" | "rejected") {
    const apiBase = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1").replace(/\/$/, "");
    try {
      const response = await fetch(`${apiBase}/driver/reviewLeave/${encodeURIComponent(leaveId)}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "Could not review leave request");
      setLiveRows((previous) => previous?.map((row) => row[6] === leaveId ? [...row.slice(0, 4), status, row[5], row[6]] : row) ?? previous);
      toast.success(`Leave ${status}`);
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Could not review leave request");
    }
  }

  return (
    <div className="space-y-4">
      <section className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4" aria-label={`${title} summary`}>
        {displayMetrics.map(({ label, value, icon: MetricIcon }, index) => <article key={label} className={`flex min-h-[76px] items-center justify-between rounded-xl px-3 py-2.5 text-white shadow-[0_6px_18px_#132b4812] ${metricColors[index % metricColors.length]}`}><div><p className="text-xs font-extrabold text-white">{label}</p><strong className="mt-1.5 block text-xl font-extrabold leading-none">{value}</strong></div><MetricIcon size={21} className="text-white"/></article>)}
      </section>
      <section className="dash-panel overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf1fa] px-4 py-3 sm:px-5"><div><h3 className="text-[13px] font-extrabold text-[#102957]">{title} Overview</h3><p className="mt-1 text-[11px] text-[#7d8ba6]">{filteredRows.length} records</p></div><div className="flex items-center gap-2"><label className="flex h-9 items-center gap-2 rounded-lg border border-[#dfe6f1] bg-white px-3 text-[#536987]"><Search size={14}/><input className="w-36 bg-transparent text-[11px] outline-none placeholder:text-[#8a98af] sm:w-48" placeholder="Search table..." value={search} onChange={(event) => updateSearch(event.target.value)} aria-label={`Search ${title}`}/></label>{canAddUser && onAddUser && (title === "Project Managers" || title === "Unit Managers") && <button type="button" onClick={onAddUser} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-[11px] font-bold text-white hover:bg-blue-800"><UserPlus size={14}/>Add user</button>}{title === "Orders" && onAssignOrder && <button type="button" onClick={onAssignOrder} className="inline-flex items-center gap-1.5 rounded-lg bg-[#13a45b] px-3 py-2 text-[11px] font-bold text-white hover:bg-[#08783e]"><PackagePlus size={14}/>Assign Order</button>}{title === "Vehicles" && onAssignVehicle && <button type="button" onClick={onAssignVehicle} className="inline-flex items-center gap-1.5 rounded-lg bg-[#13a45b] px-3 py-2 text-[11px] font-bold text-white hover:bg-[#08783e]"><Truck size={14}/>Assign Vehicle</button>}<button type="button" onClick={() => window.print()} className="rounded-lg bg-[#102957] px-3 py-2 text-[11px] font-semibold text-white">Export</button></div></header>
        {liveError && <p role="alert" className="border-b border-rose-100 bg-rose-50 px-4 py-3 text-xs text-rose-700">{title} could not load: {liveError}</p>}
        <div className="overflow-x-auto"><table className={`w-full min-w-[680px] text-left ${title === "Orders" ? "text-[12px]" : "text-[11px]"}`}><thead className="bg-[#f5f7fc] text-[#35496e]"><tr>{data.columns.map((column) => <th key={column} className="px-4 py-3 font-bold">{column}</th>)}</tr></thead><tbody>{liveLoading ? <tr><td colSpan={data.columns.length} className="px-4 py-10 text-center text-[11px] text-[#71819d]">Loading {title.toLowerCase()}…</td></tr> : pageRows.map((row, rowIndex) => { const targetId = recordIds[row[0]]; const onRowClick = title === "Orders" && targetId ? () => onOrderClick?.(targetId) : title === "Drivers" && targetId ? () => onDriverClick?.(targetId) : undefined; const visibleCells = title === "Leaves" ? row.slice(0, data.columns.length) : row; return <tr key={`${row[0]}-${rowIndex}`} onClick={onRowClick} onKeyDown={(event) => { if (onRowClick && (event.key === "Enter" || event.key === " ")) onRowClick(); }} tabIndex={onRowClick ? 0 : undefined} className={`border-t border-[#edf1f7] hover:bg-[#fafbfe] ${onRowClick ? "cursor-pointer" : ""}`}>{visibleCells.map((cell, cellIndex) => <td key={`${cell}-${cellIndex}`} className={`px-4 py-3 ${cellIndex === 0 ? "font-bold text-[#172e53]" : "font-medium text-[#526481]"}`}>{title === "Leaves" && data.columns[cellIndex] === "Actions" ? <select aria-label={`Action for leave by ${row[0]}`} value={row[4] === "pending" ? "" : row[4]} disabled={row[4] !== "pending"} onChange={(event) => { if (event.target.value === "approved" || event.target.value === "rejected") void reviewLeave(row[6], event.target.value); }} className="rounded-md border border-[#dfe6f1] bg-white px-2 py-1.5 text-[10px] font-bold text-[#18365d] disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"><option value="" disabled>Action</option><option value="approved">Approve</option><option value="rejected">Reject</option></select> : title === "Leaves" && data.columns[cellIndex] === "Status" ? <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${cell === "approved" ? "bg-emerald-50 text-emerald-700" : cell === "rejected" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}`}>{cell}</span> : cellIndex === visibleCells.length - 1 ? <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${/active|paid|delivered|ready|processed|on duty/i.test(cell) ? "bg-emerald-50 text-emerald-700" : /pending|review|processing|route|maintenance|due|unread/i.test(cell) ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}>{cell}</span> : cell}</td>)}</tr>; })}{!liveLoading && filteredRows.length === 0 && <tr><td colSpan={data.columns.length} className="px-4 py-10 text-center text-[11px] text-[#71819d]">{liveError ? "Leave requests unavailable." : "No matching records."}</td></tr>}</tbody></table></div>
        <footer className="flex items-center justify-end gap-2 border-t border-[#edf1fa] px-4 py-2.5"><span className="mr-2 text-[11px] text-[#71819d]">Page {activePage} of {pageCount}</span><button type="button" onClick={() => setCurrentPage(Math.max(1, activePage - 1))} disabled={activePage === 1} aria-label="Previous page" className="grid size-7 place-items-center rounded-md border border-[#dfe6f1] text-[#38537d] disabled:opacity-40"><ChevronLeft size={14}/></button><button type="button" onClick={() => setCurrentPage(Math.min(pageCount, activePage + 1))} disabled={activePage === pageCount} aria-label="Next page" className="grid size-7 place-items-center rounded-md border border-[#dfe6f1] text-[#38537d] disabled:opacity-40"><ChevronRight size={14}/></button></footer>      </section>
    </div>
  );
}

































