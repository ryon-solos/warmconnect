import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Clipboard,
  ClipboardList,
  Download,
  Filter,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { ASSISTANCE_CATEGORIES, REQUEST_STATUS_META, URGENCY_META } from "../../lib/constants";
import type { AssistanceRequest, RequestStatus, Urgency } from "../../types";
import { downloadFile, formatDate, formatDateTime, timeAgo, toCsv } from "../../lib/utils";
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
  Textarea,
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

export function OrganizerRequestsPage() {
  const { db, updateRequestStatus, assignVolunteer, addInternalNote } = useStore();
  const { success, error } = useToast();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [status, setStatus] = useState<"all" | RequestStatus>("all");
  const [urgency, setUrgency] = useState<"all" | Urgency>("all");
  const [sort, setSort] = useState<"priority" | "newest" | "updated">("priority");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusDraft, setStatusDraft] = useState<RequestStatus>("submitted");
  const [timelineNote, setTimelineNote] = useState("");
  const [volunteerDraft, setVolunteerDraft] = useState("");
  const [internalDraft, setInternalDraft] = useState("");
  const [actionError, setActionError] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);

  useEffect(() => {
    const nextQuery = searchParams.get("q");
    if (nextQuery !== null) setQuery(nextQuery);
  }, [searchParams]);

  const requests = useMemo(() => {
    const rank = { critical: 0, high: 1, medium: 2, low: 3 } as const;
    const filtered = db.requests.filter((request) => {
      const haystack = [request.id, request.fullName, request.location, request.email, ...request.categories]
        .join(" ")
        .toLowerCase();
      return (
        haystack.includes(query.trim().toLowerCase()) &&
        (status === "all" || request.status === status) &&
        (urgency === "all" || request.urgency === urgency)
      );
    });
    return [...filtered].sort((a, b) => {
      if (sort === "newest") return b.createdAt.localeCompare(a.createdAt);
      if (sort === "updated") return b.updatedAt.localeCompare(a.updatedAt);
      const activeA = a.status === "fulfilled" || a.status === "declined" ? 1 : 0;
      const activeB = b.status === "fulfilled" || b.status === "declined" ? 1 : 0;
      return activeA - activeB || rank[a.urgency] - rank[b.urgency] || b.createdAt.localeCompare(a.createdAt);
    });
  }, [db.requests, query, status, urgency, sort]);

  const selected = selectedId ? db.requests.find((request) => request.id === selectedId) ?? null : null;
  const volunteers = db.volunteers.filter(
    (volunteer) => volunteer.status === "approved" || volunteer.status === "active",
  );
  const openCount = db.requests.filter((request) => request.status === "submitted" || request.status === "under_review").length;

  function openRequest(request: AssistanceRequest) {
    setSelectedId(request.id);
    setStatusDraft(request.status);
    setTimelineNote("");
    setVolunteerDraft(request.assignedVolunteerId ?? "");
    setInternalDraft("");
    setActionError("");
  }

  function closeModal() {
    setSelectedId(null);
    setActionError("");
  }

  function saveStatus() {
    if (!selected) return;
    if (statusDraft === "declined" && !timelineNote.trim()) {
      setActionError("Add a short reason before declining a request. It will appear in the requester's timeline.");
      return;
    }
    setSavingStatus(true);
    window.setTimeout(() => {
      const result = updateRequestStatus(
        selected.id,
        statusDraft,
        timelineNote.trim() || "Status updated by the relief team.",
      );
      setSavingStatus(false);
      if (result.ok) {
        success("Request updated", selected.id + " is now " + REQUEST_STATUS_META[statusDraft].label.toLowerCase() + ".");
        setTimelineNote("");
        setActionError("");
      } else {
        error("Couldn't update request", result.error);
      }
    }, 300);
  }

  function saveAssignment() {
    if (!selected) return;
    if (!volunteerDraft) {
      setActionError("Choose a volunteer before assigning.");
      return;
    }
    const result = assignVolunteer(selected.id, volunteerDraft);
    if (result.ok) {
      success("Volunteer assigned", "The assigned contact was added to the request history.");
      setActionError("");
    } else {
      error("Couldn't assign volunteer", result.error);
    }
  }

  function saveNote() {
    if (!selected) return;
    const result = addInternalNote(selected.id, internalDraft);
    if (result.ok) {
      success("Internal note saved", "Only organizers can see this note.");
      setInternalDraft("");
    } else {
      error("Couldn't save note", result.error);
    }
  }

  function copyId() {
    if (!selected) return;
    navigator.clipboard?.writeText(selected.id).then(
      () => success("Request ID copied", selected.id),
      () => success("Request ID", selected.id),
    );
  }

  function exportRequests() {
    const rows = [
      ["Request ID", "Status", "Urgency", "Name", "Email", "Phone", "Location", "People", "Categories", "Created", "Updated", "Volunteer"],
      ...requests.map((request) => [
        request.id,
        request.status,
        request.urgency,
        request.fullName,
        request.email,
        request.phone,
        request.location,
        request.peopleCount,
        request.categories.join("; "),
        request.createdAt,
        request.updatedAt,
        db.volunteers.find((volunteer) => volunteer.id === request.assignedVolunteerId)?.name ?? "",
      ]),
    ];
    downloadFile("warmconnect-request-queue.csv", toCsv(rows));
    success("Request queue exported", "Contains private contact details — keep this demo file safe.");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Request management"
        title="Assistance queue"
        description="Review applications, update status, coordinate a volunteer and keep private notes. Contact details stay inside the organizer workspace."
        action={
          <Button variant="outline" onClick={exportRequests} leadingIcon={<Download className="h-4 w-4" />}>
            Export queue
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <DemoBadge label="Private organizer view" />
          <Badge tone={openCount ? "amber" : "success"} dot>{openCount} open</Badge>
        </div>
        <Link to="/transparency" className="text-[10.5px] font-semibold text-ember-600 hover:underline">
          Public ledger excludes personal details
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          ["Awaiting review", db.requests.filter((request) => request.status === "submitted" || request.status === "under_review").length],
          ["Approved or assigned", db.requests.filter((request) => request.status === "approved" || request.status === "assigned").length],
          ["Fulfilled", db.requests.filter((request) => request.status === "fulfilled").length],
          ["Declined", db.requests.filter((request) => request.status === "declined").length],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl2 border border-sand bg-white px-4 py-3">
            <p className="text-[22px] font-semibold leading-none text-ink">{value}</p>
            <p className="mt-1 text-[9.5px] font-semibold uppercase tracking-[0.07em] text-ink-muted">{label}</p>
          </div>
        ))}
      </div>

      <Card className="p-4 sm:p-5">
        <div className="grid gap-3 lg:grid-cols-[1fr_170px_160px_160px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search ID, name, city or category"
              aria-label="Search requests"
              className="h-11 w-full rounded-xl border border-sand bg-white pl-9 pr-3 text-sm text-ink outline-none transition placeholder:text-ink-muted/70 focus:border-pine-600 focus:ring-2 focus:ring-pine-700/10"
            />
          </div>
          <Select label="Status" value={status} onChange={(event) => setStatus(event.target.value as "all" | RequestStatus)}>
            <option value="all">All statuses</option>
            {(Object.keys(REQUEST_STATUS_META) as RequestStatus[]).map((value) => (
              <option key={value} value={value}>{REQUEST_STATUS_META[value].label}</option>
            ))}
          </Select>
          <Select label="Urgency" value={urgency} onChange={(event) => setUrgency(event.target.value as "all" | Urgency)}>
            <option value="all">All urgency</option>
            {(Object.keys(URGENCY_META) as Urgency[]).map((value) => (
              <option key={value} value={value}>{URGENCY_META[value].label}</option>
            ))}
          </Select>
          <Select label="Sort" value={sort} onChange={(event) => setSort(event.target.value as typeof sort)}>
            <option value="priority">Priority</option>
            <option value="newest">Newest first</option>
            <option value="updated">Recently updated</option>
          </Select>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-ink-muted">
          <span>Showing {requests.length} of {db.requests.length} requests</span>
          {(query || status !== "all" || urgency !== "all") ? (
            <button type="button" onClick={() => { setQuery(""); setStatus("all"); setUrgency("all"); }} className="font-semibold text-ember-600 hover:underline">
              Clear filters
            </button>
          ) : (
            <span className="flex items-center gap-1"><Filter className="h-3 w-3" aria-hidden="true" /> Sorted by active priority</span>
          )}
        </div>
      </Card>

      {requests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No requests match"
          description="Adjust the filters or clear the search to see the queue again."
          action={<Button variant="outline" onClick={() => { setQuery(""); setStatus("all"); setUrgency("all"); }}>Clear filters</Button>}
        />
      ) : (
        <div className="overflow-hidden rounded-xl2 border border-sand bg-white">
          <div className="overflow-x-auto">
            <table className="table-shell min-w-[900px]">
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Resident</th>
                  <th>Needs</th>
                  <th>Urgency</th>
                  <th>Status</th>
                  <th>Assigned</th>
                  <th>Updated</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => {
                  const volunteer = db.volunteers.find((item) => item.id === request.assignedVolunteerId);
                  return (
                    <tr key={request.id}>
                      <td>
                        <p className="font-mono text-[10.5px] font-semibold text-ink">{request.id}</p>
                        <p className="mt-0.5 text-[9.5px] text-ink-muted">{formatDate(request.createdAt)}</p>
                      </td>
                      <td>
                        <p className="font-medium text-ink">{request.fullName}</p>
                        <p className="max-w-[180px] truncate text-[9.5px] text-ink-muted">{request.location}</p>
                      </td>
                      <td className="max-w-[180px]">
                        <p className="truncate text-[10.5px] text-ink-600">
                          {ASSISTANCE_CATEGORIES.filter((category) => request.categories.includes(category.value))
                            .map((category) => category.short)
                            .join(", ")}
                        </p>
                        <p className="text-[9.5px] text-ink-muted">{request.peopleCount} {request.peopleCount === 1 ? "person" : "people"}</p>
                      </td>
                      <td><UrgencyBadge urgency={request.urgency} /></td>
                      <td><RequestStatusBadge status={request.status} /></td>
                      <td className="max-w-[140px]">
                        {volunteer ? (
                          <span className="block truncate text-[10.5px] font-medium text-ink">{volunteer.name}</span>
                        ) : (
                          <span className="text-[10px] italic text-ink-muted">Unassigned</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap text-[10px] text-ink-muted">{timeAgo(request.updatedAt)}</td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => openRequest(request)}
                          className="inline-flex items-center gap-1 rounded-md border border-sand bg-white px-3 py-1.5 text-[10.5px] font-semibold text-ink transition hover:border-ink/20 hover:bg-cream/50"
                        >
                          Manage <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sand bg-cream/40 px-4 py-2.5 text-[9.5px] text-ink-muted">
            <span>Contact information is visible only in this workspace.</span>
            <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3 w-3" aria-hidden="true" /> Organizer permission enforced by the store</span>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={closeModal}
        title={selected ? "Request " + selected.id : "Request"}
        description={selected ? "Submitted " + formatDateTime(selected.createdAt) + " · " + selected.location : undefined}
        size="xl"
        footer={
          selected ? (
            <div className="flex flex-col-reverse justify-between gap-2 sm:flex-row sm:items-center">
              <button type="button" onClick={copyId} className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-600 hover:text-ink">
                <Clipboard className="h-3.5 w-3.5" aria-hidden="true" /> Copy request ID
              </button>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={closeModal}>Close</Button>
                <ButtonLink to={"/track/" + selected.id} size="sm" variant="ghost">Public tracking view</ButtonLink>
              </div>
            </div>
          ) : null
        }
      >
        {selected ? (
          <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <RequestStatusBadge status={selected.status} />
                <UrgencyBadge urgency={selected.urgency} />
                {selected.assignedVolunteerId ? <Badge tone="info">Volunteer assigned</Badge> : null}
              </div>

              <div className="rounded-xl border border-sand bg-cream/40 p-4">
                <RequestProgress request={selected} />
              </div>

              <div className="rounded-xl border border-sand p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Resident</p>
                    <p className="mt-1 text-[13px] font-semibold text-ink">{selected.fullName}</p>
                  </div>
                  <Badge tone="neutral">{selected.peopleCount} {selected.peopleCount === 1 ? "person" : "people"}</Badge>
                </div>
                <div className="mt-2.5 space-y-1 text-[10.5px] text-ink-muted">
                  <p className="flex items-center gap-1.5"><Mail className="h-3 w-3" aria-hidden="true" /> <a href={"mailto:" + selected.email} className="hover:text-ember-600">{selected.email}</a></p>
                  <p className="flex items-center gap-1.5"><Phone className="h-3 w-3" aria-hidden="true" /> <a href={"tel:" + selected.phone} className="hover:text-ember-600">{selected.phone}</a></p>
                  <p className="flex items-center gap-1.5"><MapPin className="h-3 w-3" aria-hidden="true" /> {selected.location}</p>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-sand p-4">
                <RequestMetaItem
                  label="Requested"
                  value={ASSISTANCE_CATEGORIES.filter((category) => selected.categories.includes(category.value))
                    .map((category) => category.short)
                    .join(", ")}
                />
                <RequestMetaItem label="Urgency" value={URGENCY_META[selected.urgency].label} />
                <RequestMetaItem label="Campaign" value={db.campaigns.find((campaign) => campaign.id === selected.campaignId)?.title ?? "General relief"} />
                <RequestMetaItem label="Supporting info" value={selected.supportingInfo || "None provided"} />
              </dl>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Their description</p>
                <p className="mt-1 whitespace-pre-line rounded-xl border border-sand bg-white p-3.5 text-[11.5px] leading-6 text-ink-600">
                  {selected.description}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Timeline</p>
                <div className="mt-2 rounded-xl border border-sand bg-white p-4">
                  <RequestTimeline request={selected} />
                </div>
                <div className="mt-2"><LastUpdated iso={selected.updatedAt} /></div>
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Internal notes ({selected.internalNotes.length})</p>
                <div className="mt-2 space-y-2">
                  {selected.internalNotes.length === 0 ? (
                    <p className="rounded-xl border border-sand bg-cream/60 p-3 text-[10.5px] text-ink-muted">No internal notes yet.</p>
                  ) : (
                    selected.internalNotes.map((note) => (
                      <div key={note.at + note.by} className="rounded-xl border border-sand bg-cream/30 p-3">
                        <p className="text-[10.5px] leading-5 text-ink-600">{note.note}</p>
                        <p className="mt-1 text-[9px] text-ink-muted">{note.by} · {formatDateTime(note.at)}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="rounded-xl border border-sand bg-white p-4">
                <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ink">
                  <UserCheck className="h-3.5 w-3.5 text-ember-500" aria-hidden="true" /> Update status
                </p>
                <div className="mt-2 space-y-2.5">
                  <Select label="New status" value={statusDraft} onChange={(event) => setStatusDraft(event.target.value as RequestStatus)}>
                    {(Object.keys(REQUEST_STATUS_META) as RequestStatus[]).map((value) => (
                      <option key={value} value={value}>{REQUEST_STATUS_META[value].label}</option>
                    ))}
                  </Select>
                  <Textarea
                    label="Note for the requester's timeline"
                    optional
                    value={timelineNote}
                    onChange={(event) => { setTimelineNote(event.target.value); setActionError(""); }}
                    placeholder="What changed, and what should they expect next?"
                    className="min-h-[80px]"
                    maxLength={500}
                  />
                  {actionError ? <p role="alert" className="text-[10.5px] font-medium text-[#B42318]">{actionError}</p> : null}
                  <Button fullWidth size="sm" variant="accent" onClick={saveStatus} loading={savingStatus} leadingIcon={<Check className="h-3.5 w-3.5" />}>
                    Save status change
                  </Button>
                </div>
              </div>

              <div className="rounded-xl border border-sand bg-white p-4">
                <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ink">
                  <Users className="h-3.5 w-3.5 text-ember-500" aria-hidden="true" /> Assign a volunteer
                </p>
                <div className="mt-2 space-y-2.5">
                  <Select label="Volunteer contact" value={volunteerDraft} onChange={(event) => { setVolunteerDraft(event.target.value); setActionError(""); }}>
                    <option value="">Choose a volunteer</option>
                    {volunteers.map((volunteer) => (
                      <option key={volunteer.id} value={volunteer.id}>
                        {volunteer.name} · {volunteer.location}
                      </option>
                    ))}
                  </Select>
                  {selected.assignedVolunteerId ? (
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-cream/60 px-2.5 py-2">
                      <span className="text-[9.5px] text-ink-muted">Currently assigned</span>
                      <span className="text-[10px] font-semibold text-ink">
                        {db.volunteers.find((volunteer) => volunteer.id === selected.assignedVolunteerId)?.name}
                      </span>
                    </div>
                  ) : null}
                  <Button fullWidth size="sm" variant="outline" onClick={saveAssignment} leadingIcon={<UserCheck className="h-3.5 w-3.5" />}>
                    Save assignment
                  </Button>
                </div>
              </div>

              <div className="rounded-xl border border-sand bg-white p-4">
                <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ink">
                  <MessageSquare className="h-3.5 w-3.5 text-ember-500" aria-hidden="true" /> Add internal note
                </p>
                <p className="mt-1 text-[9.5px] leading-4 text-ink-muted">
                  Private to organizers. Never included in public tracking or the ledger.
                </p>
                <Textarea
                  label="Organizer note"
                  optional
                  value={internalDraft}
                  onChange={(event) => setInternalDraft(event.target.value)}
                  placeholder="Verification calls, delivery constraints, follow-up actions…"
                  className="mt-2 min-h-[80px]"
                  maxLength={500}
                />
                <Button fullWidth size="sm" variant="primary" className="mt-2" onClick={saveNote} disabled={!internalDraft.trim()}>
                  Save private note
                </Button>
              </div>

              <div className="rounded-xl border border-sand bg-cream/60 p-3.5">
                <p className="flex items-start gap-1.5 text-[9.5px] leading-4 text-ink-muted">
                  <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                  Status and assignment changes append to the request timeline. Internal notes do not.
                  All actions are written to the organizer audit log.
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
