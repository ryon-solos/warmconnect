import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Clock3,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import type { OrganizerVolunteerApplication } from "../../lib/selectors";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { organizerVolunteerApplications } from "../../lib/selectors";
import { formatDate, formatDateTime } from "../../lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  DemoBadge,
  EmptyState,
  Modal,
  PageHeader,
  StatCard,
  Textarea,
} from "../../components/ui";
import { VolunteerApplicationStatusBadge } from "../../components/domain/StatusBadges";

function ReviewApplicationModal({
  application,
  onClose,
  onDone,
}: {
  application: OrganizerVolunteerApplication;
  onClose: () => void;
  onDone: () => void;
}) {
  const { reviewVolunteerApplication } = useStore();
  const { success, error: toastError } = useToast();
  const [note, setNote] = useState(application.reviewNote ?? "");
  const [error, setError] = useState("");

  function submit(decision: "approved" | "declined") {
    setError("");
    const result = reviewVolunteerApplication(application.id, decision, note);
    if (!result.ok) {
      setError(result.error);
      toastError("Couldn't update application", result.error);
      return;
    }
    success(
      decision === "approved" ? "Application approved" : "Application declined",
      decision === "approved"
        ? `${application.name} is now an approved volunteer for ${application.campaignTitle}. They will be notified in their dashboard.`
        : `${application.name} was notified that they were not selected this time.`,
    );
    onDone();
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Volunteer application · ${application.name}`}
      description={`${application.campaignTitle} · applied ${formatDateTime(application.createdAt)}`}
      size="lg"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="danger" onClick={() => submit("declined")}>
              Decline application
            </Button>
            <Button type="button" variant="accent" onClick={() => submit("approved")}>
              Approve application
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <VolunteerApplicationStatusBadge status={application.status} />
          <Badge tone="neutral">{application.availability}</Badge>
          {application.reviewedBy ? (
            <span className="text-[11px] text-ink-muted">
              Last reviewed by {application.reviewedBy}
            </span>
          ) : null}
        </div>

        <dl className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
              Applicant
            </dt>
            <dd className="mt-1 text-[12.5px] font-semibold text-ink">{application.name}</dd>
            <dd className="text-[11px] text-ink-muted">{application.email}</dd>
          </div>
          <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
              Contact
            </dt>
            <dd className="mt-1 flex items-center gap-1 text-[12px] text-ink">
              <Phone className="h-3 w-3 text-ink-muted" aria-hidden="true" />
              {application.phone}
            </dd>
            <dd className="mt-1 flex items-center gap-1 text-[12px] text-ink">
              <MapPin className="h-3 w-3 text-ink-muted" aria-hidden="true" />
              {application.location}
            </dd>
          </div>
          <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
              Campaign
            </dt>
            <dd className="mt-1 text-[12.5px] font-medium text-ink">{application.campaignTitle}</dd>
            <dd className="text-[11px] text-ink-muted">
              Campaign status: {application.campaignStatus}
            </dd>
          </div>
          <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
              Availability
            </dt>
            <dd className="mt-1 text-[12.5px] font-medium text-ink">{application.availability}</dd>
          </div>
        </dl>

        {application.skills ? (
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
              Skills & experience offered
            </p>
            <p className="mt-1 text-[12.5px] leading-6 text-ink-600">{application.skills}</p>
          </div>
        ) : null}

        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
            Why they want to help this campaign
          </p>
          <p className="mt-1 text-[12.5px] leading-6 text-ink-600">{application.motivation}</p>
        </div>

        <div className="border-t border-sand pt-4">
          <Textarea
            label="Note to the applicant"
            optional
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="e.g. Can you join the Saturday morning distribution at the community hall?"
            hint="Shown to the applicant with their application status in their dashboard."
            rows={3}
          />
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-[#F2CFC9] bg-[#FDF5F3] px-3.5 py-2.5 text-[12px] font-medium text-[#8C231A]"
          >
            {error}
          </p>
        ) : null}

        <p className="flex items-start gap-1.5 text-[10.5px] leading-5 text-ink-muted">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Only you, as this campaign's head organizer, can approve or decline this application.
          The decision is recorded in your organizer activity log.
        </p>
      </div>
    </Modal>
  );
}

export function OrganizerVolunteerApplicationsPage() {
  const { db, currentUser } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const focus = searchParams.get("focus");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "declined">(
    "all",
  );
  const [campaignFilter, setCampaignFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(focus);

  const applications = useMemo(
    () => organizerVolunteerApplications(db, currentUser?.id),
    [db, currentUser?.id],
  );

  if (!currentUser) return null;

  const selected = applications.find((app) => app.id === selectedId) ?? null;
  const campaignOptions = Array.from(
    new Map(applications.map((app) => [app.campaignId, app.campaignTitle])).entries(),
  );
  const pending = applications.filter((app) => app.status === "pending").length;
  const approved = applications.filter((app) => app.status === "approved").length;
  const declined = applications.filter((app) => app.status === "declined").length;

  const filtered = applications.filter((app) => {
    if (statusFilter !== "all" && app.status !== statusFilter) return false;
    if (campaignFilter !== "all" && app.campaignId !== campaignFilter) return false;
    const haystack = [
      app.name,
      app.email,
      app.skills,
      app.motivation,
      app.campaignTitle,
      app.location,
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
        eyebrow="Volunteer applications"
        title="Campaign volunteer applications"
        description="People apply to volunteer on one specific campaign. Their application comes only to that campaign's head organizer — no global volunteer directory or dispatch."
        action={
          <ButtonLink to="/organizer/campaigns" variant="outline">
            Your campaigns
          </ButtonLink>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Campaign-scoped review" />
        <p className="flex items-center gap-1.5 text-[10.5px] text-ink-muted">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Only you can approve or decline these applicants.
        </p>
      </div>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Pending review"
          value={pending}
          detail="Waiting for your decision"
          icon={Clock3}
          accent="ember"
        />
        <StatCard
          label="Approved"
          value={approved}
          detail="You approved them to help"
          icon={UserCheck}
          accent="pine"
        />
        <StatCard
          label="Declined"
          value={declined}
          detail="Not selected this time"
          icon={Users}
          accent="sand"
        />
        <StatCard
          label="Total applications"
          value={applications.length}
          detail="Across your campaigns"
          icon={Users}
          accent="ice"
        />
      </div>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter applications by status">
            {(
              [
                { value: "all", label: "All" },
                { value: "pending", label: "Pending" },
                { value: "approved", label: "Approved" },
                { value: "declined", label: "Declined" },
              ] as const
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setStatusFilter(option.value)}
                className={
                  statusFilter === option.value
                    ? "rounded-full border border-pine-800/60 bg-gradient-to-b from-pine-600 to-pine-800 px-3.5 py-1.5 text-[11.5px] font-semibold text-white shadow-button"
                    : "rounded-full border border-ink/15 bg-gradient-to-b from-white to-cream/60 px-3.5 py-1.5 text-[11.5px] font-semibold text-ink-700 shadow-button-outline transition duration-200 hover:-translate-y-0.5 hover:border-pine-500 hover:text-pine-700 hover:shadow-button-outline-hover active:translate-y-px"
                }
                aria-pressed={statusFilter === option.value}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label
                htmlFor="volunteer-campaign-filter"
                className="mb-1.5 block text-[12px] font-semibold text-ink"
              >
                Campaign
              </label>
              <select
                id="volunteer-campaign-filter"
                value={campaignFilter}
                onChange={(event) => setCampaignFilter(event.target.value)}
                className="h-10 rounded-xl border border-ink/15 bg-white px-3 text-[13px] text-ink shadow-[inset_0_1px_2px_rgba(20,32,27,0.04)] outline-none transition duration-200 hover:border-ink/25 focus:border-pine-600 focus:ring-4 focus:ring-pine-700/15"
              >
                <option value="all">All campaigns</option>
                {campaignOptions.map(([id, title]) => (
                  <option key={id} value={id}>
                    {title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="volunteer-search"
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
                  id="volunteer-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Name, email, skill"
                  className="h-10 w-full rounded-xl border border-ink/15 bg-white pl-9 pr-3 text-[13px] text-ink shadow-[inset_0_1px_2px_rgba(20,32,27,0.04)] outline-none transition duration-200 hover:border-ink/25 focus:border-pine-600 focus:ring-4 focus:ring-pine-700/15 placeholder:text-ink-muted/70 sm:w-56"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5">
          {filtered.length ? (
            <ul className="divide-y divide-sand">
              {filtered.map((app) => (
                <li key={app.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[13.5px] font-semibold text-ink">{app.name}</p>
                        <VolunteerApplicationStatusBadge status={app.status} />
                        <Badge tone="neutral">{app.availability}</Badge>
                      </div>
                      <p className="mt-1 text-[11px] text-ink-muted">
                        {app.email} · {app.phone} · {app.location}
                      </p>
                      <p className="mt-1.5 text-[12px] leading-5 text-ink-600">
                        Applied to{" "}
                        <Link
                          to={`/organizer/campaigns/${app.campaignId}`}
                          className="font-semibold text-pine-700 hover:underline"
                        >
                          {app.campaignTitle}
                        </Link>{" "}
                        on {formatDate(app.createdAt)}
                      </p>
                      {app.skills ? (
                        <p className="mt-1 text-[11.5px] leading-5 text-ink-muted">
                          Skills: {app.skills}
                        </p>
                      ) : null}
                      <p className="mt-1 line-clamp-2 text-[11.5px] leading-5 text-ink-muted">
                        Motivation: {app.motivation}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={app.status === "pending" ? "accent" : "outline"}
                        onClick={() => setSelectedId(app.id)}
                      >
                        {app.status === "pending" ? "Review application" : "View / update"}
                      </Button>
                      <ButtonLink to={`/campaigns/${app.campaignId}#volunteer`} size="sm" variant="ghost">
                        Campaign
                      </ButtonLink>
                    </div>
                  </div>
                  {app.reviewNote ? (
                    <p className="mt-2 rounded-lg border border-sand bg-cream/50 px-3 py-2 text-[11px] leading-5 text-ink-600">
                      Note{app.reviewedBy ? ` from ${app.reviewedBy}` : ""}: {app.reviewNote}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : applications.length ? (
            <EmptyState
              icon={Search}
              compact
              title="No matching applications"
              description="Try a different status, campaign or search term."
              action={
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setStatusFilter("all");
                    setCampaignFilter("all");
                    setQuery("");
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={Users}
              compact
              title="No volunteer applications yet"
              description="When someone clicks Apply as volunteer on one of your campaigns, their application appears here for you to review."
              action={
                <ButtonLink to="/organizer/campaigns" size="sm" variant="outline">
                  View your campaigns
                </ButtonLink>
              }
            />
          )}
        </div>
      </Card>

      {selected ? (
        <ReviewApplicationModal
          key={selected.id}
          application={selected}
          onClose={closeModal}
          onDone={closeModal}
        />
      ) : null}
    </div>
  );
}
