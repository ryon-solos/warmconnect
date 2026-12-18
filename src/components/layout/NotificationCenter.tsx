import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  ClipboardCheck,
  HeartHandshake,
  Megaphone,
  Sparkles,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import {
  NOTIFICATION_KIND_LABELS,
  dashboardNotifications,
  notificationTarget,
} from "../../lib/notifications";
import { cn, timeAgo } from "../../lib/utils";
import type { AppNotification, Role } from "../../types";

const kindIcons: Record<AppNotification["kind"], LucideIcon> = {
  application: ClipboardCheck,
  ad: Megaphone,
  fund: Wallet,
  volunteer: HeartHandshake,
  campaign: Sparkles,
  system: Bell,
};

const workspaceLabels: Record<Role, string> = {
  donor: "Your notifications",
  organizer: "Organizer notifications",
  advertiser: "Advertiser notifications",
  admin: "WarmConnect team notifications",
};

export function NotificationCenter({ role }: { role: Role }) {
  const {
    db,
    currentUser,
    markNotificationRead,
    markNotificationsRead,
  } = useStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const notifications = useMemo(
    () => dashboardNotifications(db, currentUser),
    [db, currentUser],
  );
  const unread = notifications.filter((notification) => !notification.read);
  const unreadCount = unread.length;

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function openNotification(notification: AppNotification) {
    markNotificationRead(notification.id, true);
    const target = notificationTarget(notification, role);
    if (target) {
      navigate(target);
      setOpen(false);
    }
  }

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="group relative flex h-10 w-10 items-center justify-center rounded-xl border border-ink/15 bg-gradient-to-b from-white to-cream/60 text-ink shadow-button-outline transition-[transform,box-shadow,border-color,background-color] duration-200 hover:-translate-y-0.5 hover:border-pine-600/35 hover:text-pine-700 hover:shadow-button-outline-hover active:translate-y-px active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-700/30"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={open}
      >
        <Bell className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110" aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1.5 -top-1.5 flex h-[19px] min-w-[19px] animate-pop items-center justify-center rounded-full border border-white/60 bg-gradient-to-b from-ember-500 to-ember-700 px-1 text-[9.5px] font-bold text-white shadow-[0_2px_0_rgba(110,58,19,0.6),0_4px_10px_-2px_rgba(196,113,42,0.55)]">
            <span className="absolute inset-0 animate-pulse-ring rounded-full bg-ember-400" aria-hidden="true" />
            <span className="relative">{unreadCount > 9 ? "9+" : unreadCount}</span>
          </span>
        ) : null}
      </button>

      {open ? (
        <>
          <div className="fixed inset-0 z-40 animate-fade-in" aria-hidden="true" />
          <div className="absolute right-0 top-[calc(100%+10px)] z-50 flex max-h-[min(74vh,620px)] w-[min(400px,calc(100vw-24px))] origin-top-right flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-lift animate-scale-in">
            <div className="h-1 bg-gradient-to-r from-pine-600 via-ember-400 to-sky-400" aria-hidden="true" />
            <div className="flex items-start justify-between gap-3 border-b border-sand bg-gradient-to-r from-white to-ember-50/50 px-4 py-3.5">
              <div>
                <p className="text-[13px] font-semibold text-ink">{workspaceLabels[role]}</p>
                <p className="mt-0.5 text-[10.5px] text-ink-muted">
                  {unreadCount ? `${unreadCount} unread · click to open the related record` : "You're all caught up"}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {unreadCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => markNotificationsRead(unread.map((item) => item.id))}
                    className="inline-flex items-center gap-1 rounded-lg border border-sand bg-white px-2 py-1.5 text-[10.5px] font-semibold text-pine-700 shadow-paper transition duration-200 hover:-translate-y-0.5 hover:border-pine-600/30 hover:bg-pine-50 hover:shadow-soft active:translate-y-0"
                  >
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" /> Mark all read
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="group rounded-lg p-1.5 text-ink-muted transition hover:bg-cream hover:text-ink"
                  aria-label="Close notifications"
                >
                  <X className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="px-5 py-10 text-center">
                  <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-cream text-ink-muted">
                    <Bell className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <p className="mt-3 text-[12.5px] font-semibold text-ink">Nothing needs your attention</p>
                  <p className="mt-1 text-[11px] leading-5 text-ink-muted">
                    New applications, ad reviews, contributions and fund updates will show up here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-sand/70">
                  {notifications.map((notification) => {
                    const Icon = kindIcons[notification.kind];
                    const target = notificationTarget(notification, role);
                    return (
                      <button
                        key={notification.id}
                        type="button"
                        onClick={() => openNotification(notification)}
                        className={cn(
                          "group flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors duration-200 hover:bg-ember-50/50",
                          !notification.read && "bg-pine-50/40",
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg shadow-sm ring-1 ring-inset ring-ink/5 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110",
                            notification.priority === "critical"
                              ? "bg-gradient-to-br from-[#FBE1DD] to-[#F7CEC8] text-[#B42318]"
                              : notification.kind === "fund"
                                ? "bg-gradient-to-br from-pine-100 to-pine-200/80 text-pine-700"
                                : notification.kind === "ad" || notification.kind === "application"
                                  ? "bg-gradient-to-br from-ember-100 to-ember-200/80 text-ember-700"
                                  : "bg-gradient-to-br from-cream to-sand/70 text-ink-600",
                          )}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-start justify-between gap-2">
                            <span
                              className={cn(
                                "text-[12px] leading-5 text-ink",
                                !notification.read ? "font-semibold" : "font-medium",
                              )}
                            >
                              {notification.title}
                            </span>
                            {!notification.read ? (
                              <span
                                className="live-dot mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ember-500 text-ember-500"
                                aria-label="Unread"
                              />
                            ) : null}
                          </span>
                          <span className="mt-0.5 block text-[11px] leading-[1.45] text-ink-muted">
                            {notification.body}
                          </span>
                          <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[9.5px] text-ink-muted">
                            <span className="font-semibold uppercase tracking-[0.08em]">
                              {NOTIFICATION_KIND_LABELS[notification.kind]}
                            </span>
                            <span>·</span>
                            <span>{timeAgo(notification.createdAt)}</span>
                            {notification.priority === "high" || notification.priority === "critical" ? (
                              <span className="rounded-full bg-ember-50 px-1.5 py-0.5 font-semibold uppercase tracking-[0.06em] text-ember-700">
                                {notification.priority}
                              </span>
                            ) : null}
                            {target ? (
                              <span className="inline-flex items-center gap-0.5 font-semibold text-pine-700 transition-transform duration-200 group-hover:translate-x-0.5">
                                Open →
                              </span>
                            ) : null}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="border-t border-sand bg-cream/40 px-4 py-2.5 text-[10px] text-ink-muted">
              Notifications only route to records your role can access.
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
