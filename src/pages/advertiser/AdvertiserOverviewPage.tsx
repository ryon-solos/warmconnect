import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  CreditCard,
  Eye,
  Layers,
  Megaphone,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { AD_POLICY_NOTES } from "../../lib/economics";
import {
  adForPool,
  advertiserForUser,
  advertiserSummary,
  campaignName,
  poolStats,
} from "../../lib/selectors";
import { AD_TARGET_LABELS } from "../../lib/constants";
import { formatCurrency, formatDate, formatDateTime } from "../../lib/utils";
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
  AdPoolStatusBadge,
  AdStatusBadge,
} from "../../components/domain/StatusBadges";

const quickLinks = [
  {
    icon: Layers,
    title: "Ad pools",
    body: "Fund a hard-capped prepaid pool, top it up, pause it or set its CPV and flight dates.",
    to: "/advertiser/pools",
    cta: "Manage pools",
  },
  {
    icon: Megaphone,
    title: "Ad creatives",
    body: "Submit one creative per pool for WarmConnect review. Approved creatives start serving immediately.",
    to: "/advertiser/ads",
    cta: "Open creatives",
  },
  {
    icon: BarChart3,
    title: "Reporting",
    body: "Daily statements, qualified views, 97/3 splits and budget pacing for every pool.",
    to: "/advertiser/reporting",
    cta: "View reporting",
  },
  {
    icon: CreditCard,
    title: "Prepaid wallet",
    body: "Top up the wallet before funding a pool. Funds leave the wallet only when you fund a pool.",
    to: "/advertiser/wallet",
    cta: "Open wallet",
  },
];

