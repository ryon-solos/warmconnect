import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Banknote,
  Eye,
  HandHeart,
  HeartHandshake,
  Megaphone,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import {
  campaignName,
  campaignStats,
  supportedCampaigns,
  userDonations,
  userVolunteerApplications,
} from "../../lib/selectors";
import { DONATION_DESTINATION_LABELS } from "../../lib/constants";
import { formatCurrency, formatDate } from "../../lib/utils";
import {
  Badge,
  ButtonLink,
  Card,
  CardBody,
  CardHeader,
  DemoBadge,
  EmptyState,
  PageHeader,
  Progress,
  StatCard,
} from "../../components/ui";
import {
  DonationStatusBadge,
  VolunteerApplicationStatusBadge,
} from "../../components/domain/StatusBadges";

export function DashboardOverviewPage() {
  const { db, currentUser } = useStore();

  const donations = useMemo(
    () => userDonations(db, currentUser?.id, currentUser?.email),
    [db, currentUser?.id, currentUser?.email],
  );
  const supported = useMemo(
    () => supportedCampaigns(db, currentUser?.id, currentUser?.email),
    [db, currentUser?.id, currentUser?.email],
  );
  const applications = useMemo(
    () => userVolunteerApplications(db, currentUser?.id, currentUser?.email),
    [db, currentUser?.id, currentUser?.email],
  );

  if (!currentUser) return null;

  const completed = donations.filter((donation) => donation.status === "completed");
  const totalGiven = completed.reduce((sum, donation) => sum + donation.amount, 0);
  const directGiven = completed
    .filter((donation) => donation.destination === "direct")
    .reduce((sum, donation) => sum + donation.amount, 0);
  const pendingApps = applications.filter((app) => app.status === "pending").length;
  const recentDonations = donations.slice(0, 4);
  const recentApplications = applications.slice(0, 3);
  const firstName = currentUser.name.split(" ")[0] ?? currentUser.name;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Supporter dashboard"
        title={`Welcome back, ${firstName}.`}
        description="Your contributions, the campaigns you chose to back and the volunteer applications you sent to campaign organizers."
        action={
          <ButtonLink to="/campaigns" trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
            Explore campaigns
          </ButtonLink>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Local demo account" />
        <p className="flex items-center gap-1.5 text-[10.5px] text-ink-muted">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          No real money moves in this demo workspace.
        </p>
      </div>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total contributed"
          value={formatCurrency(totalGiven)}
          detail={`${completed.length} completed contribution${completed.length === 1 ? "" : "s"}`}
          icon={HandHeart}
          accent="ember"
        />
        <StatCard
          label="Campaigns backed"
          value={supported.length}
          detail="Each gift is tied to one specific campaign"
          icon={Sparkles}
          accent="pine"
        />
        <StatCard
          label="Direct Fund gifts"
          value={formatCurrency(directGiven)}
          detail="85% to vetted organizations, 15% platform fee"
          icon={HeartHandshake}
          accent="ice"
        />
        <StatCard
          label="Volunteer applications"
          value={applications.length}
          detail={
            applications.length
              ? `${pendingApps} waiting on a head organizer`
              : "Apply from any campaign page"
          }
          icon={Users}
          accent="sand"
        />
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            icon: HandHeart,
            title: "Give to a campaign",
            body: "Pick one campaign. 95% of your gift goes to its private pool and 5% supports the platform.",
            to: "/campaigns",
            cta: "Browse campaigns",
          },
          {
            icon: HeartHandshake,
            title: "Support the Direct Fund",
            body: "Unrestricted gifts for vetted local organizations, allocated as published grants.",
            to: "/direct-fund",
            cta: "About the fund",
          },
          {
            icon: Megaphone,
            title: "Watch a sponsored ad",
            body: "Every qualified view adds 97% of the prepaid view cost to a campaign or the Direct Fund.",
            to: "/",
            cta: "Find an ad on home",
          },
          {
            icon: Eye,
            title: "Follow the ledger",
            body: "See all contributions, ad funding, published expenses and grants in the open ledger.",
            to: "/transparency",
            cta: "Open transparency",
          },
        ].map((item) => {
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

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <Card>
          <CardHeader
            title="Recent contributions"
            description="Campaign gifts carry a 5% fee; Direct Fund gifts carry a 15% fee."
            action={
              <Link
                to="/dashboard/donations"
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-pine-700 hover:text-pine-600"
              >
                View all
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            }
          />
          <CardBody className="pt-4">
            {recentDonations.length ? (
              <ul className="divide-y divide-sand">
                {recentDonations.map((donation) => {
                  const recipient =
                    donation.destination === "campaign"
                      ? campaignName(db, donation.campaignId)
                      : "WarmConnect Direct Fund";
                  return (
                    <li key={donation.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-ink">{recipient}</p>
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          {formatDate(donation.createdAt)} · {DONATION_DESTINATION_LABELS[donation.destination]} ·{" "}
                          {donation.reference}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <DonationStatusBadge status={donation.status} />
                          <Badge tone={donation.destination === "campaign" ? "info" : "amber"}>
                            Fee {(donation.feeRate * 100).toFixed(0)}% · {formatCurrency(donation.feeAmount)}
                          </Badge>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[14px] font-semibold text-ink">{formatCurrency(donation.amount)}</p>
                        <p className="text-[10.5px] text-pine-700">
                          {formatCurrency(donation.netAmount)} to recipient
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState
                icon={Banknote}
                compact
                title="No contributions yet"
                description="Choose a campaign or the Direct Fund to make your first simulated contribution."
                action={
                  <ButtonLink to="/campaigns" size="sm">
                    Find a campaign
                  </ButtonLink>
                }
              />
            )}
          </CardBody>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Volunteer applications"
              description="Scoped to one campaign and reviewed by its head organizer."
              action={
                <Link
                  to="/dashboard/volunteer"
                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-pine-700 hover:text-pine-600"
                >
                  View all
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              }
            />
            <CardBody className="pt-4">
              {recentApplications.length ? (
                <ul className="space-y-3">
                  {recentApplications.map((app) => (
                    <li key={app.id} className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[12.5px] font-semibold text-ink">
                          {campaignName(db, app.campaignId)}
                        </p>
                        <VolunteerApplicationStatusBadge status={app.status} />
                      </div>
                      <p className="mt-1.5 text-[11px] leading-5 text-ink-muted">
                        {app.availability} · applied {formatDate(app.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={Users}
                  compact
                  title="No applications yet"
                  description="Open a campaign and use “Apply as volunteer” to reach that campaign's head organizer."
                  action={
                    <ButtonLink to="/campaigns" size="sm" variant="outline">
                      Browse campaigns
                    </ButtonLink>
                  }
                />
              )}
            </CardBody>
          </Card>

          <Card className="p-5">
            <p className="eyebrow">Campaign pool rule</p>
            <p className="mt-2 text-[12.5px] leading-5 text-ink-600">
              Campaign donations are never pooled across campaigns. Each campaign has its own
              private pool that only its head organizer can spend, with every published expense
              shown in the transparency ledger.
            </p>
          </Card>
        </div>
      </div>

      {supported.length ? (
        <Card>
          <CardHeader
            title="Campaigns you support"
            description="Live progress from the campaigns you have contributed to."
            action={
              <Link
                to="/dashboard/campaigns"
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-pine-700 hover:text-pine-600"
              >
                See all
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            }
          />
          <CardBody className="pt-4">
            <div className="grid gap-4 md:grid-cols-2">
              {supported.slice(0, 4).map((campaign) => {
                const stats = campaignStats(db, campaign);
                return (
                  <div key={campaign.id} className="rounded-xl border border-sand p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[13px] font-semibold text-ink">{campaign.title}</p>
                        <p className="mt-0.5 text-[11px] text-ink-muted">{campaign.location}</p>
                      </div>
                      <span className="text-[11px] font-semibold text-pine-700">{stats.progress}%</span>
                    </div>
                    <Progress value={stats.progress} className="mt-3" size="sm" label={`${campaign.title} progress`} />
                    <p className="mt-2 text-[11px] text-ink-muted">
                      {formatCurrency(stats.grossRaised)} raised of {formatCurrency(campaign.targetAmount)} ·{" "}
                      {stats.donorCount} donor{stats.donorCount === 1 ? "" : "s"}
                    </p>
                    <Link
                      to={`/campaigns/${campaign.id}`}
                      className="mt-2.5 inline-flex items-center gap-1 text-[11.5px] font-semibold text-pine-700 hover:text-pine-600"
                    >
                      View campaign
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </div>
                );
              })}
            </div>
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}
