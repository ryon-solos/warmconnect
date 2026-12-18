import type {
  Ad,
  AdPool,
  AdPoolTarget,
  AdView,
  Advertiser,
  AppNotification,
  Campaign,
  CampaignPoolEntry,
  CampaignVolunteerApplication,
  DatabaseState,
  Donation,
  OrganizerApplication,
  User,
} from "../types";
import {
  AD_MIN_RUNTIME_SECONDS,
  campaignAdViews,
  campaignPoolBalance,
  daysRemaining,
  directAdViews,
  poolPacing,
  poolEntrySigned,
  roundMoney,
  roundShare,
  utcDayKey,
  type PoolPacing,
} from "./economics";
import { POOL_EXPENSE_CATEGORY_LABELS } from "./constants";
import { percent } from "./utils";

export function isCompletedDonation(donation: Donation): boolean {
  return donation.status === "completed";
}

export function campaignName(db: DatabaseState, campaignId?: string): string {
  if (!campaignId) return "WarmConnect Direct Fund";
  return db.campaigns.find((campaign) => campaign.id === campaignId)?.title ?? "Unknown campaign";
}

export function organizerCampaigns(db: DatabaseState, userId?: string): Campaign[] {
  if (!userId) return [];
  return db.campaigns.filter((campaign) => campaign.organizerId === userId);
}

export interface CampaignStats {
  grossRaised: number;
  netDonations: number;
  adRevenue: number;
  poolBalance: number;
  spent: number;
  donorCount: number;
  progress: number;
  daysLeft: number;
  pendingVolunteerApplications: number;
  totalVolunteerApplications: number;
  views: number;
  adRuntimeSeconds: number;
}

export function campaignStats(db: DatabaseState, campaign: Campaign): CampaignStats {
  const donations = db.donations.filter(
    (donation) =>
      isCompletedDonation(donation) && donation.destination === "campaign" && donation.campaignId === campaign.id,
  );
  const grossRaised = roundMoney(donations.reduce((sum, donation) => sum + donation.amount, 0));
  const netDonations = roundMoney(donations.reduce((sum, donation) => sum + donation.netAmount, 0));
  const views = campaignAdViews(db, campaign.id);
  const adRevenue = roundShare(views.reduce((sum, view) => sum + view.recipientShare, 0));
  const entries = db.poolEntries.filter((entry) => entry.campaignId === campaign.id);
  const spent = roundMoney(
    entries
      .filter((entry) => entry.direction === "debit" && entry.kind === "expense")
      .reduce((sum, entry) => sum + entry.amount, 0),
  );
  const apps = db.volunteerApplications.filter((app) => app.campaignId === campaign.id);
  const pool = db.adPools.find(
    (item) => item.target === "campaign" && item.campaignId === campaign.id && item.status !== "completed",
  );
  const closesAt = new Date(campaign.closesAt).getTime();
  const daysLeft = Math.max(0, Math.ceil((closesAt - Date.now()) / 86_400_000));
  return {
    grossRaised,
    netDonations,
    adRevenue,
    poolBalance: campaignPoolBalance(db, campaign.id),
    spent,
    donorCount: new Set(donations.map((donation) => donation.donorEmail.toLowerCase())).size,
    progress: percent(grossRaised, campaign.targetAmount),
    daysLeft,
    pendingVolunteerApplications: apps.filter((app) => app.status === "pending").length,
    totalVolunteerApplications: apps.length,
    views: views.length,
    adRuntimeSeconds: pool ? poolPacing(pool).runtimeSeconds : AD_MIN_RUNTIME_SECONDS,
  };
}

