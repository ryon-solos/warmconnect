import { ArrowUpRight, MapPin, Users } from "lucide-react";
import { Link } from "react-router-dom";
import type { Campaign } from "../../types";
import { CAMPAIGN_CATEGORY_LABELS, CAMPAIGN_STATUS_META } from "../../lib/constants";
import { campaignStats } from "../../lib/selectors";
import { useStore } from "../../context/StoreContext";
import { formatCurrency, truncate } from "../../lib/utils";
import { Badge, ButtonLink, DemoBadge, Progress } from "../ui";
import { CampaignArt } from "./CampaignArt";

export function CampaignCard({ campaign }: { campaign: Campaign }) {
  const { db } = useStore();
  const stats = campaignStats(db, campaign);
  const status = CAMPAIGN_STATUS_META[campaign.status];

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl2 border border-sand bg-white transition duration-200 hover:border-pine-600/25 hover:shadow-soft">
      <div className="relative">
        <CampaignArt campaign={campaign} />
        <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
          <Badge tone={status.tone} dot>
            {status.label}
          </Badge>
        </div>
        <div className="absolute right-4 top-4">
          <DemoBadge label="Demo" />
        </div>
        <span className="absolute bottom-3 left-4 rounded-full border border-sand bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold text-ink-600 backdrop-blur">
          {CAMPAIGN_CATEGORY_LABELS[campaign.category]}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
          <MapPin className="h-3.5 w-3.5 text-ember-500" aria-hidden="true" />
          {campaign.location}
        </div>
        <h3 className="mt-2 text-[19px] font-semibold leading-[1.3] tracking-[-0.02em] text-ink">
          <Link
            to={`/campaigns/${campaign.id}`}
            className="transition hover:text-pine-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-700/30 focus-visible:ring-offset-2"
          >
            {campaign.title}
          </Link>
        </h3>
        <p className="mt-1.5 text-[13px] leading-6 text-ink-muted">
          {truncate(campaign.description, 132)}
        </p>

        <div className="mt-auto pt-5">
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <p className="text-[13px] font-semibold text-ink">
              {formatCurrency(stats.raised)}
              <span className="ml-1 font-normal text-ink-muted">of {formatCurrency(campaign.targetAmount)}</span>
            </p>
            <span className="text-[11px] font-semibold text-ink-muted">{stats.progress}%</span>
          </div>
          <Progress value={stats.progress} tone="pine" />
          <div className="mt-2 flex items-center justify-between text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3 w-3" aria-hidden="true" />
              {stats.donorCount} supporters
            </span>
            <span>{campaign.status === "active" ? `${Math.max(stats.daysLeft, 0)} days left` : status.label}</span>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <ButtonLink
              to={`/donate?campaign=${campaign.id}`}
              variant="primary"
              size="sm"
              className="flex-1"
              trailingIcon={<ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Support campaign
            </ButtonLink>
            <ButtonLink to={`/campaigns/${campaign.id}`} variant="outline" size="sm">
              Details
            </ButtonLink>
          </div>
        </div>
      </div>
    </article>
  );
}
