import type {
  AssistanceRequest,
  Campaign,
  DatabaseState,
  Distribution,
  Donation,
  Expenditure,
  RequestStatus,
  Volunteer,
} from "../types";
import { percent } from "./utils";

export interface ImpactTotals {
  contributions: number;
  expenditure: number;
  remaining: number;
  itemsPurchased: number;
  itemsDistributed: number;
  requestsFulfilled: number;
  activeCampaigns: number;
  donors: number;
  pendingRequests: number;
  totalRequests: number;
  volunteers: number;
  monetaryDonations: number;
  inKindDonations: number;
}

const isCompletedMoney = (donation: Donation) =>
  donation.type === "monetary" && donation.status === "completed";

export function computeTotals(db: DatabaseState, publicOnly = false): ImpactTotals {
  const donations = db.donations.filter((d) => isCompletedMoney(d) && (!publicOnly || d.published));
  const expenditures = db.expenditures.filter((e) => !publicOnly || e.published);
  const distributions = db.distributions.filter((d) => !publicOnly || d.published);
  const contributions = donations.reduce((sum, donation) => sum + donation.amount, 0);
  const expenditure = expenditures.reduce((sum, record) => sum + record.amount, 0);
  const itemsPurchased = expenditures.reduce((sum, record) => sum + (record.itemQuantity ?? 0), 0);
  const itemsDistributed = distributions.reduce(
    (sum, record) => sum + record.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
    0,
  );
  const fulfilled = db.requests.filter((request) => request.status === "fulfilled").length;

  return {
    contributions,
    expenditure,
    remaining: contributions - expenditure,
    itemsPurchased,
    itemsDistributed,
    requestsFulfilled: fulfilled,
    activeCampaigns: db.campaigns.filter((c) => c.status === "active" && c.published).length,
    donors: new Set(donations.map((d) => d.donorEmail.toLowerCase())).size,
    pendingRequests: db.requests.filter(
      (request) => request.status === "submitted" || request.status === "under_review",
    ).length,
    totalRequests: db.requests.length,
    volunteers: db.volunteers.filter((v) => v.status === "approved" || v.status === "active").length,
    monetaryDonations: db.donations.filter(isCompletedMoney).length,
    inKindDonations: db.donations.filter((d) => d.type === "items").length,
  };
}

export interface CampaignStats {
  raised: number;
  spent: number;
  balance: number;
  donorCount: number;
  progress: number;
  daysLeft: number;
  itemsPurchased: number;
  itemsDistributed: number;
  supporterCount: number;
}

export function campaignStats(db: DatabaseState, campaign: Campaign): CampaignStats {
  const donations = db.donations.filter(
    (donation) => donation.campaignId === campaign.id && isCompletedMoney(donation) && donation.published,
  );
  const raised = donations.reduce((sum, donation) => sum + donation.amount, 0);
  const spending = db.expenditures.filter(
    (record) => record.campaignId === campaign.id && record.published,
  );
  const spent = spending.reduce((sum, record) => sum + record.amount, 0);
  const distributions = db.distributions.filter(
    (record) => record.campaignId === campaign.id && record.published,
  );
  const closesAt = new Date(campaign.closesAt).getTime();
  const daysLeft = Math.ceil((closesAt - Date.now()) / 86_400_000);

  return {
    raised,
    spent,
    balance: raised - spent,
    donorCount: new Set(donations.map((d) => d.donorEmail.toLowerCase())).size,
    progress: percent(raised, campaign.targetAmount),
    daysLeft,
    itemsPurchased: spending.reduce((sum, record) => sum + (record.itemQuantity ?? 0), 0),
    itemsDistributed: distributions.reduce(
      (sum, record) => sum + record.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
      0,
    ),
    supporterCount: new Set(donations.map((d) => d.donorEmail.toLowerCase())).size,
  };
}

export function campaignRaised(db: DatabaseState, campaignId: string): number {
  return db.donations
    .filter((donation) => donation.campaignId === campaignId && isCompletedMoney(donation))
    .reduce((sum, donation) => sum + donation.amount, 0);
}

export interface MonthlyPoint {
  key: string;
  label: string;
  contributions: number;
  expenditure: number;
  itemsDistributed: number;
  fulfilled: number;
}