export function AdvertiserOverviewPage() {
  const { db, currentUser } = useStore();
  const advertiser = useMemo(() => advertiserForUser(db, currentUser), [db, currentUser]);

  if (!currentUser) return null;

  if (!advertiser) {
    return (
      <Card className="p-6">
        <EmptyState
          icon={Megaphone}
          title="No advertiser profile linked"
          description="Sign out and use the advertiser demo account, or register a new advertiser account from the login page."
          action={
            <ButtonLink to="/advertise" size="sm" variant="outline">
              Advertiser guide
            </ButtonLink>
          }
        />
      </Card>
    );
  }

  const summary = advertiserSummary(db, advertiser.id);
  const pools = db.adPools
    .filter((pool) => pool.advertiserId === advertiser.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const recentViews = db.adViews
    .filter((view) => view.advertiserId === advertiser.id && view.qualified)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 5);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Advertiser portal"
        title={advertiser.companyName}
        description="Pre-fund sponsor pools, submit creatives for WarmConnect review and follow every qualified view down to its exact 97/3 split."
        action={
          <ButtonLink to="/advertiser/pools" variant="accent">
            Fund an ad pool
          </ButtonLink>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Demo advertiser · prepaid wallet" />
        <p className="flex items-center gap-1.5 text-[10.5px] text-ink-muted">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          No post-paid billing and no real charges.
        </p>
      </div>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Wallet balance"
          value={formatCurrency(summary.walletBalance)}
          detail="Available to fund a new pool or top one up"
          icon={CreditCard}
          accent="pine"
        />
        <StatCard
          label="Prepaid pool budget"
          value={formatCurrency(summary.totalBudget)}
          detail={`${formatCurrency(summary.remaining)} remaining hard cap`}
          icon={Layers}
          accent="ice"
        />
        <StatCard
          label="Qualified views"
          value={summary.totalViews.toLocaleString("en-US")}
          detail={`${summary.todayViews} today · 10s view threshold`}
          icon={Eye}
          accent="ember"
        />
        <StatCard
          label="Total spend"
          value={formatCurrency(summary.totalSpent)}
          detail={`${formatCurrency(summary.todaySpend)} spent today`}
          icon={TrendingUp}
          accent="sand"
        />
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader
            title="Your prepaid pools"
            description="Every pool is capped at its funded budget and can never be overspent."
            action={
              <Link
                to="/advertiser/pools"
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-pine-700 hover:text-pine-600"
              >
                All pools
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            }
          />
          <CardBody className="pt-4">
            {pools.length ? (
              <ul className="space-y-4">
                {pools.map((pool) => {
                  const stats = poolStats(db, pool);
                  const ad = adForPool(db, pool.id);
                  return (
                    <li key={pool.id} className="rounded-xl border border-sand p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[13px] font-semibold text-ink">{pool.name}</p>
                            <AdPoolStatusBadge status={pool.status} />
                            {ad ? <AdStatusBadge status={ad.status} /> : (
                              <Badge tone="neutral">No creative yet</Badge>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] text-ink-muted">
                            {AD_TARGET_LABELS[pool.target]} ·{" "}
                            {pool.target === "campaign"
                              ? campaignName(db, pool.campaignId)
                              : "Homepage / Direct Fund placements"}{" "}
                            · {formatCurrency(pool.cpv)} CPV
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[12px] font-semibold text-ink">
                            {formatCurrency(stats.pacing.remaining)} left
                          </p>
                          <p className="text-[10px] text-ink-muted">
                            of {formatCurrency(pool.budget)}
                          </p>
                        </div>
                      </div>
                      <Progress value={stats.pacing.percentSpent} className="mt-3" size="sm" label={`${pool.name} budget spent`} />
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-ink-muted">
                        <span>
                          {formatCurrency(pool.spent)} spent · {stats.views} qualified view
                          {stats.views === 1 ? "" : "s"}
                        </span>
                        <span>
                          Pace ≈ {stats.pacing.dailyViewTarget} views/day · runtime ~
                          {stats.pacing.runtimeSeconds}s · ends {formatDate(pool.endsAt)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState
                icon={Layers}
                compact
                title="No ad pools yet"
                description="Top up your prepaid wallet, then fund a pool against an active campaign or the WarmConnect Direct Fund."
                action={
                  <ButtonLink to="/advertiser/pools" size="sm">
                    Create your first pool
                  </ButtonLink>
                }
              />
            )}
          </CardBody>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Where your spend goes"
              description="97% of every qualified view goes to the recipient; 3% supports WarmConnect."
            />
            <CardBody className="pt-4">
              <dl className="space-y-3 text-[12px]">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
                  <dt className="text-ink-muted">To campaign private pools</dt>
                  <dd className="font-semibold text-pine-700">
                    {formatCurrency(summary.campaignContribution)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
                  <dt className="text-ink-muted">To WarmConnect Direct Fund</dt>
                  <dd className="font-semibold text-pine-700">
                    {formatCurrency(summary.directContribution)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
                  <dt className="text-ink-muted">Platform share (3%)</dt>
                  <dd className="font-semibold text-ink">{formatCurrency(summary.platformShare)}</dd>
                </div>
              </dl>
              {summary.pendingAds > 0 ? (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#EBD7B0] bg-[#FDF5EC] p-3 text-[11px] leading-5 text-[#8A5A1E]">
                  <Megaphone className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {summary.pendingAds} creative{summary.pendingAds === 1 ? " is" : "s are"}{" "}
                    waiting for WarmConnect review before serving.
                  </span>
                </div>
              ) : null}
            </CardBody>
          </Card>

          <Card className="p-5">
            <p className="eyebrow">Prepaid rules</p>
            <ul className="mt-3 space-y-2.5 text-[11.5px] leading-5 text-ink-600">
              <li>{AD_POLICY_NOTES.hardCap}</li>
              <li>{AD_POLICY_NOTES.cpv}</li>
              <li>{AD_POLICY_NOTES.split}</li>
              <li>{AD_POLICY_NOTES.metaDaily}</li>
            </ul>
          </Card>
        </div>
      </div>

      {recentViews.length ? (
        <Card>
          <CardHeader
            title="Recent qualified views"
            description="Each view shows the exact deduction from its pool and the 97/3 split."
            action={
              <Link
                to="/advertiser/reporting"
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-pine-700 hover:text-pine-600"
              >
                Full reporting
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            }
          />
          <CardBody className="pt-4">
            <ul className="divide-y divide-sand">
              {recentViews.map((view) => {
                const ad = db.ads.find((item) => item.id === view.adId);
                const pool = db.adPools.find((item) => item.id === view.poolId);
                return (
                  <li
                    key={view.id}
                    className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold text-ink">
                        {ad?.headline ?? "Ad creative"}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-ink-muted">
                        {pool?.name ?? view.poolId} ·{" "}
                        {view.target === "campaign"
                          ? campaignName(db, view.campaignId)
                          : "WarmConnect Direct Fund"}{" "}
                        · {formatDateTime(view.at)} · {view.secondsWatched}s watched
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[12px] font-semibold text-ink">
                        {formatCurrency(view.cost)} billed
                      </p>
                      <p className="text-[10px] text-pine-700">
                        {formatCurrency(view.recipientShare)} to recipient ·{" "}
                        {formatCurrency(view.platformShare)} platform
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
