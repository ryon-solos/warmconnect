import type {
  AdPool,
  AdStatus,
  Campaign,
  CampaignStatus,
  DonationStatus,
  OrganizerApplicationStatus,
  VolunteerApplicationStatus,
} from "../../types";
import {
  AD_POOL_STATUS_META,
  AD_STATUS_META,
  CAMPAIGN_STATUS_META,
  ORGANIZER_APPLICATION_STATUS_META,
  VOLUNTEER_APPLICATION_STATUS_META,
  type Tone,
} from "../../lib/constants";
import { Badge } from "../ui";

export function CampaignStatusBadge({ status }: { status: CampaignStatus }) {
  const meta = CAMPAIGN_STATUS_META[status];
  return (
    <Badge tone={meta.tone} dot>
      {meta.label}
    </Badge>
  );
}

export function VolunteerApplicationStatusBadge({
  status,
}: {
  status: VolunteerApplicationStatus;
}) {
  const meta = VOLUNTEER_APPLICATION_STATUS_META[status];
  return (
    <Badge tone={meta.tone} dot>
      {meta.label}
    </Badge>
  );
}

export function OrganizerApplicationStatusBadge({
  status,
}: {
  status: OrganizerApplicationStatus;
}) {
  const meta = ORGANIZER_APPLICATION_STATUS_META[status];
  return (
    <Badge tone={meta.tone} dot>
      {meta.label}
    </Badge>
  );
}

export function AdStatusBadge({ status }: { status: AdStatus }) {
  const meta = AD_STATUS_META[status];
  return (
    <Badge tone={meta.tone} dot>
      {meta.label}
    </Badge>
  );
}

export function AdPoolStatusBadge({ status }: { status: AdPool["status"] }) {
  const meta = AD_POOL_STATUS_META[status];
  return (
    <Badge tone={meta.tone} dot>
      {meta.label}
    </Badge>
  );
}

const donationTones: Record<DonationStatus, Tone> = {
  completed: "success",
  pending: "amber",
  failed: "danger",
};

export function DonationStatusBadge({ status }: { status: DonationStatus }) {
  const label = status === "completed" ? "Recorded" : status === "pending" ? "Pending" : "Failed";
  return (
    <Badge tone={donationTones[status]} dot>
      {label}
    </Badge>
  );
}

export function CampaignStatusBadgeFor({ campaign }: { campaign: Campaign }) {
  return <CampaignStatusBadge status={campaign.status} />;
}
