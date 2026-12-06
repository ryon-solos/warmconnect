import type {
  AssistanceCategory,
  CampaignCategory,
  CampaignStatus,
  RequestStatus,
  Urgency,
  VolunteerActivity,
  VolunteerStatus,
  VerificationStatus,
  Role,
} from "../types";

export type Tone = "neutral" | "info" | "amber" | "success" | "danger" | "ember";

export const REQUEST_STATUS_META: Record<
  RequestStatus,
  { label: string; tone: Tone; description: string }
> = {
  submitted: {
    label: "Submitted",
    tone: "neutral",
    description: "Your request has been received and is waiting in the review queue.",
  },
  under_review: {
    label: "Under review",
    tone: "info",
    description: "An organizer is reviewing the details and checking eligibility.",
  },
  approved: {
    label: "Approved",
    tone: "amber",
    description: "Your request has been approved and is being matched with supplies.",
  },
  assigned: {
    label: "Assistance assigned",
    tone: "ember",
    description: "A volunteer and a supply bundle have been assigned to your request.",
  },
  fulfilled: {
    label: "Fulfilled",
    tone: "success",
    description: "The requested essentials have been delivered.",
  },
  declined: {
    label: "Declined",
    tone: "danger",
    description: "This request could not be approved. Contact the team for support.",
  },
};

export const REQUEST_STATUS_ORDER: RequestStatus[] = [
  "submitted",
  "under_review",
  "approved",
  "assigned",
  "fulfilled",
];

export const URGENCY_META: Record<Urgency, { label: string; tone: Tone; description: string }> = {
  low: { label: "Low", tone: "neutral", description: "Stable for now — routine support." },
  medium: { label: "Medium", tone: "info", description: "Needs support within the next two weeks." },
  high: { label: "High", tone: "amber", description: "Needs support within a few days." },
  critical: { label: "Critical", tone: "danger", description: "Immediate safety or health concern." },
};

export const ASSISTANCE_CATEGORIES: {
  value: AssistanceCategory;
  label: string;
  short: string;
  description: string;
}[] = [
  { value: "blankets", label: "Thermal blankets", short: "Blankets", description: "Bedding, sleeping bags and thermal layers." },
  { value: "warm_clothing", label: "Warm clothing", short: "Clothing", description: "Insulated coats, hats, gloves and socks." },
  { value: "winter_footwear", label: "Winter footwear", short: "Footwear", description: "Waterproof boots and warm everyday shoes." },
  { value: "heating", label: "Heating essentials", short: "Heating", description: "Space heaters, fuel vouchers and heat-retaining kits." },
  { value: "emergency_kits", label: "Emergency winter kits", short: "Emergency kits", description: "A complete kit for sudden cold-weather emergencies." },
  { value: "other", label: "Other essential supplies", short: "Other supplies", description: "Hygiene, medicine storage or other winter basics." },
];

export const CAMPAIGN_CATEGORY_LABELS: Record<CampaignCategory, string> = {
  blankets: "Blankets & bedding",
  clothing: "Warm clothing",
  heating: "Heating essentials",
  footwear: "Winter footwear",
  emergency_kits: "Emergency kits",
  mixed: "Mixed essentials",
};

export const CAMPAIGN_STATUS_META: Record<CampaignStatus, { label: string; tone: Tone }> = {
  active: { label: "Active", tone: "success" },
  completed: { label: "Completed", tone: "neutral" },
  paused: { label: "Paused", tone: "amber" },
};

export const VOLUNTEER_ACTIVITIES: { value: VolunteerActivity; label: string; description: string }[] = [
  {
    value: "community_coordination",
    label: "Community coordination",
    description: "Help neighbourhood partners and local hubs stay connected.",
  },
  {
    value: "supply_collection",
    label: "Supply collection",
    description: "Sort, count and prepare donated winter essentials.",
  },
  {
    value: "distribution",
    label: "Distribution assistance",
    description: "Deliver bundles and support distribution days.",
  },
  {
    value: "promotion",
    label: "Campaign promotion",
    description: "Share accurate campaign stories with your community.",
  },
  { value: "other", label: "Other support", description: "Tell us where your skills can help." },
];

export const VOLUNTEER_STATUS_META: Record<VolunteerStatus, { label: string; tone: Tone }> = {
  pending: { label: "Pending review", tone: "amber" },
  approved: { label: "Approved", tone: "info" },
  active: { label: "Active", tone: "success" },
  inactive: { label: "Inactive", tone: "neutral" },
};

export const VERIFICATION_META: Record<
  VerificationStatus,
  { label: string; tone: Tone; description: string }
> = {
  verified: {
    label: "Verified organizer",
    tone: "success",
    description: "Governance documents, bank details and annual accounts have been independently checked.",
  },
  pending: {
    label: "Verification pending",
    tone: "amber",
    description: "Documents have been submitted and are with the review partner. Records are provisional.",
  },
  demo: {
    label: "Demo organizer",
    tone: "info",
    description:
      "This is demonstration data inside a local browser. It is not a registered relief organization and nothing here is a real financial record.",
  },
};

export const EXPENDITURE_CATEGORY_LABELS: Record<string, string> = {
  supplies: "Supplies & goods",
  logistics: "Logistics & transport",
  operations: "Operations & compliance",
  other: "Other",
};

export const ROLE_LABELS: Record<Role, string> = {
  user: "Community member",
  organizer: "Organizer",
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
