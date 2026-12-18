import type { DatabaseState, User } from "../types";
import {
  AD_POOL_STATUS_META,
  AD_STATUS_META,
  AD_TARGET_LABELS,
  CAMPAIGN_STATUS_META,
  ORGANIZER_APPLICATION_STATUS_META,
  POOL_ENTRY_KIND_LABELS,
  VOLUNTEER_APPLICATION_STATUS_META,
} from "./constants";
import {
  campaignName,
  organizerApplications,
  organizerDonations,
  organizerVolunteerApplications,
  userDonations,
} from "./selectors";
import { formatCurrency, formatDate } from "./utils";

export type SearchScope = "donor" | "organizer" | "advertiser" | "admin";

export type SearchResultType =
  | "campaign"
  | "donation"
  | "volunteer_application"
  | "pool_entry"
  | "ad_pool"
  | "ad"
  | "organizer_application"
  | "grant"
  | "activity";

export interface SearchResult {
  id: string;
  type: SearchResultType;
  group: string;
  title: string;
  subtitle: string;
  path: string;
  score: number;
}

export const SEARCH_GROUP_LABELS: Record<SearchResultType, string> = {
  campaign: "Campaigns",
  donation: "Contributions",
  volunteer_application: "Volunteer applications",
  pool_entry: "Private pool ledger",
  ad_pool: "Ad pools",
  ad: "Ad creatives",
  organizer_application: "Organizer applications",
  grant: "Direct Fund grants",
  activity: "Activity",
};

export const SEARCH_TYPE_LABELS: Record<SearchResultType, string> = {
  campaign: "Campaign",
  donation: "Contribution",
  volunteer_application: "Volunteer application",
  pool_entry: "Pool entry",
  ad_pool: "Ad pool",
  ad: "Ad creative",
  organizer_application: "Organizer application",
  grant: "Direct grant",
  activity: "Activity",
};

interface SearchCandidate {
  id: string;
  type: SearchResultType;
  title: string;
  subtitle: string;
  path: string;
  keywords?: string[];
}

function tokenize(query: string): string[] {
  return query.toLowerCase().trim().split(/\s+/).filter(Boolean);
}

function scoreCandidate(candidate: SearchCandidate, tokens: string[], rawQuery: string): number {
  const title = candidate.title.toLowerCase();
  const haystack = [candidate.title, candidate.subtitle, ...(candidate.keywords ?? [])]
    .join(" ")
    .toLowerCase();
  if (!tokens.every((token) => haystack.includes(token))) return 0;
  let score = 10;
  if (title === rawQuery) score += 120;
  else if (title.startsWith(rawQuery)) score += 70;
  else if (title.includes(rawQuery)) score += 45;
  for (const token of tokens) {
    if (title.includes(token)) score += 14;
    if ((candidate.keywords ?? []).some((word) => word.toLowerCase().includes(token))) score += 5;
  }
  return score;
}

function pathWithQuery(base: string, query: string, extra?: Record<string, string>): string {
  const params = new URLSearchParams({ q: query, ...(extra ?? {}) });
  return `${base}?${params.toString()}`;
}

