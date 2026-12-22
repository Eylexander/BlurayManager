"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { CircleUserRound, Plus, Search, type LucideIcon } from "lucide-react";
import { Modal } from "@/components/common";
import { ROUTES } from "@/hooks/useRouteProtection";
import { useAuthStore } from "@/store/authStore";
import AccountLinks from "./AccountLinks";
import { accountLinks, canAddTitles, isActivePath, mainLinks } from "./nav-links";
import NavSearch from "./NavSearch";

const tab =
  "flex flex-1 flex-col items-center justify-center gap-1 min-w-0 h-16 text-[0.6875rem] font-semibold transition-colors";

/** Tab bar within thumb's reach, for phones and tablets. */
export default function MobileNav() {
  const t = useTranslations();
  const pathname = usePathname();
  const { user } = useAuthStore();
  const [open, setOpen] = useState<"search" | "account" | null>(null);
  const close = () => setOpen(null);
  const [collection, ...others] = mainLinks(user?.role);

  const label = (Icon: LucideIcon, text: string) => (
    <>
      <Icon className="w-6 h-6" />
      <span className="max-w-full px-1 truncate">{text}</span>
    </>
  );
  const link = ({ href, label: key, icon }: (typeof others)[number]) => {
    const active = !open && isActivePath(pathname, href);
    return (
      <Link
        key={href}
        href={href}
        onClick={close}
        aria-current={active ? "page" : undefined}
        className={`${tab} ${active ? "text-primary" : "text-muted-foreground"}`}
      >
        {label(icon, t(`nav.${key}`))}
      </Link>
    );
  };
  const button = (panel: "search" | "account", icon: LucideIcon, text: string) => {
    const active = open === panel || (panel === "account" && accountLinks(user?.role).some((l) => isActivePath(pathname, l.href)));
    return (
      <button
        type="button"
        onClick={() => setOpen(open === panel ? null : panel)}
        aria-expanded={open === panel}
        className={`${tab} ${active ? "text-primary" : "text-muted-foreground"}`}
      >
        {label(icon, text)}
      </button>
    );
  };

  return (
    <>
      {open === "search" && (
        <div className="lg:hidden fixed inset-0 z-60 bg-background overflow-y-auto overscroll-contain px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-28 animate-fade-in">
          <NavSearch sheet onDone={close} />
        </div>
      )}

      {open === "account" && (
        <Modal onClose={close} title={user?.username} description={user && t(`users.${user.role}`)}>
          <AccountLinks onNavigate={close} />
        </Modal>
      )}

      <nav className="lg:hidden fixed inset-x-0 bottom-0 z-70 flex items-center px-1 bg-card border-t border-border pb-[env(safe-area-inset-bottom)]">
        {link(collection)}
        {button("search", Search, t("common.search"))}
        {canAddTitles(user?.role) && (
          <Link
            href={ROUTES.DASHBOARD.ADD.ADD}
            onClick={close}
            aria-label={t("nav.add")}
            className="flex-1 grid place-items-center h-16"
          >
            <span className="grid place-items-center w-12 h-12 rounded-xl bg-primary text-primary-foreground active:scale-95 transition-transform">
              <Plus className="w-6 h-6" strokeWidth={2.5} />
            </span>
          </Link>
        )}
        {others.map(link)}
        {button("account", CircleUserRound, t("nav.account"))}
      </nav>
    </>
  );
}
