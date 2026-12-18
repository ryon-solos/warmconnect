export type Role = "donor" | "organizer" | "advertiser" | "admin";

export type CampaignCategory =
  | "blankets"
  | "clothing"
  | "heating"
  | "footwear"
  | "emergency_kits"
  | "mixed";

export type CampaignStatus = "active" | "completed" | "paused";

export type DonationDestination = "campaign" | "direct";
export type DonationStatus = "completed" | "pending" | "failed";
export type VerificationStatus = "verified" | "pending" | "demo";

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  phone?: string;
  location?: string;
  createdAt: string;
}

export interface CampaignUpdate {
  id: string;
  at: string;
  title: string;
  body: string;
}

export interface Campaign {
  id: string;
  title: string;
  tagline: string;
  description: string;
  location: string;
  category: CampaignCategory;
  essentials: string[];
  targetAmount: number;
  status: CampaignStatus;
  closesAt: string;
  createdAt: string;
  updatedAt: string;
  cover: "blanket" | "coat" | "heating" | "boots" | "kits";
  story: string[];
  updates: CampaignUpdate[];
  published: boolean;
  /** Head organizer — only this user can review volunteer applications and spend the pool. */
  organizerId: string;
  organizationName: string;
}

export type PaymentMethod =
  | "card"
  | "wallet"
  | "bank"
  | "paypal"
  | "alipay"
  | "wechat"
  | "demo";

export interface DonationPayment {
  provider: string;
  mode: "demo" | "live";
  method: PaymentMethod;
  status: DonationStatus;
  transactionId?: string;
  message?: string;
  updatedAt: string;
}

export interface Donation {
  id: string;
  reference: string;
  userId?: string;
  donorName: string;
  donorEmail: string;
  destination: DonationDestination;
  campaignId?: string;
  amount: number;
  feeRate: number;
  feeAmount: number;
  netAmount: number;
  purpose: string;
  frequency: "one-time" | "monthly";
  status: DonationStatus;
  method: "demo";
  payment?: DonationPayment;
  createdAt: string;
  published: boolean;
}

export type VolunteerApplicationStatus = "pending" | "approved" | "declined";

export interface CampaignVolunteerApplication {
  id: string;
  campaignId: string;
  userId?: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  availability: string;
  skills: string;
  motivation: string;
  status: VolunteerApplicationStatus;
  createdAt: string;
  updatedAt: string;
  reviewedBy?: string;
  reviewNote?: string;
}

export type PoolEntryKind = "donation" | "ad_revenue" | "expense" | "payout" | "adjustment";
export type PoolExpenseCategory = "supplies" | "logistics" | "operations" | "other";

export interface CampaignPoolEntry {
  id: string;
  reference: string;
  campaignId: string;
  kind: PoolEntryKind;
  direction: "credit" | "debit";
  amount: number;
  description: string;
  category?: PoolExpenseCategory;
  vendor?: string;
  receiptRef?: string;
  createdAt: string;
  published: boolean;
  createdBy?: string;
}

export interface Advertiser {
  id: string;
  userId?: string;
  companyName: string;
  contactName: string;
  email: string;
  website?: string;
  walletBalance: number;
  status: "active" | "paused";
  createdAt: string;
}

export interface WalletEntry {
  id: string;
  advertiserId: string;
  kind: "top_up" | "pool_funding" | "refund" | "adjustment";
  amount: number;
  note: string;
  poolId?: string;
  createdAt: string;
}

export type AdPoolTarget = "campaign" | "direct";

export interface AdPool {
  id: string;
  advertiserId: string;
  name: string;
  target: AdPoolTarget;
  campaignId?: string;
  budget: number;
  spent: number;
  cpv: number;
  startsAt: string;
  endsAt: string;
  status: "active" | "paused" | "completed";
  createdAt: string;
  updatedAt: string;
}

export type AdStatus = "in_review" | "active" | "paused" | "rejected";

export interface Ad {
  id: string;
  advertiserId: string;
  poolId: string;
  headline: string;
  body: string;
  cta: string;
  destinationUrl: string;
  status: AdStatus;
  reviewNote?: string;
  createdAt: string;
  reviewedAt?: string;
}

export interface AdView {
  id: string;
  adId: string;
  poolId: string;
  advertiserId: string;
  viewerId?: string;
  placement: "campaign" | "homepage";
  campaignId?: string;
  target: AdPoolTarget;
  secondsWatched: number;
  qualified: boolean;
  cost: number;
  recipientShare: number;
  platformShare: number;
  at: string;
  dayKey: string;
}

