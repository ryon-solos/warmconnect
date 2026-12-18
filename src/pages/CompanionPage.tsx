import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCheck,
  ClipboardCheck,
  Download,
  HandCoins,
  Inbox,
  LogOut,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  UserCheck,
  Wallet,
  X,
} from "lucide-react";
import { useStore } from "../context/StoreContext";
import { useToast } from "../context/ToastContext";
import {
  organizerNotifications,
  volunteerNotifications,
  priorityRank,
} from "../lib/notifications";
import { linkedVolunteersFor } from "../lib/notifications";
import { notificationsFor } from "../lib/selectors";
import { ASSISTANCE_CATEGORIES, REQUEST_STATUS_META, URGENCY_META, VOLUNTEER_ACTIVITIES } from "../lib/constants";
import { formatCurrency, formatDate, timeAgo } from "../lib/utils";
import { sendNativeNotification } from "../lib/upi";
import type { AppNotification, FundPayment, FundPaymentStatus } from "../types";
import { BrandMark } from "../components/layout/BrandMark";
import { FundPayoutForm } from "../components/domain/FundPayoutForm";
import { UpiPayModal } from "../components/domain/UpiPayModal";
import { Badge, Button, Card } from "../components/ui";
import type { BadgeTone } from "../components/ui";

type CompanionTab = "notifications" | "approvals";

const statusMeta: Record<FundPaymentStatus, { label: string; tone: BadgeTone }> = {
  pending_approval: { label: "Awaiting approval", tone: "amber" },
  approved: { label: "Approved · ready to pay", tone: "info" },
  paid: { label: "Paid via UPI", tone: "success" },
  flagged: { label: "Held by risk check", tone: "danger" },
  rejected: { label: "Rejected", tone: "neutral" },
};

function requestCategoryLabels(request: { categories: string[] }): string {
  const labels = ASSISTANCE_CATEGORIES.filter((category) => request.categories.includes(category.value)).map(
    (category) => category.short,
  );
  return labels.slice(0, 3).join(" · ") || "Winter essentials";
}

function riskBadgeTone(score: number): BadgeTone {
  if (score >= 50) return "danger";
  if (score >= 30) return "amber";
  return "success";
}

