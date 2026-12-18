import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Banknote,
  ClipboardCheck,
  Globe2,
  HandCoins,
  Megaphone,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { formatCurrency, formatDate, formatDateTime, timeAgo } from "../../lib/utils";
import {
  computeTotals,
  latestActivity,
  notificationsFor,
  organizerApplications,
  pendingAdReviewCount,
} from "../../lib/selectors";
import {
  Badge,
  ButtonLink,
  Card,
  CardBody,
  CardHeader,
  DemoBadge,
  EmptyState,
  PageHeader,
  StatCard,
} from "../../components/ui";
import {
  AdStatusBadge,
  OrganizerApplicationStatusBadge,
} from "../../components/domain/StatusBadges";

const quickLinks = [
  {
    icon: ClipboardCheck,
    title: "Organizer applications",
    body: "Review applicants, schedule a video call or email, then approve to create an organizer account or decline.",
    to: "/admin/organizer-applications",
    cta: "Open queue",
  },
  {
    icon: Megaphone,
    title: "Ad review",
    body: "Approve or reject advertiser creatives before they can serve on campaigns or the Direct Fund homepage.",
    to: "/admin/ad-review",
    cta: "Review creatives",
  },
  {
    icon: HandCoins,
    title: "Direct Fund",
    body: "Track the 85% Direct Fund share and 97% direct ad funding, then disburse grants to vetted organizations.",
    to: "/admin/direct-fund",
    cta: "Manage grants",
  },
  {
    icon: Globe2,
    title: "Public transparency",
    body: "See the public ledger, published expenses and monthly impact figures exactly as supporters see them.",
    to: "/transparency",
    cta: "View ledger",
  },
];

