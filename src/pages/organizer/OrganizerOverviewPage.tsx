import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Banknote,
  Globe2,
  MapPin,
  Megaphone,
  Smartphone,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import {
  campaignName,
  campaignStats,
  organizerCampaigns,
  organizerDonations,
  organizerVolunteerApplications,
} from "../../lib/selectors";
import { campaignPoolBalance } from "../../lib/economics";
import { formatCurrency, formatDate } from "../../lib/utils";
import {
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
  CampaignStatusBadge,
  VolunteerApplicationStatusBadge,
} from "../../components/domain/StatusBadges";

export function OrganizerOverviewPage() {
  const { db, currentUser } = useStore();

  const campaigns = useMemo(() => organizerCampaigns(db, currentUser?.id), [db, currentUser?.id]);
  const donations = useMemo(() => organizerDonations(db, currentUser?.id), [db, currentUser?.id]);
  const volunteerApps = useMemo(
    () => organizerVolunteerApplications(db, currentUser?.id),
    [db, currentUser?.id],
  );

  if (!currentUser) return null;

  const activeCampaigns = campaigns.filter((campaign) => campaign.status === "active");
  const completedDonations = donations.filter((donation) => donation.status === "completed");
  const grossRaised = completedDonations.reduce((sum, donation) => sum + donation.amount, 0);
  const poolTotal = campaigns.reduce(
    (sum, campaign) => sum + campaignPoolBalance(db, campaign.id),
    0,
  );
  const pendingApps = volunteerApps.filter((app) => app.status === "pending");
  const recentDonations = donations.slice(0, 5);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Organizer workspace"
        title={`Welcome back, ${currentUser.name.split(" ")[0]}.`}
        description="Run your campaigns, spend each campaign's private pool responsibly, review volunteer applications and publish receipts."
        action={
          <ButtonLink to="/organizer/campaigns" variant="accent">
            Manage campaigns
          </ButtonLink>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Demo organizer workspace" />
        <p className="text-[10.5px] text-ink-muted">
          Only campaigns you lead appear here. Other organizers cannot see your pool ledger.
        </p>
      </div>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active campaigns"
          value={`${activeCampaigns.length}/${campaigns.length}`}
          detail="Published and accepting support"
          icon={Sparkles}
          accent="pine"
        />
        <StatCard
          label="Raised for campaigns"
          value={formatCurrency(grossRaised)}
          detail={`${completedDonations.length} completed contribution${completedDonations.length === 1 ? "" : "s"}`}
          icon={Banknote}
          accent="ember"
        />
        <StatCard
          label="Private pool balance"
          value={formatCurrency(poolTotal)}
          detail="Across all your campaigns (95% of campaign gifts)"
          icon={Wallet}
          accent="ice"
        />
        <StatCard
          label="Volunteer applications"
          value={pendingApps.length}
          detail={`${volunteerApps.length} total application${volunteerApps.length === 1 ? "" : "s"}`}
          icon={Users}
          accent="sand"
        />
      </div>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            icon: Sparkles,
            title: "Campaigns & updates",
            body: "Create a campaign, adjust details, pause intake or post an organizer update.",
            to: "/organizer/campaigns",
            cta: "Open campaigns",
          },
          {
            icon: Wallet,
            title: "Private pool",
            body: "Record expenses against a campaign's pool and publish them with a receipt reference.",
            to: "/organizer/pool",
            cta: "Manage pool",
          },
          {
            icon: Users,
            title: "Volunteer applications",
            body: "Approve or decline applicants who applied specifically to one of your campaigns.",
            to: "/organizer/volunteer-applications",
            cta: "Review applications",
          },
          {
            icon: Globe2,
            title: "Transparency",
            body: "Check your published expenses, the public ledger and monthly impact figures.",
            to: "/organizer/transparency",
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
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader
            title="Your campaigns"
            description="Live progress, private pool balance and pending volunteer applications."
            action={
              <Link
                to="/organizer/campaigns"
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-pine-700 hover:text-pine-600"
              >
                View all
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            }
          />
          <CardBody className="pt-4">
            {campaigns.length ? (
              <ul className="space-y-4">
                {campaigns.map((campaign) => {
                  const stats = campaignStats(db, campaign);
                  return (
                    <li key={campaign.id} className="rounded-xl border border-sand p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[13.5px] font-semibold text-ink">{campaign.title}</p>
                            <CampaignStatusBadge status={campaign.status} />
                          </div>
                          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-muted">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3" aria-hidden="true" />
                              {campaign.location}
                            </span>
                            <span>·</span>
                            <span>Closes {formatDate(campaign.closesAt)}</span>
                          </p>
                        </div>
                        <span className="text-[11px] font-semibold text-pine-700">{stats.progress}%</span>
                      </div>
                      <Progress value={stats.progress} className="mt-3" size="sm" label={`${campaign.title} progress`} />
                      <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                        <div>
                          <p className="text-ink-muted">Gross raised</p>
                          <p className="font-semibold text-ink">{formatCurrency(stats.grossRaised)}</p>
                        </div>
                        <div>
                          <p className="text-ink-muted">Private pool</p>
                          <p className="font-semibold text-pine-700">{formatCurrency(stats.poolBalance)}</p>
                        </div>
                        <div>
                          <p className="text-ink-muted">Ad views</p>
                          <p className="font-semibold text-ink">{stats.views}</p>
                        </div>
                        <div>
                          <p className="text-ink-muted">Pending volunteers</p>
                          <p className="font-semibold text-ink">{stats.pendingVolunteerApplications}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <ButtonLink to={`/organizer/campaigns/${campaign.id}`} size="sm" variant="outline">
                          Open campaign
                        </ButtonLink>
                        <ButtonLink to={`/organizer/pool?campaignId=${campaign.id}`} size="sm" variant="ghost">
                          Pool ledger
                        </ButtonLink>
                        <ButtonLink to={`/campaigns/${campaign.id}`} size="sm" variant="ghost">
                          Public page
                        </ButtonLink>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState
                icon={Sparkles}
                compact
                title="No campaigns yet"
                description="Create your first campaign to start receiving donations, ad funding and volunteer applications."
                action={
                  <ButtonLink to="/organizer/campaigns" size="sm">
                    Create a campaign
                  </ButtonLink>
                }
              />
            )}
          </CardBody>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Pending volunteer applications"
              description="Only you review applicants for your campaigns."
              action={
                <Link
                  to="/organizer/volunteer-applications"
                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-pine-700 hover:text-pine-600"
                >
                  Review all
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              }
            />
            <CardBody className="pt-4">
              {pendingApps.length ? (
                <ul className="space-y-3">
                  {pendingApps.slice(0, 4).map((app) => (
                    <li key={app.id} className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-semibold text-ink">{app.name}</p>
                          <p className="mt-0.5 text-[11px] text-ink-muted">
                            {app.campaignTitle} · {formatDate(app.createdAt)}
                          </p>
                        </div>
                        <VolunteerApplicationStatusBadge status={app.status} />
                      </div>
                      <ButtonLink
                        to={`/organizer/volunteer-applications?focus=${app.id}`}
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
                  icon={Users}
                  compact
                  title="No pending applications"
                  description="When someone uses Apply as volunteer on one of your campaigns, it will appear here."
                />
              )}
            </CardBody>
          </Card>

          <Card className="p-5">
            <p className="eyebrow">Field companion</p>
            <p className="mt-2 flex items-start gap-2 text-[12px] leading-5 text-ink-600">
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-pine-700" aria-hidden="true" />
              Approve volunteer applications and check campaign alerts from your phone with the
              WarmConnect field companion app.
            </p>
            <ButtonLink to="/companion" variant="outline" size="sm" className="mt-3">
              Open companion
            </ButtonLink>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader
          title="Recent campaign contributions"
          description="Every campaign gift shows the 5% platform fee and the 95% credited to that campaign's private pool."
          action={
            <Link
              to="/organizer/contributions"
              className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-pine-700 hover:text-pine-600"
            >
              All contributions
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          }
        />
        <CardBody className="pt-4">
          {recentDonations.length ? (
            <ul className="divide-y divide-sand">
              {recentDonations.map((donation) => (
                <li key={donation.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-ink">
                      {donation.donorName}{" "}
                      <span className="font-normal text-ink-muted">
                        → {campaignName(db, donation.campaignId)}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-ink-muted">
                      {donation.reference} · {formatDate(donation.createdAt)} · {donation.purpose}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[13px] font-semibold text-ink">
                      {formatCurrency(donation.amount)}
                    </p>
                    <p className="text-[10.5px] text-pine-700">
                      {formatCurrency(donation.netAmount)} net · fee {formatCurrency(donation.feeAmount)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={Banknote}
              compact
              title="No contributions yet"
              description="Share your public campaign page to start receiving contributions."
              action={
                <ButtonLink to="/organizer/campaigns" size="sm" variant="outline">
                  Go to campaigns
                </ButtonLink>
              }
            />
          )}
        </CardBody>
      </Card>

      <Card className="border-ice-200 bg-ice-50/60 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-pine-700" aria-hidden="true" />
          <p className="text-[12px] leading-6 text-ink-600">
            Campaign ad views and donations both feed each campaign's private pool. Donations carry
            a 5% platform fee (95% to the pool); every qualified ad view sends 97% of the prepaid
            view cost to the campaign and 3% to WarmConnect. Sponsors fund their pools independently.
          </p>
        </div>
      </Card>
    </div>
  );
}
