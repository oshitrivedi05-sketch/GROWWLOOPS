import {
  BarChart3,
  CalendarDays,
  CreditCard,
  FileText,
  Globe,
  KeyRound,
  LayoutDashboard,
  Link2,
  Settings,
  Sparkles,
} from "lucide-react";

export const appNav = [
  { href: "/app", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/app/audits", label: "Site audit", icon: BarChart3 },
  { href: "/app/content", label: "Articles", icon: FileText },
  { href: "/app/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/app/keywords", label: "Keywords", icon: KeyRound },
  { href: "/app/backlinks", label: "Backlinks", icon: Link2 },
  { href: "/app/visibility", label: "AI visibility", icon: Sparkles },
  { href: "/app/sites", label: "Websites", icon: Globe },
  { href: "/app/billing", label: "Billing", icon: CreditCard },
  { href: "/app/settings", label: "Settings", icon: Settings },
] as const;

export function isActive(pathname: string, href: string, exact?: boolean) {
  return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}
