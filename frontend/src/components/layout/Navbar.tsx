"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { Wordmark } from "@/components/common";
import { useClickOutside } from "@/hooks/useClickOutside";
import { ROUTES } from "@/hooks/useRouteProtection";
import { useAuthStore } from "@/store/authStore";
import AccountLinks from "./AccountLinks";
import { canAddTitles, isActivePath, mainLinks } from "./nav-links";
import NavSearch from "./NavSearch";
import NotificationsMenu from "./NotificationsMenu";

/**
 * Everything on one line on wide screens. On phones it only carries the name
 * and notifications, and scrolls away: the tab bar does the rest.
 */
export default function Navbar() {
  const t = useTranslations();
  const pathname = usePathname();
  const { user } = useAuthStore();
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  useClickOutside(accountRef, () => setAccountOpen(false));

  return (
    <header className="relative lg:sticky top-0 z-50 bg-background pt-[env(safe-area-inset-top)]">
      <div className="h-14 lg:h-18 px-4 sm:px-6 lg:px-10 flex items-center gap-6">
        <Link href={ROUTES.DASHBOARD.HOME} aria-label={t("common.appName")} className="shrink-0 rounded-md">
          <Wordmark className="text-2xl lg:text-[1.75rem] [&>svg]:text-primary" />
        </Link>

        <nav className="hidden lg:flex items-center gap-1 -ml-1">
          {mainLinks(user?.role).map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActivePath(pathname, href) ? "page" : undefined}
              className="px-3 py-2 rounded-lg font-semibold text-muted-foreground hover:text-foreground aria-[current=page]:text-primary transition-colors"
            >
              {t(`nav.${label}`)}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:block flex-1 max-w-xl ml-auto">
          <NavSearch />
        </div>

        <div className="flex items-center gap-2 max-lg:ml-auto shrink-0">
          {canAddTitles(user?.role) && (
            <Link
              href={ROUTES.DASHBOARD.ADD.ADD}
              className="hidden lg:inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-4 h-4" />
              {t("nav.add")}
            </Link>
          )}
          <NotificationsMenu />
          <div ref={accountRef} className="hidden lg:block relative">
            <button
              type="button"
              onClick={() => setAccountOpen(!accountOpen)}
              onKeyDown={(e) => e.key === "Escape" && setAccountOpen(false)}
              aria-expanded={accountOpen}
              aria-label={t("nav.account")}
              title={user?.username}
              className="grid place-items-center w-10 h-10 rounded-full bg-secondary text-secondary-foreground font-bold hover:bg-border transition-colors"
            >
              {user?.username?.charAt(0).toUpperCase()}
            </button>
            {accountOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 p-2 rounded-xl bg-card shadow-[0_8px_32px_rgb(4_7_28/0.35)] animate-fade-in">
                <p className="px-3 pt-2 pb-3">
                  <span className="block font-semibold truncate">{user?.username}</span>
                  <span className="block text-sm text-muted-foreground">{user && t(`users.${user.role}`)}</span>
                </p>
                <AccountLinks onNavigate={() => setAccountOpen(false)} />
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