export function monthlySeries(db: DatabaseState, months = 6, publicOnly = true): MonthlyPoint[] {
  const now = new Date();
  const buckets: MonthlyPoint[] = [];

  for (let index = months - 1; index >= 0; index -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
    buckets.push({
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      label: new Intl.DateTimeFormat("en-US", { month: "short" }).format(date),
      contributions: 0,
      expenditure: 0,
      itemsDistributed: 0,
      fulfilled: 0,
    });
  }

  const byKey = new Map(buckets.map((bucket) => [bucket.key, bucket]));
  const include = (published: boolean) => !publicOnly || published;

  function localMonthKey(value: string): string {
    const date = new Date(value);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  }

  db.donations
    .filter((donation) => isCompletedMoney(donation) && include(donation.published))
    .forEach((donation) => {
      const bucket = byKey.get(localMonthKey(donation.createdAt));
      if (bucket) bucket.contributions += donation.amount;
    });

  db.expenditures
    .filter((record) => include(record.published))
    .forEach((record) => {
      const bucket = byKey.get(localMonthKey(record.date));
      if (bucket) bucket.expenditure += record.amount;
    });

  db.distributions
    .filter((record) => include(record.published))
    .forEach((record) => {
      const bucket = byKey.get(localMonthKey(record.date));
      if (bucket) {
        bucket.itemsDistributed += record.items.reduce((sum, item) => sum + item.quantity, 0);
      }
    });

  db.requests
    .filter((request) => request.status === "fulfilled")
    .forEach((request) => {
      const bucket = byKey.get(localMonthKey(request.updatedAt));
      if (bucket) bucket.fulfilled += 1;
    });

  return buckets;
}

export function requestStatusCounts(requests: AssistanceRequest[]): Record<RequestStatus, number> {
  return requests.reduce(
    (counts, request) => {
      counts[request.status] += 1;
      return counts;
    },
    {
      submitted: 0,
      under_review: 0,
      approved: 0,
      assigned: 0,
      fulfilled: 0,
      declined: 0,
    } as Record<RequestStatus, number>,
  );
}

export function expenditureByCategory(db: DatabaseState, publicOnly = true): { name: string; value: number }[] {
  const buckets = new Map<string, number>();
  db.expenditures
    .filter((record) => !publicOnly || record.published)
    .forEach((record) => {
      buckets.set(record.category, (buckets.get(record.category) ?? 0) + record.amount);
    });
  return Array.from(buckets.entries()).map(([name, value]) => ({ name, value }));
}

