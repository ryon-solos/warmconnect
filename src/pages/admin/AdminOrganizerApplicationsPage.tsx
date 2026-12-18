import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Search,
  Send,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import type { OrganizerApplication, OrganizerApplicationStatus } from "../../types";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { ORGANIZER_APPLICATION_STATUS_META } from "../../lib/constants";
import { organizerApplications } from "../../lib/selectors";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  fromDateTimeLocal,
  localInputDaysFromNow,
  toDateTimeLocal,
} from "../../lib/utils";
import {
  Badge,
  Button,
  Card,
  DemoBadge,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  StatCard,
  Textarea,
} from "../../components/ui";
import { OrganizerApplicationStatusBadge } from "../../components/domain/StatusBadges";

const filterOptions: { value: "all" | OrganizerApplicationStatus; label: string }[] = [
  { value: "all", label: "All" },
  { value: "submitted", label: "Submitted" },
  { value: "in_review", label: "In review" },
  { value: "video_call", label: "Video call" },
  { value: "email_sent", label: "Email sent" },
  { value: "approved", label: "Approved" },
  { value: "declined", label: "Declined" },
];

function isFinalized(status: OrganizerApplicationStatus): boolean {
  return status === "approved" || status === "declined";
}

function ReviewOrganizerModal({
  application,
  onClose,
}: {
  application: OrganizerApplication;
  onClose: () => void;
}) {
  const { reviewOrganizerApplication } = useStore();
  const { success, error: toastError } = useToast();
  const [note, setNote] = useState(application.reviewNote ?? "");
  const [videoAt, setVideoAt] = useState(() => localInputDaysFromNow(2));
  const [error, setError] = useState("");

  const finalized = isFinalized(application.status);

  function run(
    action: "start_review" | "schedule_video" | "send_email" | "approve" | "decline",
    options?: { scheduledAt?: string; note?: string },
  ) {
    setError("");
    const result = reviewOrganizerApplication(application.id, action, {
      note,
      ...options,
    });
    if (!result.ok) {
      setError(result.error);
      toastError("Couldn't update application", result.error);
      return;
    }
    if (action === "approve") {
      success(
        "Organizer approved",
        `${application.applicantName} (${application.email}) can now sign in as an organizer with the demo password demo1234.`,
      );
      onClose();
      return;
    }
    if (action === "decline") {
      success(
        "Application declined",
        `${application.organizationName}'s application was marked declined and the decision was recorded.`,
      );
      onClose();
      return;
    }
    if (action === "schedule_video") {
      success(
        "Video call scheduled",
        `${formatDateTime(result.data.scheduledAt ?? "")} was recorded for ${application.applicantName}.`,
      );
      return;
    }
    if (action === "send_email") {
      success(
        "Follow-up email recorded",
        `The simulated email to ${application.email} was logged on this application.`,
      );
      return;
    }
    success("Application moved to review", `${application.organizationName} is now marked in review.`);
  }

  function scheduleVideo() {
    const iso = fromDateTimeLocal(videoAt);
    if (!iso) {
      setError("Choose a valid date and time for the video call.");
      return;
    }
    run("schedule_video", { scheduledAt: iso });
  }

  function approve() {
    const result = reviewOrganizerApplication(application.id, "approve", { note });
    if (!result.ok) {
      setError(result.error);
      toastError("Couldn't approve application", result.error);
      return;
    }
    success(
      "Organizer approved",
      `${application.applicantName} (${application.email}) can now sign in as an organizer with the demo password demo1234.`,
    );
    onClose();
  }

  function decline() {
    const result = reviewOrganizerApplication(application.id, "decline", { note });
    if (!result.ok) {
      setError(result.error);
      toastError("Couldn't decline application", result.error);
      return;
    }
    success(
      "Application declined",
      `${application.organizationName}'s application was marked declined and the decision was recorded.`,
    );
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Organizer application · ${application.organizationName}`}
      description={`${application.reference} · submitted ${formatDateTime(application.createdAt)}`}
      size="lg"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
          {!finalized ? (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="danger"
                onClick={decline}
                leadingIcon={<XCircle className="h-4 w-4" aria-hidden="true" />}
              >
                Decline
              </Button>
              <Button
                type="button"
                variant="accent"
                onClick={approve}
                leadingIcon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
              >
                Approve organizer
              </Button>
            </div>
          ) : null}
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <OrganizerApplicationStatusBadge status={application.status} />
          {application.contactMethod ? (
            <Badge tone="info">
              {application.contactMethod === "video_call" ? "Video call" : "Email follow-up"}
            </Badge>
          ) : null}
          {application.reviewedBy ? (
            <span className="text-[11px] text-ink-muted">
              Last updated by {application.reviewedBy}
            </span>
          ) : null}
        </div>

        <dl className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
              Lead applicant
            </dt>
            <dd className="mt-1 text-[12.5px] font-semibold text-ink">
              {application.applicantName}
            </dd>
            <dd className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-muted">
              <Mail className="h-3 w-3" aria-hidden="true" />
              {application.email}
            </dd>
            <dd className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-muted">
              <Phone className="h-3 w-3" aria-hidden="true" />
              {application.phone}
            </dd>
          </div>
          <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
              Organization
            </dt>
            <dd className="mt-1 text-[12.5px] font-semibold text-ink">
              {application.organizationName}
            </dd>
            <dd className="mt-0.5 text-[11px] text-ink-muted">{application.organizationType}</dd>
            <dd className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-muted">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              {application.location}
            </dd>
            {application.website ? (
              <dd className="mt-1">
                <a
                  href={application.website}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 text-[10.5px] font-medium text-pine-700 hover:underline"
                >
                  {application.website}
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </dd>
            ) : null}
          </div>
        </dl>

        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">Mission</p>
          <p className="mt-1 text-[12.5px] leading-6 text-ink-600">{application.mission}</p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
            Proposed campaign
          </p>
          <p className="mt-1 text-[12.5px] leading-6 text-ink-600">{application.campaignIdea}</p>
          <p className="mt-1 text-[11px] text-ink-muted">
            Expected target: {formatCurrency(application.targetAmount)}
          </p>
        </div>

        {application.reviewNote ? (
          <div className="rounded-xl border border-sand bg-white px-3.5 py-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
              Current review note
            </p>
            <p className="mt-1 text-[11.5px] leading-5 text-ink-600">{application.reviewNote}</p>
            {application.scheduledAt ? (
              <p className="mt-1 flex items-center gap-1 text-[10.5px] text-ink-muted">
                <CalendarClock className="h-3 w-3" aria-hidden="true" />
                Video call: {formatDateTime(application.scheduledAt)}
              </p>
            ) : null}
          </div>
        ) : null}

        {finalized ? (
          <div
            className={
              application.status === "approved"
                ? "rounded-xl border border-[#CBE5D2] bg-[#F1F8F3] px-3.5 py-3 text-[11.5px] leading-5 text-[#1F5132]"
                : "rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper px-3.5 py-3 text-[11.5px] leading-5 text-ink-600"
            }
          >
            {application.status === "approved"
              ? `${application.organizationName} was approved. The organizer account for ${application.email} is active with demo password demo1234.`
              : `${application.organizationName}'s application was declined after review.`}
          </div>
        ) : (
          <>
            <div className="border-t border-sand pt-4">
              <Textarea
                label="Review / follow-up note"
                optional
                rows={3}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="e.g. Governance documents verified; invite to a video call to confirm the campaign plan."
                hint="Saved on the application and shown in the organizer's review record."
              />
            </div>

            <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-4">
              <p className="flex items-center gap-1.5 text-[12px] font-semibold text-ink">
                <CalendarPlus className="h-3.5 w-3.5 text-pine-700" aria-hidden="true" />
                Schedule a video call
              </p>
              <p className="mt-1 text-[11px] leading-5 text-ink-muted">
                Pick a future date and time to record the call and move this application to video
                call scheduled.
              </p>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <Input
                    label="Video call date & time"
                    type="datetime-local"
                    value={videoAt}
                    min={toDateTimeLocal(new Date().toISOString())}
                    onChange={(event) => setVideoAt(event.target.value)}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={scheduleVideo}
                  leadingIcon={<CalendarClock className="h-4 w-4" aria-hidden="true" />}
                >
                  Schedule video call
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {application.status === "submitted" ? (
                <Button
                  type="button"
                  size="sm"
                  variant="subtle"
                  onClick={() => run("start_review")}
                  leadingIcon={<ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Mark in review
                </Button>
              ) : null}
              <Button
                type="button"
                size="sm"
                variant="subtle"
                onClick={() => run("send_email")}
                leadingIcon={<Send className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Send follow-up email
              </Button>
            </div>

            {application.status === "submitted" ? (
              <p className="flex items-start gap-1.5 text-[10.5px] leading-5 text-ink-muted">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Approval creates or promotes an organizer account for this email address. Existing
                donor accounts keep their data and switch to the organizer role.
              </p>
            ) : null}
          </>
        )}

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-[#F2CFC9] bg-[#FDF5F3] px-3.5 py-2.5 text-[12px] font-medium text-[#8C231A]"
          >
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}

export function AdminOrganizerApplicationsPage() {
  const { db } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const focus = searchParams.get("focus");
  const [statusFilter, setStatusFilter] = useState<"all" | OrganizerApplicationStatus>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(focus);

  const applications = useMemo(() => organizerApplications(db), [db]);
  const selected = applications.find((app) => app.id === selectedId) ?? null;

  const waiting = applications.filter(
    (app) => app.status === "submitted" || app.status === "in_review",
  ).length;
  const videoCalls = applications.filter((app) => app.status === "video_call").length;
  const approved = applications.filter((app) => app.status === "approved").length;
  const emailsSent = applications.filter((app) => app.status === "email_sent").length;

  const filtered = applications.filter((app) => {
    if (statusFilter !== "all" && app.status !== statusFilter) return false;
    const haystack = [
      app.organizationName,
      app.applicantName,
      app.email,
      app.location,
      app.organizationType,
      app.campaignIdea,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });

  function closeModal() {
    setSelectedId(null);
    if (searchParams.has("focus")) {
      const next = new URLSearchParams(searchParams);
      next.delete("focus");
      setSearchParams(next, { replace: true });
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Organizer applications"
        title="Review organization & organizer applications"
        description="Applicants apply to run campaigns on WarmConnect. Review each submission, schedule a video call or send an email, then approve to create an organizer account or decline."
        action={
          <Badge tone={waiting ? "amber" : "success"} dot>
            {waiting} awaiting review
          </Badge>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Admin review queue" />
        <p className="flex items-center gap-1.5 text-[10.5px] text-ink-muted">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Approved applicants sign in with their email and demo password demo1234.
        </p>
      </div>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Awaiting review"
          value={waiting}
          detail="Submitted or in review"
          icon={Clock3}
          accent="ember"
        />
        <StatCard
          label="Video calls scheduled"
          value={videoCalls}
          detail="Follow-up call booked"
          icon={CalendarClock}
          accent="ice"
        />
        <StatCard
          label="Email follow-ups"
          value={emailsSent}
          detail="Waiting on applicant reply"
          icon={Mail}
          accent="sand"
        />
        <StatCard
          label="Approved organizers"
          value={approved}
          detail={`${applications.length} application${applications.length === 1 ? "" : "s"} total`}
          icon={UserCheck}
          accent="pine"
        />
      </div>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter applications by status">
            {filterOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setStatusFilter(option.value)}
                aria-pressed={statusFilter === option.value}
                className={
                  statusFilter === option.value
                    ? "rounded-full border border-pine-800/60 bg-gradient-to-b from-pine-600 to-pine-800 px-3.5 py-1.5 text-[11.5px] font-semibold text-white shadow-button"
                    : "rounded-full border border-ink/15 bg-gradient-to-b from-white to-cream/60 px-3.5 py-1.5 text-[11.5px] font-semibold text-ink-700 shadow-button-outline transition duration-200 hover:-translate-y-0.5 hover:border-pine-500 hover:text-pine-700 hover:shadow-button-outline-hover active:translate-y-px"
                }
              >
                {option.label}
              </button>
            ))}
          </div>
          <div>
            <label
              htmlFor="organizer-app-search"
              className="mb-1.5 block text-[12px] font-semibold text-ink"
            >
              Search
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                id="organizer-app-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Organization, applicant, email"
                className="h-10 w-full rounded-xl border border-ink/15 bg-white pl-9 pr-3 text-[13px] text-ink shadow-[inset_0_1px_2px_rgba(20,32,27,0.04)] outline-none transition duration-200 hover:border-ink/25 focus:border-pine-600 focus:ring-4 focus:ring-pine-700/15 placeholder:text-ink-muted/70 sm:w-64"
              />
            </div>
          </div>
        </div>

        <div className="mt-5">
          {filtered.length ? (
            <ul className="divide-y divide-sand">
              {filtered.map((app) => {
                const meta = ORGANIZER_APPLICATION_STATUS_META[app.status];
                return (
                  <li key={app.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[13.5px] font-semibold text-ink">
                            {app.organizationName}
                          </p>
                          <OrganizerApplicationStatusBadge status={app.status} />
                          <Badge tone="neutral">{app.organizationType}</Badge>
                        </div>
                        <p className="mt-1 text-[11px] text-ink-muted">
                          {app.applicantName} · {app.email} · {app.location}
                        </p>
                        <p className="mt-1.5 text-[12px] leading-5 text-ink-600">
                          {app.campaignIdea}{" "}
                          <span className="font-semibold text-ink">
                            ({formatCurrency(app.targetAmount)} target)
                          </span>
                        </p>
                        <p className="mt-1 text-[10.5px] text-ink-muted">
                          {app.reference} · submitted {formatDate(app.createdAt)}
                          {app.scheduledAt
                            ? ` · video call ${formatDateTime(app.scheduledAt)}`
                            : ""}
                          {app.contactMethod === "email" ? " · email follow-up" : ""}
                        </p>
                        {app.reviewNote ? (
                          <p className="mt-1.5 rounded-lg border border-sand bg-cream/50 px-3 py-2 text-[11px] leading-5 text-ink-600">
                            {meta.label}: {app.reviewNote}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant={isFinalized(app.status) ? "outline" : "accent"}
                          onClick={() => setSelectedId(app.id)}
                        >
                          {isFinalized(app.status) ? "View details" : "Review application"}
                        </Button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : applications.length ? (
            <EmptyState
              icon={Search}
              compact
              title="No matching applications"
              description="Try a different status filter or search term."
              action={
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setStatusFilter("all");
                    setQuery("");
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={ClipboardCheck}
              compact
              title="No organizer applications yet"
              description="Applications submitted from the public organizer portal appear here."
            />
          )}
        </div>
      </Card>

      {selected ? (
        <ReviewOrganizerModal
          key={`${selected.id}-${selected.status}`}
          application={selected}
          onClose={closeModal}
        />
      ) : null}
    </div>
  );
}
