import { ArrowDownUp, ChartNoAxesColumn, LibraryBig, Settings, Tags, Users, type LucideIcon } from "lucide-react";
import { ROUTES } from "@/hooks/useRouteProtection";
import type { UserRole } from "@/types/auth";

export interface NavLink {
  href: string;
  /** Key under "nav" in the messages */
  label: string;
  icon: LucideIcon;
}

export const isActivePath = (pathname: string, href: string) =>
  href === ROUTES.DASHBOARD.HOME ? pathname === href : pathname.startsWith(href);

/** Pages worth a permanent place in the bars. */
export const mainLinks = (role?: UserRole): NavLink[] => [
  { href: ROUTES.DASHBOARD.HOME, label: "collection", icon: LibraryBig },
  ...(role && role !== "guest"
    ? [{ href: ROUTES.DASHBOARD.STATISTICS, label: "statistics", icon: ChartNoAxesColumn }]
    : []),
];

/** Pages opened from the account menu. */
export const accountLinks = (role?: UserRole): NavLink[] => [
  ...(role && role !== "guest" ? [{ href: ROUTES.DASHBOARD.SETTINGS, label: "settings", icon: Settings }] : []),
  ...(role === "admin"
    ? [
        { href: ROUTES.DASHBOARD.TAGS, label: "tags", icon: Tags },
        { href: ROUTES.DASHBOARD.USERS, label: "users", icon: Users },
        { href: ROUTES.DASHBOARD.IMPORT_EXPORT, label: "importExport", icon: ArrowDownUp },
      ]
    : []),
];

export const canAddTitles = (role?: UserRole) => role === "admin" || role === "moderator";
