import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Check,
  CheckCheck,
  ClipboardCheck,
  HandCoins,
  MapPin,
  ShieldAlert,
  UserCheck,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import {
  dashboardNotifications,
  notificationTarget,
} from "../../lib/notifications";
import { cn, timeAgo } from "../../lib/utils";
import type { AppNotification } from "../../types";

const kindIcons: Record<AppNotification["kind"], LucideIcon> = {
  dispatch: MapPin,
  approval: ClipboardCheck,
  fund: Wallet,
  risk: ShieldAlert,
  request: Bell,
  system: Bell,
};

export function NotificationCenter({ scope }: { scope: "user" | "organizer" }) {
  const {
    db,
    currentUser,
    isOrganizer,
    respondToDispatch,
    setVolunteerStatus,
    reviewFundPayment,
    markNotificationRead,
    markNotificationsRead,
  } = useStore();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const notifications = useMemo(
    () => dashboardNotifications(db, currentUser, isOrganizer),
    [db, currentUser, isOrganizer],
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
    const target = notificationTarget(notification, scope);
    if (target) {
      navigate(target);
      setOpen(false);
    }
  }

  function handleDispatch(notification: AppNotification, accept: boolean) {
    const dispatch = db.dispatches.find(
      (item) =>
        item.requestId === notification.entityId &&
        item.volunteerId === notification.recipientId &&
        item.status === "notified",
    );
    if (!dispatch) {
      markNotificationRead(notification.id, true);
      error("Dispatch already handled", "This nearby request has already been answered or reassigned.");
      return;
    }
    const result = respondToDispatch(dispatch.id, accept);
    if (!result.ok) {
      error("Couldn't respond to dispatch", result.error);
      return;
    }
    success(
      accept ? "Dispatch accepted" : "Dispatch declined",
      accept
        ? "The request is now assigned to you. Open the field app for details."
        : "Automation will alert the next nearest suitable volunteer.",
    );
  }

  function handleApproveVolunteer(notification: AppNotification) {
    if (!notification.entityId) return;
    const result = setVolunteerStatus(notification.entityId, "approved");
    if (result.ok) {
      success("Volunteer approved", `${result.data.name} can now be matched to nearby requests.`);
      markNotificationRead(notification.id, true);
    } else {
      error("Couldn't approve volunteer", result.error);
    }
  }

  function handlePaymentReview(notification: AppNotification, decision: "approve" | "reject") {
    if (!notification.entityId) return;
    const payment = db.fundPayments.find((item) => item.id === notification.entityId);
    if (!payment) return;
    const result = reviewFundPayment(
      notification.entityId,
      decision,
      decision === "approve" && payment.status === "flagged"
        ? "Organizer overrode the automated risk hold."
        : undefined,
    );
    if (result.ok) {
      success(
        decision === "approve" ? "Payout approved" : "Payout rejected",
        decision === "approve"
          ? "The volunteer can now send the UPI payment from the field app."
          : "The payout is blocked and the record remains visible to organizers.",
      );
      markNotificationRead(notification.id, true);
    } else {
      error("Couldn't update payout", result.error);
    }
  }

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-sand bg-white text-ink transition hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-700/25"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={open}
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-ember-500 px-1 text-[9.5px] font-bold text-white ring-2 ring-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <>
          <div className="fixed inset-0 z-40" aria-hidden="true" />
          <div className="absolute right-0 top-[calc(100%+10px)] z-50 flex max-h-[min(74vh,620px)] w-[min(400px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-sand bg-white shadow-lift animate-fade-up">
            <div className="flex items-start justify-between gap-3 border-b border-sand px-4 py-3.5">
              <div>
                <p className="text-[13px] font-semibold text-ink">
                  {scope === "organizer" ? "Organizer notifications" : "Your notifications"}
                </p>
                <p className="mt-0.5 text-[10.5px] text-ink-muted">
                  {unreadCount ? `${unreadCount} unread · automation alerts appear here` : "You're all caught up"}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {unreadCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => markNotificationsRead(unread.map((item) => item.id))}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[10.5px] font-semibold text-pine-700 transition hover:bg-cream"
                  >
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" /> Mark all read
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1.5 text-ink-muted transition hover:bg-cream hover:text-ink"
                  aria-label="Close notifications"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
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
                    Nearby volunteer matches, approvals and risk alerts will show up here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-sand/70">
                  {notifications.map((notification) => {
                    const Icon = kindIcons[notification.kind];
                    const dispatch =
                      notification.audience === "volunteer" && notification.action === "accept_dispatch"
                        ? db.dispatches.find(
                            (item) =>
                              item.requestId === notification.entityId &&
                              item.volunteerId === notification.recipientId &&
                              item.status === "notified",
                          )
                        : undefined;
                    const payment =
                      notification.audience === "organizer" && notification.entityId && notification.entityType === "payment"
                        ? db.fundPayments.find((item) => item.id === notification.entityId)
                        : undefined;
                    const volunteer =
                      notification.audience === "organizer" && notification.entityType === "volunteer" && notification.entityId
                        ? db.volunteers.find((item) => item.id === notification.entityId)
                        : undefined;
                    const canReviewPayment =
                      payment &&
                      (payment.status === "pending_approval" || payment.status === "flagged") &&
                      (notification.action === "approve_fund" || notification.action === "review_risk");
                    const canPay = payment && payment.status === "approved" && notification.action === "pay_upi";
                    return (
                      <div
                        key={notification.id}
                        onClick={() => openNotification(notification)}
                        className={cn(
                          "cursor-pointer px-4 py-3.5 transition hover:bg-cream/50",
                          !notification.read && "bg-cream/35",
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={cn(
                              "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                              notification.kind === "risk" || notification.priority === "critical"
                                ? "bg-[#FDECEA] text-[#B42318]"
                                : notification.kind === "fund"
                                  ? "bg-pine-50 text-pine-700"
                                  : notification.kind === "dispatch"
                                    ? "bg-ember-50 text-ember-600"
                                    : "bg-cream text-ink-muted",
                            )}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className={cn("text-[12px] leading-5 text-ink", !notification.read ? "font-semibold" : "font-medium")}>
                                {notification.title}
                              </p>
                              {!notification.read ? (
                                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ember-500" aria-label="Unread" />
                              ) : null}
                            </div>
                            <p className="mt-0.5 text-[11px] leading-[1.45] text-ink-muted">{notification.body}</p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[9.5px] text-ink-muted">
                              <span className="font-semibold uppercase tracking-[0.08em]">
                                {notification.audience === "volunteer" ? "Volunteer alert" : notification.kind}
                              </span>
                              <span>·</span>
                              <span>{timeAgo(notification.createdAt)}</span>
                            </div>

                            {notification.action === "accept_dispatch" && notification.audience === "volunteer" && dispatch ? (
                              <div className="mt-2.5 flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  data-action="dispatch-accept"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    handleDispatch(notification, true);
                                  }}
                                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-pine-700 px-3 text-[11px] font-semibold text-white transition hover:bg-pine-600"
                                >
                                  <Check className="h-3 w-3" aria-hidden="true" /> Accept
                                </button>
                                <button
                                  type="button"
                                  data-action="dispatch-decline"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    handleDispatch(notification, false);
                                  }}
                                  className="inline-flex h-8 items-center rounded-lg border border-sand bg-white px-3 text-[11px] font-semibold text-ink transition hover:bg-cream"
                                >
                                  Decline
                                </button>
                              </div>
                            ) : null}

                            {notification.action === "approve_volunteer" && notification.audience === "organizer" && volunteer?.status === "pending" ? (
                              <div className="mt-2.5">
                                <button
                                  type="button"
                                  data-action="approve-volunteer"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    handleApproveVolunteer(notification);
                                  }}
                                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-pine-700 px-3 text-[11px] font-semibold text-white transition hover:bg-pine-600"
                                >
                                  <UserCheck className="h-3 w-3" aria-hidden="true" /> Approve volunteer
                                </button>
                              </div>
                            ) : null}

                            {canReviewPayment ? (
                              <div className="mt-2.5 flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  data-action="approve-payment"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    handlePaymentReview(notification, "approve");
                                  }}
                                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-pine-700 px-3 text-[11px] font-semibold text-white transition hover:bg-pine-600"
                                >
                                  <HandCoins className="h-3 w-3" aria-hidden="true" /> Approve payout
                                </button>
                                <button
                                  type="button"
                                  data-action="reject-payment"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    handlePaymentReview(notification, "reject");
                                  }}
                                  className="inline-flex h-8 items-center rounded-lg border border-sand bg-white px-3 text-[11px] font-semibold text-ink transition hover:bg-cream"
                                >
                                  Reject
                                </button>
                              </div>
                            ) : null}

                            {canPay && payment ? (
                              <div className="mt-2.5">
                                <button
                                  type="button"
                                  data-action="record-payment"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    openNotification(notification);
                                  }}
                                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-pine-700 px-3 text-[11px] font-semibold text-white transition hover:bg-pine-600"
                                >
                                  <Wallet className="h-3 w-3" aria-hidden="true" /> Record UPI payment
                                </button>
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="border-t border-sand px-4 py-2.5 text-[10px] text-ink-muted">
              Click a notification to jump to the related record. Automation only routes alerts to the right person.
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
