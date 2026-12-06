import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Link2,
  MapPin,
  Package,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useStore } from "../context/StoreContext";
import { useToast } from "../context/ToastContext";
import {
  CAMPAIGN_CATEGORY_LABELS,
  CAMPAIGN_STATUS_META,
  VERIFICATION_META,
} from "../lib/constants";
import { campaignLedger, campaignStats } from "../lib/selectors";
import { formatCurrency, formatDate } from "../lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  DemoBadge,
  Progress,
  SectionHeading,
} from "../components/ui";
import { CampaignArt } from "../components/domain/CampaignArt";
import { CampaignCard } from "../components/domain/CampaignCard";

export function CampaignDetailPage() {
  const { campaignId } = useParams();
  const { db } = useStore();
  const { success, error } = useToast();
  const [copied, setCopied] = useState(false);
  const campaign = db.campaigns.find((item) => item.id === campaignId && item.published);

  if (!campaign) {
    return (
      <div className="container-page py-20 text-center">
        <p className="eyebrow">Campaign not found</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.03em] text-ink">
          This campaign isn't available.
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[14px] leading-7 text-ink-muted">
          It may have been unpublished, removed, or the link may be incorrect. Demo data can be reset
          from the footer at any time.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <ButtonLink to="/campaigns">Back to campaigns</ButtonLink>
          <ButtonLink to="/donate" variant="outline">
            General fund
          </ButtonLink>
        </div>
      </div>
    );
  }

  const stats = campaignStats(db, campaign);
  const ledger = campaignLedger(db, campaign.id);
  const status = CAMPAIGN_STATUS_META[campaign.status];
  const closed = campaign.status === "completed";
  const related = db.campaigns
    .filter((item) => item.published && item.id !== campaign.id && item.status === "active")
    .slice(0, 3);
  const verification = VERIFICATION_META[db.organization.status];
  const spentCount = ledger.expenditures.filter((record) => record.published).length;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      success("Campaign link copied", "Share it with someone who might want to help.");
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      error("Unable to copy the link", "You can copy the URL from your browser's address bar.");
    }
  }

  return (
    <div className="pb-16">
      <div className="border-b border-sand bg-white/40">
        <div className="container-page flex items-center justify-between gap-3 py-4">
          <Link
            to="/campaigns"
            className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-muted transition hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All campaigns
          </Link>
          <div className="flex items-center gap-2">
            <DemoBadge label="Sample campaign" />
            <Button variant="ghost" size="sm" onClick={copyLink} leadingIcon={<Link2 className="h-3.5 w-3.5" />}>
              {copied ? "Copied" : "Share"}
            </Button>
          </div>
        </div>
      </div>

      <div className="container-page pt-6 sm:pt-8">
        <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:gap-12">
          <div>
            <div className="overflow-hidden rounded-[28px] border border-sand">
              <CampaignArt campaign={campaign} className="h-56 sm:h-72" />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <Badge tone={status.tone} dot>
                {status.label}
              </Badge>
              <Badge>{CAMPAIGN_CATEGORY_LABELS[campaign.category]}</Badge>
              <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
                <MapPin className="h-3 w-3" aria-hidden="true" />
                {campaign.location}
              </span>
            </div>
            <h1 className="mt-3 font-display text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:text-[42px]">
              {campaign.title}
            </h1>
            <p className="mt-2 text-[15px] leading-7 text-ink-600">{campaign.tagline}</p>

            <hr className="my-6 border-sand" />

            <div className="prose-warm">
              {campaign.story.map((paragraph) => (
                <p key={paragraph.slice(0, 40)}>{paragraph}</p>
              ))}
            </div>

            <div className="mt-8 rounded-3xl border border-sand bg-white p-5 shadow-soft">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[13px] font-semibold text-ink">What this campaign provides</h2>
                <DemoBadge label="Sample essentials" />
              </div>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {campaign.essentials.map((essential) => (
                  <li key={essential} className="flex items-start gap-2 text-[12.5px] leading-5 text-ink-600">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-500" aria-hidden="true" />
                    {essential}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-semibold tracking-[-0.01em] text-ink">
                  Campaign updates
                </h2>
                <DemoBadge label="Demo updates" />
              </div>
              {campaign.updates.length ? (
                <ol className="mt-4 space-y-3">
                  {[...campaign.updates].reverse().map((update) => (
                    <li key={update.id} className="rounded-2xl border border-sand bg-white p-4 shadow-soft sm:p-5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-[13.5px] font-semibold text-ink">{update.title}</h3>
                        <time className="text-[10.5px] text-ink-muted" dateTime={update.at}>
                          {formatDate(update.at)}
                        </time>
                      </div>
                      <p className="mt-1.5 text-[12.5px] leading-6 text-ink-muted">{update.body}</p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-3 rounded-2xl border border-dashed border-sand bg-white/50 p-4 text-[12px] text-ink-muted">
                  No updates have been shared for this campaign yet.
                </p>
              )}
            </div>

            <div className="mt-8 rounded-3xl border border-sand bg-cream/60 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-ink">Campaign spending</h2>
                <DemoBadge label="Published demo records" />
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Raised</dt>
                  <dd className="mt-0.5 font-display text-xl font-semibold text-ink">{formatCurrency(stats.raised)}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Published spend</dt>
                  <dd className="mt-0.5 font-display text-xl font-semibold text-ink">{formatCurrency(stats.spent)}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Campaign balance</dt>
                  <dd className="mt-0.5 font-display text-xl font-semibold text-ember-600">{formatCurrency(stats.balance)}</dd>
                </div>
              </dl>
              <div className="mt-4 flex items-start gap-2 border-t border-sand pt-3 text-[10.5px] leading-5 text-ink-muted">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Based on {spentCount} published expenditure {spentCount === 1 ? "record" : "records"} and
                completed monetary contributions. All data in this workspace is demonstration data.
                <Link to="/transparency" className="ml-1 shrink-0 font-semibold text-ember-600 hover:underline">
                  Full ledger
                </Link>
              </div>
            </div>
          </div>

          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-[28px] border border-sand bg-white p-5 shadow-soft sm:p-6">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <p className="font-display text-[30px] font-semibold leading-none tracking-tight text-ink">
                    {formatCurrency(stats.raised)}
                  </p>
                  <p className="mt-1 text-[11.5px] text-ink-muted">
                    raised of <span className="font-semibold text-ink-600">{formatCurrency(campaign.targetAmount)}</span> goal
                  </p>
                </div>
                <Badge tone={stats.progress >= 100 ? "success" : "ember"}>{stats.progress}%</Badge>
              </div>
              <Progress value={stats.progress} className="mt-4" />
              <div className="mt-4 grid grid-cols-3 divide-x divide-sand rounded-xl bg-cream/60 py-2.5 text-center">
                <div>
                  <p className="text-[13px] font-semibold text-ink">{stats.donorCount}</p>
                  <p className="text-[9px] uppercase tracking-[0.06em] text-ink-muted">Supporters</p>
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-ink">{stats.itemsDistributed.toLocaleString("en-US")}</p>
                  <p className="text-[9px] uppercase tracking-[0.06em] text-ink-muted">Items out</p>
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-ink">
                    {closed ? "Closed" : stats.daysLeft > 0 ? stats.daysLeft : 0}
                  </p>
                  <p className="text-[9px] uppercase tracking-[0.06em] text-ink-muted">{closed ? "Status" : "Days left"}</p>
                </div>
              </div>

              <div className="mt-5 space-y-2">
                {closed ? (
                  <div className="rounded-xl bg-cream px-3 py-2.5 text-center text-[11.5px] font-medium text-ink-600">
                    This campaign is closed. You can still support the general winter relief fund.
                  </div>
                ) : (
                  <ButtonLink
                    to={`/donate?campaign=${campaign.id}`}
                    variant="accent"
                    size="lg"
                    fullWidth
                    trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  >
                    Donate to this campaign
                  </ButtonLink>
                )}
                <ButtonLink
                  to={`/donate?type=items&campaign=${campaign.id}`}
                  variant="outline"
                  size="md"
                  fullWidth
                  leadingIcon={<Package className="h-4 w-4" aria-hidden="true" />}
                >
                  Give supplies instead
                </ButtonLink>
              </div>

              <div className="mt-5 space-y-2.5 border-t border-sand pt-4">
                <p className="flex items-center gap-2 text-[11px] text-ink-muted">
                  <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {closed ? "Closed" : "Closes"} {formatDate(campaign.closesAt)}
                </p>
                <p className="flex items-center gap-2 text-[11px] text-ink-muted">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {campaign.location}
                </p>
                <p className="flex items-center gap-2 text-[11px] text-ink-muted">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Organized by {db.organization.name}
                </p>
              </div>
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-ice-50/70 p-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-ice-600">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[10.5px] font-semibold text-ink">{db.organization.name}</p>
                  <p className="mt-0.5 text-[9.5px] leading-4 text-ink-muted">
                    {verification.label} · {verification.description}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-center text-[9.5px] leading-4 text-ink-muted/80">
                Demo checkout. No payment is processed and no goods are dispatched.
              </p>
            </div>
          </aside>
        </div>

        {related.length ? (
          <div className="mt-16 border-t border-sand pt-10">
            <SectionHeading
              eyebrow="Keep the warmth going"
              title="Other active campaigns"
              action={<ButtonLink to="/campaigns" variant="outline" size="sm">View all</ButtonLink>}
            />
            <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {related.map((item) => (
                <CampaignCard key={item.id} campaign={item} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