export function campaignLedger(db: DatabaseState, campaignId: string | "general") {
  return {
    donations: db.donations
      .filter(
        (donation) =>
          donation.campaignId === campaignId &&
          donation.status === "completed" &&
          donation.type === "monetary",
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    expenditures: db.expenditures
      .filter((record) => record.campaignId === campaignId)
      .sort((a, b) => b.date.localeCompare(a.date)),
    distributions: db.distributions
      .filter((record) => record.campaignId === campaignId)
      .sort((a, b) => b.date.localeCompare(a.date)),
  };
}

export function supportedCampaigns(db: DatabaseState, userId?: string, email?: string) {
  if (!userId && !email) return [];
  const ids = new Set(
    db.donations
      .filter(
        (donation) =>
          (donation.userId === userId ||
            (email && donation.donorEmail.toLowerCase() === email.toLowerCase())) &&
          donation.campaignId !== "general" &&
          donation.status === "completed",
      )
      .map((donation) => donation.campaignId),
  );
  return db.campaigns.filter((campaign) => ids.has(campaign.id));
}

export function latestActivity(db: DatabaseState, limit = 6) {
  return [...db.activity].sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}

export function volunteerName(db: DatabaseState, volunteerId?: string): string | undefined {
  if (!volunteerId) return undefined;
  return db.volunteers.find((volunteer) => volunteer.id === volunteerId)?.name;
}

export interface FundBudgetSummary {
  contributions: number;
  recordedExpenditure: number;
  reservedPayouts: number;
  paidPayouts: number;
  available: number;
}

const OPEN_PAYOUT_STATUSES = new Set(["pending_approval", "flagged", "approved"]);

export function campaignFundBudget(db: DatabaseState, campaignId: string | "general"): FundBudgetSummary {
  const contributions = db.donations
    .filter(
      (donation) =>
        donation.campaignId === campaignId &&
        donation.type === "monetary" &&
        donation.status === "completed",
    )
    .reduce((sum, donation) => sum + donation.amount, 0);
  const recordedExpenditure = db.expenditures
    .filter((record) => record.campaignId === campaignId)
    .reduce((sum, record) => sum + record.amount, 0);
  const payouts = db.fundPayments.filter((payment) => payment.campaignId === campaignId);
  const reservedPayouts = payouts
    .filter((payment) => OPEN_PAYOUT_STATUSES.has(payment.status) && !payment.expenditureId)
    .reduce((sum, payment) => sum + payment.amount, 0);
  const paidPayouts = payouts
    .filter((payment) => payment.status === "paid")
    .reduce((sum, payment) => sum + payment.amount, 0);
  return {
    contributions,
    recordedExpenditure,
    reservedPayouts,
    paidPayouts,
    available: Math.max(0, contributions - recordedExpenditure - reservedPayouts),
  };
}

export interface FundOverview {
  pendingCount: number;
  flaggedCount: number;
  approvedCount: number;
  paidCount: number;
  pendingValue: number;
  flaggedValue: number;
  paidValue: number;
  totalAvailable: number;
}

export function fundOverview(db: DatabaseState): FundOverview {
  const payments = db.fundPayments ?? [];
  const sum = (status: string) =>
    payments.filter((payment) => payment.status === status).reduce((total, payment) => total + payment.amount, 0);
  return {
    pendingCount: payments.filter((payment) => payment.status === "pending_approval").length,
    flaggedCount: payments.filter((payment) => payment.status === "flagged").length,
    approvedCount: payments.filter((payment) => payment.status === "approved").length,
    paidCount: payments.filter((payment) => payment.status === "paid").length,
    pendingValue: sum("pending_approval"),
    flaggedValue: sum("flagged"),
    paidValue: sum("paid"),
    totalAvailable:
      campaignFundBudget(db, "general").available +
      db.campaigns.reduce((total, campaign) => total + campaignFundBudget(db, campaign.id).available, 0),
  };
}

export function notificationsFor(
  db: DatabaseState,
  viewer:
    | { audience: "organizer" }
    | { audience: "volunteer"; recipientId: string }
    | { audience: "user"; recipientId: string; email?: string },
) {
  const notifications = db.notifications ?? [];
  return [...notifications]
    .filter((notification) => {
      if (notification.audience !== viewer.audience) return false;
      if (viewer.audience === "organizer") return true;
      if (viewer.audience === "volunteer") return notification.recipientId === viewer.recipientId;
      const matchesId = notification.recipientId === viewer.recipientId;
      const matchesEmail =
        Boolean(viewer.email) && notification.recipientId?.toLowerCase() === viewer.email?.toLowerCase();
      return matchesId || matchesEmail;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function campaignName(db: DatabaseState, campaignId?: string): string {
  if (!campaignId || campaignId === "general") return "General winter relief fund";
  return db.campaigns.find((campaign) => campaign.id === campaignId)?.title ?? "General winter relief fund";
}

export function organizerVolunteers(db: DatabaseState): Volunteer[] {
  return [...db.volunteers].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function sortRequests(requests: AssistanceRequest[]): AssistanceRequest[] {
  const urgencyRank = { critical: 0, high: 1, medium: 2, low: 3 } as const;
  return [...requests].sort((a, b) => {
    const activeA = a.status === "fulfilled" || a.status === "declined" ? 1 : 0;
    const activeB = b.status === "fulfilled" || b.status === "declined" ? 1 : 0;
    if (activeA !== activeB) return activeA - activeB;
    if (urgencyRank[a.urgency] !== urgencyRank[b.urgency]) {
      return urgencyRank[a.urgency] - urgencyRank[b.urgency];
    }
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function publicRequestView(request: AssistanceRequest): AssistanceRequest {
  // Strip contact details and internal notes before the record is rendered publicly.
  return {
    ...request,
    email: "",
    phone: "",
    fullName: request.fullName.split(" ")[0] ?? "Neighbour",
    supportingInfo: undefined,
    internalNotes: [],
    userId: undefined,
    assignedVolunteerId: undefined,
  };
}

export function seriesToRows(series: MonthlyPoint[]): (string | number)[][] {
  return [
    ["Month", "Contributions (USD)", "Expenditure (USD)", "Items distributed", "Requests fulfilled"],
    ...series.map((point) => [
      point.label,
      point.contributions,
      point.expenditure,
      point.itemsDistributed,
      point.fulfilled,
    ]),
  ];
}

export interface LedgerRow {
  date: string;
  type: string;
  reference: string;
  description: string;
  amount: number;
  campaign: string;
  status: string;
}

export function publicLedger(db: DatabaseState): LedgerRow[] {
  const contributions = db.donations
    .filter((donation) => isCompletedMoney(donation) && donation.published)
    .map((donation) => ({
      date: donation.createdAt,
      type: "Contribution",
      reference: donation.reference,
      description: donation.purpose,
      amount: donation.amount,
      campaign: campaignName(db, donation.campaignId),
      status: "Completed",
    }));
  const spending = db.expenditures
    .filter((record) => record.published)
    .map((record) => ({
      date: record.date,
      type: "Expenditure",
      reference: record.reference,
      description: record.description,
      amount: -record.amount,
      campaign: campaignName(db, record.campaignId),
      status: "Published",
    }));
  return [...contributions, ...spending].sort((a, b) => b.date.localeCompare(a.date));
}

export type DistributionWithNames = Distribution & { campaignLabel: string; volunteerLabel?: string };
export type ExpenditureWithCampaign = Expenditure & { campaignLabel: string };

export function fundStatusLabel(status: string): string {
  switch (status) {
    case "pending_approval":
      return "Awaiting approval";
    case "approved":
      return "Approved · ready to pay";
    case "paid":
      return "Paid via UPI";
    case "flagged":
      return "Flagged by risk check";
    case "rejected":
      return "Rejected";
    default:
      return status;
  }
}

export function budgetLabel(db: DatabaseState, campaignId: string | "general"): string {
  if (campaignId === "general") return "General winter relief fund";
  return db.campaigns.find((campaign) => campaign.id === campaignId)?.title ?? "Unknown campaign";
}
