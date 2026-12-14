import {
  Award,
  Bell,
  BarChart3,
  Building2,
  FlaskConical,
  House,
  LayoutDashboard,
  ListChecks,
  Megaphone,
  Settings,
  SlidersHorizontal,
  Trophy,
  UserRound,
  Users,
  UsersRound,
  ClipboardList,
  type LucideIcon,
} from "lucide-react";
import type { AdminSection } from "@/lib/portal/permissions";

export type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean | undefined;
  /** يظهر في شريط الجوال السفلي */
  primary?: boolean | undefined;
};

export const MEMBER_NAV: NavItem[] = [
  { to: "/portal", label: "الرئيسية", icon: House, exact: true, primary: true },
  { to: "/portal/profile", label: "حسابي", icon: UserRound },
  { to: "/portal/tasks", label: "المهام", icon: ListChecks, primary: true },
  { to: "/portal/community", label: "المجتمع", icon: Users, primary: true },
  { to: "/portal/leaderboard", label: "لوحة الصدارة", icon: Trophy, primary: true },
  { to: "/portal/recognition", label: "التميز والتكريم", icon: Award },
  { to: "/portal/labs", label: "المختبرات", icon: FlaskConical },
  { to: "/portal/notifications", label: "الإشعارات", icon: Bell },
  { to: "/portal/settings", label: "الإعدادات", icon: Settings },
];

export const ADMIN_NAV: (NavItem & { section: AdminSection })[] = [
  {
    to: "/portal/admin",
    label: "نظرة عامة",
    icon: LayoutDashboard,
    exact: true,
    section: "overview",
  },
  { to: "/portal/admin/members", label: "الأعضاء", icon: UsersRound, section: "members" },
  {
    to: "/portal/admin/departments",
    label: "الإدارات واللجان",
    icon: Building2,
    section: "departments",
  },
  { to: "/portal/admin/tasks", label: "إدارة المهام", icon: ClipboardList, section: "tasks" },
  {
    to: "/portal/admin/announcements",
    label: "الإعلانات",
    icon: Megaphone,
    section: "announcements",
  },
  { to: "/portal/admin/recognition", label: "إدارة التكريم", icon: Award, section: "recognition" },
  { to: "/portal/admin/reports", label: "التقارير", icon: BarChart3, section: "reports" },
  {
    to: "/portal/admin/settings",
    label: "إعدادات النظام",
    icon: SlidersHorizontal,
    section: "settings",
  },
];

export function isActive(path: string, item: Pick<NavItem, "to" | "exact">) {
  const p = path.replace(/\/$/, "") || "/";
  return item.exact ? p === item.to : p === item.to || p.startsWith(item.to + "/");
}

/** عنوان الصفحة في شريط الجوال */
export function titleFor(path: string): string {
  const all = [...ADMIN_NAV, ...MEMBER_NAV].sort((a, b) => b.to.length - a.to.length);
  return all.find((n) => isActive(path, { to: n.to, exact: false }))?.label ?? "بوابة الأعضاء";
}
