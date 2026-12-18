export type Role = "user" | "organizer";

export type RequestStatus =
  | "submitted"
  | "under_review"
  | "approved"
  | "assigned"
  | "fulfilled"
  | "declined";

export type Urgency = "low" | "medium" | "high" | "critical";

export type AssistanceCategory =
  | "blankets"
  | "warm_clothing"
  | "winter_footwear"
  | "heating"
  | "emergency_kits"
  | "other";

export type CampaignCategory =
  | "blankets"
  | "clothing"
  | "heating"
  | "footwear"
  | "emergency_kits"
  | "mixed";

export type CampaignStatus = "active" | "completed" | "paused";

export type VolunteerActivity =
  | "community_coordination"
  | "supply_collection"
  | "distribution"
  | "promotion"
  | "other";

export type VolunteerStatus = "pending" | "approved" | "active" | "inactive";

export type DonationType = "monetary" | "items";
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
}

export interface DonationItem {
  name: string;
  quantity: number;
  unit?: string;
}

export interface Donation {
  id: string;
  reference: string;
  userId?: string;
  donorName: string;
  donorEmail: string;
  type: DonationType;
  campaignId: string | "general";
  purpose: string;
  amount: number;
  frequency: "one-time" | "monthly";
  items?: DonationItem[];
  status: DonationStatus;
  method: "demo";
  /** Payment record created by the checkout, if the donor reached the payment step. */
  payment?: DonationPayment;
  createdAt: string;
  published: boolean;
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

export interface TimelineEvent {
  status: RequestStatus | "note";
  at: string;
  note: string;
  by?: string;
}

export interface InternalNote {
  at: string;
  note: string;
  by: string;
}

export interface AssistanceRequest {
  id: string;
  userId?: string;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  categories: AssistanceCategory[];
  peopleCount: number;
  description: string;
  urgency: Urgency;
  supportingInfo?: string;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  timeline: TimelineEvent[];
  internalNotes: InternalNote[];
  assignedVolunteerId?: string;
  campaignId?: string;
  published: boolean;
}

export interface Volunteer {
  id: string;
  userId?: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  availability: string;
  skills: string;
  activity: VolunteerActivity;
  status: VolunteerStatus;
  createdAt: string;
  updatedAt: string;
  notes?: string;
}

export interface DistributionItem {
  name: string;
  quantity: number;
}

export interface Distribution {
  id: string;
  reference: string;
  requestId?: string;
  campaignId?: string;
  items: DistributionItem[];
  location: string;
  date: string;
  volunteerId?: string;
  proofRef: string;
  status: "recorded" | "verified";
  notes?: string;
  createdAt: string;
  published: boolean;
}

export interface Expenditure {
  id: string;
  reference: string;
  campaignId: string | "general";
  category: "supplies" | "logistics" | "operations" | "other";
  description: string;
  amount: number;
  vendor: string;
  date: string;
  itemName?: string;
  itemQuantity?: number;
  receiptRef?: string;
  createdAt: string;
  published: boolean;
}

export interface ActivityEvent {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
  entity:
    | "request"
    | "donation"
    | "campaign"
    | "volunteer"
    | "distribution"
    | "expenditure"
    | "payment"
    | "automation"
    | "system";
  published: boolean;
}

export interface AutomationSettings {
  enabled: boolean;
  autoDispatch: boolean;
  autoRiskScreening: boolean;
  matchRadiusKm: number;
  singlePaymentLimit: number;
  highRiskScore: number;
  updatedAt: string;
}

export type NotificationAudience = "volunteer" | "organizer" | "user";

export interface AppNotification {
  id: string;
  audience: NotificationAudience;
  /** Volunteer id for volunteer alerts, or user id/email for requester alerts. */
  recipientId?: string;
  title: string;
  body: string;
  kind: "dispatch" | "approval" | "fund" | "risk" | "request" | "system";
  priority: "normal" | "high" | "critical";
  action?:
    | "accept_dispatch"
    | "review_request"
    | "approve_volunteer"
    | "approve_fund"
    | "review_risk"
    | "pay_upi"
    | "none";
  entityType?: "request" | "volunteer" | "payment" | "campaign" | "distribution" | "expenditure";
  entityId?: string;
  read: boolean;
  dedupeKey?: string;
  createdAt: string;
}

export type DispatchStatus = "notified" | "accepted" | "declined" | "expired" | "completed";

export interface Dispatch {
  id: string;
  requestId: string;
  volunteerId: string;
  campaignId?: string;
  status: DispatchStatus;
  distanceKm: number;
  matchScore: number;
  reason: string;
  notifiedAt: string;
  respondedAt?: string;
  createdAt: string;
}

export type FundPaymentStatus =
  | "pending_approval"
  | "approved"
  | "paid"
  | "flagged"
  | "rejected";

export type FundPaymentCategory = "supplies" | "transport" | "logistics" | "emergency" | "other";

export interface FundPayment {
  id: string;
  reference: string;
  volunteerId: string;
  volunteerName: string;
  requestId?: string;
  campaignId: string | "general";
  amount: number;
  payeeName: string;
  upiId: string;
  purpose: string;
  category: FundPaymentCategory;
  status: FundPaymentStatus;
  riskScore: number;
  riskReasons: string[];
  receiptRef?: string;
  upiReference?: string;
  expenditureId?: string;
  approvedBy?: string;
  reviewNote?: string;
  createdAt: string;
  reviewedAt?: string;
  paidAt?: string;
  published: boolean;
}

export interface FundPaymentInput {
  volunteerId: string;
  requestId?: string;
  campaignId: string | "general";
  amount: number;
  payeeName: string;
  upiId: string;
  purpose: string;
  category: FundPaymentCategory;
  receiptRef?: string;
}

export interface Organization {
  name: string;
  status: VerificationStatus;
  location: string;
  contactEmail: string;
  registrationId?: string;
  auditNote: string;
}

export interface DatabaseState {
  version: number;
  seededAt: string;
  sessionUserId: string | null;
  organization: Organization;
  users: User[];
  requests: AssistanceRequest[];
  campaigns: Campaign[];
  donations: Donation[];
  volunteers: Volunteer[];
  distributions: Distribution[];
  expenditures: Expenditure[];
  activity: ActivityEvent[];
  automation: AutomationSettings;
  notifications: AppNotification[];
  dispatches: Dispatch[];
  fundPayments: FundPayment[];
}

export interface RequestInput {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  categories: AssistanceCategory[];
  peopleCount: number;
  description: string;
  urgency: Urgency;
  supportingInfo?: string;
}

export interface DonationInput {
  donorName: string;
  donorEmail: string;
  type: DonationType;
  campaignId: string | "general";
  amount: number;
  frequency: "one-time" | "monthly";
  items?: DonationItem[];
}

export interface VolunteerInput {
  name: string;
  email: string;
  phone: string;
  location: string;
  availability: string;
  skills: string;
  activity: VolunteerActivity;
}
