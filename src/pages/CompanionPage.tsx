import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  Check,
  CheckCheck,
  ChevronRight,
  ClipboardCheck,
  Download,
  HandCoins,
  Inbox,
  LogOut,
  MapPin,
  Phone,
  ShieldCheck,
  Smartphone,
  UserCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import type { Campaign } from "../types";
import type { CampaignStats, OrganizerVolunteerApplication } from "../lib/selectors";
import { useStore } from "../context/StoreContext";
import { useToast } from "../context/ToastContext";
import { dashboardNotifications, NOTIFICATION_KIND_LABELS, notificationTarget, priorityRank } from "../lib/notifications";
import {
  campaignStats,
  organizerCampaigns,
  organizerVolunteerApplications,
} from "../lib/selectors";
import { VOLUNTEER_APPLICATION_STATUS_META } from "../lib/constants";
import { formatCurrency, formatDate, formatDateTime, timeAgo } from "../lib/utils";
import { sendNativeNotification } from "../lib/upi";
import { BrandMark } from "../components/layout/BrandMark";
import {
  Badge,
  Button,
  Card,
  Modal,
  Progress,
  Textarea,
  type BadgeTone,
} from "../components/ui";
import {
  CampaignStatusBadge,
  VolunteerApplicationStatusBadge,
} from "../components/domain/StatusBadges";

type CompanionTab = "inbox" | "volunteers" | "campaigns";

interface CampaignAlert {
  id: string;
  tone: BadgeTone;
  title: string;
  body: string;
}

function campaignAlerts(campaign: Campaign, stats: CampaignStats): CampaignAlert[] {
  const alerts: CampaignAlert[] = [];
  if (stats.pendingVolunteerApplications > 0) {
    alerts.push({
      id: "volunteers",
      tone: "amber",
      title: `${stats.pendingVolunteerApplications} volunteer application${stats.pendingVolunteerApplications === 1 ? "" : "s"} waiting`,
      body: `Review applicants for ${campaign.title} from the Volunteers tab.`,
    });
  }
  if (stats.poolBalance <= 0) {
    alerts.push({
      id: "pool-empty",
      tone: "danger",
      title: "Campaign pool is empty",
      body: "Record no new expenses until donations or ad funding replenish the pool.",
    });
  }
  if (campaign.status === "active" && stats.daysLeft > 0 && stats.daysLeft <= 7) {
    alerts.push({
      id: "closing",
      tone: "amber",
      title: `Closes in ${stats.daysLeft} day${stats.daysLeft === 1 ? "" : "s"}`,
      body: `Post a final update and reconcile expenses before ${formatDate(campaign.closesAt)}.`,
    });
  }
  if (campaign.status === "active" && stats.views === 0) {
    alerts.push({
      id: "no-ads",
      tone: "info",
      title: "No qualified ad views yet",
      body: "When an advertiser runs a campaign pool, 97% of each qualified view is credited here.",
    });
  }
  if (campaign.status === "paused") {
    alerts.push({
      id: "paused",
      tone: "neutral",
      title: "Campaign is paused",
      body: "Resume the campaign from the organizer workspace when you are ready to accept support.",
    });
  }
  return alerts;
}

