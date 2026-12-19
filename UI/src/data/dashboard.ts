import { Bus, CreditCard, Truck, Users, Clock3, type LucideIcon } from "lucide-react";

export type SummaryItem = { label: string; value: string; icon: LucideIcon; tone: "blue" | "violet" | "amber" | "rose" | "purple" };

export const summaryItems: SummaryItem[] = [
  { label: "Total Drivers", value: "500", icon: Users, tone: "violet" },
  { label: "Total Delivered Orders", value: "15,000", icon: Truck, tone: "blue" },
  { label: "Active Orders", value: "320", icon: Bus, tone: "amber" },
  { label: "Total Payment This Month", value: "4,82,500", icon: CreditCard, tone: "rose" },
  { label: "Total Users", value: "2,480", icon: Clock3, tone: "purple" },
];

export const revenueMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
export const revenueValues = [35, 48, 42, 65, 58, 82];
export const recentActivities = [
  { title: "New user registered", detail: "Kavya Srinivasan · 8 minutes ago", initials: "KS", color: "bg-[#eaf1ff] text-[#3673e8]" },
  { title: "Service completed", detail: "Route 08 · 24 minutes ago", initials: "08", color: "bg-[#fff3de] text-[#d88a00]" },
  { title: "Payment received", detail: "4,82,500 · 1 hour ago", initials: "PM", color: "bg-[#e9f7f0] text-[#238a5b]" },
];
