import type { AdPool, AdView, Campaign, CampaignPoolEntry, DatabaseState, Donation } from "../types";

export const CAMPAIGN_FEE_RATE = 0.05;
export const DIRECT_FEE_RATE = 0.15;
export const AD_RECIPIENT_RATE = 0.97;
export const AD_PLATFORM_RATE = 0.03;

/** In-feed style CPV threshold used by the demo. */
export const MIN_QUALIFIED_SECONDS = 10;
/** Meta-informed daily flexibility ceiling shown alongside hard pool caps. */
export const DAILY_FLEX_RATE = 0.25;
export const AD_MIN_RUNTIME_SECONDS = 15;
export const AD_MAX_RUNTIME_SECONDS = 30;

export const DEMO_PLAYBACK_SPEED = 4;

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function roundShare(value: number): number {
  return Math.round((value + Number.EPSILON) * 10000) / 10000;
}

export function feeRateFor(destination: "campaign" | "direct"): number {
  return destination === "direct" ? DIRECT_FEE_RATE : CAMPAIGN_FEE_RATE;
}

export function splitDonation(destination: "campaign" | "direct", amount: number) {
  const feeRate = feeRateFor(destination);
  const feeAmount = roundMoney(amount * feeRate);
  const netAmount = roundMoney(amount - feeAmount);
  return { feeRate, feeAmount, netAmount };
}

export function splitAdView(cost: number) {
  const recipientShare = roundShare(cost * AD_RECIPIENT_RATE);
  const platformShare = roundShare(cost - recipientShare);
  return { recipientShare, platformShare };
}

export function utcDayKey(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toISOString().slice(0, 10);
}

export function daysRemaining(endsAt: string, now = Date.now()): number {
  const diff = new Date(endsAt).getTime() - now;
  if (!Number.isFinite(diff)) return 1;
  return Math.max(1, Math.ceil(diff / 86_400_000));
}

export interface PoolPacing {
  remaining: number;
  daysRemaining: number;
  dailyBudget: number;
  flexDailyBudget: number;
  dailyViewTarget: number;
  runtimeSeconds: number;
  percentSpent: number;
}

/**
 * Transparent demo pacing rule:
 * - daily budget = remaining pool budget / days remaining (hard-capped total)
 * - daily view target scales linearly with the daily budget and CPV
 * - creative runtime grows with the daily budget (15s base, +1s per $10/day, capped 30s)
 */
export function poolPacing(pool: AdPool, now = Date.now()): PoolPacing {
  const remaining = Math.max(0, roundMoney(pool.budget - pool.spent));
  const days = pool.status === "completed" ? 1 : daysRemaining(pool.endsAt, now);
  const dailyBudget = remaining > 0 ? remaining / days : 0;
  const dailyViewTarget = pool.cpv > 0 ? Math.floor(dailyBudget / pool.cpv + 1e-9) : 0;
  const runtimeSeconds = Math.round(
    Math.min(
      AD_MAX_RUNTIME_SECONDS,
      Math.max(AD_MIN_RUNTIME_SECONDS, AD_MIN_RUNTIME_SECONDS + dailyBudget / 10),
    ),
  );
  return {
    remaining,
    daysRemaining: days,
    dailyBudget,
    flexDailyBudget: dailyBudget * (1 + DAILY_FLEX_RATE),
    dailyViewTarget,
    runtimeSeconds,
    percentSpent: pool.budget > 0 ? Math.min(100, (pool.spent / pool.budget) * 100) : 0,
  };
}

/**
 * Choose which active creative to serve for a placement. Pools with the highest
 * daily view pace are preferred, so larger budgets reach more viewers.
 */
export function findServeableAd(
  db: DatabaseState,
  target: "campaign" | "direct",
  campaignId?: string,
): { adId: string; poolId: string } | null {
  const now = Date.now();
  const eligible = db.ads
    .filter((ad) => ad.status === "active")
    .map((ad) => ({ ad, pool: db.adPools.find((pool) => pool.id === ad.poolId) }))
    .filter((entry): entry is { ad: (typeof db.ads)[number]; pool: AdPool } => {
      const pool = entry.pool;
      if (!pool || pool.status !== "active") return false;
      if (pool.target !== target) return false;
      if (target === "campaign" && pool.campaignId !== campaignId) return false;
      if (now < new Date(pool.startsAt).getTime() || now > new Date(pool.endsAt).getTime()) return false;
      return pool.budget - pool.spent >= pool.cpv - 1e-9;
    });
  if (eligible.length === 0) return null;
  eligible.sort((a, b) => {
    const paceA = poolPacing(a.pool, now).dailyViewTarget;
    const paceB = poolPacing(b.pool, now).dailyViewTarget;
    if (paceB !== paceA) return paceB - paceA;
    return b.pool.budget - a.pool.budget;
  });
  return { adId: eligible[0].ad.id, poolId: eligible[0].pool.id };
}

export const AD_POLICY_NOTES = {
  metaDaily: "Meta treats daily budgets as averages and may spend up to 25% more on some days.",
  hardCap: "A pool's prepaid total is a hard cap in this demo — it can never be overspent.",
  cpv: "A qualified view requires at least 10 watched seconds (in-feed style CPV).",
  split: "Every qualified view deducts CPV once: 97% to the recipient, 3% to WarmConnect.",
} as const;

export function completedDonations(db: DatabaseState): Donation[] {
  return db.donations.filter((donation) => donation.status === "completed" && donation.published);
}

export function campaignPoolBalance(db: DatabaseState, campaignId: string): number {
  return roundMoney(
    db.poolEntries
      .filter((entry) => entry.campaignId === campaignId)
      .reduce((sum, entry) => sum + (entry.direction === "credit" ? entry.amount : -entry.amount), 0),
  );
}

export function poolEntrySigned(entry: CampaignPoolEntry): number {
  return entry.direction === "credit" ? entry.amount : -entry.amount;
}

export function campaignAdViews(db: DatabaseState, campaignId: string): AdView[] {
  return db.adViews.filter(
    (view) => view.target === "campaign" && view.campaignId === campaignId && view.qualified,
  );
}

export function directAdViews(db: DatabaseState): AdView[] {
  return db.adViews.filter((view) => view.target === "direct" && view.qualified);
}

export function campaignAdRuntime(db: DatabaseState, campaign: Campaign): number {
  const pool = db.adPools.find(
    (item) => item.target === "campaign" && item.campaignId === campaign.id && item.status !== "completed",
  );
  return pool ? poolPacing(pool).runtimeSeconds : AD_MIN_RUNTIME_SECONDS;
}
