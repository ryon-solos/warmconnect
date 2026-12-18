import type { DatabaseState, User } from "../types";
import {
  ASSISTANCE_CATEGORIES,
  CAMPAIGN_STATUS_META,
  EXPENDITURE_CATEGORY_LABELS,
  REQUEST_STATUS_META,
  VOLUNTEER_ACTIVITIES,
  VOLUNTEER_STATUS_META,
} from "./constants";
import { budgetLabel, campaignName, fundStatusLabel } from "./selectors";
import { formatCurrency, formatDate } from "./utils";

export type SearchScope = "user" | "organizer";

export type SearchResultType =
  | "request"
  | "campaign"
  | "donation"
  | "volunteer"
  | "distribution"
  | "expenditure"
  | "payment"
  | "dispatch"
  | "activity";

export interface SearchResult {
  id: string;
  type: SearchResultType;
  group: string;
  title: string;
  subtitle: string;
  path: string;
  score: number;
  meta?: string;
}

export const SEARCH_GROUP_LABELS: Record<SearchResultType, string> = {
  request: "Assistance requests",
  campaign: "Campaigns",
  donation: "Contributions",
  volunteer: "Volunteers",
  distribution: "Distributions",
  expenditure: "Expenditures",
  payment: "Volunteer UPI payouts",
  dispatch: "Automated dispatches",
  activity: "Automation activity",
};

