"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Bell } from "lucide-react";
import { Button, IconButton } from "@/components/common";
import { useNotifications } from "@/hooks/useNotification";
import { useClickOutside } from "@/hooks/useClickOutside";

/** Bell with an unread badge, opening the latest notifications. */
export default function NotificationsMenu() {
  const t = useTranslations();
  const { notifications, unreadCount, markAsRead, markAllAsRead, formatTime, describe } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false));

  return (
    <div className="relative" ref={ref} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <IconButton
        label={t("notifications.title")}
        size="lg"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`relative max-lg:-mr-2 ${open ? "text-foreground bg-accent" : ""}`}
      >
        <Bell className="w-5! h-5!" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 grid place-items-center min-w-4.5 h-4.5 px-1 rounded-full bg-primary text-primary-foreground text-[0.6875rem] leading-none font-bold tabular-nums">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </IconButton>

      {open && (
        <div className="absolute right-0 top-full mt-2 z-50 w-[min(24rem,calc(100vw-2rem))] max-h-[70svh] flex flex-col overflow-hidden rounded-xl bg-card shadow-[0_8px_32px_rgb(4_7_28/0.35)] animate-fade-in">
          <div className="flex items-center justify-between gap-3 pl-4 pr-2 py-2">
            <h2 className="font-semibold">{t("notifications.title")}</h2>
            {unreadCount > 0 && (
              <Button variant="ghost" size="sm" inline onClick={markAllAsRead}>
                {t("notifications.markAllAsRead")}
              </Button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className="px-4 pt-2 pb-6 text-muted-foreground">{t("notifications.noNotifications")}</p>
          ) : (
            <ul className="overflow-y-auto pb-2">
              {notifications.map((notification) => (
                <li key={notification.id}>
                  <button
                    type="button"
                    onClick={() => markAsRead(notification.id)}
                    className="flex gap-3 w-full px-4 py-2.5 text-left hover:bg-accent transition-colors focus-visible:-outline-offset-2"
                  >
                    {/* Unread: a spine sticking out of the row */}
                    <span
                      aria-hidden
                      className={`w-1 shrink-0 rounded-full ${notification.read ? "" : "bg-primary"}`}
                    />
                    <span className="min-w-0">
                      <span className={`block line-clamp-2 ${notification.read ? "text-muted-foreground" : "font-semibold"}`}>
                        {describe(notification)}
                      </span>
                      <span className="block mt-0.5 text-sm text-muted-foreground">
                        {formatTime(notification.created_at)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