export function campaignPoolLedger(db: DatabaseState, campaignId: string): CampaignPoolEntry[] {
  return db.poolEntries
    .filter((entry) => entry.campaignId === campaignId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export interface DirectFundSummary {
  grossDonations: number;
  netDonations: number;
  adRevenue: number;
  platformAdShare: number;
  grantsTotal: number;
  available: number;
  donorCount: number;
  views: number;
}

export function directFundSummary(db: DatabaseState): DirectFundSummary {
  const donations = db.donations.filter(
    (donation) => isCompletedDonation(donation) && donation.destination === "direct",
  );
  const grossDonations = roundMoney(donations.reduce((sum, donation) => sum + donation.amount, 0));
  const netDonations = roundMoney(donations.reduce((sum, donation) => sum + donation.netAmount, 0));
  const views = directAdViews(db);
  const adRevenue = roundShare(views.reduce((sum, view) => sum + view.recipientShare, 0));
  const platformAdShare = roundShare(views.reduce((sum, view) => sum + view.platformShare, 0));
  const grantsTotal = roundMoney(db.directGrants.reduce((sum, grant) => sum + grant.amount, 0));
  return {
    grossDonations,
    netDonations,
    adRevenue,
    platformAdShare,
    grantsTotal,
    available: roundMoney(netDonations + adRevenue - grantsTotal),
    donorCount: new Set(donations.map((donation) => donation.donorEmail.toLowerCase())).size,
    views: views.length,
  };
}

export interface PlatformRevenue {
  campaignFees: number;
  directFees: number;
  adPlatform: number;
  total: number;
}

export function platformRevenue(db: DatabaseState): PlatformRevenue {
  const completed = db.donations.filter(isCompletedDonation);
  const campaignFees = roundMoney(
    completed
      .filter((donation) => donation.destination === "campaign")
      .reduce((sum, donation) => sum + donation.feeAmount, 0),
  );
  const directFees = roundMoney(
    completed
      .filter((donation) => donation.destination === "direct")
      .reduce((sum, donation) => sum + donation.feeAmount, 0),
  );
  const adPlatform = roundShare(
    db.adViews.filter((view) => view.qualified).reduce((sum, view) => sum + view.platformShare, 0),
  );
  return {
    campaignFees,
    directFees,
    adPlatform,
    total: roundMoney(campaignFees + directFees + adPlatform),
  };
}

export interface Totals {
  campaignsActive: number;
  campaignGross: number;
  directGross: number;
  totalContributions: number;
  donors: number;
  adViews: number;
  adSpend: number;
  recipientAdFunding: number;
  platform: PlatformRevenue;
  directFund: DirectFundSummary;
  totalPoolBalance: number;
  pendingVolunteerApplications: number;
  pendingOrganizerApplications: number;
}

export function computeTotals(db: DatabaseState): Totals {
  const completed = db.donations.filter(isCompletedDonation);
  const campaignGross = roundMoney(
    completed
      .filter((donation) => donation.destination === "campaign")
      .reduce((sum, donation) => sum + donation.amount, 0),
  );
  const directGross = roundMoney(
    completed
      .filter((donation) => donation.destination === "direct")
      .reduce((sum, donation) => sum + donation.amount, 0),
  );
  const views = db.adViews.filter((view) => view.qualified);
  return {
    campaignsActive: db.campaigns.filter((campaign) => campaign.status === "active" && campaign.published).length,
    campaignGross,
    directGross,
    totalContributions: roundMoney(campaignGross + directGross),
    donors: new Set(completed.map((donation) => donation.donorEmail.toLowerCase())).size,
    adViews: views.length,
    adSpend: roundMoney(views.reduce((sum, view) => sum + view.cost, 0)),
    recipientAdFunding: roundShare(views.reduce((sum, view) => sum + view.recipientShare, 0)),
    platform: platformRevenue(db),
    directFund: directFundSummary(db),
    totalPoolBalance: roundMoney(
      db.campaigns.reduce((sum, campaign) => sum + campaignPoolBalance(db, campaign.id), 0),
    ),
    pendingVolunteerApplications: db.volunteerApplications.filter((app) => app.status === "pending").length,
    pendingOrganizerApplications: db.organizerApplications.filter(
      (app) => app.status === "submitted" || app.status === "in_review",
    ).length,
  };
}

export function advertiserForUser(db: DatabaseState, user: User | null): Advertiser | null {
  if (!user) return null;
  return db.advertisers.find((advertiser) => advertiser.userId === user.id) ?? null;
}

export function adForPool(db: DatabaseState, poolId: string): Ad | undefined {
  return db.ads.find((ad) => ad.poolId === poolId);
}

export function poolAdvertiser(db: DatabaseState, pool: AdPool): Advertiser | undefined {
  return db.advertisers.find((advertiser) => advertiser.id === pool.advertiserId);
}

export interface AdvertiserSummary {
  walletBalance: number;
  totalBudget: number;
  totalSpent: number;
  remaining: number;
  activePools: number;
  totalViews: number;
  todayViews: number;
  todaySpend: number;
  campaignContribution: number;
  directContribution: number;
  platformShare: number;
  pendingAds: number;
}

export function advertiserSummary(db: DatabaseState, advertiserId: string): AdvertiserSummary {
  const advertiser = db.advertisers.find((item) => item.id === advertiserId);
  const pools = db.adPools.filter((pool) => pool.advertiserId === advertiserId);
  const views = db.adViews.filter((view) => view.advertiserId === advertiserId && view.qualified);
  const todayKey = utcDayKey(new Date());
  const todayViews = views.filter((view) => view.dayKey === todayKey);
  return {
    walletBalance: advertiser?.walletBalance ?? 0,
    totalBudget: roundMoney(pools.reduce((sum, pool) => sum + pool.budget, 0)),
    totalSpent: roundMoney(pools.reduce((sum, pool) => sum + pool.spent, 0)),
    remaining: roundMoney(pools.reduce((sum, pool) => sum + (pool.budget - pool.spent), 0)),
    activePools: pools.filter((pool) => pool.status === "active").length,
    totalViews: views.length,
    todayViews: todayViews.length,
    todaySpend: roundMoney(todayViews.reduce((sum, view) => sum + view.cost, 0)),
    campaignContribution: roundShare(
      views.filter((view) => view.target === "campaign").reduce((sum, view) => sum + view.recipientShare, 0),
    ),
    directContribution: roundShare(
      views.filter((view) => view.target === "direct").reduce((sum, view) => sum + view.recipientShare, 0),
    ),
    platformShare: roundShare(views.reduce((sum, view) => sum + view.platformShare, 0)),
    pendingAds: db.ads.filter((ad) => ad.advertiserId === advertiserId && ad.status === "in_review").length,
  };
}

export interface PoolStats {
  views: number;
  pacing: PoolPacing;
  ad?: Ad;
  campaignTitle?: string;
}

export function poolStats(db: DatabaseState, pool: AdPool): PoolStats {
  const views = db.adViews.filter((view) => view.poolId === pool.id && view.qualified);
  return {
    views: views.length,
    pacing: poolPacing(pool),
    ad: adForPool(db, pool.id),
    campaignTitle: pool.target === "campaign" ? campaignName(db, pool.campaignId) : "WarmConnect Direct Fund",
  };
}

export interface DailyStatementRow {
  date: string;
  poolId: string;
  poolName: string;
  advertiserId: string;
  advertiserName: string;
  target: AdPoolTarget;
  campaignId?: string;
  recipientLabel: string;
  views: number;
  spend: number;
  recipientShare: number;
  platformShare: number;
}

export function dailyStatements(
  db: DatabaseState,
  filter?: { advertiserId?: string; poolId?: string },
): DailyStatementRow[] {
  const groups = new Map<string, DailyStatementRow>();
  for (const view of db.adViews) {
    if (!view.qualified) continue;
    if (filter?.advertiserId && view.advertiserId !== filter.advertiserId) continue;
    if (filter?.poolId && view.poolId !== filter.poolId) continue;
    const key = `${view.poolId}:${view.dayKey}`;
    const pool = db.adPools.find((item) => item.id === view.poolId);
    const advertiser = db.advertisers.find((item) => item.id === view.advertiserId);
    const existing = groups.get(key);
    if (existing) {
      existing.views += 1;
      existing.spend = roundMoney(existing.spend + view.cost);
      existing.recipientShare = roundShare(existing.recipientShare + view.recipientShare);
      existing.platformShare = roundShare(existing.platformShare + view.platformShare);
    } else {
      groups.set(key, {
        date: view.dayKey,
        poolId: view.poolId,
        poolName: pool?.name ?? view.poolId,
        advertiserId: view.advertiserId,
        advertiserName: advertiser?.companyName ?? "Advertiser",
        target: view.target,
        campaignId: view.campaignId,
        recipientLabel:
          view.target === "campaign" ? campaignName(db, view.campaignId) : "WarmConnect Direct Fund",
        views: 1,
        spend: roundMoney(view.cost),
        recipientShare: roundShare(view.recipientShare),
        platformShare: roundShare(view.platformShare),
      });
    }
  }
  return Array.from(groups.values()).sort(
    (a, b) => b.date.localeCompare(a.date) || a.poolName.localeCompare(b.poolName),
  );
}

export function dailyStatementRows(rows: DailyStatementRow[]): (string | number)[][] {
  return [
    [
      "Date",
      "Pool",
      "Advertiser",
      "Recipient",
      "Views",
      "Spend (USD)",
      "Recipient 97% (USD)",
      "Platform 3% (USD)",
    ],
    ...rows.map((row) => [
      row.date,
      row.poolName,
      row.advertiserName,
      row.recipientLabel,
      row.views,
      row.spend.toFixed(2),
      row.recipientShare.toFixed(4),
      row.platformShare.toFixed(4),
    ]),
  ];
}

export function supportedCampaigns(db: DatabaseState, userId?: string, email?: string): Campaign[] {
  if (!userId && !email) return [];
  const ids = new Set(
    db.donations
      .filter(
        (donation) =>
          isCompletedDonation(donation) &&
          donation.destination === "campaign" &&
          Boolean(donation.campaignId) &&
          (donation.userId === userId ||
            (Boolean(email) && donation.donorEmail.toLowerCase() === email?.toLowerCase())),
      )
      .map((donation) => donation.campaignId as string),
  );
  return db.campaigns.filter((campaign) => ids.has(campaign.id));
}

export function userDonations(db: DatabaseState, userId?: string, email?: string): Donation[] {
  if (!userId && !email) return [];
  return db.donations
    .filter(
      (donation) =>
        donation.userId === userId ||
        (Boolean(email) && donation.donorEmail.toLowerCase() === email?.toLowerCase()),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function organizerDonations(db: DatabaseState, organizerId?: string): Donation[] {
  if (!organizerId) return [];
  const ownCampaignIds = new Set(
    db.campaigns.filter((campaign) => campaign.organizerId === organizerId).map((campaign) => campaign.id),
  );
  return db.donations
    .filter(
      (donation) =>
        donation.destination === "campaign" &&
        Boolean(donation.campaignId) &&
        ownCampaignIds.has(donation.campaignId as string),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function userVolunteerApplications(
  db: DatabaseState,
  userId?: string,
  email?: string,
): CampaignVolunteerApplication[] {
  if (!userId && !email) return [];
  return db.volunteerApplications
    .filter(
      (app) =>
        app.userId === userId ||
        (Boolean(email) && app.email.toLowerCase() === email?.toLowerCase()),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export interface OrganizerVolunteerApplication extends CampaignVolunteerApplication {
  campaignTitle: string;
  campaignStatus: Campaign["status"];
}

export function organizerVolunteerApplications(
  db: DatabaseState,
  organizerId?: string,
): OrganizerVolunteerApplication[] {
  if (!organizerId) return [];
  const own = new Map(
    db.campaigns
      .filter((campaign) => campaign.organizerId === organizerId)
      .map((campaign) => [campaign.id, campaign]),
  );
  return db.volunteerApplications
    .filter((app) => own.has(app.campaignId))
    .map((app) => ({
      ...app,
      campaignTitle: own.get(app.campaignId)?.title ?? "Campaign",
      campaignStatus: own.get(app.campaignId)?.status ?? "paused",
    }))
    .sort((a, b) => {
      const rank = { pending: 0, approved: 1, declined: 2 } as const;
      return rank[a.status] - rank[b.status] || b.createdAt.localeCompare(a.createdAt);
    });
}

export function campaignVolunteerApplications(
  db: DatabaseState,
  campaignId: string,
): CampaignVolunteerApplication[] {
  return db.volunteerApplications
    .filter((app) => app.campaignId === campaignId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function organizerApplications(db: DatabaseState): OrganizerApplication[] {
  const rank = {
    submitted: 0,
    in_review: 1,
    video_call: 2,
    email_sent: 3,
    approved: 4,
    declined: 5,
  } as const;
  return [...db.organizerApplications].sort(
    (a, b) => rank[a.status] - rank[b.status] || b.createdAt.localeCompare(a.createdAt),
  );
}

export function latestActivity(
  db: DatabaseState,
  limit = 8,
  publishedOnly = false,
): typeof db.activity {
  return [...db.activity]
    .filter((event) => !publishedOnly || event.published)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, limit);
}

export interface MonthlyImpactPoint {
  key: string;
  label: string;
  contributions: number;
  campaignAdFunding: number;
  directAdFunding: number;
  expenses: number;
  grants: number;
  views: number;
}

export function monthlyImpactSeries(db: DatabaseState, months = 6): MonthlyImpactPoint[] {
  const now = new Date();
  const buckets: MonthlyImpactPoint[] = [];
  for (let index = months - 1; index >= 0; index -= 1) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - index, 1));
    buckets.push({
      key: `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`,
      label: new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(date),
      contributions: 0,
      campaignAdFunding: 0,
      directAdFunding: 0,
      expenses: 0,
      grants: 0,
      views: 0,
    });
  }
  const byKey = new Map(buckets.map((bucket) => [bucket.key, bucket]));
  const monthOf = (value: string) => {
    const date = new Date(value);
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
  };

  db.donations
    .filter(isCompletedDonation)
    .forEach((donation) => {
      const bucket = byKey.get(monthOf(donation.createdAt));
      if (bucket) bucket.contributions = roundMoney(bucket.contributions + donation.amount);
    });

  db.adViews
    .filter((view) => view.qualified)
    .forEach((view) => {
      const bucket = byKey.get(monthOf(view.at));
      if (!bucket) return;
      bucket.views += 1;
      if (view.target === "campaign") {
        bucket.campaignAdFunding = roundShare(bucket.campaignAdFunding + view.recipientShare);
      } else {
        bucket.directAdFunding = roundShare(bucket.directAdFunding + view.recipientShare);
      }
    });

  db.poolEntries
    .filter((entry) => entry.kind === "expense" && entry.published)
    .forEach((entry) => {
      const bucket = byKey.get(monthOf(entry.createdAt));
      if (bucket) bucket.expenses = roundMoney(bucket.expenses + entry.amount);
    });

  db.directGrants.forEach((grant) => {
    const bucket = byKey.get(monthOf(grant.createdAt));
    if (bucket) bucket.grants = roundMoney(bucket.grants + grant.amount);
  });

  return buckets;
}

export function impactSeriesRows(series: MonthlyImpactPoint[]): (string | number)[][] {
  return [
    [
      "Month",
      "Contributions (USD)",
      "Campaign ad funding 97% (USD)",
      "Direct Fund ad funding 97% (USD)",
      "Published expenses (USD)",
      "Direct grants (USD)",
      "Qualified ad views",
    ],
    ...series.map((point) => [
      point.label,
      point.contributions.toFixed(2),
      point.campaignAdFunding.toFixed(4),
      point.directAdFunding.toFixed(4),
      point.expenses.toFixed(2),
      point.grants.toFixed(2),
      point.views,
    ]),
  ];
}

export interface PublicLedgerRow {
  date: string;
  type: "Contribution" | "Ad funding" | "Expense" | "Direct grant";
  reference: string;
  description: string;
  amount: number;
  recipient: string;
  status: string;
}

export function publicLedger(db: DatabaseState): PublicLedgerRow[] {
  const rows: PublicLedgerRow[] = [];

  for (const donation of db.donations) {
    if (!isCompletedDonation(donation) || !donation.published) continue;
    rows.push({
      date: donation.createdAt,
      type: "Contribution",
      reference: donation.reference,
      description: `${donation.purpose} · fee ${(donation.feeRate * 100).toFixed(0)}% (${donation.feeAmount.toFixed(2)})`,
      amount: donation.amount,
      recipient:
        donation.destination === "campaign" ? campaignName(db, donation.campaignId) : "WarmConnect Direct Fund",
      status: donation.destination === "campaign" ? "95% to campaign pool" : "85% to Direct Fund",
    });
  }

  const adGroups = new Map<string, PublicLedgerRow & { views: number }>();
  for (const view of db.adViews) {
    if (!view.qualified) continue;
    const key = `${view.poolId}:${view.dayKey}`;
    const existing = adGroups.get(key);
    if (existing) {
      existing.amount = roundShare(existing.amount + view.recipientShare);
      existing.views += 1;
    } else {
      adGroups.set(key, {
        date: view.dayKey,
        type: "Ad funding",
        reference: `ADS-${view.poolId.toUpperCase()}-${view.dayKey}`,
        description: `${view.qualified ? "Qualified views" : "Views"} · 97% of prepaid spend`,
        amount: view.recipientShare,
        recipient:
          view.target === "campaign" ? campaignName(db, view.campaignId) : "WarmConnect Direct Fund",
        status: "97% to recipient",
        views: 1,
      });
    }
  }
  for (const group of adGroups.values()) {
    rows.push({
      date: group.date,
      type: "Ad funding",
      reference: group.reference,
      description: `${group.views} qualified views · 97% of prepaid spend`,
      amount: Math.round(group.amount * 100) / 100,
      recipient: group.recipient,
      status: group.status,
    });
  }

  for (const entry of db.poolEntries) {
    if (entry.kind !== "expense" || !entry.published) continue;
    rows.push({
      date: entry.createdAt,
      type: "Expense",
      reference: entry.reference,
      description: `${entry.description} · ${entry.vendor ?? "Vendor"} · ${POOL_EXPENSE_CATEGORY_LABELS[entry.category ?? "other"]} · receipt ${entry.receiptRef ?? "—"}`,
      amount: -entry.amount,
      recipient: campaignName(db, entry.campaignId),
      status: "Published",
    });
  }

  for (const grant of db.directGrants) {
    rows.push({
      date: grant.createdAt,
      type: "Direct grant",
      reference: grant.reference,
      description: grant.note,
      amount: -grant.amount,
      recipient: grant.organizationName,
      status: "Vetted organization",
    });
  }

  return rows.sort((a, b) => b.date.localeCompare(a.date));
}

export function publicLedgerRows(rows: PublicLedgerRow[]): (string | number)[][] {
  return [
    ["Date", "Type", "Reference", "Description", "Amount (USD)", "Recipient", "Status"],
    ...rows.map((row) => [
      row.date.slice(0, 10),
      row.type,
      row.reference,
      row.description,
      row.amount.toFixed(2),
      row.recipient,
      row.status,
    ]),
  ];
}

export function publishedExpensesByCategory(db: DatabaseState): { name: string; value: number }[] {
  const buckets = new Map<string, number>();
  db.poolEntries
    .filter((entry) => entry.kind === "expense" && entry.published)
    .forEach((entry) => {
      const key = POOL_EXPENSE_CATEGORY_LABELS[entry.category ?? "other"];
      buckets.set(key, roundMoney((buckets.get(key) ?? 0) + entry.amount));
    });
  return Array.from(buckets.entries()).map(([name, value]) => ({ name, value }));
}

export interface AdvertiserDaySeriesPoint {
  date: string;
  label: string;
  views: number;
  spend: number;
  recipient: number;
}

export function advertiserDailySeries(db: DatabaseState, advertiserId: string, days = 14): AdvertiserDaySeriesPoint[] {
  const points: AdvertiserDaySeriesPoint[] = [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = new Date(today.getTime() - offset * 86_400_000);
    const key = utcDayKey(date);
    points.push({
      date: key,
      label: `${date.getUTCMonth() + 1}/${date.getUTCDate()}`,
      views: 0,
      spend: 0,
      recipient: 0,
    });
  }
  const byDate = new Map(points.map((point) => [point.date, point]));
  for (const view of db.adViews) {
    if (view.advertiserId !== advertiserId || !view.qualified) continue;
    const point = byDate.get(view.dayKey);
    if (!point) continue;
    point.views += 1;
    point.spend = roundMoney(point.spend + view.cost);
    point.recipient = roundShare(point.recipient + view.recipientShare);
  }
  return points;
}

export function notificationsFor(
  db: DatabaseState,
  viewer: {
    audience: AppNotification["audience"];
    recipientId?: string;
    email?: string;
  },
): AppNotification[] {
  return db.notifications
    .filter((notification) => {
      if (notification.audience !== viewer.audience) return false;
      if (viewer.audience === "admin") return true;
      if (!notification.recipientId) return false;
      if (viewer.recipientId && notification.recipientId === viewer.recipientId) return true;
      return Boolean(
        viewer.email && notification.recipientId.toLowerCase() === viewer.email.toLowerCase(),
      );
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function daysUntil(value: string): number {
  return daysRemaining(value);
}

export function activePoolForCampaign(db: DatabaseState, campaignId: string): AdPool | undefined {
  return db.adPools.find(
    (pool) =>
      pool.target === "campaign" &&
      pool.campaignId === campaignId &&
      pool.status === "active" &&
      pool.budget - pool.spent >= pool.cpv - 1e-9 &&
      Boolean(adForPool(db, pool.id)?.status === "active"),
  );
}

export function directGrantTotal(db: DatabaseState): number {
  return roundMoney(db.directGrants.reduce((sum, grant) => sum + grant.amount, 0));
}

export function poolEntryAmount(entry: CampaignPoolEntry): number {
  return poolEntrySigned(entry);
}

export function viewsByDay(db: DatabaseState): { day: string; views: number; spend: number }[] {
  const map = new Map<string, { day: string; views: number; spend: number }>();
  for (const view of db.adViews) {
    if (!view.qualified) continue;
    const entry = map.get(view.dayKey) ?? { day: view.dayKey, views: 0, spend: 0 };
    entry.views += 1;
    entry.spend = roundMoney(entry.spend + view.cost);
    map.set(view.dayKey, entry);
  }
  return Array.from(map.values()).sort((a, b) => a.day.localeCompare(b.day));
}

export function pendingAdReviewCount(db: DatabaseState): number {
  return db.ads.filter((ad) => ad.status === "in_review").length;
}

export interface AdViewWithNames extends AdView {
  adHeadline: string;
  campaignTitle?: string;
}