export function CompanionPage() {
  const {
    db,
    currentUser,
    login,
    logout,
    updateRequestStatus,
    setVolunteerStatus,
    respondToDispatch,
    reviewFundPayment,
    markNotificationRead,
    markNotificationsRead,
  } = useStore();
  const { success, error, info } = useToast();
  const [tab, setTab] = useState<CompanionTab>("notifications");
  const [busy, setBusy] = useState<string | null>(null);
  const [payingPaymentId, setPayingPaymentId] = useState<string | null>(null);
  const seenNotificationIds = useRef<Set<string> | null>(null);
  const nativeApp = typeof window !== "undefined" && Boolean(window.AndroidField);

  useEffect(() => {
    const previous = document.title;
    document.title = "WarmConnect Field — alerts & approvals";
    return () => {
      document.title = previous;
    };
  }, []);

  const isOrganizer = currentUser?.role === "organizer";
  const linkedVolunteer = useMemo(
    () => linkedVolunteersFor(db, currentUser)[0] ?? null,
    [db, currentUser],
  );

  const notifications = useMemo(() => {
    if (!currentUser) return [];
    if (isOrganizer) return organizerNotifications(db);
    if (!linkedVolunteer) return [];
    const volunteerItems = volunteerNotifications(db, linkedVolunteer.id);
    const userItems = notificationsFor(db, {
      audience: "user",
      recipientId: currentUser.id,
      email: currentUser.email,
    });
    const seen = new Set<string>();
    return [...volunteerItems, ...userItems]
      .filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      })
      .sort(
        (a, b) =>
          priorityRank(a.priority) - priorityRank(b.priority) ||
          b.createdAt.localeCompare(a.createdAt),
      );
  }, [db, currentUser, isOrganizer, linkedVolunteer]);

  const unreadNotifications = notifications.filter((notification) => !notification.read);

  // Native Android wrapper notifications for newly arrived alerts.
  useEffect(() => {
    const ids = new Set(notifications.map((notification) => notification.id));
    if (seenNotificationIds.current === null) {
      seenNotificationIds.current = ids;
      return;
    }
    const fresh = notifications.filter(
      (notification) => !notification.read && !seenNotificationIds.current?.has(notification.id),
    );
    fresh.slice(0, 3).forEach((notification) => {
      sendNativeNotification(notification.title, notification.body);
    });
    seenNotificationIds.current = ids;
  }, [notifications]);

  const pendingRequests = db.requests
    .filter((request) => request.status === "submitted" || request.status === "under_review")
    .sort((a, b) => {
      const rank = { critical: 0, high: 1, medium: 2, low: 3 } as const;
      return rank[a.urgency] - rank[b.urgency] || b.createdAt.localeCompare(a.createdAt);
    });
  const pendingVolunteers = db.volunteers
    .filter((volunteer) => volunteer.status === "pending")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const reviewPayouts = db.fundPayments
    .filter(
      (payment) =>
        payment.status === "pending_approval" ||
        payment.status === "flagged" ||
        payment.status === "approved",
    )
    .sort((a, b) => {
      const rank: Record<FundPaymentStatus, number> = {
        flagged: 0,
        pending_approval: 1,
        approved: 2,
        paid: 3,
        rejected: 4,
      };
      return rank[a.status] - rank[b.status] || b.createdAt.localeCompare(a.createdAt);
    });

  const openDispatches = linkedVolunteer
    ? db.dispatches.filter(
        (dispatch) =>
          dispatch.volunteerId === linkedVolunteer.id && dispatch.status === "notified",
      )
    : [];
  const approvedVolunteerPayouts = linkedVolunteer
    ? db.fundPayments.filter(
        (payment) =>
          payment.volunteerId === linkedVolunteer.id && payment.status === "approved",
      )
    : [];
  const volunteerPaymentHistory = linkedVolunteer
    ? db.fundPayments
        .filter((payment) => payment.volunteerId === linkedVolunteer.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];

  const approvalCount = isOrganizer
    ? pendingRequests.length + pendingVolunteers.length + reviewPayouts.length
    : openDispatches.length + approvedVolunteerPayouts.length;

  const payingPayment = payingPaymentId
    ? db.fundPayments.find((payment) => payment.id === payingPaymentId) ?? null
    : null;

  async function quickLogin(email: string) {
    setBusy(email);
    const result = await login(email, "demo1234");
    setBusy(null);
    if (!result.ok) {
      error("Demo sign-in failed", result.error);
      return;
    }
    info("Signed in", `${result.data.name} · ${result.data.role === "organizer" ? "organizer" : "volunteer"} field mode`);
  }

  function handleLogout() {
    logout();
    setTab("notifications");
    seenNotificationIds.current = null;
  }

  function approveRequest(id: string, approve: boolean) {
    const result = updateRequestStatus(
      id,
      approve ? "approved" : "declined",
      approve
        ? "Approved from the field companion. Automation is notifying nearby volunteers."
        : "Declined from the field companion after organizer review.",
    );
    if (!result.ok) {
      error("Couldn't update request", result.error);
      return;
    }
    success(
      approve ? "Request approved" : "Request declined",
      approve
        ? "Automation is now matching and notifying the nearest suitable volunteer."
        : "The requester will see the updated status.",
    );
  }

  function decideVolunteer(id: string, approve: boolean) {
    const result = setVolunteerStatus(id, approve ? "approved" : "inactive");
    if (!result.ok) {
      error("Couldn't update volunteer", result.error);
      return;
    }
    success(
      approve ? "Volunteer approved" : "Volunteer declined",
      approve
        ? `${result.data.name} is now eligible for automated nearby dispatch.`
        : `${result.data.name} will not receive nearby dispatch alerts.`,
    );
  }

  function decidePayout(payment: FundPayment, decision: "approve" | "reject") {
    const result = reviewFundPayment(
      payment.id,
      decision,
      decision === "approve" && payment.status === "flagged"
        ? "Organizer overrode the automated risk hold in the field companion."
        : "Reviewed in the field companion.",
    );
    if (!result.ok) {
      error("Couldn't update payout", result.error);
      return;
    }
    success(
      decision === "approve" ? "Payout approved" : "Payout rejected",
      decision === "approve"
        ? "The volunteer can now send the UPI payment."
        : "The payout is blocked and logged for audit.",
    );
  }

  function handleDispatch(notification: AppNotification, accept: boolean) {
    const dispatch = db.dispatches.find(
      (item) =>
        item.requestId === notification.entityId &&
        item.volunteerId === notification.recipientId &&
        item.status === "notified",
    );
    respondDispatch(dispatch?.id, accept, notification.id);
  }

  function respondDispatch(dispatchId: string | undefined, accept: boolean, notificationId?: string) {
    if (!dispatchId) {
      error("Dispatch unavailable", "This nearby request was already handled.");
      return;
    }
    const result = respondToDispatch(dispatchId, accept);
    if (!result.ok) {
      error("Couldn't respond", result.error);
      return;
    }
    if (notificationId) markNotificationRead(notificationId, true);
    success(
      accept ? "Dispatch accepted" : "Dispatch declined",
      accept
        ? "You're assigned. Check notifications for request details."
        : "Automation will alert the next nearest suitable volunteer.",
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-canvas">
        <div className="mx-auto flex min-h-screen w-full max-w-md flex-col px-5 py-8">
          <div className="flex items-center justify-between">
            <BrandMark />
            <Badge tone="info">
              <Smartphone className="h-3 w-3" aria-hidden="true" /> Field app
            </Badge>
          </div>
          <div className="mt-10 flex-1">
            <p className="eyebrow">Volunteer & organizer companion</p>
            <h1 className="mt-2 text-[30px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink">
              Just alerts and approvals.
            </h1>
            <p className="mt-3 text-[13px] leading-6 text-ink-muted">
              The field app strips away dashboards so volunteers and organizers can respond to nearby requests, review payouts and approve spend in seconds.
            </p>
            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={() => quickLogin("organizer@warmconnect.demo")}
                disabled={Boolean(busy)}
                className="flex w-full items-center gap-3 rounded-2xl border border-sand bg-white p-4 text-left shadow-soft transition hover:border-pine-600 disabled:opacity-60"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-pine-700 text-white">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-semibold text-ink">Continue as organizer (demo)</span>
                  <span className="mt-0.5 block text-[11px] leading-4 text-ink-muted">
                    Nadia Osei · approve volunteers, requests and UPI payouts
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => quickLogin("donor@warmconnect.demo")}
                disabled={Boolean(busy)}
                className="flex w-full items-center gap-3 rounded-2xl border border-sand bg-white p-4 text-left shadow-soft transition hover:border-pine-600 disabled:opacity-60"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ember-500 text-white">
                  <HandCoins className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-semibold text-ink">Continue as volunteer (demo)</span>
                  <span className="mt-0.5 block text-[11px] leading-4 text-ink-muted">
                    Maya Thompson · nearby dispatch alerts & UPI payout requests
                  </span>
                </span>
              </button>
            </div>
            <p className="mt-4 flex items-start gap-1.5 text-[10.5px] leading-4 text-ink-muted">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Demo workspace only — the accounts, campaigns, approvals and UPI records are fictional and stored in this browser.
            </p>
          </div>
          {!nativeApp ? (
            <div className="mt-8 rounded-2xl border border-sand bg-cream/70 p-4">
              <p className="flex items-center gap-2 text-[11.5px] font-semibold text-ink">
                <Download className="h-4 w-4 text-pine-700" aria-hidden="true" />
                Install on Android
              </p>
              <p className="mt-1 text-[10.5px] leading-4 text-ink-muted">
                The WarmConnect Field APK opens this exact companion screen with native UPI intents and notification alerts.
              </p>
              <a
                href={`${import.meta.env.BASE_URL}downloads/WarmConnectField.apk`}
                download="WarmConnectField.apk"
                className="mt-2.5 inline-flex h-9 items-center gap-1.5 rounded-lg border border-sand bg-white px-3 text-[11.5px] font-semibold text-ink transition hover:bg-cream"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" /> Download APK
              </a>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  if (!isOrganizer && !linkedVolunteer) {
    return (
      <div className="min-h-screen bg-canvas">
        <div className="mx-auto flex min-h-screen w-full max-w-md flex-col px-5 py-8">
          <div className="flex items-center justify-between">
            <BrandMark />
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sand bg-white px-3 py-2 text-[11px] font-semibold text-ink"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Sign out
            </button>
          </div>
          <div className="mt-12 flex-1 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cream text-ink-muted">
              <Inbox className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="mt-4 text-xl font-semibold tracking-tight text-ink">No volunteer profile linked</h1>
            <p className="mx-auto mt-2 max-w-xs text-[12px] leading-5 text-ink-muted">
              This account ({currentUser.email}) is not linked to an approved volunteer record. Use the demo volunteer login to explore field alerts, or apply as a volunteer from the main site.
            </p>
            <Button variant="primary" className="mt-5" onClick={handleLogout}>
              Back to companion sign in
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const identityName = isOrganizer ? currentUser.name : linkedVolunteer?.name ?? currentUser.name;
  const identityRole = isOrganizer
    ? "Organizer · approvals"
    : `Volunteer · ${linkedVolunteer ? VOLUNTEER_ACTIVITIES.find((item) => item.value === linkedVolunteer.activity)?.label ?? linkedVolunteer.activity : ""}`;

  return (
    <div className="min-h-screen bg-canvas pb-24">
      <header className="sticky top-0 z-30 bg-pine-700 text-white shadow-lg">
        <div className="mx-auto w-full max-w-2xl px-4 pb-3 pt-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <BrandMark inverted showWordmark />
              <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-ember-200">
                Field
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="hidden text-right sm:block">
                <p className="text-[11.5px] font-semibold leading-4 text-white">{identityName}</p>
                <p className="text-[9.5px] leading-3 text-white/55">{identityRole}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white/80 transition hover:bg-white/20 hover:text-white"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          <p className="mt-2 text-[10px] text-white/55 sm:hidden">
            {identityName} · {identityRole}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-white/10 p-1" role="tablist" aria-label="Field companion sections">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "notifications"}
              onClick={() => setTab("notifications")}
              className={
                "relative flex h-10 items-center justify-center gap-2 rounded-lg text-[12.5px] font-semibold transition " +
                (tab === "notifications" ? "bg-white text-pine-700 shadow-sm" : "text-white/75 hover:text-white")
              }
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              Notifications
              {unreadNotifications.length > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-ember-500 px-1.5 text-[9.5px] font-bold text-white">
                  {unreadNotifications.length > 9 ? "9+" : unreadNotifications.length}
                </span>
              ) : null}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "approvals"}
              onClick={() => setTab("approvals")}
              className={
                "relative flex h-10 items-center justify-center gap-2 rounded-lg text-[12.5px] font-semibold transition " +
                (tab === "approvals" ? "bg-white text-pine-700 shadow-sm" : "text-white/75 hover:text-white")
              }
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              Approvals
              {approvalCount > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-ember-500 px-1.5 text-[9.5px] font-bold text-white">
                  {approvalCount > 9 ? "9+" : approvalCount}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl space-y-4 px-4 py-5">
        {tab === "notifications" ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Fast inbox</p>
                <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-ink">
                  {isOrganizer ? "Approvals & risk alerts" : "Nearby help & fund updates"}
                </h1>
              </div>
              {unreadNotifications.length > 0 ? (
                <button
                  type="button"
                  onClick={() => markNotificationsRead(unreadNotifications.map((item) => item.id))}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-sand bg-white px-2.5 text-[10.5px] font-semibold text-pine-700 transition hover:bg-cream"
                >
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" /> Mark all read
                </button>
              ) : null}
            </div>

            {notifications.length === 0 ? (
              <Card className="p-8 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cream text-ink-muted">
                  <Bell className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-3 text-[13px] font-semibold text-ink">You're all caught up</p>
                <p className="mx-auto mt-1 max-w-xs text-[11px] leading-5 text-ink-muted">
                  New nearby dispatches, approvals and risk alerts will appear here instantly.
                </p>
              </Card>
            ) : (
              <div className="space-y-2.5">
                {notifications.map((notification) => {
                  const dispatch =
                    !isOrganizer && notification.action === "accept_dispatch"
                      ? db.dispatches.find(
                          (item) =>
                            item.requestId === notification.entityId &&
                            item.volunteerId === notification.recipientId &&
                            item.status === "notified",
                        )
                      : undefined;
                  const payment =
                    notification.entityType === "payment" && notification.entityId
                      ? db.fundPayments.find((item) => item.id === notification.entityId)
                      : undefined;
                  const volunteer =
                    isOrganizer && notification.entityType === "volunteer" && notification.entityId
                      ? db.volunteers.find((item) => item.id === notification.entityId)
                      : undefined;
                  const request =
                    isOrganizer && notification.entityType === "request" && notification.entityId
                      ? db.requests.find((item) => item.id === notification.entityId)
                      : undefined;
                  const canReviewPayment =
                    isOrganizer &&
                    payment &&
                    (payment.status === "pending_approval" || payment.status === "flagged") &&
                    (notification.action === "approve_fund" || notification.action === "review_risk");
                  const canPay =
                    payment &&
                    payment.status === "approved" &&
                    notification.action === "pay_upi" &&
                    (isOrganizer || payment.volunteerId === linkedVolunteer?.id);
                  const canApproveVolunteer =
                    isOrganizer && notification.action === "approve_volunteer" && volunteer?.status === "pending";
                  const canReviewRequest =
                    isOrganizer &&
                    notification.action === "review_request" &&
                    request &&
                    (request.status === "submitted" || request.status === "under_review");
                  const isVolunteerDispatch = !isOrganizer && notification.action === "accept_dispatch" && dispatch;
                  return (
                    <Card
                      key={notification.id}
                      className={
                        "p-4 transition " +
                        (notification.read ? "" : "border-pine-200 bg-white shadow-soft")
                      }
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={
                            "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl " +
                            (notification.priority === "critical" || notification.kind === "risk"
                              ? "bg-[#FBEDEA] text-[#A32A1C]"
                              : notification.kind === "dispatch"
                                ? "bg-ember-50 text-ember-600"
                                : notification.kind === "fund"
                                  ? "bg-pine-50 text-pine-700"
                                  : "bg-cream text-ink-muted")
                          }
                        >
                          {notification.kind === "risk" ? (
                            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                          ) : notification.kind === "dispatch" ? (
                            <MapPin className="h-4 w-4" aria-hidden="true" />
                          ) : notification.kind === "fund" ? (
                            <Wallet className="h-4 w-4" aria-hidden="true" />
                          ) : notification.kind === "approval" ? (
                            <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Bell className="h-4 w-4" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className={"text-[13px] leading-5 text-ink " + (notification.read ? "font-medium" : "font-semibold")}>
                              {notification.title}
                            </p>
                            {!notification.read ? (
                              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-ember-500" aria-label="Unread" />
                            ) : null}
                          </div>
                          <p className="mt-1 text-[11.5px] leading-[1.5] text-ink-muted">{notification.body}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-ink-muted">
                            <span className="rounded-full bg-cream px-2 py-0.5 font-semibold uppercase tracking-[0.06em]">
                              {notification.kind}
                            </span>
                            <span>{timeAgo(notification.createdAt)}</span>
                            {notification.audience === "volunteer" ? (
                              <span className="rounded-full bg-ember-50 px-2 py-0.5 font-semibold text-ember-700">
                                Volunteer alert
                              </span>
                            ) : null}
                          </div>

                          {(isVolunteerDispatch || canReviewPayment || canPay || canApproveVolunteer || canReviewRequest || notification.action === "accept_dispatch") ? (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {isVolunteerDispatch ? (
                                <>
                                  <Button
                                    size="sm"
                                    variant="primary"
                                    onClick={() => {
                                      markNotificationRead(notification.id, true);
                                      respondDispatch(dispatch?.id, true, notification.id);
                                    }}
                                    leadingIcon={<Check className="h-3.5 w-3.5" />}
                                  >
                                    Accept dispatch
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleDispatch(notification, false)}
                                  >
                                    Decline
                                  </Button>
                                </>
                              ) : null}

                              {canApproveVolunteer && volunteer ? (
                                <>
                                  <Button
                                    size="sm"
                                    variant="primary"
                                    onClick={() => {
                                      decideVolunteer(volunteer.id, true);
                                      markNotificationRead(notification.id, true);
                                    }}
                                    leadingIcon={<UserCheck className="h-3.5 w-3.5" />}
                                  >
                                    Approve {volunteer.name.split(" ")[0]}
                                  </Button>
                                  <Button size="sm" variant="outline" onClick={() => decideVolunteer(volunteer.id, false)}>
                                    Decline
                                  </Button>
                                </>
                              ) : null}

                              {canReviewRequest && request ? (
                                <>
                                  <Button
                                    size="sm"
                                    variant="primary"
                                    onClick={() => {
                                      approveRequest(request.id, true);
                                      markNotificationRead(notification.id, true);
                                    }}
                                  >
                                    Approve request
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      approveRequest(request.id, false);
                                      markNotificationRead(notification.id, true);
                                    }}
                                  >
                                    Decline
                                  </Button>
                                </>
                              ) : null}

                              {canReviewPayment && payment ? (
                                <>
                                  <Button
                                    size="sm"
                                    variant="primary"
                                    onClick={() => {
                                      decidePayout(payment, "approve");
                                      markNotificationRead(notification.id, true);
                                    }}
                                  >
                                    {payment.status === "flagged" ? "Approve override" : "Approve payout"}
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      decidePayout(payment, "reject");
                                      markNotificationRead(notification.id, true);
                                    }}
                                  >
                                    Reject
                                  </Button>
                                </>
                              ) : null}

                              {canPay && payment ? (
                                <Button
                                  size="sm"
                                  variant="primary"
                                  onClick={() => {
                                    markNotificationRead(notification.id, true);
                                    setPayingPaymentId(payment.id);
                                  }}
                                  leadingIcon={<HandCoins className="h-3.5 w-3.5" />}
                                >
                                  Pay via UPI
                                </Button>
                              ) : null}
                            </div>
                          ) : !notification.read ? (
                            <button
                              type="button"
                              onClick={() => markNotificationRead(notification.id, true)}
                              className="mt-2.5 text-[10.5px] font-semibold text-pine-700 hover:underline"
                            >
                              Mark as read
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}

            {!isOrganizer && openDispatches.length > 0 ? (
              <button
                type="button"
                onClick={() => setTab("approvals")}
                className="flex w-full items-center justify-between rounded-xl border border-ember-200 bg-ember-50 px-4 py-3 text-left"
              >
                <span className="text-[11.5px] font-semibold text-ember-700">
                  {openDispatches.length} nearby dispatch invite{openDispatches.length === 1 ? "" : "s"} awaiting your response
                </span>
                <span className="text-[11px] font-semibold text-ember-700">Open approvals →</span>
              </button>
            ) : null}
          </>
        ) : null}

        {tab === "approvals" && isOrganizer ? (
          <>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Approval queue</p>
              <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-ink">Approve in a tap</h1>
              <p className="mt-1 text-[11px] leading-5 text-ink-muted">
                Requests auto-notify nearby volunteers once approved. Flagged payouts stay blocked until you approve an override or reject them.
              </p>
            </div>

            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-[12px] font-semibold text-ink">Fund payouts ({reviewPayouts.length})</h2>
                <Badge tone={db.fundPayments.filter((p) => p.status === "flagged").length ? "danger" : "neutral"}>
                  {db.fundPayments.filter((p) => p.status === "flagged").length} flagged
                </Badge>
              </div>
              {reviewPayouts.length === 0 ? (
                <Card className="p-4 text-[11px] text-ink-muted">No payouts awaiting action.</Card>
              ) : (
                reviewPayouts.map((payment) => (
                  <Card key={payment.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={statusMeta[payment.status].tone} dot>
                            {statusMeta[payment.status].label}
                          </Badge>
                          <Badge tone={riskBadgeTone(payment.riskScore)}>Risk {payment.riskScore}/100</Badge>
                        </div>
                        <p className="mt-2 text-[13px] font-semibold text-ink">
                          {formatCurrency(payment.amount)} → {payment.payeeName}
                        </p>
                        <p className="mt-0.5 font-mono text-[10.5px] text-ink-muted">{payment.upiId}</p>
                        <p className="mt-1.5 text-[11px] leading-4 text-ink-600">{payment.purpose}</p>
                        <p className="mt-1 text-[10px] text-ink-muted">
                          {payment.volunteerName} · {payment.receiptRef ? `Receipt ${payment.receiptRef}` : "No receipt attached"} · {timeAgo(payment.createdAt)}
                        </p>
                      </div>
                      <p className="shrink-0 font-mono text-[9.5px] text-ink-muted">{payment.reference}</p>
                    </div>
                    {payment.riskReasons.length > 0 && payment.status !== "approved" ? (
                      <ul className="mt-2.5 space-y-1 rounded-xl bg-[#FDF6F5] p-2.5">
                        {payment.riskReasons.slice(0, 4).map((reason) => (
                          <li key={reason} className="flex items-start gap-1.5 text-[10px] leading-4 text-[#8E2A1F]">
                            <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                            {reason}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {payment.status === "approved" ? (
                        <>
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => setPayingPaymentId(payment.id)}
                            leadingIcon={<HandCoins className="h-3.5 w-3.5" />}
                          >
                            Pay via UPI
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => decidePayout(payment, "reject")}>
                            Cancel payout
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => decidePayout(payment, "approve")}
                            leadingIcon={<Check className="h-3.5 w-3.5" />}
                          >
                            {payment.status === "flagged" ? "Approve override" : "Approve payout"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => decidePayout(payment, "reject")}
                            leadingIcon={<X className="h-3.5 w-3.5" />}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                    </div>
                  </Card>
                ))
              )}
            </section>

            <section className="space-y-2.5">
              <h2 className="text-[12px] font-semibold text-ink">Volunteer applications ({pendingVolunteers.length})</h2>
              {pendingVolunteers.length === 0 ? (
                <Card className="p-4 text-[11px] text-ink-muted">No volunteer applications waiting.</Card>
              ) : (
                pendingVolunteers.map((volunteer) => (
                  <Card key={volunteer.id} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[13px] font-semibold text-ink">{volunteer.name}</p>
                        <p className="mt-0.5 text-[10.5px] text-ink-muted">
                          {VOLUNTEER_ACTIVITIES.find((item) => item.value === volunteer.activity)?.label ?? volunteer.activity} · {volunteer.location}
                        </p>
                        <p className="mt-1 text-[10.5px] text-ink-muted">{volunteer.availability}</p>
                        {volunteer.skills ? (
                          <p className="mt-1 text-[10.5px] leading-4 text-ink-600">{volunteer.skills}</p>
                        ) : null}
                      </div>
                      <Badge tone="amber">Pending</Badge>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => decideVolunteer(volunteer.id, true)}
                        leadingIcon={<UserCheck className="h-3.5 w-3.5" />}
                      >
                        Approve volunteer
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => decideVolunteer(volunteer.id, false)}>
                        Decline
                      </Button>
                    </div>
                  </Card>
                ))
              )}
            </section>

            <section className="space-y-2.5">
              <h2 className="text-[12px] font-semibold text-ink">Requests awaiting approval ({pendingRequests.length})</h2>
              {pendingRequests.length === 0 ? (
                <Card className="p-4 text-[11px] text-ink-muted">No requests waiting for review.</Card>
              ) : (
                pendingRequests.map((request) => (
                  <Card key={request.id} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[10.5px] font-semibold text-ember-600">{request.id}</span>
                          <Badge tone={request.urgency === "critical" ? "danger" : request.urgency === "high" ? "amber" : "neutral"}>
                            {URGENCY_META[request.urgency].label}
                          </Badge>
                          <Badge tone="info">{REQUEST_STATUS_META[request.status].label}</Badge>
                        </div>
                        <p className="mt-1.5 text-[12.5px] font-semibold text-ink">
                          {requestCategoryLabels(request)} · {request.peopleCount} {request.peopleCount === 1 ? "person" : "people"}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-ink-muted">
                          <MapPin className="h-3 w-3" aria-hidden="true" /> {request.location} · {request.fullName} · {timeAgo(request.createdAt)}
                        </p>
                        <p className="mt-1.5 line-clamp-3 text-[11px] leading-4 text-ink-600">{request.description}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => approveRequest(request.id, true)}
                        leadingIcon={<Check className="h-3.5 w-3.5" />}
                      >
                        Approve & notify volunteer
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => approveRequest(request.id, false)}>
                        Decline
                      </Button>
                    </div>
                  </Card>
                ))
              )}
            </section>
          </>
        ) : null}

        {tab === "approvals" && !isOrganizer && linkedVolunteer ? (
          <>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Your actions</p>
              <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-ink">Dispatch & UPI payouts</h1>
              <p className="mt-1 text-[11px] leading-5 text-ink-muted">
                Accept nearby requests while the automation handles matching. When an organizer approves your payout request, send it to the vendor via UPI and record the reference.
              </p>
            </div>

            <section className="space-y-2.5">
              <h2 className="text-[12px] font-semibold text-ink">Nearby dispatch invites ({openDispatches.length})</h2>
              {openDispatches.length === 0 ? (
                <Card className="p-4 text-[11px] text-ink-muted">
                  No open dispatch invites right now. You'll get a notification when a nearby request matches your activity and availability.
                </Card>
              ) : (
                openDispatches.map((dispatch) => {
                  const request = db.requests.find((item) => item.id === dispatch.requestId);
                  if (!request) return null;
                  return (
                    <Card key={dispatch.id} className="border-ember-200 p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10.5px] font-semibold text-ember-600">{request.id}</span>
                        <Badge tone={request.urgency === "critical" ? "danger" : request.urgency === "high" ? "amber" : "info"}>
                          {URGENCY_META[request.urgency].label} urgency
                        </Badge>
                        <Badge tone="neutral">{dispatch.distanceKm.toFixed(1)} km away</Badge>
                      </div>
                      <p className="mt-2 text-[13px] font-semibold text-ink">{requestCategoryLabels(request)}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-muted">
                        <MapPin className="h-3 w-3" aria-hidden="true" /> {request.location} · match score {dispatch.matchScore}
                      </p>
                      <p className="mt-1 text-[10.5px] leading-4 text-ink-muted">{dispatch.reason}</p>
                      <p className="mt-2 line-clamp-3 rounded-xl bg-cream/60 p-2.5 text-[11px] leading-4 text-ink-600">
                        {request.description}
                      </p>
                      <div className="mt-3 flex gap-2">
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => respondDispatch(dispatch.id, true)}
                          leadingIcon={<Check className="h-3.5 w-3.5" />}
                        >
                          Accept dispatch
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => respondDispatch(dispatch.id, false)}
                        >
                          Decline
                        </Button>
                      </div>
                    </Card>
                  );
                })
              )}
            </section>

            <section className="space-y-2.5">
              <h2 className="text-[12px] font-semibold text-ink">Approved payouts ready to send ({approvedVolunteerPayouts.length})</h2>
              {approvedVolunteerPayouts.length === 0 ? (
                <Card className="p-4 text-[11px] text-ink-muted">
                  No approved payouts waiting to be paid via UPI.
                </Card>
              ) : (
                approvedVolunteerPayouts.map((payment) => (
                  <Card key={payment.id} className="border-pine-200 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Badge tone="info" dot>Approved · ready to pay</Badge>
                        <p className="mt-2 text-[13px] font-semibold text-ink">
                          {formatCurrency(payment.amount)} → {payment.payeeName}
                        </p>
                        <p className="mt-0.5 font-mono text-[10.5px] text-ink-muted">{payment.upiId}</p>
                        <p className="mt-1 text-[11px] leading-4 text-ink-600">{payment.purpose}</p>
                        <p className="mt-1 text-[10px] text-ink-muted">
                          {payment.reference} · {payment.receiptRef ? `Receipt ${payment.receiptRef}` : "No receipt attached"}
                        </p>
                      </div>
                    </div>
                    <Button
                      className="mt-3"
                      size="sm"
                      variant="primary"
                      onClick={() => setPayingPaymentId(payment.id)}
                      leadingIcon={<HandCoins className="h-3.5 w-3.5" />}
                    >
                      Pay via UPI
                    </Button>
                  </Card>
                ))
              )}
            </section>

            <section>
              <Card className="p-4 sm:p-5">
                <div className="mb-3 flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-pine-50 text-pine-700">
                    <HandCoins className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-[13px] font-semibold text-ink">Request funds for campaign essentials</h2>
                    <p className="text-[10px] text-ink-muted">Every request is screened and visible to organizers.</p>
                  </div>
                </div>
                <FundPayoutForm volunteer={linkedVolunteer} compact />
              </Card>
            </section>

            <section className="space-y-2.5">
              <h2 className="text-[12px] font-semibold text-ink">Your payout records ({volunteerPaymentHistory.length})</h2>
              {volunteerPaymentHistory.length === 0 ? (
                <Card className="p-4 text-[11px] text-ink-muted">No payout requests yet.</Card>
              ) : (
                volunteerPaymentHistory.slice(0, 10).map((payment) => (
                  <Card key={payment.id} className="p-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold text-ink">
                          {formatCurrency(payment.amount)} · {payment.payeeName}
                        </p>
                        <p className="mt-0.5 text-[10px] text-ink-muted">
                          {payment.reference} · {formatDate(payment.createdAt)} · risk {payment.riskScore}/100
                        </p>
                        <p className="mt-1 line-clamp-2 text-[10.5px] leading-4 text-ink-muted">{payment.purpose}</p>
                        {payment.upiReference ? (
                          <p className="mt-1 text-[10px] text-pine-700">UPI ref {payment.upiReference}</p>
                        ) : null}
                      </div>
                      <Badge tone={statusMeta[payment.status].tone} dot>
                        {statusMeta[payment.status].label}
                      </Badge>
                    </div>
                  </Card>
                ))
              )}
            </section>
          </>
        ) : null}
      </main>

      <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-sand bg-white/95 px-4 py-2.5 backdrop-blur">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-3 text-[10px] text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-pine-700" aria-hidden="true" />
            WarmConnect Field · demo companion
          </span>
          {!nativeApp ? (
            <a
              href={`${import.meta.env.BASE_URL}downloads/WarmConnectField.apk`}
              download="WarmConnectField.apk"
              className="inline-flex items-center gap-1 font-semibold text-pine-700 hover:underline"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" /> Android APK
            </a>
          ) : null}
        </div>
      </footer>

      <UpiPayModal payment={payingPayment} onClose={() => setPayingPaymentId(null)} />
    </div>
  );
}