function ReviewVolunteerModal({
  application,
  onClose,
}: {
  application: OrganizerVolunteerApplication;
  onClose: () => void;
}) {
  const { reviewVolunteerApplication } = useStore();
  const { success, error: toastError } = useToast();
  const [note, setNote] = useState(application.reviewNote ?? "");
  const pending = application.status === "pending";

  function decide(decision: "approved" | "declined") {
    const result = reviewVolunteerApplication(application.id, decision, note);
    if (!result.ok) {
      toastError("Couldn't review application", result.error);
      return;
    }
    success(
      decision === "approved" ? "Volunteer approved" : "Application declined",
      decision === "approved"
        ? `${application.name} was approved for ${application.campaignTitle}. They will see next steps in their dashboard.`
        : `${application.name}'s application for ${application.campaignTitle} was marked not selected.`,
    );
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Volunteer application · ${application.name}`}
      description={`${application.campaignTitle} · applied ${formatDate(application.createdAt)}`}
      size="lg"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
          {pending ? (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="danger"
                onClick={() => decide("declined")}
                leadingIcon={<X className="h-4 w-4" aria-hidden="true" />}
              >
                Decline
              </Button>
              <Button
                type="button"
                variant="accent"
                onClick={() => decide("approved")}
                leadingIcon={<Check className="h-4 w-4" aria-hidden="true" />}
              >
                Approve volunteer
              </Button>
            </div>
          ) : null}
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <VolunteerApplicationStatusBadge status={application.status} />
          {application.reviewedBy ? (
            <span className="text-[11px] text-ink-muted">
              Reviewed by {application.reviewedBy}
              {application.updatedAt ? ` · ${formatDateTime(application.updatedAt)}` : ""}
            </span>
          ) : null}
        </div>

        <dl className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-sand bg-cream/40 p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
              Contact
            </dt>
            <dd className="mt-1 text-[12.5px] font-semibold text-ink">{application.name}</dd>
            <dd className="mt-0.5 text-[11px] text-ink-muted">{application.email}</dd>
            <dd className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-muted">
              <Phone className="h-3 w-3" aria-hidden="true" /> {application.phone}
            </dd>
            <dd className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-muted">
              <MapPin className="h-3 w-3" aria-hidden="true" /> {application.location}
            </dd>
          </div>
          <div className="rounded-xl border border-sand bg-cream/40 p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
              Availability & skills
            </dt>
            <dd className="mt-1 text-[11.5px] leading-5 text-ink-600">{application.availability}</dd>
            <dd className="mt-1 text-[11.5px] leading-5 text-ink-600">
              {application.skills || "No specific skills listed."}
            </dd>
          </div>
        </dl>

        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
            Why they want to help
          </p>
          <p className="mt-1 text-[12px] leading-5 text-ink-600">{application.motivation}</p>
        </div>

        {pending ? (
          <div className="border-t border-sand pt-4">
            <Textarea
              label="Note to volunteer (optional)"
              rows={2}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="e.g. Thanks! Please arrive at the Riverside depot at 9am Saturday."
              hint="Saved with the decision and shown in the volunteer's dashboard."
            />
          </div>
        ) : application.reviewNote ? (
          <div className="rounded-xl border border-sand bg-white px-3.5 py-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
              Review note
            </p>
            <p className="mt-1 text-[11.5px] leading-5 text-ink-600">{application.reviewNote}</p>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}

export function CompanionPage() {
  const {
    db,
    currentUser,
    login,
    logout,
    markNotificationRead,
    markNotificationsRead,
  } = useStore();
  const { error, info } = useToast();
  const [tab, setTab] = useState<CompanionTab>("inbox");
  const [busy, setBusy] = useState<string | null>(null);
  const [selectedApplicationId, setSelectedApplicationId] = useState<string | null>(null);
  const seenNotificationIds = useRef<Set<string> | null>(null);
  const nativeApp = typeof window !== "undefined" && Boolean(window.AndroidField);

  useEffect(() => {
    const previous = document.title;
    document.title = "WarmConnect Field — organizer companion";
    return () => {
      document.title = previous;
    };
  }, []);

  const isOrganizer = currentUser?.role === "organizer";

  const notifications = useMemo(() => {
    if (!currentUser || !isOrganizer) return [];
    return dashboardNotifications(db, currentUser)
      .filter((notification) => notification.audience === "organizer")
      .sort(
        (a, b) =>
          priorityRank(a.priority) - priorityRank(b.priority) ||
          b.createdAt.localeCompare(a.createdAt),
      );
  }, [db, currentUser, isOrganizer]);

  const unreadNotifications = notifications.filter((notification) => !notification.read);

  const applications = useMemo(
    () => (isOrganizer ? organizerVolunteerApplications(db, currentUser?.id) : []),
    [db, isOrganizer, currentUser],
  );
  const pendingApplications = applications.filter((app) => app.status === "pending");
  const selectedApplication =
    applications.find((app) => app.id === selectedApplicationId) ?? null;

  const campaignRows = useMemo(() => {
    if (!isOrganizer || !currentUser) return [];
    return organizerCampaigns(db, currentUser.id).map((campaign) => ({
      campaign,
      stats: campaignStats(db, campaign),
    }));
  }, [db, isOrganizer, currentUser]);

  const alerts = useMemo(
    () =>
      campaignRows.flatMap(({ campaign, stats }) =>
        campaignAlerts(campaign, stats).map((alert) => ({
          ...alert,
          campaignId: campaign.id,
          campaignTitle: campaign.title,
        })),
      ),
    [campaignRows],
  );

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

  async function quickLogin() {
    setBusy("organizer");
    const result = await login("organizer@warmconnect.demo", "demo1234");
    setBusy(null);
    if (!result.ok) {
      error("Demo sign-in failed", result.error);
      return;
    }
    info("Signed in", `${result.data.name} · organizer field mode`);
  }

  function handleLogout() {
    logout();
    setTab("inbox");
    setSelectedApplicationId(null);
    seenNotificationIds.current = null;
  }

  function openApplication(applicationId: string, notificationId?: string) {
    setSelectedApplicationId(applicationId);
    setTab("volunteers");
    if (notificationId) markNotificationRead(notificationId, true);
  }

  if (!currentUser) {
    return (
      <div className="bg-hero-mesh min-h-screen">
        <div className="mx-auto flex min-h-screen w-full max-w-md flex-col px-5 py-8">
          <div className="flex items-center justify-between">
            <BrandMark />
            <Badge tone="info">
              <Smartphone className="h-3 w-3" aria-hidden="true" /> Field kit
            </Badge>
          </div>
          <div className="mt-10 flex-1 animate-fade-up">
            <p className="eyebrow">Organizer field companion</p>
            <h1 className="mt-2 text-[30px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink">
              Approve volunteers and watch your pool <span className="text-gradient-warm">from the field.</span>
            </h1>
            <p className="mt-3 text-[13px] leading-6 text-ink-muted">
              A stripped-back companion for head organizers: campaign alerts, campaign-scoped
              volunteer applications, pool balances and notifications. No donor or advertiser tools
              here.
            </p>
            <div className="stagger-in mt-6 space-y-3">
              <button
                type="button"
                onClick={quickLogin}
                disabled={Boolean(busy)}
                className="group interactive-tile flex w-full items-center gap-3 rounded-2xl border border-ink/12 bg-gradient-to-br from-white via-white to-pine-50/60 p-4 text-left shadow-soft hover:border-pine-500 hover:shadow-lift disabled:cursor-wait disabled:opacity-60"
              >
                <span className="icon-tile h-10 w-10 rounded-xl border border-pine-800/50 bg-gradient-to-b from-pine-600 to-pine-800 text-white shadow-button">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-semibold text-ink">
                    Continue as organizer (demo)
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-4 text-ink-muted">
                    Nadia Osei · volunteer approvals, pool alerts, campaign status
                  </span>
                </span>
              </button>
              <Link
                to="/login"
                className="group interactive-tile flex w-full items-center gap-3 rounded-2xl border border-ink/12 bg-gradient-to-br from-white via-white to-ember-50/50 p-4 text-left shadow-soft hover:border-ember-400 hover:shadow-lift"
              >
                <span className="icon-tile h-10 w-10 rounded-xl bg-gradient-to-br from-ember-100 to-ember-200/80 text-ember-700 ring-ember-200">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-semibold text-ink">
                    Sign in with another account
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-4 text-ink-muted">
                    Newly approved organizers use their email and demo password demo1234.
                  </span>
                </span>
              </Link>
            </div>
            <p className="mt-4 flex items-start gap-1.5 text-[10.5px] leading-4 text-ink-muted">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Demo workspace only — accounts, campaigns, applications and pool records are
              fictional and stored in this browser.
            </p>
          </div>
          {!nativeApp ? (
          <div className="surface-color mt-8 rounded-2xl border border-sand bg-cream/70 p-4 shadow-paper">
            <p className="flex items-center gap-2 text-[11.5px] font-semibold text-ink">
              <span className="icon-tile h-7 w-7 rounded-lg bg-white text-pine-700 ring-sand">
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              Install on Android
            </p>
            <p className="mt-1 text-[10.5px] leading-4 text-ink-muted">
              The WarmConnect Field APK opens this organizer companion with native notification
              alerts via the Android wrapper.
            </p>
            <a
              href={`${import.meta.env.BASE_URL}downloads/WarmConnectField.apk`}
              download="WarmConnectField.apk"
              className="mt-2.5 inline-flex h-9 items-center gap-1.5 rounded-lg border border-pine-800/40 bg-gradient-to-b from-pine-600 to-pine-800 px-3.5 text-[11.5px] font-semibold text-white shadow-button transition duration-200 hover:-translate-y-0.5 hover:shadow-button-hover active:translate-y-px active:shadow-button-active"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" /> Download APK
            </a>
          </div>
          ) : null}
        </div>
      </div>
    );
  }

  if (!isOrganizer) {
    return (
      <div className="min-h-screen bg-canvas">
        <div className="mx-auto flex min-h-screen w-full max-w-md flex-col px-5 py-8">
          <div className="flex items-center justify-between">
            <BrandMark />
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-ink/15 bg-gradient-to-b from-white to-cream/60 px-3 py-2 text-[11px] font-semibold text-ink shadow-button-outline transition duration-200 hover:-translate-y-0.5 hover:border-pine-500 hover:text-pine-700 active:translate-y-px"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Sign out
            </button>
          </div>
          <div className="mt-12 flex-1 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cream text-ink-muted">
              <Inbox className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="mt-4 text-xl font-semibold tracking-tight text-ink">
              Field kit is for head organizers
            </h1>
            <p className="mx-auto mt-2 max-w-xs text-[12px] leading-5 text-ink-muted">
              Signed in as {currentUser.email} ({currentUser.role}). Sign in with a head organizer
              account to approve campaign volunteers and check pool alerts on the go.
            </p>
            <Button variant="primary" className="mt-5" onClick={handleLogout}>
              Back to companion sign in
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const pendingAlertCount = pendingApplications.length;
  const reviewCount = pendingAlertCount;
  const actionCount = reviewCount;

  return (
    <div className="min-h-screen bg-canvas pb-24">
      <header className="bg-pine-glow sticky top-0 z-30 text-white shadow-lg">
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
                <p className="text-[11.5px] font-semibold leading-4 text-white">
                  {currentUser.name}
                </p>
                <p className="text-[9.5px] leading-3 text-white/55">Head organizer</p>
              </div>
              <Link
                to="/organizer"
                className="hidden h-9 items-center rounded-lg border border-white/20 bg-white/10 px-3 text-[10.5px] font-semibold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/20 hover:text-white active:translate-y-px sm:inline-flex"
              >
                Full workspace
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white/85 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-white/20 hover:text-white active:translate-y-px active:scale-95"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          <p className="mt-2 text-[10px] text-white/55 sm:hidden">
            {currentUser.name} · Head organizer
          </p>
          <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-black/15 p-1 shadow-[inset_0_1px_2px_rgba(0,0,0,0.25)]" role="tablist" aria-label="Field companion sections">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "inbox"}
              onClick={() => setTab("inbox")}
              className={
                "relative flex h-10 items-center justify-center gap-1.5 rounded-lg text-[11.5px] font-semibold transition-all duration-200 active:scale-[0.97] sm:text-[12.5px] " +
                (tab === "inbox"
                  ? "bg-gradient-to-b from-white to-cream text-pine-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_rgba(0,0,0,0.28)] ring-1 ring-white/60"
                  : "text-white/75 hover:bg-white/10 hover:text-white")
              }
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              Inbox
              {unreadNotifications.length > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-white/40 bg-gradient-to-b from-ember-400 to-ember-600 px-1.5 text-[9.5px] font-bold text-white shadow-sm">
                  {unreadNotifications.length > 9 ? "9+" : unreadNotifications.length}
                </span>
              ) : null}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "volunteers"}
              onClick={() => setTab("volunteers")}
              className={
                "relative flex h-10 items-center justify-center gap-1.5 rounded-lg text-[11.5px] font-semibold transition-all duration-200 active:scale-[0.97] sm:text-[12.5px] " +
                (tab === "volunteers"
                  ? "bg-gradient-to-b from-white to-cream text-pine-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_rgba(0,0,0,0.28)] ring-1 ring-white/60"
                  : "text-white/75 hover:bg-white/10 hover:text-white")
              }
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              Volunteers
              {pendingApplications.length > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-white/40 bg-gradient-to-b from-ember-400 to-ember-600 px-1.5 text-[9.5px] font-bold text-white shadow-sm">
                  {pendingApplications.length > 9 ? "9+" : pendingApplications.length}
                </span>
              ) : null}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "campaigns"}
              onClick={() => setTab("campaigns")}
              className={
                "relative flex h-10 items-center justify-center gap-1.5 rounded-lg text-[11.5px] font-semibold transition-all duration-200 active:scale-[0.97] sm:text-[12.5px] " +
                (tab === "campaigns"
                  ? "bg-gradient-to-b from-white to-cream text-pine-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_rgba(0,0,0,0.28)] ring-1 ring-white/60"
                  : "text-white/75 hover:bg-white/10 hover:text-white")
              }
            >
              <Wallet className="h-4 w-4" aria-hidden="true" />
              Campaigns
              {alerts.length > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-white/40 bg-gradient-to-b from-ember-400 to-ember-600 px-1.5 text-[9.5px] font-bold text-white shadow-sm">
                  {alerts.length > 9 ? "9+" : alerts.length}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl space-y-4 px-4 py-5">
        {tab === "inbox" ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                  Fast inbox
                </p>
                <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-ink">
                  Organizer alerts
                </h1>
              </div>
              {unreadNotifications.length > 0 ? (
                <button
                  type="button"
                  onClick={() =>
                    markNotificationsRead(unreadNotifications.map((item) => item.id))
                  }
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-ink/15 bg-gradient-to-b from-white to-cream/60 px-2.5 text-[10.5px] font-semibold text-pine-700 shadow-button-outline transition duration-200 hover:-translate-y-0.5 hover:border-pine-500 hover:shadow-button-outline-hover active:translate-y-px"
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
                  New volunteer applications, donations, ad funding and campaign alerts will
                  appear here.
                </p>
              </Card>
            ) : (
              <div className="stagger-in space-y-2.5">
                {notifications.map((notification) => {
                  const volunteerApplication =
                    notification.entityType === "volunteer_application" && notification.entityId
                      ? applications.find((app) => app.id === notification.entityId)
                      : undefined;
                  const canReviewVolunteer =
                    notification.action === "review_volunteer" &&
                    volunteerApplication?.status === "pending";
                  const target = notificationTarget(notification, currentUser.role);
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
                            (notification.priority === "critical"
                              ? "bg-[#FBEDEA] text-[#A32A1C]"
                              : notification.kind === "application"
                                ? "bg-ember-50 text-ember-600"
                                : notification.kind === "fund"
                                  ? "bg-pine-50 text-pine-700"
                                  : "bg-cream text-ink-muted")
                          }
                        >
                          {notification.kind === "volunteer" ||
                          notification.kind === "application" ? (
                            <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                          ) : notification.kind === "fund" ? (
                            <Wallet className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Bell className="h-4 w-4" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p
                              className={
                                "text-[13px] leading-5 text-ink " +
                                (notification.read ? "font-medium" : "font-semibold")
                              }
                            >
                              {notification.title}
                            </p>
                            {!notification.read ? (
                              <span
                                className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-ember-500"
                                aria-label="Unread"
                              />
                            ) : null}
                          </div>
                          <p className="mt-1 text-[11.5px] leading-[1.5] text-ink-muted">
                            {notification.body}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-ink-muted">
                            <span className="rounded-full bg-cream px-2 py-0.5 font-semibold uppercase tracking-[0.06em]">
                              {NOTIFICATION_KIND_LABELS[notification.kind]}
                            </span>
                            <span>{timeAgo(notification.createdAt)}</span>
                          </div>

                          {canReviewVolunteer && volunteerApplication ? (
                            <div className="mt-3 flex flex-wrap gap-2">
                              <Button
                                size="sm"
                                variant="primary"
                                onClick={() =>
                                  openApplication(volunteerApplication.id, notification.id)
                                }
                                leadingIcon={<UserCheck className="h-3.5 w-3.5" aria-hidden="true" />}
                              >
                                Review {volunteerApplication.name.split(" ")[0]}
                              </Button>
                            </div>
                          ) : target ? (
                            <div className="mt-3 flex flex-wrap gap-2">
                              <Link
                                to={target}
                                onClick={() => markNotificationRead(notification.id, true)}
                                className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-pine-700 hover:underline"
                              >
                                Open in workspace
                                <ChevronRight className="h-3 w-3" aria-hidden="true" />
                              </Link>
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

            {alerts.length > 0 ? (
              <button
                type="button"
                onClick={() => setTab("campaigns")}
                className="flex w-full items-center justify-between rounded-xl border border-ember-200 bg-ember-50 px-4 py-3 text-left"
              >
                <span className="text-[11.5px] font-semibold text-ember-700">
                  {alerts.length} campaign alert{alerts.length === 1 ? "" : "s"} need a look
                </span>
                <span className="shrink-0 text-[11px] font-semibold text-ember-700">
                  Open campaigns →
                </span>
              </button>
            ) : null}
          </>
        ) : null}

        {tab === "volunteers" ? (
          <>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                Campaign-scoped volunteers
              </p>
              <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-ink">
                Approve in a tap
              </h1>
              <p className="mt-1 text-[11px] leading-5 text-ink-muted">
                Every application belongs to a specific campaign and comes to you as that
                campaign&apos;s head organizer. Approved volunteers are contacted with your note.
              </p>
            </div>

            <section className="space-y-2.5" data-reveal="up">
              <div className="flex items-center justify-between">
                <h2 className="text-[12px] font-semibold text-ink">
                  Waiting for your decision ({pendingApplications.length})
                </h2>
                <Badge tone={pendingApplications.length ? "amber" : "success"}>
                  {actionCount} action{actionCount === 1 ? "" : "s"}
                </Badge>
              </div>
              {pendingApplications.length === 0 ? (
                <Card className="p-4 text-[11px] text-ink-muted">
                  No volunteer applications waiting. New applications from campaign pages land
                  here.
                </Card>
              ) : (
                pendingApplications.map((application) => (
                  <Card key={application.id} className="p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="neutral">{application.campaignTitle}</Badge>
                      <span className="text-[10px] text-ink-muted">
                        {timeAgo(application.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2 text-[13px] font-semibold text-ink">{application.name}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-ink-muted">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {application.location}
                      </span>
                      <span>·</span>
                      <span>{application.availability}</span>
                    </p>
                    <p className="mt-1.5 line-clamp-2 text-[11px] leading-4 text-ink-600">
                      {application.motivation}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => setSelectedApplicationId(application.id)}
                        leadingIcon={<UserCheck className="h-3.5 w-3.5" aria-hidden="true" />}
                      >
                        Review & decide
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedApplicationId(application.id)}
                      >
                        Details
                      </Button>
                    </div>
                  </Card>
                ))
              )}
            </section>

            <section className="space-y-2.5" data-reveal="up">
              <h2 className="text-[12px] font-semibold text-ink">
                Recent decisions ({applications.length - pendingApplications.length})
              </h2>
              {applications.length - pendingApplications.length === 0 ? (
                <Card className="p-4 text-[11px] text-ink-muted">
                  No reviewed applications yet.
                </Card>
              ) : (
                applications
                  .filter((application) => application.status !== "pending")
                  .slice(0, 10)
                  .map((application) => {
                    const meta = VOLUNTEER_APPLICATION_STATUS_META[application.status];
                    return (
                      <Card key={application.id} className="p-3.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[12px] font-semibold text-ink">
                              {application.name}
                            </p>
                            <p className="mt-0.5 text-[10.5px] text-ink-muted">
                              {application.campaignTitle} · applied{" "}
                              {formatDate(application.createdAt)}
                            </p>
                            {application.reviewNote ? (
                              <p className="mt-1 line-clamp-2 text-[10.5px] leading-4 text-ink-muted">
                                Note: {application.reviewNote}
                              </p>
                            ) : null}
                          </div>
                          <Badge tone={meta.tone} dot>
                            {meta.label}
                          </Badge>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedApplicationId(application.id)}
                          className="mt-2 text-[10.5px] font-semibold text-pine-700 hover:underline"
                        >
                          View application
                        </button>
                      </Card>
                    );
                  })
              )}
            </section>
          </>
        ) : null}

        {tab === "campaigns" ? (
          <>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                Campaign pulse
              </p>
              <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-ink">
                Pools & campaign alerts
              </h1>
              <p className="mt-1 text-[11px] leading-5 text-ink-muted">
                Check private pool balances, ad-funded additions and what needs attention while
                you are away from your desk.
              </p>
            </div>

            {alerts.length > 0 ? (
              <section className="space-y-2.5" data-reveal="up">
                <h2 className="text-[12px] font-semibold text-ink">
                  Needs attention ({alerts.length})
                </h2>
                {alerts.map((alert) => (
                  <div
                    key={`${alert.campaignId}-${alert.id}`}
                    className="rounded-xl border border-sand bg-white p-3.5 shadow-soft"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold text-ink">{alert.title}</p>
                        <p className="mt-0.5 text-[10.5px] text-ink-muted">
                          {alert.campaignTitle}
                        </p>
                      </div>
                      <Badge tone={alert.tone}>{alert.tone === "amber" ? "Watch" : alert.tone === "danger" ? "Urgent" : "Info"}</Badge>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-4 text-ink-600">{alert.body}</p>
                    <Link
                      to={`/organizer/campaigns/${alert.campaignId}`}
                      className="mt-2 inline-flex items-center gap-1 text-[10.5px] font-semibold text-pine-700 hover:underline"
                    >
                      Open campaign
                      <ChevronRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </div>
                ))}
              </section>
            ) : null}

            <section className="space-y-2.5" data-reveal="up">
              <h2 className="text-[12px] font-semibold text-ink">
                Your campaigns ({campaignRows.length})
              </h2>
              {campaignRows.length === 0 ? (
                <Card className="p-8 text-center">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cream text-ink-muted">
                    <HandCoins className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="mt-3 text-[13px] font-semibold text-ink">No campaigns yet</p>
                  <p className="mx-auto mt-1 max-w-xs text-[11px] leading-5 text-ink-muted">
                    Create a campaign from the organizer workspace to start raising for a specific
                    cause.
                  </p>
                  <Link
                    to="/organizer/campaigns"
                    className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-pine-700 hover:underline"
                  >
                    Open organizer campaigns
                    <ChevronRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </Card>
              ) : (
                campaignRows.map(({ campaign, stats }) => (
                  <Card key={campaign.id} className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold leading-snug text-ink">
                          {campaign.title}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-ink-muted">
                          <MapPin className="h-3 w-3" aria-hidden="true" />
                          {campaign.location} · {campaign.organizationName}
                        </p>
                      </div>
                      <CampaignStatusBadge status={campaign.status} />
                    </div>

                    <Progress
                      value={stats.progress}
                      className="mt-3"
                      size="sm"
                      label={`${campaign.title} progress`}
                    />

                    <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-sand pt-3 text-[11px]">
                      <div>
                        <dt className="text-ink-muted">Private pool</dt>
                        <dd className="mt-0.5 font-semibold text-pine-700">
                          {formatCurrency(stats.poolBalance)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-ink-muted">Gross donations</dt>
                        <dd className="mt-0.5 font-semibold text-ink">
                          {formatCurrency(stats.grossRaised)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-ink-muted">Ad funding (97%)</dt>
                        <dd className="mt-0.5 font-semibold text-ink">
                          {formatCurrency(stats.adRevenue)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-ink-muted">Volunteer apps</dt>
                        <dd className="mt-0.5 font-semibold text-ink">
                          {stats.pendingVolunteerApplications} pending ·{" "}
                          {stats.totalVolunteerApplications} total
                        </dd>
                      </div>
                    </dl>

                    <p className="mt-2.5 flex items-center gap-1.5 text-[10px] text-ink-muted">
                      <CalendarClock className="h-3 w-3" aria-hidden="true" />
                      {campaign.status === "completed"
                        ? "Campaign completed"
                        : `${stats.daysLeft} day${stats.daysLeft === 1 ? "" : "s"} left · closes ${formatDate(campaign.closesAt)}`}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Link
                        to={`/organizer/campaigns/${campaign.id}`}
                        className="inline-flex h-8 items-center rounded-lg border border-sand bg-white px-3 text-[10.5px] font-semibold text-ink transition hover:bg-cream"
                      >
                        Campaign workspace
                      </Link>
                      <Link
                        to="/organizer/pool"
                        className="inline-flex h-8 items-center rounded-lg border border-sand bg-white px-3 text-[10.5px] font-semibold text-ink transition hover:bg-cream"
                      >
                        Pool ledger
                      </Link>
                      {stats.pendingVolunteerApplications > 0 ? (
                        <button
                          type="button"
                          onClick={() => setTab("volunteers")}
                          className="inline-flex h-8 items-center rounded-lg bg-pine-700 px-3 text-[10.5px] font-semibold text-white transition hover:bg-pine-600"
                        >
                          Review applicants
                        </button>
                      ) : null}
                    </div>
                  </Card>
                ))
              )}
            </section>
          </>
        ) : null}

        <div className="rounded-xl border border-sand bg-cream/50 px-4 py-3 text-center">
          <p className="flex flex-wrap items-center justify-center gap-1.5 text-[10.5px] leading-5 text-ink-muted">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-pine-700" aria-hidden="true" />
            Companion is an organizer field kit. Manage campaigns, pools and full volunteer records
            in the{" "}
            <Link to="/organizer" className="font-semibold text-pine-700 hover:underline">
              organizer workspace
            </Link>
            .
          </p>
        </div>
      </main>

      {selectedApplication ? (
        <ReviewVolunteerModal
          key={`${selectedApplication.id}-${selectedApplication.status}`}
          application={selectedApplication}
          onClose={() => setSelectedApplicationId(null)}
        />
      ) : null}
    </div>
  );
}
