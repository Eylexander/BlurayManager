"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Bell, X } from "lucide-react";
import { useNotifications } from "@/hooks/useNotification";
import { useClickOutside } from "@/hooks/useClickOutside";

/** Bell with an unread badge, opening the latest notifications. */
export default function NotificationsMenu() {
  const t = useTranslations();
  const { notifications, unreadCount, markAsRead, markAllAsRead, formatTime, describe } =
    useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false));

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className={`relative p-2.5 rounded-lg transition-all duration-300 ${open
          ? "bg-primary/20 text-primary shadow-lg shadow-primary/20 scale-105"
          : "lg:hover:bg-accent text-muted-foreground lg:hover:text-primary"
          } lg:hover:scale-110 active:scale-95`}
        title={t("notifications.title")}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex items-center justify-center w-5 h-5 bg-destructive text-white text-xs font-bold rounded-full shadow-lg shadow-destructive/50 scale-110">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed sm:absolute right-0 sm:mt-3 left-0 sm:left-auto top-16 sm:top-auto w-full sm:w-96 max-w-md bg-card rounded-b-2xl sm:rounded-2xl shadow-2xl border-t sm:border border-border z-50 animate-in fade-in slide-in-from-top-2 duration-200 max-h-[70vh] sm:max-h-96 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between p-4 sm:p-5 border-b border-border shrink-0">
            <h3 className="font-semibold text-foreground text-base sm:text-lg">
              {t("notifications.title")}
            </h3>
            <button
              onClick={() => setOpen(false)}
              className="p-2 hover:bg-accent rounded-lg transition-all duration-200 hover:scale-110 active:scale-95"
            >
              <X className="w-4 sm:w-5 h-4 sm:h-5 text-muted-foreground" />
            </button>
          </div>

          <div className="overflow-y-auto hide-scrollbar-mobile flex-1">
            {notifications.length === 0 ? (
              <div className="p-6 sm:p-8 text-center text-muted-foreground text-sm sm:text-base">
                {t("notifications.noNotifications")}
              </div>
            ) : (
              notifications.map((notification, index) => (
                <div
                  key={notification.id}
                  onClick={() => markAsRead(notification.id)}
                  className={`p-3 sm:p-4 border-b border-border ${!notification.read
                    ? "bg-primary/10 hover:bg-primary/10"
                    : "hover:bg-accent"
                    } transition-all duration-200 cursor-pointer active:scale-95 transform hover:pl-4 sm:hover:pl-5 active:bg-opacity-75`}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="flex items-start gap-2 sm:gap-3">
                    {!notification.read && (
                      <div className="w-2 h-2 rounded-full bg-primary mt-1.5 sm:mt-2 shrink-0 shadow-lg shadow-primary/50"></div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-xs sm:text-sm ${!notification.read ? "font-semibold text-foreground" : "font-medium text-foreground/80"} mb-1 line-clamp-2`}
                      >
                        {describe(notification)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatTime(notification.created_at)}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-3 sm:p-3 border-t border-border bg-background rounded-b-2xl sm:rounded-none shrink-0">
            <button
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
              className="w-full px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg font-semibold text-white text-sm sm:text-base transition-all duration-200 flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50 enabled:bg-primary enabled:hover:bg-primary/90 enabled:hover:shadow-lg enabled:hover:shadow-primary/30 enabled:hover:scale-[1.02] enabled:active:scale-95 disabled:bg-gray-400"
            >
              {t("notifications.markAllAsRead")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
