import { ArrowRight, ArrowUpRight, Clock3, Eye, HandHeart, MapPin, Users } from "lucide-react";
import { Link } from "react-router-dom";
import type { Campaign } from "../../types";
import { CAMPAIGN_CATEGORY_LABELS } from "../../lib/constants";
import { campaignStats } from "../../lib/selectors";
import { useStore } from "../../context/StoreContext";
import { formatCurrency, truncate } from "../../lib/utils";
import { Badge, ButtonLink, DemoBadge, Progress } from "../ui";
import { CampaignArt } from "./CampaignArt";
import { CampaignStatusBadge } from "./StatusBadges";
import { WatchAdButton } from "./WatchAdModal";

export function CampaignCard({ campaign }: { campaign: Campaign }) {
  const { db } = useStore();
  const stats = campaignStats(db, campaign);
  const active = campaign.status === "active";

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl2 border border-sand bg-white transition duration-200 hover:border-pine-600/25 hover:shadow-soft">
      <div className="relative">
        <Link to={`/campaigns/${campaign.id}`} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-pine-700/30" aria-label={`View ${campaign.title}`}>
          <CampaignArt campaign={campaign} />
        </Link>
        <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
          <CampaignStatusBadge status={campaign.status} />
        </div>
        <div className="absolute right-4 top-4">
          <DemoBadge label="Demo" />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
          <span>{CAMPAIGN_CATEGORY_LABELS[campaign.category]}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3" aria-hidden="true" />
            {campaign.location}
          </span>
        </div>
        <h3 className="mt-2 text-[18px] font-semibold leading-snug tracking-[-0.015em] text-ink">
          <Link to={`/campaigns/${campaign.id}`} className="transition hover:text-pine-700">
            {campaign.title}
          </Link>
        </h3>
        <p className="mt-1.5 text-[12.5px] leading-5 text-ink-muted">
          {truncate(campaign.tagline, 110)}
        </p>
        <p className="mt-2 text-[11px] font-medium text-ink-muted">
          Led by <span className="text-ink-600">{campaign.organizationName}</span>
        </p>

        <div className="mt-4">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[13px] font-semibold text-ink">
              {formatCurrency(stats.grossRaised)}
              <span className="ml-1 text-[11px] font-normal text-ink-muted">
                of {formatCurrency(campaign.targetAmount)} goal
              </span>
            </p>
            <span className="text-[11px] font-semibold text-pine-700">{stats.progress}%</span>
          </div>
          <Progress value={stats.progress} tone="pine" className="mt-2" label={`${campaign.title} funding progress`} />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[11px] text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {stats.donorCount} donor{stats.donorCount === 1 ? "" : "s"}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
            {stats.daysLeft > 0 ? `${stats.daysLeft} days left` : "Closing date passed"}
          </span>
          <Badge tone="info" className="!px-2 !text-[10px]">
            <Eye className="h-3 w-3" aria-hidden="true" />
            {stats.views} ad view{stats.views === 1 ? "" : "s"}
          </Badge>
        </div>

        <div className="mt-auto pt-4">
          <div className="flex flex-wrap gap-2">
            {active ? (
              <ButtonLink
                to={`/donate?campaign=${campaign.id}`}
                size="sm"
                className="flex-1"
                leadingIcon={<HandHeart className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Donate
              </ButtonLink>
            ) : (
              <span className="inline-flex h-9 flex-1 items-center justify-center rounded-lg border border-sand bg-cream px-3 text-[12px] font-semibold text-ink-muted">
                Campaign {campaign.status}
              </span>
            )}
            {active ? (
              <WatchAdButton
                target="campaign"
                campaignId={campaign.id}
                size="sm"
                label="Watch ad"
                className="flex-1"
              />
            ) : null}
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-sand pt-2.5 text-[11px]">
            <Link
              to={`/campaigns/${campaign.id}`}
              className="inline-flex items-center gap-1 font-semibold text-ink-600 transition hover:text-pine-700"
            >
              Details
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
            <Link
              to={`/campaigns/${campaign.id}#volunteer`}
              className="inline-flex items-center gap-1 font-semibold text-pine-700 transition hover:text-pine-600"
            >
              Apply as volunteer
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
          <p className="mt-2 text-[10px] leading-4 text-ink-muted">
            Ad views: 97% of each prepaid view goes to this campaign · donations: 95% to its private pool.
          </p>
        </div>
      </div>
    </article>
  );
}