export type OrganizerApplicationStatus =
  | "submitted"
  | "in_review"
  | "video_call"
  | "email_sent"
  | "approved"
  | "declined";

export type OrganizerContactMethod = "video_call" | "email";

export interface OrganizerApplication {
  id: string;
  reference: string;
  applicantName: string;
  email: string;
  phone: string;
  organizationName: string;
  organizationType: string;
  location: string;
  website?: string;
  mission: string;
  campaignIdea: string;
  targetAmount: number;
  status: OrganizerApplicationStatus;
  contactMethod?: OrganizerContactMethod;
  scheduledAt?: string;
  reviewNote?: string;
  reviewedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VettedOrganization {
  id: string;
  name: string;
  location: string;
  focus: string;
  verifiedAt: string;
  status: "active" | "paused";
}

export interface DirectGrant {
  id: string;
  reference: string;
  organizationId: string;
  organizationName: string;
  amount: number;
  note: string;
  createdAt: string;
  createdBy?: string;
}

export interface ActivityEvent {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
  entity: "campaign" | "donation" | "ad" | "pool" | "application" | "grant" | "system";
  published: boolean;
}

export interface AppNotification {
  id: string;
  audience: "donor" | "organizer" | "advertiser" | "admin";
  recipientId?: string;
  title: string;
  body: string;
  kind: "application" | "ad" | "fund" | "volunteer" | "campaign" | "system";
  priority: "normal" | "high" | "critical";
  action?: "review_application" | "review_ad" | "review_volunteer" | "none";
  entityType?:
    | "campaign"
    | "volunteer_application"
    | "organizer_application"
    | "ad"
    | "pool"
    | "donation"
    | "grant";
  entityId?: string;
  read: boolean;
  dedupeKey?: string;
  createdAt: string;
}

export interface Organization {
  name: string;
  status: VerificationStatus;
  location: string;
  contactEmail: string;
  auditNote: string;
}

export interface DatabaseState {
  version: number;
  seededAt: string;
  sessionUserId: string | null;
  organization: Organization;
  users: User[];
  campaigns: Campaign[];
  donations: Donation[];
  volunteerApplications: CampaignVolunteerApplication[];
  poolEntries: CampaignPoolEntry[];
  advertisers: Advertiser[];
  walletEntries: WalletEntry[];
  adPools: AdPool[];
  ads: Ad[];
  adViews: AdView[];
  organizerApplications: OrganizerApplication[];
  vettedOrganizations: VettedOrganization[];
  directGrants: DirectGrant[];
  activity: ActivityEvent[];
  notifications: AppNotification[];
}

export interface DonationInput {
  donorName: string;
  donorEmail: string;
  destination: DonationDestination;
  campaignId?: string;
  amount: number;
  frequency: "one-time" | "monthly";
  purpose?: string;
  payment?: DonationPayment;
}

export interface CampaignInput {
  title: string;
  tagline: string;
  description: string;
  location: string;
  category: CampaignCategory;
  essentials: string[];
  targetAmount: number;
  closesAt: string;
  status: CampaignStatus;
  story: string[];
  cover?: Campaign["cover"];
  organizationName?: string;
}

export interface VolunteerApplicationInput {
  name: string;
  email: string;
  phone: string;
  location: string;
  availability: string;
  skills: string;
  motivation: string;
}

export interface PoolExpenseInput {
  campaignId: string;
  category: PoolExpenseCategory;
  description: string;
  amount: number;
  vendor: string;
  receiptRef?: string;
  published: boolean;
}

export interface AdPoolInput {
  name: string;
  target: AdPoolTarget;
  campaignId?: string;
  budget: number;
  cpv: number;
  startsAt: string;
  endsAt: string;
}

export interface AdInput {
  poolId: string;
  headline: string;
  body: string;
  cta: string;
  destinationUrl: string;
}

export interface OrganizerApplicationInput {
  applicantName: string;
  email: string;
  phone: string;
  organizationName: string;
  organizationType: string;
  location: string;
  website?: string;
  mission: string;
  campaignIdea: string;
  targetAmount: number;
}

export interface AdViewInput {
  adId: string;
  placement: "campaign" | "homepage";
  campaignId?: string;
  secondsWatched: number;
}

export interface DirectGrantInput {
  organizationId: string;
  amount: number;
  note: string;
}