export function buildSearchCandidates(
  db: DatabaseState,
  scope: SearchScope,
  viewer: User | null,
): SearchCandidate[] {
  const candidates: SearchCandidate[] = [];
  const ownCampaignIds = new Set(
    viewer
      ? db.campaigns.filter((campaign) => campaign.organizerId === viewer.id).map((campaign) => campaign.id)
      : [],
  );

  // Campaigns
  for (const campaign of db.campaigns) {
    if (!campaign.published && scope !== "admin") continue;
    if (scope === "organizer" && !ownCampaignIds.has(campaign.id)) continue;
    candidates.push({
      id: campaign.id,
      type: "campaign",
      title: campaign.title,
      subtitle: `${CAMPAIGN_STATUS_META[campaign.status].label} · ${campaign.organizationName} · ${campaign.location} · target ${formatCurrency(campaign.targetAmount)}`,
      path:
        scope === "organizer"
          ? `/organizer/campaigns/${campaign.id}`
          : `/campaigns/${campaign.id}`,
      keywords: [
        campaign.id,
        campaign.title,
        campaign.tagline,
        campaign.description,
        campaign.location,
        campaign.category,
        campaign.status,
        campaign.organizationName,
        ...campaign.essentials,
        ...campaign.story,
      ],
    });
  }

  // Donations
  const donations =
    scope === "organizer"
      ? organizerDonations(db, viewer?.id)
      : scope === "donor"
        ? userDonations(db, viewer?.id, viewer?.email)
        : scope === "admin"
          ? db.donations
          : [];
  for (const donation of donations) {
    candidates.push({
      id: donation.id,
      type: "donation",
      title: `${donation.donorName} · ${donation.reference}`,
      subtitle: `${formatCurrency(donation.amount)} · ${donation.destination === "direct" ? "WarmConnect Direct Fund" : campaignName(db, donation.campaignId)} · fee ${(donation.feeRate * 100).toFixed(0)}% · ${formatDate(donation.createdAt)}`,
      path:
        scope === "organizer"
          ? pathWithQuery("/organizer/contributions", donation.reference)
          : scope === "admin"
            ? pathWithQuery("/admin/direct-fund", donation.reference)
            : pathWithQuery("/dashboard/donations", donation.reference),
      keywords: [
        donation.reference,
        donation.donorName,
        donation.donorEmail,
        donation.purpose,
        donation.status,
        donation.destination,
        donation.campaignId ?? "",
        campaignName(db, donation.campaignId),
      ],
    });
  }

  // Volunteer applications (campaign-scoped only)
  const applications =
    scope === "organizer"
      ? organizerVolunteerApplications(db, viewer?.id)
      : scope === "donor"
        ? db.volunteerApplications
            .filter(
              (app) =>
                viewer &&
                (app.userId === viewer.id || app.email.toLowerCase() === viewer.email.toLowerCase()),
            )
            .map((app) => ({
              ...app,
              campaignTitle: campaignName(db, app.campaignId),
              campaignStatus: db.campaigns.find((c) => c.id === app.campaignId)?.status ?? "paused",
            }))
        : scope === "admin"
          ? db.volunteerApplications.map((app) => ({
              ...app,
              campaignTitle: campaignName(db, app.campaignId),
              campaignStatus: db.campaigns.find((c) => c.id === app.campaignId)?.status ?? ("paused" as const),
            }))
          : [];
  for (const app of applications) {
    candidates.push({
      id: app.id,
      type: "volunteer_application",
      title: `${app.name} · ${app.campaignTitle}`,
      subtitle: `${VOLUNTEER_APPLICATION_STATUS_META[app.status].label} · ${app.availability} · ${app.location}`,
      path:
        scope === "organizer"
          ? pathWithQuery("/organizer/volunteer-applications", app.name)
          : scope === "admin"
            ? pathWithQuery("/transparency", app.name)
            : "/dashboard/volunteer",
      keywords: [
        app.name,
        app.email,
        app.phone,
        app.location,
        app.availability,
        app.skills,
        app.motivation,
        app.status,
        app.campaignTitle,
        "volunteer",
      ],
    });
  }

  // Private pool entries (organizer / admin only)
  const poolEntries =
    scope === "organizer"
      ? db.poolEntries.filter((entry) => ownCampaignIds.has(entry.campaignId))
      : scope === "admin"
        ? db.poolEntries
        : [];
  for (const entry of poolEntries) {
    candidates.push({
      id: entry.id,
      type: "pool_entry",
      title: `${entry.reference} · ${entry.description}`,
      subtitle: `${entry.direction === "credit" ? "+" : "−"}${formatCurrency(entry.amount)} · ${POOL_ENTRY_KIND_LABELS[entry.kind]} · ${campaignName(db, entry.campaignId)}`,
      path:
        scope === "organizer"
          ? `/organizer/campaigns/${entry.campaignId}`
          : "/admin/direct-fund",
      keywords: [
        entry.reference,
        entry.description,
        entry.kind,
        entry.category ?? "",
        entry.vendor ?? "",
        entry.receiptRef ?? "",
        campaignName(db, entry.campaignId),
      ],
    });
  }

  // Ad pools / creatives (advertiser own or admin)
  const advertiserId =
    scope === "advertiser" && viewer
      ? db.advertisers.find((advertiser) => advertiser.userId === viewer.id)?.id
      : undefined;
  const pools =
    scope === "admin"
      ? db.adPools
      : scope === "advertiser"
        ? db.adPools.filter((pool) => pool.advertiserId === advertiserId)
        : [];
  for (const pool of pools) {
    const advertiser = db.advertisers.find((item) => item.id === pool.advertiserId);
    candidates.push({
      id: pool.id,
      type: "ad_pool",
      title: pool.name,
      subtitle: `${advertiser?.companyName ?? "Advertiser"} · ${AD_TARGET_LABELS[pool.target]} · ${formatCurrency(pool.spent)} / ${formatCurrency(pool.budget)} · ${AD_POOL_STATUS_META[pool.status].label}`,
      path:
        scope === "admin"
          ? pathWithQuery("/admin/ad-review", pool.name)
          : pathWithQuery("/advertiser/pools", pool.name),
      keywords: [
        pool.name,
        pool.id,
        pool.target,
        pool.status,
        pool.campaignId ?? "",
        advertiser?.companyName ?? "",
        campaignName(db, pool.campaignId),
        String(pool.cpv),
      ],
    });
  }
  const ads =
    scope === "admin"
      ? db.ads
      : scope === "advertiser"
        ? db.ads.filter((ad) => ad.advertiserId === advertiserId)
        : [];
  for (const ad of ads) {
    const pool = db.adPools.find((item) => item.id === ad.poolId);
    candidates.push({
      id: ad.id,
      type: "ad",
      title: `${ad.headline} · ${AD_STATUS_META[ad.status].label}`,
      subtitle: `${pool?.name ?? "Ad pool"} · ${ad.cta}`,
      path: scope === "admin" ? "/admin/ad-review" : "/advertiser/ads",
      keywords: [
        ad.headline,
        ad.body,
        ad.cta,
        ad.destinationUrl,
        ad.status,
        ad.reviewNote ?? "",
        pool?.name ?? "",
      ],
    });
  }

  // Organizer applications + direct grants (admin)
  if (scope === "admin") {
    for (const app of organizerApplications(db)) {
      candidates.push({
        id: app.id,
        type: "organizer_application",
        title: `${app.organizationName} · ${app.applicantName}`,
        subtitle: `${ORGANIZER_APPLICATION_STATUS_META[app.status].label} · ${app.location} · ${app.reference}`,
        path: pathWithQuery("/admin/organizer-applications", app.organizationName),
        keywords: [
          app.reference,
          app.applicantName,
          app.email,
          app.phone,
          app.organizationName,
          app.organizationType,
          app.location,
          app.website ?? "",
          app.mission,
          app.campaignIdea,
          app.status,
        ],
      });
    }
    for (const grant of db.directGrants) {
      candidates.push({
        id: grant.id,
        type: "grant",
        title: `${grant.reference} · ${grant.organizationName}`,
        subtitle: `${formatCurrency(grant.amount)} · ${grant.note}`,
        path: pathWithQuery("/admin/direct-fund", grant.reference),
        keywords: [grant.reference, grant.organizationName, grant.note, String(grant.amount)],
      });
    }
  }

  // Activity (organizer/own campaigns + admin)
  if (scope === "organizer" || scope === "admin") {
    for (const item of db.activity) {
      candidates.push({
        id: item.id,
        type: "activity",
        title: `${item.action} · ${item.actor}`,
        subtitle: item.detail,
        path:
          scope === "organizer"
            ? pathWithQuery("/organizer/transparency", item.action)
            : pathWithQuery("/admin", item.action),
        keywords: [item.action, item.detail, item.actor, item.entity],
      });
    }
  }

  return candidates;
}

