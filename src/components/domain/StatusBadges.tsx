import type { DonationStatus, RequestStatus, Urgency } from "../../types";
import {
  REQUEST_STATUS_META,
  URGENCY_META,
  VOLUNTEER_STATUS_META,
  type Tone,
} from "../../lib/constants";
import type { VolunteerStatus } from "../../types";
import { Badge } from "../ui";

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const meta = REQUEST_STATUS_META[status];
  return (
    <Badge tone={meta.tone} dot>
      {meta.label}
    </Badge>
  );
}

export function UrgencyBadge({ urgency }: { urgency: Urgency }) {
  const meta = URGENCY_META[urgency];
  return (
    <Badge tone={meta.tone} dot>
      {meta.label} urgency
    </Badge>
  );
}

export function VolunteerStatusBadge({ status }: { status: VolunteerStatus }) {
  const meta = VOLUNTEER_STATUS_META[status];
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
