"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { User } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { ROUTES } from "@/hooks/useRouteProtection";
import NavSearch from "./NavSearch";
import NotificationsMenu from "./NotificationsMenu";

export default function Navbar() {
  const t = useTranslations();
  const router = useRouter();
  const { user } = useAuthStore();

  const identity = (
    <>
      <User className="w-5 h-5" />
      <div className="text-sm">
        <div className="font-semibold text-foreground leading-tight">{user?.username}</div>
        <div className="text-xs text-muted-foreground capitalize leading-tight">{user?.role}</div>
      </div>
    </>
  );

  return (
    <nav className="fixed top-0 left-0 right-0 h-16 bg-card border-b border-border z-50">
      <div className="h-full px-3 sm:px-6 flex items-center justify-between">
        <button
          onClick={() => router.push(ROUTES.DASHBOARD.HOME)}
          className="flex items-center space-x-2 shrink-0 group cursor-pointer transition-all duration-200 active:scale-95 px-2 py-1 rounded-lg lg:hover:scale-[101%] lg:hover:bg-accent"
          title={t("common.appName")}
        >
          <Image
            src="/logo_small.png"
            alt={t("common.appName")}
            width={48}
            height={48}
            className="w-[40px] h-auto object-contain"
          />
          <h1 className="hidden sm:block text-base sm:text-2xl font-black italic text-foreground lg:group-hover:text-primary transition-colors">
            {t("common.appName").toUpperCase()}
          </h1>
        </button>

        <NavSearch />

        <div className="flex items-center space-x-2 sm:space-x-4 shrink-0">
          <NotificationsMenu />

          {/* The shared guest account has no settings page */}
          {user?.role === "guest" ? (
            <div className="hidden sm:flex items-center space-x-2 px-3 py-2 rounded-lg bg-muted text-muted-foreground opacity-60">
              {identity}
            </div>
          ) : (
            <button
              onClick={() => router.push(ROUTES.DASHBOARD.SETTINGS)}
              className="hidden sm:flex items-center space-x-2 px-3 py-2 rounded-lg bg-muted hover:bg-primary/10 text-muted-foreground hover:text-foreground transition-all duration-200"
            >
              {identity}
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