export function searchDatabase(
  db: DatabaseState,
  query: string,
  scope: SearchScope,
  viewer: User | null,
  limit = 28,
): SearchResult[] {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const tokens = tokenize(trimmed);
  const rawQuery = trimmed.toLowerCase();
  const candidates = buildSearchCandidates(db, scope, viewer);
  const scored = candidates
    .map((candidate) => ({ candidate, score: scoreCandidate(candidate, tokens, rawQuery) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.candidate.title.localeCompare(b.candidate.title));
  const perType = new Map<SearchResultType, number>();
  const results: SearchResult[] = [];
  for (const entry of scored) {
    const count = perType.get(entry.candidate.type) ?? 0;
    if (count >= 6) continue;
    perType.set(entry.candidate.type, count + 1);
    results.push({
      id: entry.candidate.id,
      type: entry.candidate.type,
      group: SEARCH_GROUP_LABELS[entry.candidate.type],
      title: entry.candidate.title,
      subtitle: entry.candidate.subtitle,
      path: entry.candidate.path,
      score: entry.score,
    });
    if (results.length >= limit) break;
  }
  return results;
}

export function recentSearchCandidates(
  db: DatabaseState,
  scope: SearchScope,
  viewer: User | null,
): SearchResult[] {
  const candidates = buildSearchCandidates(db, scope, viewer);
  const wanted: SearchResultType[] =
    scope === "organizer"
      ? ["campaign", "volunteer_application", "pool_entry", "donation"]
      : scope === "advertiser"
        ? ["ad_pool", "ad"]
        : scope === "admin"
          ? ["organizer_application", "ad", "grant"]
          : ["campaign", "donation", "volunteer_application"];
  const results: SearchResult[] = [];
  for (const type of wanted) {
    const matches = candidates.filter((candidate) => candidate.type === type).slice(0, 2);
    for (const candidate of matches) {
      results.push({
        id: candidate.id,
        type: candidate.type,
        group: SEARCH_GROUP_LABELS[candidate.type],
        title: candidate.title,
        subtitle: candidate.subtitle,
        path: candidate.path,
        score: 0,
      });
    }
  }
  return results;
}
