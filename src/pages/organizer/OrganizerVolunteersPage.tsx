import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CalendarClock,
  Check,
  Download,
  HeartHandshake,
  Mail,
  MapPin,
  Phone,
  Save,
  Search,
  ShieldCheck,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { VOLUNTEER_ACTIVITIES, VOLUNTEER_STATUS_META } from "../../lib/constants";
import type { Volunteer, VolunteerActivity, VolunteerStatus } from "../../types";
import { downloadFile, formatDate, toCsv } from "../../lib/utils";
import {
  Badge,
  Button,
  Card,
  DemoBadge,
  EmptyState,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Textarea,
} from "../../components/ui";
import { VolunteerStatusBadge } from "../../components/domain/StatusBadges";

export function OrganizerVolunteersPage() {
  const { db, updateVolunteer, setVolunteerStatus } = useStore();
  const { success, error } = useToast();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [statusFilter, setStatusFilter] = useState<"all" | VolunteerStatus>("all");
  const [activityFilter, setActivityFilter] = useState<"all" | VolunteerActivity>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  useEffect(() => {
    const nextQuery = searchParams.get("q");
    if (nextQuery !== null) setQuery(nextQuery);
  }, [searchParams]);

  const volunteers = useMemo(
    () =>
      db.volunteers
        .filter((volunteer) => {
          const haystack = [volunteer.name, volunteer.email, volunteer.location, volunteer.skills]
            .join(" ")
            .toLowerCase();
          return (
            haystack.includes(query.trim().toLowerCase()) &&
            (statusFilter === "all" || volunteer.status === statusFilter) &&
            (activityFilter === "all" || volunteer.activity === activityFilter)
          );
        })
        .sort((a, b) => {
          const rank = { pending: 0, approved: 1, active: 2, inactive: 3 } as const;
          return rank[a.status] - rank[b.status] || b.createdAt.localeCompare(a.createdAt);
        }),
    [db.volunteers, query, statusFilter, activityFilter],
  );
  const selected = selectedId ? db.volunteers.find((volunteer) => volunteer.id === selectedId) ?? null : null;

  function openVolunteer(volunteer: Volunteer) {
    setSelectedId(volunteer.id);
    setNotes(volunteer.notes ?? "");
  }

  function changeStatus(volunteer: Volunteer, status: VolunteerStatus) {
    const result = setVolunteerStatus(volunteer.id, status);
    if (result.ok) {
      success("Volunteer status updated", volunteer.name + " is now " + VOLUNTEER_STATUS_META[status].label.toLowerCase() + ".");
    } else {
      error("Couldn't update volunteer", result.error);
    }
  }

  function saveNotes() {
    if (!selected) return;
    setSavingNotes(true);
    window.setTimeout(() => {
      const result = updateVolunteer(selected.id, { notes });
      setSavingNotes(false);
      if (result.ok) success("Internal notes saved", "These notes are visible only to organizers.");
      else error("Couldn't save notes", result.error);
    }, 300);
  }

  function exportVolunteers() {
    const rows: (string | number)[][] = [
      ["Name", "Email", "Phone", "Location", "Availability", "Activity", "Status", "Skills", "Applied", "Internal notes"],
      ...volunteers.map((volunteer) => [
        volunteer.name,
        volunteer.email,
        volunteer.phone,
        volunteer.location,
        volunteer.availability,
        volunteer.activity,
        volunteer.status,
        volunteer.skills,
        volunteer.createdAt,
        volunteer.notes ?? "",
      ]),
    ];
    downloadFile("warmconnect-volunteers.csv", toCsv(rows));
    success("Volunteers exported", "A CSV of the current filter has been downloaded.");
  }

  const activityLabel = (value: VolunteerActivity) =>
    VOLUNTEER_ACTIVITIES.find((activity) => activity.value === value)?.label ?? value;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People"
        title="Volunteer coordination"
        description="Review applications, confirm availability and keep private coordination notes. Approving a volunteer does not schedule a shift in this demo."
        action={<Button variant="outline" onClick={exportVolunteers} leadingIcon={<Download className="h-4 w-4" />}>Export list</Button>}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Demo volunteer records" />
        <p className="flex items-center gap-1 text-[9.5px] text-ink-muted">
          <ShieldCheck className="h-3 w-3" aria-hidden="true" /> Contact details are organizer-only
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pending review" value={db.volunteers.filter((volunteer) => volunteer.status === "pending").length} detail="Awaiting organizer decision" icon={Users} accent="ember" />
        <StatCard label="Approved" value={db.volunteers.filter((volunteer) => volunteer.status === "approved").length} detail="Ready to be matched" icon={UserCheck} accent="ice" />
        <StatCard label="Active" value={db.volunteers.filter((volunteer) => volunteer.status === "active").length} detail="Currently supporting relief" icon={HeartHandshake} accent="pine" />
        <StatCard label="Inactive" value={db.volunteers.filter((volunteer) => volunteer.status === "inactive").length} detail="Paused or stepped back" icon={UserX} accent="sand" />
      </div>

      <Card className="p-4 sm:p-5">
        <div className="grid gap-3 lg:grid-cols-[1fr_180px_220px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, city or skill"
              aria-label="Search volunteers"
              className="h-11 w-full rounded-xl border border-sand bg-white pl-9 pr-3 text-sm text-ink outline-none transition placeholder:text-ink-muted/70 focus:border-pine-600 focus:ring-2 focus:ring-pine-700/10"
            />
          </div>
          <Select label="Status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "all" | VolunteerStatus)}>
            <option value="all">All statuses</option>
            {(Object.keys(VOLUNTEER_STATUS_META) as VolunteerStatus[]).map((status) => (
              <option key={status} value={status}>{VOLUNTEER_STATUS_META[status].label}</option>
            ))}
          </Select>
          <Select label="Activity" value={activityFilter} onChange={(event) => setActivityFilter(event.target.value as "all" | VolunteerActivity)}>
            <option value="all">All activities</option>
            {VOLUNTEER_ACTIVITIES.map((activity) => (
              <option key={activity.value} value={activity.value}>{activity.label}</option>
            ))}
          </Select>
        </div>
        <p className="mt-2 text-[10px] text-ink-muted">Showing {volunteers.length} of {db.volunteers.length} volunteer records</p>
      </Card>

      {volunteers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No volunteers match"
          description="Clear the filters, or share the public volunteer page to invite more help."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-sand bg-white">
          <div className="overflow-x-auto">
            <table className="table-shell min-w-[940px]">
              <thead>
                <tr>
                  <th>Volunteer</th>
                  <th>Contact</th>
                  <th>Interest</th>
                  <th>Availability</th>
                  <th>Applied</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {volunteers.map((volunteer) => (
                  <tr key={volunteer.id}>
                    <td>
                      <p className="font-medium text-ink">{volunteer.name}</p>
                      <p className="max-w-[180px] truncate text-[9.5px] text-ink-muted">{volunteer.location}</p>
                    </td>
                    <td>
                      <p className="max-w-[190px] truncate text-[10px] text-ink-600">{volunteer.email}</p>
                      <p className="text-[9.5px] text-ink-muted">{volunteer.phone}</p>
                    </td>
                    <td className="max-w-[150px] text-[10.5px] text-ink-600">{activityLabel(volunteer.activity)}</td>
                    <td className="text-[10.5px] text-ink-600">{volunteer.availability}</td>
                    <td className="whitespace-nowrap text-[10px] text-ink-muted">{formatDate(volunteer.createdAt)}</td>
                    <td><VolunteerStatusBadge status={volunteer.status} /></td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => openVolunteer(volunteer)}
                        className="rounded-md border border-sand bg-white px-3 py-1.5 text-[10.5px] font-semibold text-ink transition hover:border-ink/20 hover:bg-cream/50"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sand bg-cream/40 px-4 py-2.5 text-[9.5px] text-ink-muted">
            <span>{volunteers.filter((volunteer) => volunteer.status === "pending").length} awaiting review</span>
            <span>No background checks are performed in this demo.</span>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected?.name ?? "Volunteer"}
        description={selected ? "Applied " + formatDate(selected.createdAt) + " · " + selected.location : undefined}
        size="md"
        footer={
          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={() => setSelectedId(null)}>Close</Button>
          </div>
        }
      >
        {selected ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <VolunteerStatusBadge status={selected.status} />
              <Badge tone="info">{activityLabel(selected.activity)}</Badge>
              <Badge>{selected.availability}</Badge>
            </div>

            <div className="grid gap-3 rounded-xl border border-sand bg-cream/50 p-4 text-[11px] sm:grid-cols-2">
              <p className="flex items-center gap-1.5 text-ink-600"><Mail className="h-3.5 w-3.5 text-ember-500" aria-hidden="true" /> {selected.email}</p>
              <p className="flex items-center gap-1.5 text-ink-600"><Phone className="h-3.5 w-3.5 text-ember-500" aria-hidden="true" /> {selected.phone}</p>
              <p className="flex items-center gap-1.5 text-ink-600"><MapPin className="h-3.5 w-3.5 text-ember-500" aria-hidden="true" /> {selected.location}</p>
              <p className="flex items-center gap-1.5 text-ink-600"><CalendarClock className="h-3.5 w-3.5 text-ember-500" aria-hidden="true" /> {selected.availability}</p>
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Skills and context</p>
              <p className="mt-1 whitespace-pre-line rounded-xl border border-sand p-3 text-[11.5px] leading-5 text-ink-600">
                {selected.skills || "No additional skills listed."}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Set status</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(Object.keys(VOLUNTEER_STATUS_META) as VolunteerStatus[]).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => changeStatus(selected, status)}
                    disabled={selected.status === status}
                    className={
                      selected.status === status
                        ? "cursor-default rounded-xl border border-pine-700 bg-pine-700 px-3 py-2 text-[10.5px] font-semibold text-white"
                        : "rounded-xl border border-sand bg-white px-3 py-2 text-[10.5px] font-semibold text-ink transition hover:border-ink/20"
                    }
                  >
                    {status === "approved" ? <><Check className="mr-1 inline h-3 w-3" aria-hidden="true" />Approved</> : VOLUNTEER_STATUS_META[status].label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[9px] leading-4 text-ink-muted">
                Approving does not assign a request. Assign volunteers from the assistance queue.
              </p>
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Internal notes</p>
              <Textarea
                label="Organizer notes"
                optional
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Availability checks, references, follow-up actions…"
                className="mt-1.5 min-h-[90px]"
                maxLength={500}
              />
              <Button size="sm" variant="primary" fullWidth className="mt-2" onClick={saveNotes} loading={savingNotes} leadingIcon={<Save className="h-3.5 w-3.5" />}>
                Save private notes
              </Button>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-ice-100 bg-ice-50/40 p-3">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ice-600" aria-hidden="true" />
              <p className="text-[9.5px] leading-4 text-ink-muted">
                Only approved or active volunteers can be assigned to an assistance request. In a live
                program, references and safeguarding checks would be completed first.
              </p>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