export function AdminOverviewPage() {
  const { db, currentUser } = useStore();
  const totals = useMemo(() => computeTotals(db), [db]);
  const apps = useMemo(() => organizerApplications(db), [db]);
  const activity = useMemo(() => latestActivity(db, 7), [db]);
  const adminNotifications = useMemo(
    () => notificationsFor(db, { audience: "admin" }).slice(0, 5),
    [db],
  );

  if (!currentUser) return null;

  const pendingApps = apps.filter(
    (app) => app.status === "submitted" || app.status === "in_review",
  );
  const adQueue = db.ads
    .filter((ad) => ad.status === "in_review")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const pendingAdCount = pendingAdReviewCount(db);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="WarmConnect team"
        title={`Operations overview`}
        description="Review organizer applications, approve ad creatives and allocate Direct Fund grants to vetted organizations."
        action={
          <ButtonLink to="/admin/organizer-applications" variant="accent">
            Review organizer applications
          </ButtonLink>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Demo admin workspace" />
        <p className="flex items-center gap-1.5 text-[10.5px] text-ink-muted">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Decisions here update the shared browser demo data immediately.
        </p>
      </div>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Organizer applications"
          value={totals.pendingOrganizerApplications}
          detail="Submitted or in review"
          icon={ClipboardCheck}
          accent="ember"
        />
        <StatCard
          label="Ads awaiting review"
          value={pendingAdCount}
          detail="Creatives blocked until reviewed"
          icon={Megaphone}
          accent="sand"
        />
        <StatCard
          label="Direct Fund available"
          value={formatCurrency(totals.directFund.available)}
          detail={`${formatCurrency(totals.directFund.grantsTotal)} granted so far`}
          icon={HandCoins}
          accent="pine"
        />
        <StatCard
          label="Platform revenue"
          value={formatCurrency(totals.platform.total)}
          detail={`${formatCurrency(totals.platform.campaignFees)} campaign fees · ${formatCurrency(totals.platform.directFees)} Direct fees · ${formatCurrency(totals.platform.adPlatform)} ad share`}
          icon={TrendingUp}
          accent="ice"
        />
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Admin shortcuts">
        {quickLinks.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} className="flex flex-col p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cream text-pine-700">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-[14px] font-semibold text-ink">{item.title}</h2>
              <p className="mt-1.5 flex-1 text-[12px] leading-5 text-ink-muted">{item.body}</p>
              <Link
                to={item.to}
                className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-semibold text-pine-700 hover:text-pine-600"
              >
                {item.cta}
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </Card>
          );
        })}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <CardHeader
            title="Organizer application queue"
            description="Choose a video call or email follow-up, then approve or decline."
            action={
              <Link
                to="/admin/organizer-applications"
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-pine-700 hover:text-pine-600"
              >
                View all
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            }
          />
          <CardBody className="pt-4">
            {pendingApps.length ? (
              <ul className="space-y-3">
                {pendingApps.slice(0, 4).map((app) => (
                  <li key={app.id} className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-ink">{app.organizationName}</p>
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          {app.applicantName} · {app.location} · applied {formatDate(app.createdAt)}
                        </p>
                      </div>
                      <OrganizerApplicationStatusBadge status={app.status} />
                    </div>
                    <p className="mt-2 line-clamp-2 text-[11.5px] leading-5 text-ink-600">
                      {app.campaignIdea}
                    </p>
                    <ButtonLink
                      to={`/admin/organizer-applications?focus=${app.id}`}
                      size="sm"
                      variant="outline"
                      className="mt-2.5"
                    >
                      Review application
                    </ButtonLink>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={ClipboardCheck}
                compact
                title="No organizer applications waiting"
                description="New applications from /organizers/apply appear here for review."
                action={
                  <ButtonLink to="/admin/organizer-applications" size="sm" variant="outline">
                    Open applications
                  </ButtonLink>
                }
              />
            )}
          </CardBody>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Ad creatives awaiting review"
              description="Creatives cannot serve or bill until approved."
              action={
                <Link
                  to="/admin/ad-review"
                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-pine-700 hover:text-pine-600"
                >
                  Review all
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              }
            />
            <CardBody className="pt-4">
              {adQueue.length ? (
                <ul className="space-y-3">
                  {adQueue.slice(0, 4).map((ad) => {
                    const advertiser = db.advertisers.find((item) => item.id === ad.advertiserId);
                    const pool = db.adPools.find((item) => item.id === ad.poolId);
                    return (
                      <li key={ad.id} className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[12.5px] font-semibold text-ink">{ad.headline}</p>
                            <p className="mt-0.5 text-[11px] text-ink-muted">
                              {advertiser?.companyName ?? "Advertiser"} · {pool?.name ?? "Ad pool"}
                            </p>
                          </div>
                          <AdStatusBadge status={ad.status} />
                        </div>
                        <ButtonLink
                          to={`/admin/ad-review?focus=${ad.id}`}
                          size="sm"
                          variant="outline"
                          className="mt-2.5"
                        >
                          Review creative
                        </ButtonLink>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptyState
                  icon={Megaphone}
                  compact
                  title="No creatives in review"
                  description="When an advertiser submits a creative, it appears here for approval."
                  action={
                    <ButtonLink to="/admin/ad-review" size="sm" variant="outline">
                      Open ad review
                    </ButtonLink>
                  }
                />
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Admin notifications"
              description="Recent review requests and account activity."
            />
            <CardBody className="pt-4">
              {adminNotifications.length ? (
                <ul className="divide-y divide-sand">
                  {adminNotifications.map((notification) => (
                    <li key={notification.id} className="py-2.5 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[12px] font-semibold text-ink">{notification.title}</p>
                        <span className="shrink-0 text-[10px] text-ink-muted">
                          {timeAgo(notification.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-5 text-ink-muted">
                        {notification.body}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={Banknote}
                  compact
                  title="No notifications"
                  description="Admin alerts appear here when applications or creatives arrive."
                />
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader
          title="Latest activity"
          description="Newest events across donations, ads, pools, applications and grants."
          action={
            <Badge tone="neutral">
              {totals.adViews.toLocaleString("en-US")} qualified ad views
            </Badge>
          }
        />
        <CardBody className="pt-4">
          {activity.length ? (
            <ul className="divide-y divide-sand">
              {activity.map((event) => (
                <li
                  key={event.id}
                  className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[12.5px] font-semibold text-ink">{event.action}</p>
                      <Badge tone={event.published ? "success" : "neutral"}>
                        {event.published ? "Public" : "Internal"}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-[11.5px] leading-5 text-ink-600">{event.detail}</p>
                    <p className="mt-0.5 text-[10.5px] text-ink-muted">
                      {event.actor} · {formatDateTime(event.at)}
                    </p>
                  </div>
                  <span className="shrink-0 text-[10.5px] text-ink-muted">{timeAgo(event.at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={Banknote}
              compact
              title="No activity yet"
              description="Actions taken in the demo appear here."
            />
          )}
        </CardBody>
      </Card>
    </div>
  );
}
