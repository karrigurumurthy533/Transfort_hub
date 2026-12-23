import {
  Bell,
  Bus,
  CalendarCheck,
  CreditCard,
  FileBarChart2,
  Gift,
  LayoutDashboard,
  MessageCircle,
  Headphones,


  Settings,
  ShieldAlert,
  Truck,
  Users,

  type LucideIcon,
} from "lucide-react";

export type NavigationItem = { label: string; icon: LucideIcon; count?: string };

export const navigationItems: NavigationItem[] = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Orders", icon: Truck },
  { label: "Drivers", icon: Users },
  { label: "Attendance", icon: CalendarCheck },
  { label: "Leaves", icon: CalendarCheck },

  { label: "Project Managers", icon: Users },
  { label: "Unit Managers", icon: Users },
  { label: "Vehicles", icon: Bus },
  { label: "Salary", icon: CreditCard },
  { label: "Payments", icon: CreditCard },
  { label: "Driver Incentives", icon: Gift },
  { label: "Reports", icon: FileBarChart2 },
  { label: "Complaints", icon: MessageCircle },
  { label: "Support", icon: Headphones },
  { label: "Settings", icon: Settings },
  { label: "System Logs", icon: ShieldAlert },
];