export const SEARCH_TYPE_LABELS: Record<SearchResultType, string> = {
  request: "Request",
  campaign: "Campaign",
  donation: "Contribution",
  volunteer: "Volunteer",
  distribution: "Distribution",
  expenditure: "Expenditure",
  payment: "UPI payout",
  dispatch: "Dispatch",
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
  return query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);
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
  const organizer = scope === "organizer";
  const base = organizer ? "/organizer" : "/dashboard";
  const candidates: SearchCandidate[] = [];

  const isOwnUser = (userId: string | undefined, email: string) =>
    Boolean(viewer) &&
    (userId === viewer?.id || email.toLowerCase() === viewer?.email.toLowerCase());

  const linkedVolunteers = viewer
    ? db.volunteers.filter(
        (volunteer) =>
          volunteer.userId === viewer.id ||
          volunteer.email.toLowerCase() === viewer.email.toLowerCase(),
      )
    : [];
  const linkedVolunteerIds = new Set(linkedVolunteers.map((volunteer) => volunteer.id));

  // Requests
  for (const request of db.requests) {
    if (!organizer && !isOwnUser(request.userId, request.email)) continue;
    const categoryLabels = ASSISTANCE_CATEGORIES.filter((category) =>
      request.categories.includes(category.value),
    )
      .map((category) => category.label)
      .join(", ");
    candidates.push({
      id: request.id,
      type: "request",
      title: organizer ? `${request.id} · ${request.fullName}` : `${request.id} · ${request.location}`,
      subtitle: organizer
        ? `${REQUEST_STATUS_META[request.status].label} · ${categoryLabels || "Winter essentials"} · ${request.location}`
        : `${REQUEST_STATUS_META[request.status].label} · ${categoryLabels || "Winter essentials"}`,
      path: pathWithQuery(`${base}/requests`, request.id),
      keywords: [
        request.id,
        request.fullName,
        request.email,
        request.phone,
        request.location,
        request.status,
        request.urgency,
        categoryLabels,
        request.description,
        request.campaignId ?? "",
      ],
    });
  }

  // Campaigns
  for (const campaign of db.campaigns) {
    if (!organizer && !campaign.published) continue;
    candidates.push({
      id: campaign.id,
      type: "campaign",
      title: campaign.title,
      subtitle: `${CAMPAIGN_STATUS_META[campaign.status].label} · ${campaign.location} · goal ${formatCurrency(campaign.targetAmount)}`,
      path: organizer ? pathWithQuery(`${base}/campaigns`, campaign.title) : `/campaigns/${campaign.id}`,
      keywords: [
        campaign.title,
        campaign.tagline,
        campaign.description,
        campaign.location,
        campaign.category,
        campaign.status,
        ...campaign.essentials,
        ...campaign.story,
      ],
    });
  }

  // Donations
  for (const donation of db.donations) {
    if (!organizer && !isOwnUser(donation.userId, donation.donorEmail)) continue;
    const itemText = (donation.items ?? []).map((item) => `${item.name} x${item.quantity}`).join(", ");
    candidates.push({
      id: donation.id,
      type: "donation",
      title: `${donation.donorName} · ${donation.reference}`,
      subtitle:
        donation.type === "monetary"
          ? `${formatCurrency(donation.amount)} to ${campaignName(db, donation.campaignId)} · ${formatDate(donation.createdAt)}`
          : `${itemText || "In-kind pledge"} · ${donation.purpose}`,
      path: pathWithQuery(`${base}/donations`, donation.reference),
      keywords: [
        donation.reference,
        donation.donorName,
        donation.donorEmail,
        donation.purpose,
        donation.status,
        donation.campaignId,
        campaignName(db, donation.campaignId),
        itemText,
      ],
    });
  }

  // Volunteers
  for (const volunteer of db.volunteers) {
    if (!organizer && !linkedVolunteerIds.has(volunteer.id)) continue;
    const activity = VOLUNTEER_ACTIVITIES.find((item) => item.value === volunteer.activity)?.label ?? volunteer.activity;
    candidates.push({
      id: volunteer.id,
      type: "volunteer",
      title: volunteer.name,
      subtitle: organizer
        ? `${VOLUNTEER_STATUS_META[volunteer.status].label} · ${activity} · ${volunteer.location}`
        : `${VOLUNTEER_STATUS_META[volunteer.status].label} · ${activity}`,
      path: organizer
        ? pathWithQuery(`${base}/volunteers`, volunteer.name)
        : `${base}/volunteer`,
      keywords: [
        volunteer.name,
        volunteer.email,
        volunteer.phone,
        volunteer.location,
        volunteer.skills,
        volunteer.availability,
        volunteer.activity,
        activity,
        volunteer.status,
      ],
    });
  }

  // Distributions
  if (organizer) {
    for (const record of db.distributions) {
      const volunteer = db.volunteers.find((item) => item.id === record.volunteerId);
      const itemText = record.items.map((item) => `${item.name} x${item.quantity}`).join(", ");
      candidates.push({
        id: record.id,
        type: "distribution",
        title: `${record.reference} · ${record.location}`,
        subtitle: `${itemText} · ${record.status} · proof ${record.proofRef}`,
        path: pathWithQuery(`${base}/distributions`, record.reference),
        keywords: [
          record.reference,
          record.location,
          record.proofRef,
          record.notes ?? "",
          record.requestId ?? "",
          volunteer?.name ?? "",
          record.status,
          itemText,
        ],
      });
    }
  }

  // Expenditures (organizer only; public side has the transparency page)
  if (organizer) {
    for (const record of db.expenditures) {
      candidates.push({
        id: record.id,
        type: "expenditure",
        title: `${record.reference} · ${record.vendor}`,
        subtitle: `${formatCurrency(record.amount)} · ${record.description} · ${EXPENDITURE_CATEGORY_LABELS[record.category] ?? record.category}`,
        path: pathWithQuery(`${base}/donations`, record.reference, { tab: "expenditures" }),
        keywords: [
          record.reference,
          record.vendor,
          record.description,
          record.receiptRef ?? "",
          record.category,
          campaignName(db, record.campaignId),
        ],
      });
    }
  }

  // Volunteer UPI payouts
  for (const payment of db.fundPayments ?? []) {
    if (!organizer && !linkedVolunteerIds.has(payment.volunteerId)) continue;
    candidates.push({
      id: payment.id,
      type: "payment",
      title: `${payment.reference} · ${payment.volunteerName} → ${payment.payeeName}`,
      subtitle: `${formatCurrency(payment.amount)} · ${fundStatusLabel(payment.status)} · risk ${payment.riskScore}/100 · ${payment.purpose}`,
      path: organizer
        ? pathWithQuery(`${base}/automation`, payment.reference, { focus: payment.id })
        : `${base}/volunteer`,
      keywords: [
        payment.reference,
        payment.volunteerName,
        payment.payeeName,
        payment.upiId,
        payment.purpose,
        payment.upiReference ?? "",
        payment.receiptRef ?? "",
        payment.category,
        payment.status,
        fundStatusLabel(payment.status),
        ...payment.riskReasons,
        budgetLabel(db, payment.campaignId),
      ],
    });
  }

  // Dispatches & automation activity (organizer)
  if (organizer) {
    for (const dispatch of db.dispatches ?? []) {
      const request = db.requests.find((item) => item.id === dispatch.requestId);
      const volunteer = db.volunteers.find((item) => item.id === dispatch.volunteerId);
      candidates.push({
        id: dispatch.id,
        type: "dispatch",
        title: `${dispatch.requestId} → ${volunteer?.name ?? "Volunteer"}`,
        subtitle: `${dispatch.status} · ${dispatch.distanceKm.toFixed(1)} km · match ${dispatch.matchScore} · ${request?.location ?? ""}`,
        path: pathWithQuery(`${base}/automation`, dispatch.requestId, { tab: "dispatches" }),
        keywords: [
          dispatch.requestId,
          dispatch.id,
          volunteer?.name ?? "",
          request?.location ?? "",
          dispatch.status,
          dispatch.reason,
        ],
      });
    }
    for (const item of db.activity) {
      if (item.entity !== "automation" && item.entity !== "payment") continue;
      candidates.push({
        id: item.id,
        type: "activity",
        title: `${item.action} · ${item.actor}`,
        subtitle: item.detail,
        path: pathWithQuery(`${base}/automation`, item.id, { tab: "activity" }),
        keywords: [item.action, item.detail, item.actor, item.entity, "automation", "risk", "dispatch"],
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
      ? ["payment", "dispatch", "request", "volunteer"]
      : ["request", "campaign", "payment", "donation"];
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
