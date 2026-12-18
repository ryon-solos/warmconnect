import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Building2,
  CheckCircle2,
  Eye,
  HandCoins,
  HeartHandshake,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useStore } from "../context/StoreContext";
import {
  directFundSummary,
} from "../lib/selectors";
import { directAdViews, findServeableAd } from "../lib/economics";
import { formatCurrency, formatDate } from "../lib/utils";
import {
  Badge,
  ButtonLink,
  Card,
  DemoBadge,
  EmptyState,
  Progress,
  SectionHeading,
  StatCard,
} from "../components/ui";
import { WatchAdButton } from "../components/domain/WatchAdModal";

export function DirectFundPage() {
  const { db } = useStore();
  const summary = useMemo(() => directFundSummary(db), [db]);
  const directViews = useMemo(() => directAdViews(db), [db]);
  const offer = useMemo(() => findServeableAd(db, "direct"), [db]);
  const organizations = db.vettedOrganizations;
  const activeOrganizations = organizations.filter((org) => org.status === "active");
  const grants = [...db.directGrants].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const pooledTotal = summary.available + summary.grantsTotal;
  const allocatedShare =
    pooledTotal > 0 ? Math.min(100, Math.round((summary.grantsTotal / pooledTotal) * 100)) : 0;
  const split = summary.netDonations + summary.adRevenue;

  return (
    <div className="pb-16">
      <section className="bg-hero-mesh border-b border-sand">
        <div className="container-page grid gap-10 py-12 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="animate-fade-up">
            <div className="flex flex-wrap items-center gap-2">
              <p className="eyebrow">WarmConnect Direct Fund</p>
              <DemoBadge label="Sample fund data" />
            </div>
            <h1 className="mt-4 text-[40px] font-semibold leading-[1.05] tracking-[-0.04em] text-ink sm:text-[52px]">
              Give where vetted local groups <span className="text-gradient-warm">know the need best.</span>
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-7 text-ink-600">
              The Direct Fund pools unrestricted gifts and ad revenue from homepage placements.
              WarmConnect's team allocates the fund as grants to vetted organizations and publishes
              every grant, so you can see exactly where the money went.
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <ButtonLink
                to="/donate?destination=direct"
                variant="accent"
                size="lg"
                leadingIcon={<HeartHandshake className="h-4 w-4" aria-hidden="true" />}
              >
                Donate to the Direct Fund
              </ButtonLink>
              <WatchAdButton
                target="direct"
                size="lg"
                variant="outline"
                label="Watch ad · 97% to the Direct Fund"
              />
            </div>
            <p className="mt-4 flex items-start gap-2 text-[11.5px] leading-5 text-ink-muted">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-600" aria-hidden="true" />
              Donations carry a 15% platform fee (85% to the fund). Ad views send 97% of the prepaid
              view cost to the fund and 3% to the platform. Demo records only.
            </p>
          </div>

          <Card className="surface-color relative overflow-hidden p-6 shadow-soft hover:shadow-lift sm:p-7" data-reveal="scale">
            <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-pine-600 via-ember-400 to-sky-400" aria-hidden="true" />
            <div className="flex items-center justify-between gap-3">
              <p className="eyebrow">Fund position right now</p>
              <Badge tone="success" dot>
                {activeOrganizations.length} vetted organizations
              </Badge>
            </div>
            <p className="mt-4 text-[42px] font-semibold leading-none tracking-[-0.04em] text-ink">
              {formatCurrency(summary.available)}
            </p>
            <p className="mt-1.5 text-[12px] text-ink-muted">
              available to grant to vetted organizations
            </p>
            <Progress
              value={allocatedShare}
              tone="pine"
              label="Share of pooled Direct Fund allocated as grants"
              className="mt-5"
            />
            <div className="mt-2 flex items-center justify-between text-[10.5px] text-ink-muted">
              <span>{allocatedShare}% granted so far</span>
              <span>
                {formatCurrency(summary.grantsTotal)} granted of {formatCurrency(pooledTotal)} pooled
              </span>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-sand pt-4 text-[12px]">
              <div>
                <dt className="text-ink-muted">Donations (net 85%)</dt>
                <dd className="mt-0.5 font-semibold text-ink">{formatCurrency(summary.netDonations)}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Ad revenue (97%)</dt>
                <dd className="mt-0.5 font-semibold text-pine-700">{formatCurrency(summary.adRevenue)}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Grants made</dt>
                <dd className="mt-0.5 font-semibold text-ink">{formatCurrency(summary.grantsTotal)}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Qualified ad views</dt>
                <dd className="mt-0.5 font-semibold text-ink">
                  {summary.views} <span className="text-[10px] font-normal text-ink-muted">/ {directViews.length} direct</span>
                </dd>
              </div>
            </dl>
            <p className="mt-4 rounded-xl border border-sky-200 bg-gradient-to-br from-sky-50 to-white px-3.5 py-2.5 text-[10.5px] leading-5 text-ink-600 shadow-paper">
              {offer
                ? "A Direct Fund sponsor pool is active on homepage placements right now. Each qualified view adds 97% of the view cost to this fund."
                : "No Direct Fund sponsor pool is serving homepage placements right now. You can still donate directly."}
            </p>
          </Card>
        </div>
      </section>

      <section className="container-page pt-12">
        <div className="stagger-in grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Supporters giving"
            value={summary.donorCount}
            detail="Unique donor emails in this demo"
            icon={HandCoins}
            accent="ember"
          />
          <StatCard
            label="Platform share from ad views"
            value={formatCurrency(summary.platformAdShare)}
            detail="3% of Direct Fund homepage ad spend"
            icon={Eye}
            accent="ice"
          />
          <StatCard
            label="Vetted organizations"
            value={activeOrganizations.length}
            detail={`${organizations.length} listed in this demo`}
            icon={Building2}
            accent="pine"
          />
        </div>
      </section>

      <section className="container-page pt-14">
        <SectionHeading
          reveal
          eyebrow="Where the money can go"
          title="Vetted organizations in this demo."
          description="These fictional organizations are pre-vetted in the sample data. Only active organizations can receive grants, and every grant is recorded in the public ledger."
        />
        <div className="stagger-in mt-8 grid gap-5 md:grid-cols-3">
          {organizations.map((org) => {
            const received = grants
              .filter((grant) => grant.organizationId === org.id)
              .reduce((sum, grant) => sum + grant.amount, 0);
            return (
              <Card key={org.id} className="card-interactive group flex flex-col bg-gradient-to-br from-white to-cream/30 p-5 hover:border-pine-300 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <span className="icon-tile h-10 w-10 bg-gradient-to-br from-pine-100 to-pine-200/80 text-pine-700 ring-pine-200">
                    <Building2 className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <Badge tone={org.status === "active" ? "success" : "neutral"} dot>
                    {org.status === "active" ? "Vetted · active" : "Paused"}
                  </Badge>
                </div>
                <h3 className="mt-4 text-[18px] font-semibold leading-snug tracking-[-0.015em] text-ink">
                  {org.name}
                </h3>
                <p className="mt-1 flex items-center gap-1 text-[11px] text-ink-muted">
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  {org.location}
                </p>
                <p className="mt-2 flex-1 text-[12.5px] leading-6 text-ink-600">{org.focus}</p>
                <div className="mt-4 flex items-center justify-between border-t border-sand pt-3 text-[11px]">
                  <span className="text-ink-muted">Grants received</span>
                  <span className="font-semibold text-ink">{formatCurrency(received)}</span>
                </div>
                <p className="mt-1 text-[10px] text-ink-muted">Vetted {formatDate(org.verifiedAt)}</p>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="container-page pt-14">
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <Card className="p-6 sm:p-7" data-reveal="left">
            <p className="eyebrow">How the Direct Fund is different</p>
            <h2 className="mt-3 text-[26px] font-semibold leading-tight tracking-[-0.03em] text-ink">
              15% fee. Admin-allocated grants. Fully published.
            </h2>
            <ul className="mt-5 space-y-3">
              {[
                "Donations are not tied to one campaign — they build a flexible pool for vetted organizations.",
                "15% supports platform operations; the remaining 85% is available for grants.",
                "Homepage and Direct Fund sponsor views send 97% of the prepaid view cost into the fund and 3% to the platform.",
                "Only the WarmConnect team can allocate grants, and grants can never exceed the available balance.",
                "Every grant appears immediately in the public transparency ledger.",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5 text-[12.5px] leading-6 text-ink-600">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-pine-600" aria-hidden="true" />
                  {line}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <ButtonLink to="/transparency" variant="outline" leadingIcon={<Sparkles className="h-4 w-4" aria-hidden="true" />}>
                Read the public ledger
              </ButtonLink>
              <ButtonLink to="/advertise" variant="subtle" leadingIcon={<BadgeCheck className="h-4 w-4" aria-hidden="true" />}>
                Advertise with purpose
              </ButtonLink>
            </div>
          </Card>

          <Card className="p-6 sm:p-7" data-reveal="right">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow">Published grants</p>
                <h2 className="mt-2 text-[24px] font-semibold tracking-[-0.02em] text-ink">
                  Where Direct Fund money went.
                </h2>
              </div>
              <Banknote className="h-5 w-5 text-ember-500" aria-hidden="true" />
            </div>
            {grants.length ? (
              <ul className="mt-5 divide-y divide-sand">
                {grants.slice(0, 6).map((grant) => (
                  <li key={grant.id} className="flex flex-wrap items-start justify-between gap-3 py-3.5 first:pt-0">
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-semibold text-ink">{grant.organizationName}</p>
                      <p className="mt-0.5 text-[11px] leading-5 text-ink-muted">{grant.note}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[10px] text-ink-muted">
                        <span className="font-mono">{grant.reference}</span>
                        <span>·</span>
                        <span>{formatDate(grant.createdAt)}</span>
                        {grant.createdBy ? (
                          <>
                            <span>·</span>
                            <span>by {grant.createdBy}</span>
                          </>
                        ) : null}
                      </p>
                    </div>
                    <span className="font-mono text-[13px] font-semibold text-pine-700">
                      {formatCurrency(grant.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-5">
                <EmptyState
                  icon={HandCoins}
                  compact
                  title="No grants published yet"
                  description="When the WarmConnect team allocates Direct Fund money to a vetted organization, the grant will be listed here."
                />
              </div>
            )}
            <Link
              to="/transparency"
              className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-pine-700 hover:underline"
            >
              View all ledger entries
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Card>
        </div>
      </section>

      {split > 0 ? (
        <p className="container-page mt-6 text-[10.5px] leading-5 text-ink-muted">
          Net Direct Fund inflows in this demo: {formatCurrency(summary.netDonations)} from donations
          and {formatCurrency(summary.adRevenue)} from homepage ad views (total {formatCurrency(split)}).
          Figures are stored only in this browser.
        </p>
      ) : null}
    </div>
  );
}
