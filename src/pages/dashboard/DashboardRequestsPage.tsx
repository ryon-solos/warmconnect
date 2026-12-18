import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Check,
  Clipboard,
  ClipboardList,
  ExternalLink,
  MapPin,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { ASSISTANCE_CATEGORIES, REQUEST_STATUS_META, URGENCY_META } from "../../lib/constants";
import type { AssistanceRequest, RequestStatus } from "../../types";
import { formatDate, formatDateTime, timeAgo } from "../../lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  DemoBadge,
  EmptyState,
  Modal,
  PageHeader,
  Select,
} from "../../components/ui";
import {
  RequestStatusBadge,
  UrgencyBadge,
} from "../../components/domain/StatusBadges";
import {
  LastUpdated,
  RequestMetaItem,
  RequestProgress,
  RequestTimeline,
} from "../../components/domain/RequestTimeline";

export function DashboardRequestsPage() {
  const { db, currentUser } = useStore();
  const { success } = useToast();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [status, setStatus] = useState<"all" | RequestStatus>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const nextQuery = searchParams.get("q");
    if (nextQuery !== null) setQuery(nextQuery);
  }, [searchParams]);

  const myRequests = useMemo(() => {
    if (!currentUser) return [];
    return db.requests
      .filter(
        (request) =>
          request.userId === currentUser.id ||
          request.email.toLowerCase() === currentUser.email.toLowerCase(),
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [db.requests, currentUser]);

  if (!currentUser) return null;

  const filtered = myRequests.filter((request) => {
    const haystack = [request.id, request.location, request.description, request.status]
      .join(" ")
      .toLowerCase();
    return (
      haystack.includes(query.trim().toLowerCase()) &&
      (status === "all" || request.status === status)
    );
  });

  const selected = selectedId ? myRequests.find((request) => request.id === selectedId) : null;
  const countByStatus = (value: RequestStatus) =>
    myRequests.filter((request) => request.status === value).length;

  function copyId(id: string) {
    navigator.clipboard
      ?.writeText(id)
      .then(() => success("Request ID copied", "Use it any time on the public tracking page."))
      .catch(() => success("Request ID", id));
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Assistance"
        title="My requests"
        description="Everything you've asked for, who is handling it and what happens next. Your contact details and notes are never shown publicly."
        action={
          <ButtonLink to="/request-help" variant="accent" leadingIcon={<ClipboardList className="h-4 w-4" />}>
            New request
          </ButtonLink>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Private demo account view" />
        <p className="flex items-center gap-1 text-[10px] text-ink-muted">
          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          Internal organizer notes are hidden from this view
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Open requests", myRequests.filter((request) => !["fulfilled", "declined"].includes(request.status)).length],
          ["Fulfilled", countByStatus("fulfilled")],
          ["Total submitted", myRequests.length],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl2 border border-sand bg-white px-4 py-3">
            <p className="text-[22px] font-semibold leading-none text-ink">{value}</p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">{label}</p>
          </div>
        ))}
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by request ID, city or description"
              aria-label="Search requests"
              className="h-11 w-full rounded-xl border border-sand bg-white pl-9 pr-3 text-sm text-ink outline-none transition placeholder:text-ink-muted/70 focus:border-pine-600 focus:ring-2 focus:ring-pine-700/10"
            />
          </div>
          <div className="sm:w-56">
            <Select
              label="Status"
              value={status}
              onChange={(event) => setStatus(event.target.value as "all" | RequestStatus)}
              className="!h-11"
            >
              <option value="all">All statuses</option>
              {(Object.keys(REQUEST_STATUS_META) as RequestStatus[]).map((value) => (
                <option key={value} value={value}>
                  {REQUEST_STATUS_META[value].label}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <p className="mt-2 text-[10.5px] text-ink-muted">
          Showing {filtered.length} of {myRequests.length} requests
        </p>
      </Card>

      {filtered.length === 0 ? (
        myRequests.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No requests yet"
            description="When you ask for winter essentials, your request will appear here with a private tracking ID and a clear next step."
            action={<ButtonLink to="/request-help">Request help</ButtonLink>}
          />
        ) : (
          <EmptyState
            icon={Search}
            title="No matching requests"
            description="Try clearing the search or choosing a different status."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setStatus("all");
                }}
              >
                Clear filters
              </Button>
            }
          />
        )
      ) : (
        <div className="space-y-3">
          {filtered.map((request) => (
            <Card key={request.id} className="p-4 transition hover:border-ink/20 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-cream px-2 py-1 font-mono text-[10.5px] font-semibold text-ink">
                      {request.id}
                    </span>
                    <RequestStatusBadge status={request.status} />
                    <UrgencyBadge urgency={request.urgency} />
                  </div>
                  <p className="mt-2 text-[13px] font-semibold leading-6 text-ink">
                    {ASSISTANCE_CATEGORIES.filter((category) => request.categories.includes(category.value))
                      .map((category) => category.label)
                      .join(" · ")}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-ink-muted">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" aria-hidden="true" /> {request.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3" aria-hidden="true" /> {request.peopleCount}{" "}
                      {request.peopleCount === 1 ? "person" : "people"}
                    </span>
                    <span>Updated {timeAgo(request.updatedAt)}</span>
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setSelectedId(request.id)}>
                    View details
                  </Button>
                  <ButtonLink to={`/track/${request.id}`} size="sm" variant="ghost">
                    Track
                  </ButtonLink>
                </div>
              </div>
              <div className="mt-4 rounded-xl bg-cream/50 px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 shrink-0 text-pine-600" aria-hidden="true" />
                  <p className="text-[11px] leading-5 text-ink-600">
                    {request.timeline.filter((entry) => entry.status !== "note").slice(-1)[0]?.note ?? "No updates yet"}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `Request ${selected.id}` : "Request details"}
        description={selected ? REQUEST_STATUS_META[selected.status].description : undefined}
        size="lg"
        footer={
          selected ? (
            <div className="flex flex-col-reverse justify-between gap-2 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => copyId(selected.id)}
                className="inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold text-ink-600 hover:text-ink"
              >
                <Clipboard className="h-3.5 w-3.5" aria-hidden="true" />
                Copy request ID
              </button>
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setSelectedId(null)}>
                  Close
                </Button>
                <ButtonLink to={`/track/${selected.id}`} size="sm" trailingIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                  Public tracking
                </ButtonLink>
              </div>
            </div>
          ) : null
        }
      >
        {selected ? <RequestDetail request={selected} /> : null}
      </Modal>
    </div>
  );
}

function RequestDetail({ request }: { request: AssistanceRequest }) {
  const { db } = useStore();
  const volunteer = db.volunteers.find((record) => record.id === request.assignedVolunteerId);
  const campaign = db.campaigns.find((record) => record.id === request.campaignId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <RequestStatusBadge status={request.status} />
        <UrgencyBadge urgency={request.urgency} />
        <span className="text-[10.5px] text-ink-muted">Submitted {formatDateTime(request.createdAt)}</span>
      </div>

      <div className="rounded-xl border border-sand bg-cream/50 p-4">
        <RequestProgress request={request} />
        <p className="mt-3 border-t border-sand pt-3 text-[11px] leading-5 text-ink-muted">
          {REQUEST_STATUS_META[request.status].description}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <dl className="space-y-3">
          <RequestMetaItem label="Location" value={request.location} />
          <RequestMetaItem
            label="People in household"
            value={String(request.peopleCount)}
          />
          <RequestMetaItem
            label="Assistance requested"
            value={ASSISTANCE_CATEGORIES.filter((category) => request.categories.includes(category.value))
              .map((category) => category.label)
              .join(", ")}
          />
        </dl>
        <dl className="space-y-3">
          <RequestMetaItem label="Assigned volunteer" value={volunteer?.name ?? "Not assigned yet"} />
          <RequestMetaItem
            label="Linked campaign"
            value={campaign?.title ?? "General relief fund"}
          />
          <RequestMetaItem label="Urgency" value={URGENCY_META[request.urgency].label} />
        </dl>
      </div>

      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Your description</p>
        <p className="mt-1.5 whitespace-pre-line rounded-xl border border-sand bg-white p-3.5 text-[12px] leading-6 text-ink-600">
          {request.description}
        </p>
      </div>

      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Request activity</p>
        <div className="mt-3 rounded-xl border border-sand bg-white p-4">
          <RequestTimeline request={request} />
        </div>
        <div className="mt-2">
          <LastUpdated iso={request.updatedAt} />
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-ice-100 bg-ice-50/50 p-3.5">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ice-600" aria-hidden="true" />
        <p className="text-[10.5px] leading-5 text-ink-600">
          Your email, phone number and any supporting information are used only to coordinate this
          request. Organizer-only notes are not included in this view. Everything here is sample data.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Badge tone="neutral">Demo record</Badge>
        {request.assignedVolunteerId ? <Badge tone="info">Volunteer assigned</Badge> : null}
        {request.status === "fulfilled" ? <Badge tone="success">Complete</Badge> : null}
      </div>

      <p className="text-[10px] leading-5 text-ink-muted">
        Need to change something? The demo has no messaging workflow. In a live service you could
        reply to your coordinator or call the relief line. <Link to="/request-help" className="font-semibold text-ember-600 hover:underline">Submit a new request</Link> if circumstances have changed.
      </p>
      <span className="sr-only">{formatDate(request.updatedAt)}</span>
    </div>
  );
}
