import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Bot,
  Check,
  ClipboardList,
  Clock,
  Globe2,
  HandCoins,
  HeartHandshake,
  Megaphone,
  PackageCheck,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { ASSISTANCE_CATEGORIES } from "../../lib/constants";
import { campaignStats, computeTotals, fundOverview } from "../../lib/selectors";
import { formatCurrency, formatDate, timeAgo } from "../../lib/utils";
import {
  Badge,
  Button,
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

export function OrganizerOverviewPage() {
  const { db, currentUser, setVolunteerStatus } = useStore();
  const { success, error } = useToast();
  const totals = computeTotals(db);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const firstName = currentUser?.name.split(" ")[0] ?? "Organizer";

  const queue = [...db.requests]
    .filter((request) => request.status === "submitted" || request.status === "under_review")
    .sort((a, b) => {
      const rank = { critical: 0, high: 1, medium: 2, low: 3 } as const;
      return rank[a.urgency] - rank[b.urgency] || b.createdAt.localeCompare(a.createdAt);
    });
  const pendingVolunteers = db.volunteers
    .filter((volunteer) => volunteer.status === "pending")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const campaigns = db.campaigns.filter((campaign) => campaign.published);
  const recent = [...db.activity].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
  const payouts = fundOverview(db);
  const payoutsNeedingReview = db.fundPayments
    .filter((payment) => payment.status === "flagged" || payment.status === "pending_approval")
    .sort((a, b) => b.riskScore - a.riskScore || b.createdAt.localeCompare(a.createdAt));
  const activeDispatches = db.dispatches.filter(
    (dispatch) => dispatch.status === "notified" || dispatch.status === "accepted",
  );

  function approve(id: string, name: string) {
    const result = setVolunteerStatus(id, "approved");
    if (result.ok) success("Volunteer approved", name + " can now be matched to requests.");
    else error("Couldn't approve volunteer", result.error);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Organizer workspace"
        title={greeting + ", " + firstName + "."}
        description="The relief queue, money in motion and the records that need publishing — all in one operating view."
        action={
          <div className="flex flex-wrap gap-2">
            <ButtonLink to="/organizer/requests" variant="primary" leadingIcon={<ClipboardList className="h-4 w-4" />}>
              Review requests
            </ButtonLink>
            <ButtonLink to="/organizer/donations" variant="outline" leadingIcon={<Plus className="h-4 w-4" />}>
              Record spending
            </ButtonLink>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Demo organizer · full sample permissions" />
        <Link to="/transparency" className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-ember-600 hover:underline">
          <Globe2 className="h-3 w-3" aria-hidden="true" /> View public ledger
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard label="Open requests" value={totals.pendingRequests} detail={queue.filter((request) => request.urgency === "critical" || request.urgency === "high").length + " high or critical"} icon={ClipboardList} accent="ember" />
        <StatCard label="Pending volunteers" value={pendingVolunteers.length} detail={totals.volunteers + " approved in total"} icon={HeartHandshake} accent="ice" />
        <StatCard label="Contributions" value={formatCurrency(totals.contributions)} detail="Completed demo gifts" icon={TrendingUp} accent="sand" />
        <StatCard label="Published spend" value={formatCurrency(totals.expenditure)} detail="Receipt-backed records" icon={Banknote} accent="pine" />
        <StatCard label="Remaining funds" value={formatCurrency(totals.remaining)} detail="Contributions − expenditure" icon={ShieldCheck} accent="ember" />
        <StatCard label="Active campaigns" value={totals.activeCampaigns} detail={campaigns.length + " published overall"} icon={Sparkles} accent="ice" />
      </div>

      <Card className="border-ember-200 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pine-700 text-white">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Automation & misuse watch</p>
              <h2 className="mt-0.5 text-xl font-semibold tracking-tight text-ink">
                {payouts.flaggedCount > 0
                  ? `${payouts.flaggedCount} flagged payout${payouts.flaggedCount === 1 ? "" : "s"} held for review`
                  : payouts.pendingCount > 0
                    ? `${payouts.pendingCount} payout${payouts.pendingCount === 1 ? "" : "s"} awaiting approval`
                    : "Nearby dispatch & UPI payouts are under control"}
              </h2>
              <p className="mt-1 text-[11px] leading-5 text-ink-muted">
                {activeDispatches.length} active nearby volunteer alert{activeDispatches.length === 1 ? "" : "s"} · {formatCurrency(payouts.paidValue)} paid via UPI · {formatCurrency(payouts.totalAvailable)} available after holds
              </p>
            </div>
          </div>
          <ButtonLink to="/organizer/automation" variant="primary" size="sm" leadingIcon={<HandCoins className="h-3.5 w-3.5" />}>
            Open automation & payouts
          </ButtonLink>
        </div>
        {payoutsNeedingReview.length > 0 ? (
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {payoutsNeedingReview.slice(0, 2).map((payment) => (
              <Link
                key={payment.id}
                to={`/organizer/automation?focus=${encodeURIComponent(payment.id)}`}
                className="flex items-start justify-between gap-3 rounded-xl border border-sand bg-cream/30 p-3 transition hover:border-ember-200 hover:bg-cream/60"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={payment.status === "flagged" ? "danger" : "amber"} dot>
                      {payment.status === "flagged" ? "Held by risk check" : "Awaiting approval"}
                    </Badge>
                    <span className="text-[10px] text-ink-muted">risk {payment.riskScore}/100</span>
                  </div>
                  <p className="mt-1.5 truncate text-[11.5px] font-semibold text-ink">
                    {formatCurrency(payment.amount)} → {payment.payeeName}
                  </p>
                  <p className="mt-0.5 truncate text-[10px] text-ink-muted">
                    {payment.volunteerName} · {payment.riskReasons[0] ?? payment.purpose}
                  </p>
                </div>
                {payment.status === "flagged" ? (
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B42318]" aria-hidden="true" />
                ) : null}
              </Link>
            ))}
          </div>
        ) : null}
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Needs attention</p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">The review queue</h2>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={queue.length ? "amber" : "success"} dot>{queue.length} open</Badge>
              <ButtonLink to="/organizer/requests" size="sm" variant="outline">Open queue</ButtonLink>
            </div>
          </div>

          {queue.length === 0 ? (
            <div className="mt-4">
              <EmptyState icon={Check} compact title="Queue is clear" description="No submitted or under-review requests are waiting right now." />
            </div>
          ) : (
            <div className="mt-4 divide-y divide-sand/80">
              {queue.slice(0, 5).map((request) => {
                const volunteer = db.volunteers.find((item) => item.id === request.assignedVolunteerId);
                return (
                  <div key={request.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link to="/organizer/requests" className="font-mono text-[10.5px] font-semibold text-ember-600 hover:underline">{request.id}</Link>
                        <RequestStatusBadge status={request.status} />
                        <UrgencyBadge urgency={request.urgency} />
                      </div>
                      <p className="mt-1 truncate text-[11.5px] font-medium text-ink">
                        {ASSISTANCE_CATEGORIES.filter((category) => request.categories.includes(category.value))
                          .map((category) => category.short)
                          .join(" · ")}{" "}
                        for {request.peopleCount} in {request.location}
                      </p>
                      <p className="text-[9.5px] text-ink-muted">Received {timeAgo(request.createdAt)}{volunteer ? " · assigned to " + volunteer.name : ""}</p>
                    </div>
                    <ButtonLink to="/organizer/requests" size="sm" variant="ghost" className="self-start sm:self-auto" trailingIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                      Review
                    </ButtonLink>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Financial position</p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">Relief funds</h2>
            </div>
            <Banknote className="h-5 w-5 text-ember-500" aria-hidden="true" />
          </div>
          <div className="mt-4 space-y-3">
            {[
              { label: "Contributions", value: formatCurrency(totals.contributions), bar: 100, color: "bg-ember-400" },
              { label: "Published expenditure", value: formatCurrency(totals.expenditure), bar: totals.contributions ? Math.round((totals.expenditure / totals.contributions) * 100) : 0, color: "bg-ink/30" },
              { label: "Remaining", value: formatCurrency(totals.remaining), bar: totals.contributions ? Math.round((totals.remaining / totals.contributions) * 100) : 0, color: "bg-pine-500" },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="text-ink-muted">{row.label}</span>
                  <span className="font-semibold text-ink">{row.value}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-md bg-sand">
                  <div className={"h-full rounded-full " + row.color} style={{ width: row.bar + "%" }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-xl bg-cream/60 p-3 text-[9.5px] leading-4 text-ink-muted">
            Calculated from all demo records. Publish receipt-backed spending to update the public ledger.
          </div>
          <ButtonLink to="/organizer/transparency" size="sm" variant="outline" fullWidth className="mt-3">
            Publishing centre
          </ButtonLink>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <Card className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Volunteers</p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">Ready to welcome</h2>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone="amber">{pendingVolunteers.length} pending</Badge>
              <Link to="/organizer/volunteers" className="text-[10.5px] font-semibold text-ember-600 hover:underline">All</Link>
            </div>
          </div>
          {pendingVolunteers.length === 0 ? (
            <div className="mt-4">
              <EmptyState icon={Users} compact title="No pending applications" description="New volunteer offers will appear here for review." />
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {pendingVolunteers.slice(0, 3).map((volunteer) => (
                <div key={volunteer.id} className="rounded-xl border border-sand p-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-[12px] font-semibold text-ink">{volunteer.name}</p>
                      <p className="mt-0.5 text-[9.5px] text-ink-muted">{volunteer.location} · {volunteer.availability}</p>
                    </div>
                    <VolunteerStatusBadge status={volunteer.status} />
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <p className="line-clamp-1 text-[10px] text-ink-muted">{volunteer.skills || "No skills listed"}</p>
                    <Button size="sm" variant="outline" onClick={() => approve(volunteer.id, volunteer.name)} leadingIcon={<Check className="h-3 w-3" />}>
                      Approve
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Campaigns</p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">Progress snapshot</h2>
            </div>
            <ButtonLink to="/organizer/campaigns" size="sm" variant="ghost">Manage</ButtonLink>
          </div>
          <div className="mt-4 space-y-3">
            {campaigns.slice(0, 3).map((campaign) => {
              const stats = campaignStats(db, campaign);
              return (
                <div key={campaign.id}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[11px] font-semibold text-ink">{campaign.title}</p>
                    <span className="shrink-0 text-[9.5px] font-semibold text-ink-muted">{stats.progress}%</span>
                  </div>
                  <Progress value={stats.progress} className="mt-1.5" />
                  <div className="mt-1 flex items-center justify-between text-[9px] text-ink-muted">
                    <span>{formatCurrency(stats.raised)} raised</span>
                    <span>{stats.donorCount} supporters</span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { to: "/organizer/requests", icon: ClipboardList, title: "Review requests", body: "Update status, assign volunteers and keep private notes." },
          { to: "/organizer/donations", icon: Banknote, title: "Record expenditure", body: "Log receipts, purchases and publish spending." },
          { to: "/organizer/campaigns", icon: Megaphone, title: "Manage campaigns", body: "Edit targets, pause or close a campaign." },
          { to: "/organizer/distributions", icon: PackageCheck, title: "Publish a delivery", body: "Link items to a request and add proof." },
        ].map((action) => {
          const Icon = action.icon;
          return (
            <Link key={action.to} to={action.to} className="group rounded-xl2 border border-sand bg-white p-4 transition hover:border-ink/20">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cream text-ink">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="mt-3 flex items-center gap-1 text-[11.5px] font-semibold text-ink group-hover:text-ember-600">
                {action.title}
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </p>
              <p className="mt-0.5 text-[9.5px] leading-4 text-ink-muted">{action.body}</p>
            </Link>
          );
        })}
      </div>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Recorded activity</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">Latest actions</h2>
          </div>
          <Link to="/organizer/transparency" className="text-[10.5px] font-semibold text-ember-600 hover:underline">Full audit trail</Link>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="table-shell min-w-[620px]">
            <thead>
              <tr>
                <th>When</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Published</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((event) => (
                <tr key={event.id}>
                  <td className="whitespace-nowrap text-ink-muted">{formatDate(event.at)}</td>
                  <td className="font-medium text-ink">{event.actor}</td>
                  <td className="text-ink-600">{event.action}</td>
                  <td>{event.published ? <Badge tone="success">Public</Badge> : <Badge>Internal</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <p className="flex items-center gap-1.5 text-[9.5px] text-ink-muted">
        <Clock className="h-3 w-3" aria-hidden="true" /> Organizer data is local to this browser. All actions are demo-only and cannot affect real people.
      </p>
    </div>
  );
}
