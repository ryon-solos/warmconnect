import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Heart,
  MapPin,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { campaignStats, supportedCampaigns } from "../../lib/selectors";
import { formatCurrency, formatDate } from "../../lib/utils";
import {
  Badge,
  ButtonLink,
  Card,
  DemoBadge,
  EmptyState,
  PageHeader,
  Progress,
  StatCard,
} from "../../components/ui";
import { CampaignArt } from "../../components/domain/CampaignArt";

export function DashboardCampaignsPage() {
  const { db, currentUser } = useStore();

  const supported = useMemo(() => {
    if (!currentUser) return [];
    return supportedCampaigns(db, currentUser.id, currentUser.email);
  }, [db, currentUser]);

  if (!currentUser) return null;

  const myDonations = db.donations.filter(
    (donation) =>
      (donation.userId === currentUser.id ||
        donation.donorEmail.toLowerCase() === currentUser.email.toLowerCase()) &&
      donation.status === "completed",
  );
  const totalGiven = myDonations
    .filter((donation) => donation.type === "monetary")
    .reduce((sum, donation) => sum + donation.amount, 0);
  const totalCampaignGiving = myDonations
    .filter((donation) => donation.type === "monetary" && donation.campaignId !== "general")
    .reduce((sum, donation) => sum + donation.amount, 0);
  const generalGiving = myDonations
    .filter((donation) => donation.type === "monetary" && donation.campaignId === "general")
    .reduce((sum, donation) => sum + donation.amount, 0);
  const suggested = db.campaigns
    .filter(
      (campaign) =>
        campaign.published &&
        campaign.status === "active" &&
        !supported.some((item) => item.id === campaign.id),
    )
    .slice(0, 2);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Your impact"
        title="Campaigns you've supported"
        description="See how your contributions sit alongside the wider campaign total — and where the next bit of help is needed."
        action={<ButtonLink to="/campaigns" variant="accent" trailingIcon={<ArrowRight className="h-4 w-4" />}>Explore campaigns</ButtonLink>}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Your demo contributions" />
        <p className="text-[10px] text-ink-muted">Campaign totals come from all demo supporters</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Campaigns backed" value={supported.length} detail="Plus general-fund gifts" icon={Sparkles} accent="ice" />
        <StatCard label="Given to campaigns" value={formatCurrency(totalCampaignGiving)} detail="Completed demo contributions" icon={Heart} accent="ember" />
        <StatCard label="General fund" value={formatCurrency(generalGiving)} detail="Where need is greatest" icon={Wallet} accent="sand" />
        <StatCard label="All contributions" value={formatCurrency(totalGiven)} detail={`${myDonations.length} recorded gift${myDonations.length === 1 ? "" : "s"}`} icon={TrendingUp} accent="pine" />
      </div>

      {supported.length === 0 ? (
        <Card className="p-6 sm:p-8">
          <EmptyState
            icon={Heart}
            title="No campaign support yet"
            description="Choose a campaign and follow exactly what your contribution funds — from thermal blankets to rapid winter kits."
            action={<ButtonLink to="/campaigns" variant="accent">Browse active campaigns</ButtonLink>}
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {supported.map((campaign) => {
            const stats = campaignStats(db, campaign);
            const mine = myDonations.filter((donation) => donation.campaignId === campaign.id);
            const myTotal = mine
              .filter((donation) => donation.type === "monetary")
              .reduce((sum, donation) => sum + donation.amount, 0);
            const last = mine[0];
            return (
              <Card key={campaign.id} className="overflow-hidden">
                <div className="relative h-36">
                  <CampaignArt campaign={campaign} className="h-full" />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 to-transparent p-4 pt-10">
                    <Badge tone={campaign.status === "active" ? "success" : "neutral"}>
                      {campaign.status === "active" ? "Active" : campaign.status === "completed" ? "Completed" : "Paused"}
                    </Badge>
                  </div>
                </div>
                <div className="p-5">
                  <Link to={`/campaigns/${campaign.id}`} className="group flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-[15px] font-semibold leading-6 text-ink group-hover:text-ember-600">{campaign.title}</h2>
                      <p className="mt-0.5 flex items-center gap-1 text-[10px] text-ink-muted">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {campaign.location}
                      </p>
                    </div>
                    <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                  </Link>

                  <div className="mt-4 rounded-2xl bg-cream/60 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Your contribution</p>
                      <p className="text-[12px] font-semibold text-ink">
                        {myTotal > 0 ? formatCurrency(myTotal) : "In-kind"}
                      </p>
                    </div>
                    <p className="mt-1 text-[10px] text-ink-muted">
                      {mine.length} gift{mine.length === 1 ? "" : "s"}{last ? ` · most recent ${formatDate(last.createdAt)}` : ""}
                    </p>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-ink">{formatCurrency(stats.raised)} raised</span>
                      <span className="text-ink-muted">{stats.progress}% of {formatCurrency(campaign.targetAmount)}</span>
                    </div>
                    <Progress value={stats.progress} className="mt-1.5" />
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-sand pt-3">
                    <p className="text-[10px] text-ink-muted">{stats.supporterCount} supporters in this demo</p>
                    <ButtonLink to="/donate" size="sm" variant="ghost" trailingIcon={<ArrowRight className="h-3 w-3" />}>
                      Give again
                    </ButtonLink>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {suggested.length > 0 ? (
        <div>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Still open</p>
              <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">Where help is still needed</h2>
            </div>
            <Link to="/campaigns" className="text-[11px] font-semibold text-ember-600 hover:underline">All campaigns</Link>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {suggested.map((campaign) => {
              const stats = campaignStats(db, campaign);
              return (
                <Link key={campaign.id} to={`/campaigns/${campaign.id}`} className="group flex items-center gap-3 rounded-2xl border border-sand bg-white p-4 shadow-soft transition hover:border-ink/20">
                  <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl">
                    <CampaignArt campaign={campaign} compact />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-semibold text-ink group-hover:text-ember-600">{campaign.title}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <Progress value={stats.progress} className="flex-1" />
                      <span className="text-[9.5px] font-semibold text-ink-muted">{stats.progress}%</span>
                    </div>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}

      <p className="rounded-2xl border border-sand bg-white/60 px-4 py-3 text-[10px] leading-5 text-ink-muted">
        Campaign progress includes all completed demo contributions, not just yours. No real money has
        been processed.{" "}
        <Link to="/transparency" className="font-semibold text-ember-600 hover:underline">See the public ledger</Link>{" "}
        for expenditure and distributions.
      </p>
    </div>
  );
}
