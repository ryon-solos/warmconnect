import { useMemo } from "react";
import { HeartHandshake, Sparkles } from "lucide-react";
import { useStore } from "../../context/StoreContext";
import {
  campaignName,
  campaignStats,
  computeTotals,
  supportedCampaigns,
  userDonations,
} from "../../lib/selectors";
import { formatCurrency } from "../../lib/utils";
import {
  ButtonLink,
  Card,
  CardBody,
  CardHeader,
  DemoBadge,
  EmptyState,
  PageHeader,
  StatCard,
} from "../../components/ui";
import { CampaignCard } from "../../components/domain/CampaignCard";

export function DashboardCampaignsPage() {
  const { db, currentUser } = useStore();

  const supported = useMemo(
    () => supportedCampaigns(db, currentUser?.id, currentUser?.email),
    [db, currentUser?.id, currentUser?.email],
  );
  const donations = useMemo(
    () => userDonations(db, currentUser?.id, currentUser?.email),
    [db, currentUser?.id, currentUser?.email],
  );
  const totals = useMemo(() => computeTotals(db), [db]);

  if (!currentUser) return null;

  const completedCampaignDonations = donations.filter(
    (donation) => donation.status === "completed" && donation.destination === "campaign",
  );
  const totalToCampaigns = completedCampaignDonations.reduce((sum, donation) => sum + donation.amount, 0);
  const directGifts = donations
    .filter((donation) => donation.status === "completed" && donation.destination === "direct")
    .reduce((sum, donation) => sum + donation.amount, 0);
  const activeSupported = supported.filter((campaign) => campaign.status === "active");
  const byCampaign = new Map<string, number>();
  completedCampaignDonations.forEach((donation) => {
    if (!donation.campaignId) return;
    byCampaign.set(donation.campaignId, (byCampaign.get(donation.campaignId) ?? 0) + donation.amount);
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Supported campaigns"
        title="The campaigns you chose to back."
        description="WarmConnect donors support specific campaigns. Each campaign keeps its own private pool and its own head organizer."
        action={
          <ButtonLink to="/campaigns" variant="accent">
            Browse all campaigns
          </ButtonLink>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Demo giving history" />
        <p className="text-[10.5px] text-ink-muted">
          Campaign gifts send 95% to the campaign's private pool.
        </p>
      </div>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Campaigns backed"
          value={supported.length}
          detail={`${activeSupported.length} still active right now`}
          icon={Sparkles}
          accent="pine"
        />
        <StatCard
          label="Given to campaigns"
          value={formatCurrency(totalToCampaigns)}
          detail={`${completedCampaignDonations.length} campaign contribution${completedCampaignDonations.length === 1 ? "" : "s"}`}
          icon={HeartHandshake}
          accent="ember"
        />
        <StatCard
          label="Direct Fund gifts"
          value={formatCurrency(directGifts)}
          detail="Separate from campaign pools"
          icon={HeartHandshake}
          accent="ice"
        />
        <StatCard
          label="Community campaigns"
          value={totals.campaignsActive}
          detail="Active campaigns across this demo"
          icon={Sparkles}
          accent="sand"
        />
      </div>

      {supported.length ? (
        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-ink">
                Your supported campaigns
              </h2>
              <p className="mt-1 text-[12.5px] text-ink-muted">
                Watch an ad, donate again or apply as a volunteer directly from each campaign.
              </p>
            </div>
          </div>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {supported.map((campaign) => (
              <div key={campaign.id} className="space-y-2">
                <CampaignCard campaign={campaign} />
                {byCampaign.get(campaign.id) ? (
                  <p className="px-1 text-[11px] text-ink-muted">
                    Your campaign gifts so far:{" "}
                    <span className="font-semibold text-ink">
                      {formatCurrency(byCampaign.get(campaign.id) ?? 0)}
                    </span>
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : (
        <Card>
          <CardBody>
            <EmptyState
              icon={Sparkles}
              title="You haven't backed a campaign yet"
              description="Choose a specific campaign to see it here with live progress, updates and ad funding."
              action={
                <ButtonLink to="/campaigns">
                  Explore campaigns
                </ButtonLink>
              }
            />
          </CardBody>
        </Card>
      )}

      {supported.length ? (
        <Card>
          <CardHeader
            title="Your campaign allocation"
            description="Where your campaign contributions went, by campaign private pool."
          />
          <CardBody className="pt-4">
            <ul className="divide-y divide-sand">
              {supported.map((campaign) => {
                const stats = campaignStats(db, campaign);
                const mine = byCampaign.get(campaign.id) ?? 0;
                return (
                  <li
                    key={campaign.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-ink">
                        {campaignName(db, campaign.id)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {campaign.location} · {stats.donorCount} donor{stats.donorCount === 1 ? "" : "s"} ·{" "}
                        {formatCurrency(stats.netDonations)} net in the private pool
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[13px] font-semibold text-pine-700">{formatCurrency(mine)}</p>
                      <p className="text-[10px] text-ink-muted">
                        {stats.progress}% of {formatCurrency(campaign.targetAmount)} goal
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}
