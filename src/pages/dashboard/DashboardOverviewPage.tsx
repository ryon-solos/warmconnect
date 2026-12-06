import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Banknote,
  CalendarDays,
  ClipboardList,
  HeartHandshake,
  MapPin,
  Package,
  Sparkles,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { ASSISTANCE_CATEGORIES, VOLUNTEER_ACTIVITIES } from "../../lib/constants";
import { campaignStats, supportedCampaigns } from "../../lib/selectors";
import { formatCurrency, formatDate, timeAgo } from "../../lib/utils";
import {
  ButtonLink,
  Card,
  DemoBadge,
  EmptyState,
  PageHeader,
  Progress,
  StatCard,
} from "../../components/ui";
import {
  RequestStatusBadge,
  UrgencyBadge,
  VolunteerStatusBadge,
} from "../../components/domain/StatusBadges";
import { RequestProgress } from "../../components/domain/RequestTimeline";

export function DashboardOverviewPage() {
  const { db, currentUser, isOrganizer } = useStore();
  if (!currentUser) return null;

  const myRequests = db.requests
    .filter(
      (request) =>
        request.userId === currentUser.id ||
        request.email.toLowerCase() === currentUser.email.toLowerCase(),
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const myDonations = db.donations
    .filter(
      (donation) =>
        donation.userId === currentUser.id ||
        donation.donorEmail.toLowerCase() === currentUser.email.toLowerCase(),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const volunteer = db.volunteers.find(
    (record) =>
      record.userId === currentUser.id ||
      record.email.toLowerCase() === currentUser.email.toLowerCase(),
  );
  const supported = supportedCampaigns(db, currentUser.id, currentUser.email);
  const totalGiven = myDonations
    .filter((donation) => donation.type === "monetary" && donation.status === "completed")
    .reduce((sum, donation) => sum + donation.amount, 0);
  const inKindItems = myDonations
    .filter((donation) => donation.type === "items")
    .reduce(
      (sum, donation) => sum + (donation.items?.reduce((itemSum, item) => itemSum + item.quantity, 0) ?? 0),
      0,
    );
  const openRequests = myRequests.filter(
    (request) => request.status !== "fulfilled" && request.status !== "declined",
  ).length;
  const latestRequest = myRequests[0];
  const firstName = currentUser.name.split(" ")[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const communityUpdates = [...db.activity]
    .filter((event) => event.published)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 4);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Your dashboard"
        title={`${greeting}, ${firstName}.`}
        description="A calm view of your requests, giving and volunteer work — all in one place."
        action={
          <ButtonLink to="/request-help" variant="accent" leadingIcon={<ClipboardList className="h-4 w-4" />}>
            Request help
          </ButtonLink>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Sample account data" />
        {isOrganizer ? (
          <Link
            to="/organizer"
            className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white px-3 py-1.5 text-[11px] font-semibold text-ink shadow-soft transition hover:border-ink/20"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-ember-500" aria-hidden="true" />
            Open organizer workspace
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Open requests"
          value={openRequests}
          detail={myRequests.length ? `${myRequests.length} total request${myRequests.length === 1 ? "" : "s"}` : "No requests submitted yet"}
          icon={ClipboardList}
          accent="ember"
        />
        <StatCard
          label="Given in this demo"
          value={formatCurrency(totalGiven)}
          detail={inKindItems > 0 ? `Plus ${inKindItems} donated items` : "Across recorded demo contributions"}
          icon={Banknote}
          accent="sand"
        />
        <StatCard
          label="Volunteer status"
          value={volunteer ? volunteer.status === "pending" ? "In review" : volunteer.status === "active" ? "Active" : volunteer.status === "approved" ? "Approved" : "Inactive" : "Not applied"}
          detail={
            volunteer ? (
              <Link to="/dashboard/volunteer" className="font-semibold text-ember-600 hover:underline">
                View volunteer profile
              </Link>
            ) : (
              <Link to="/volunteer" className="font-semibold text-ember-600 hover:underline">
                Offer some time
              </Link>
            )
          }
          icon={HeartHandshake}
          accent="pine"
        />
        <StatCard
          label="Campaigns supported"
          value={supported.length}
          detail={supported.length ? "See your campaign impact" : "Find a campaign to back"}
          icon={Sparkles}
          accent="ice"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Latest request</p>
              <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">Where things stand</h2>
            </div>
            {latestRequest ? <RequestStatusBadge status={latestRequest.status} /> : null}
          </div>

          {latestRequest ? (
            <div className="mt-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-cream px-2 py-1 font-mono text-[10.5px] font-semibold text-ink">
                  {latestRequest.id}
                </span>
                <UrgencyBadge urgency={latestRequest.urgency} />
                <span className="text-[10.5px] text-ink-muted">Updated {timeAgo(latestRequest.updatedAt)}</span>
              </div>
              <p className="mt-3 text-[12px] leading-6 text-ink-600">
                {ASSISTANCE_CATEGORIES.filter((category) => latestRequest.categories.includes(category.value))
                  .map((category) => category.label)
                  .join(" · ")}{" "}
                for {latestRequest.peopleCount} {latestRequest.peopleCount === 1 ? "person" : "people"} in{" "}
                {latestRequest.location}.
              </p>
              <div className="mt-4 rounded-2xl border border-sand bg-cream/30 p-4">
                <RequestProgress request={latestRequest} />
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-sand/80 pt-3">
                  <p className="text-[11px] leading-5 text-ink-muted">
                    {latestRequest.timeline[latestRequest.timeline.length - 1]?.note}
                  </p>
                  <span className="ml-auto text-[10px] text-ink-muted/80">{formatDate(latestRequest.updatedAt)}</span>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <ButtonLink to="/dashboard/requests" size="sm" variant="outline" trailingIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  View my requests
                </ButtonLink>
                <ButtonLink to={`/track/${latestRequest.id}`} size="sm" variant="ghost">
                  Public tracking
                </ButtonLink>
              </div>
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                icon={ClipboardList}
                compact
                title="No assistance request yet"
                description="If winter essentials would make a difference this season, you can ask for help privately and track every step."
                action={
                  <ButtonLink to="/request-help" size="sm" variant="primary">
                    Request help
                  </ButtonLink>
                }
              />
            </div>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Your giving</p>
              <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">Warmth shared</h2>
            </div>
            <Banknote className="h-5 w-5 text-ember-500" aria-hidden="true" />
          </div>
          {myDonations.length ? (
            <>
              <p className="mt-4 font-display text-[34px] font-semibold leading-none tracking-tight text-ink">
                {formatCurrency(totalGiven)}
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">recorded in this demo workspace</p>
              <div className="mt-4 space-y-2.5 border-t border-sand pt-4">
                {myDonations.slice(0, 3).map((donation) => (
                  <div key={donation.id} className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[11.5px] font-semibold text-ink">
                        {donation.type === "monetary" ? donation.purpose : "In-kind contribution"}
                      </p>
                      <p className="text-[9.5px] text-ink-muted">{formatDate(donation.createdAt)}</p>
                    </div>
                    <p className="shrink-0 text-[11.5px] font-semibold text-ink">
                      {donation.type === "monetary"
                        ? formatCurrency(donation.amount)
                        : `${donation.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0} items`}
                    </p>
                  </div>
                ))}
              </div>
              <Link to="/dashboard/donations" className="mt-4 inline-flex items-center gap-1 text-[11px] font-semibold text-ember-600 hover:underline">
                Full contribution history <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </>
          ) : (
            <EmptyState
              icon={Package}
              compact
              title="No contributions yet"
              description="Give money or winter essentials to a campaign you care about."
              action={
                <ButtonLink to="/donate" size="sm">
                  Make a contribution
                </ButtonLink>
              }
            />
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Volunteering</p>
              <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">Your time, offered</h2>
            </div>
            <VolunteerStatusBadge status={volunteer?.status ?? "inactive"} />
          </div>
          {volunteer ? (
            <div className="mt-4">
              <p className="text-[12px] leading-6 text-ink-600">
                {VOLUNTEER_ACTIVITIES.find((activity) => activity.value === volunteer.activity)?.label} ·{" "}
                {volunteer.availability} · {volunteer.location}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link to="/dashboard/volunteer" className="inline-flex items-center gap-1 rounded-full bg-cream px-3 py-2 text-[10.5px] font-semibold text-ink transition hover:bg-sand">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" /> Manage profile
                </Link>
                <Link to="/campaigns" className="inline-flex items-center gap-1 rounded-full bg-cream px-3 py-2 text-[10.5px] font-semibold text-ink transition hover:bg-sand">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Find a campaign
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <p className="text-[11.5px] leading-5 text-ink-muted">
                Sorting donations, delivering bundles or lending a skill — every hour helps.
              </p>
              <ButtonLink to="/volunteer" size="sm" variant="outline">
                Apply
              </ButtonLink>
            </div>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Community pulse</p>
              <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">Recent updates</h2>
            </div>
            <CalendarDays className="h-5 w-5 text-ice-600" aria-hidden="true" />
          </div>
          <ul className="mt-4 space-y-3">
            {communityUpdates.map((event) => (
              <li key={event.id} className="flex gap-3">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ember-400" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[11.5px] font-medium leading-5 text-ink">{event.action}</p>
                  <p className="mt-0.5 line-clamp-2 text-[10px] leading-4 text-ink-muted">{event.detail}</p>
                  <p className="mt-0.5 text-[9px] text-ink-muted/80">{timeAgo(event.at)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {supported.length > 0 ? (
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Your campaigns</p>
              <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">The causes you backed</h2>
            </div>
            <Link to="/dashboard/campaigns" className="text-[11px] font-semibold text-ember-600 hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {supported.slice(0, 2).map((campaign) => {
              const stats = campaignStats(db, campaign);
              return (
                <Link key={campaign.id} to={`/campaigns/${campaign.id}`} className="group rounded-2xl border border-sand p-4 transition hover:border-ink/20 hover:bg-cream/30">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[12.5px] font-semibold leading-5 text-ink group-hover:text-ember-600">{campaign.title}</p>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                  </div>
                  <p className="mt-1 flex items-center gap-1 text-[10px] text-ink-muted">
                    <MapPin className="h-3 w-3" aria-hidden="true" />
                    {campaign.location}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-[10px]">
                    <span className="font-semibold text-ink">{formatCurrency(stats.raised)} raised</span>
                    <span className="text-ink-muted">{stats.progress}%</span>
                  </div>
                  <Progress value={stats.progress} className="mt-1.5" />
                </Link>
              );
            })}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
