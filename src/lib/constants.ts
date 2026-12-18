import type {
  AdPoolTarget,
  AdStatus,
  CampaignCategory,
  CampaignStatus,
  DonationDestination,
  OrganizerApplicationStatus,
  PoolExpenseCategory,
  PoolEntryKind,
  Role,
  VerificationStatus,
  VolunteerApplicationStatus,
} from "../types";

export type Tone = "neutral" | "info" | "amber" | "success" | "danger" | "ember";

export const CAMPAIGN_CATEGORY_LABELS: Record<CampaignCategory, string> = {
  blankets: "Blankets & bedding",
  clothing: "Warm clothing",
  heating: "Heating essentials",
  footwear: "Winter footwear",
  emergency_kits: "Emergency kits",
  mixed: "Mixed essentials",
};

export const CAMPAIGN_STATUS_META: Record<
  CampaignStatus,
  { label: string; tone: Tone; description: string }
> = {
  active: { label: "Active", tone: "success", description: "Accepting donations and ad support." },
  completed: { label: "Completed", tone: "neutral", description: "This campaign has finished." },
  paused: { label: "Paused", tone: "amber", description: "Organizer has paused new support." },
};

export const VOLUNTEER_APPLICATION_STATUS_META: Record<
  VolunteerApplicationStatus,
  { label: string; tone: Tone }
> = {
  pending: { label: "Pending head organizer", tone: "amber" },
  approved: { label: "Approved by organizer", tone: "success" },
  declined: { label: "Not selected", tone: "neutral" },
};

export const POOL_EXPENSE_CATEGORY_LABELS: Record<PoolExpenseCategory, string> = {
  supplies: "Supplies & goods",
  logistics: "Logistics & transport",
  operations: "Operations & compliance",
  other: "Other",
};

export const POOL_ENTRY_KIND_LABELS: Record<PoolEntryKind, string> = {
  donation: "Donation",
  ad_revenue: "Ad revenue",
  expense: "Expense",
  payout: "Payout",
  adjustment: "Adjustment",
};

export const AD_STATUS_META: Record<AdStatus, { label: string; tone: Tone }> = {
  in_review: { label: "In review", tone: "amber" },
  active: { label: "Active", tone: "success" },
  paused: { label: "Paused", tone: "neutral" },
  rejected: { label: "Rejected", tone: "danger" },
};

export const AD_POOL_STATUS_META: Record<
  "active" | "paused" | "completed",
  { label: string; tone: Tone }
> = {
  active: { label: "Active", tone: "success" },
  paused: { label: "Paused", tone: "amber" },
  completed: { label: "Budget spent", tone: "neutral" },
};

export const AD_TARGET_LABELS: Record<AdPoolTarget, string> = {
  campaign: "Campaign pool",
  direct: "WarmConnect Direct Fund",
};

export const ORGANIZER_APPLICATION_STATUS_META: Record<
  OrganizerApplicationStatus,
  { label: string; tone: Tone }
> = {
  submitted: { label: "Submitted", tone: "neutral" },
  in_review: { label: "In review", tone: "info" },
  video_call: { label: "Video call scheduled", tone: "amber" },
  email_sent: { label: "Email sent", tone: "amber" },
  approved: { label: "Approved", tone: "success" },
  declined: { label: "Declined", tone: "danger" },
};

export const DONATION_DESTINATION_LABELS: Record<DonationDestination, string> = {
  campaign: "Campaign",
  direct: "WarmConnect Direct Fund",
};

export const VERIFICATION_META: Record<
  VerificationStatus,
  { label: string; tone: Tone; description: string }
> = {
  verified: {
    label: "Verified organizer",
    tone: "success",
    description: "Governance documents, bank details and annual accounts have been reviewed.",
  },
  pending: {
    label: "Verification pending",
    tone: "amber",
    description: "Documents are with the review team. Records are provisional.",
  },
  demo: {
    label: "Demo organizer",
    tone: "info",
    description: "This is demonstration data stored in a local browser. Nothing here is a real financial record.",
  },
};

export const ROLE_LABELS: Record<Role, string> = {
  donor: "Supporter",
  organizer: "Campaign organizer",
  advertiser: "Advertiser",
  admin: "WarmConnect team",
};

export const AVAILABILITY_OPTIONS = [
  "Weekday mornings",
  "Weekday afternoons",
  "Weekday evenings",
  "Weekends",
  "On call / flexible",
  "One-off events",
];

export const ESSENTIAL_LIBRARY = [
  "Thermal blanket",
  "Sleeping bag",
  "Insulated winter coat",
  "Fleece sweater",
  "Wool socks",
  "Insulated gloves",
  "Beanie & scarf set",
  "Waterproof winter boots",
  "Hand warmers",
  "Electric space heater",
  "Emergency winter kit",
  "Emergency blanket",
];

export const ORGANIZATION_TYPES = [
  "Community collective",
  "Neighbourhood association",
  "Local charity / nonprofit",
  "School or parent group",
  "Faith or community centre",
  "Mutual aid group",
  "Other grassroots group",
];
