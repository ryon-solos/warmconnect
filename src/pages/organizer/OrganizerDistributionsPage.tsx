import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  ClipboardCheck,
  Download,
  Eye,
  EyeOff,
  MapPin,
  Package,
  PackageCheck,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import type { Distribution } from "../../types";
import { campaignName } from "../../lib/selectors";
import { downloadFile, formatDate, toCsv } from "../../lib/utils";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  DemoBadge,
  EmptyState,
  FormSection,
  Input,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Textarea,
} from "../../components/ui";

interface DistributionForm {
  requestId: string;
  campaignId: string;
  location: string;
  date: string;
  volunteerId: string;
  proofRef: string;
  notes: string;
  published: boolean;
}

interface ItemDraft {
  name: string;
  quantity: string;
}

const blankForm = (): DistributionForm => ({
  requestId: "",
  campaignId: "general",
  location: "",
  date: new Date().toISOString().slice(0, 10),
  volunteerId: "",
  proofRef: "",
  notes: "",
  published: true,
});

export function OrganizerDistributionsPage() {
  const { db, addDistribution, setDistributionPublished, setDistributionStatus } = useStore();
  const { success, error } = useToast();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [statusFilter, setStatusFilter] = useState<"all" | Distribution["status"]>("all");
  const [publishFilter, setPublishFilter] = useState<"all" | "published" | "internal">("all");
  const [recordOpen, setRecordOpen] = useState(false);
  const [form, setForm] = useState<DistributionForm>(blankForm);
  const [items, setItems] = useState<ItemDraft[]>([{ name: "", quantity: "1" }]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const nextQuery = searchParams.get("q");
    if (nextQuery !== null) setQuery(nextQuery);
  }, [searchParams]);

  const distributions = useMemo(
    () =>
      db.distributions
        .filter((record) => {
          const request = db.requests.find((item) => item.id === record.requestId);
          const volunteer = db.volunteers.find((item) => item.id === record.volunteerId);
          const haystack = [
            record.reference,
            record.location,
            record.proofRef,
            request?.fullName ?? "",
            volunteer?.name ?? "",
            ...record.items.map((item) => item.name),
          ]
            .join(" ")
            .toLowerCase();
          return (
            haystack.includes(query.trim().toLowerCase()) &&
            (statusFilter === "all" || record.status === statusFilter) &&
            (publishFilter === "all" ||
              (publishFilter === "published" ? record.published : !record.published))
          );
        })
        .sort((a, b) => b.date.localeCompare(a.date)),
    [db.distributions, db.requests, db.volunteers, query, statusFilter, publishFilter],
  );

  const totalItems = db.distributions.reduce(
    (sum, record) => sum + record.items.reduce((inner, item) => inner + item.quantity, 0),
    0,
  );
  const linkedRequests = new Set(db.distributions.map((record) => record.requestId).filter(Boolean)).size;

  function openRecord() {
    setForm(blankForm());
    setItems([{ name: "", quantity: "1" }]);
    setErrors({});
    setRecordOpen(true);
  }

  function setField<K extends keyof DistributionForm>(key: K, value: DistributionForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  }

  function chooseRequest(requestId: string) {
    const request = db.requests.find((item) => item.id === requestId);
    setForm((current) => ({
      ...current,
      requestId,
      location: request ? request.location : current.location,
      campaignId: request?.campaignId ?? current.campaignId,
    }));
    setErrors((current) => ({ ...current, requestId: "" }));
  }

  function updateItem(index: number, key: keyof ItemDraft, value: string) {
    setItems((current) => current.map((item, position) => (position === index ? { ...item, [key]: value } : item)));
    setErrors((current) => ({ ...current, items: "" }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!form.location.trim()) next.location = "Add the distribution location.";
    if (!form.date) next.date = "Choose a delivery date.";
    if (form.published && !form.proofRef.trim()) next.proofRef = "A proof reference is required before publishing.";
    const cleanedItems = items
      .map((item) => ({ name: item.name.trim(), quantity: Number(item.quantity) }))
      .filter((item) => item.name && Number.isFinite(item.quantity) && item.quantity > 0);
    if (cleanedItems.length === 0) next.items = "Add at least one item and a quantity greater than zero.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    window.setTimeout(() => {
      const result = addDistribution({
        requestId: form.requestId || undefined,
        campaignId: form.campaignId === "general" ? undefined : form.campaignId,
        items: cleanedItems,
        location: form.location,
        date: form.date,
        volunteerId: form.volunteerId || undefined,
        proofRef: form.proofRef.trim(),
        notes: form.notes || undefined,
        published: form.published,
        status: "recorded",
      });
      setSaving(false);
      if (!result.ok) {
        error("Couldn't record distribution", result.error);
        return;
      }
      success(
        form.published ? "Distribution recorded & published" : "Distribution recorded internally",
        cleanedItems.reduce((sum, item) => sum + item.quantity, 0) + " items logged for " + form.location + ".",
      );
      setRecordOpen(false);
    }, 350);
  }

  function verify(record: Distribution) {
    const result = setDistributionStatus(record.id, "verified");
    if (result.ok) success("Delivery verified", record.reference + " is now marked verified.");
    else error("Couldn't verify delivery", result.error);
  }

  function togglePublish(record: Distribution) {
    const result = setDistributionPublished(record.id, !record.published);
    if (result.ok) {
      success(
        record.published ? "Distribution unpublished" : "Distribution published",
        record.published ? "The record is now internal only." : "The delivery is now visible in the public ledger.",
      );
    } else {
      error("Couldn't update publication", result.error);
    }
  }

  function exportDistributions() {
    const rows: (string | number)[][] = [
      ["Reference", "Date", "Items", "Quantity", "Location", "Request", "Campaign", "Volunteer", "Proof", "Status", "Published", "Notes"],
      ...distributions.map((record) => [
        record.reference,
        record.date,
        record.items.map((item) => item.name).join("; "),
        record.items.reduce((sum, item) => sum + item.quantity, 0),
        record.location,
        record.requestId ?? "",
        campaignName(db, record.campaignId ?? "general"),
        db.volunteers.find((volunteer) => volunteer.id === record.volunteerId)?.name ?? "",
        record.proofRef,
        record.status,
        record.published ? "published" : "internal",
        record.notes ?? "",
      ]),
    ];
    downloadFile("warmconnect-distributions.csv", toCsv(rows));
    success("Distribution records exported", "A CSV of the current filter has been downloaded.");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Delivery records"
        title="Distribution log"
        description="Link delivered items to requests, campaigns and volunteers. Publish proof-backed records to the public ledger."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportDistributions} leadingIcon={<Download className="h-4 w-4" />}>Export</Button>
            <Button variant="accent" onClick={openRecord} leadingIcon={<Plus className="h-4 w-4" />}>Record distribution</Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Organizer delivery workspace" />
        <p className="flex items-center gap-1 text-[9.5px] text-ink-muted">
          <ShieldCheck className="h-3 w-3" aria-hidden="true" /> Proof required before publishing or verifying
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Distribution records" value={db.distributions.length} detail={db.distributions.filter((record) => record.published).length + " published"} icon={PackageCheck} accent="ember" />
        <StatCard label="Items distributed" value={totalItems.toLocaleString("en-US")} detail="Across all demo deliveries" icon={Package} accent="sand" />
        <StatCard label="Verified deliveries" value={db.distributions.filter((record) => record.status === "verified").length} detail={db.distributions.filter((record) => record.status === "recorded").length + " awaiting verification"} icon={ClipboardCheck} accent="pine" />
        <StatCard label="Requests reached" value={linkedRequests} detail="Requests linked to a delivery" icon={Users} accent="ice" />
      </div>

      <Card className="p-4 sm:p-5">
        <div className="grid gap-3 lg:grid-cols-[1fr_190px_190px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search reference, location, item or person"
              aria-label="Search distributions"
              className="h-11 w-full rounded-xl border border-sand bg-white pl-9 pr-3 text-sm text-ink outline-none transition placeholder:text-ink-muted/70 focus:border-pine-600 focus:ring-2 focus:ring-pine-700/10"
            />
          </div>
          <Select label="Verification" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "all" | Distribution["status"])}>
            <option value="all">All records</option>
            <option value="recorded">Recorded</option>
            <option value="verified">Verified</option>
          </Select>
          <Select label="Publication" value={publishFilter} onChange={(event) => setPublishFilter(event.target.value as typeof publishFilter)}>
            <option value="all">All records</option>
            <option value="published">Published</option>
            <option value="internal">Internal only</option>
          </Select>
        </div>
        <p className="mt-2 text-[10px] text-ink-muted">Showing {distributions.length} of {db.distributions.length} deliveries</p>
      </Card>

      {distributions.length === 0 ? (
        <EmptyState
          icon={PackageCheck}
          title="No distributions match"
          description="Adjust the filters, or record a completed delivery."
          action={<Button onClick={openRecord}>Record distribution</Button>}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-sand bg-white">
          <div className="overflow-x-auto">
            <table className="table-shell min-w-[980px]">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Delivery</th>
                  <th>Items</th>
                  <th>Linked to</th>
                  <th>Proof</th>
                  <th>Status</th>
                  <th>Public</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {distributions.map((record) => {
                  const request = db.requests.find((item) => item.id === record.requestId);
                  const volunteer = db.volunteers.find((item) => item.id === record.volunteerId);
                  const quantity = record.items.reduce((sum, item) => sum + item.quantity, 0);
                  return (
                    <tr key={record.id}>
                      <td className="whitespace-nowrap text-[10.5px] text-ink-muted">{formatDate(record.date)}</td>
                      <td>
                        <p className="font-mono text-[10px] font-semibold text-ink">{record.reference}</p>
                        <p className="mt-0.5 flex max-w-[200px] items-center gap-1 truncate text-[9.5px] text-ink-muted">
                          <MapPin className="h-2.5 w-2.5 shrink-0" aria-hidden="true" /> {record.location}
                        </p>
                      </td>
                      <td className="max-w-[190px]">
                        <p className="truncate text-[10.5px] font-medium text-ink">{record.items.map((item) => item.name + " ×" + item.quantity).join(", ")}</p>
                        <p className="text-[9.5px] text-ink-muted">{quantity} items total</p>
                      </td>
                      <td className="max-w-[160px]">
                        <p className="truncate text-[10px] text-ink-600">{request ? request.id + " · " + request.fullName : campaignName(db, record.campaignId ?? "general")}</p>
                        <p className="truncate text-[9.5px] text-ink-muted">{volunteer ? "With " + volunteer.name : "No volunteer linked"}</p>
                      </td>
                      <td className="max-w-[120px] truncate font-mono text-[9.5px] text-ink-muted">{record.proofRef || "—"}</td>
                      <td>
                        {record.status === "verified" ? <Badge tone="success" dot>Verified</Badge> : <Badge tone="amber" dot>Recorded</Badge>}
                      </td>
                      <td>{record.published ? <Badge tone="info">Public</Badge> : <Badge>Internal</Badge>}</td>
                      <td>
                        <div className="flex justify-end gap-1">
                          {record.status === "recorded" ? (
                            <button
                              type="button"
                              onClick={() => verify(record)}
                              disabled={!record.proofRef}
                              title={!record.proofRef ? "Add proof before verifying" : "Verify this delivery"}
                              className="rounded-md border border-pine-200 bg-pine-50 px-2.5 py-1.5 text-[9.5px] font-semibold text-pine-700 transition hover:bg-pine-100 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              Verify
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => togglePublish(record)}
                            disabled={!record.published && !record.proofRef}
                            title={!record.published && !record.proofRef ? "Add proof before publishing" : undefined}
                            className="inline-flex items-center gap-1 rounded-md border border-sand bg-white px-2.5 py-1.5 text-[9.5px] font-semibold text-ink transition hover:border-ink/20 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {record.published ? <EyeOff className="h-3 w-3" aria-hidden="true" /> : <Eye className="h-3 w-3" aria-hidden="true" />}
                            {record.published ? "Unpublish" : "Publish"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sand bg-cream/40 px-4 py-2.5 text-[9.5px] text-ink-muted">
            <span>{distributions.filter((record) => !record.published).length} internal records excluded from the public ledger</span>
            <span>Proof is a reference only — no files are uploaded in this demo.</span>
          </div>
        </div>
      )}

      <Modal
        open={recordOpen}
        onClose={() => setRecordOpen(false)}
        title="Record a distribution"
        description="Log what was handed over, where, and against which request. Proof-backed records can be published."
        size="lg"
        footer={
          <div className="flex flex-col-reverse justify-between gap-2 sm:flex-row sm:items-center">
            <p className="flex items-center gap-1 text-[9.5px] text-ink-muted">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Saved as recorded, not verified
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setRecordOpen(false)}>Cancel</Button>
              <Button size="sm" variant="accent" type="submit" form="distribution-form" loading={saving}>Save distribution</Button>
            </div>
          </div>
        }
      >
        <form id="distribution-form" onSubmit={submit} noValidate className="space-y-5">
          <FormSection title="Where it went" description="Link a request to keep the delivery traceable to the household.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="Linked request" optional value={form.requestId} onChange={(event) => chooseRequest(event.target.value)}>
                <option value="">No request linked</option>
                {db.requests
                  .filter((request) => request.status !== "declined")
                  .map((request) => (
                    <option key={request.id} value={request.id}>{request.id} · {request.fullName} · {request.location}</option>
                  ))}
              </Select>
              <Select label="Campaign" value={form.campaignId} onChange={(event) => setField("campaignId", event.target.value)}>
                <option value="general">General relief fund</option>
                {db.campaigns.map((campaign) => (
                  <option key={campaign.id} value={campaign.id}>{campaign.title}</option>
                ))}
              </Select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Distribution location" required value={form.location} onChange={(event) => setField("location", event.target.value)} error={errors.location} placeholder="e.g. Northside Community Center" />
              <Input label="Delivery date" type="date" required value={form.date} onChange={(event) => setField("date", event.target.value)} error={errors.date} />
            </div>
            <Select label="Volunteer who delivered" optional value={form.volunteerId} onChange={(event) => setField("volunteerId", event.target.value)}>
              <option value="">No volunteer linked</option>
              {db.volunteers.map((volunteer) => (
                <option key={volunteer.id} value={volunteer.id}>{volunteer.name} · {volunteer.location}</option>
              ))}
            </Select>
          </FormSection>

          <FormSection title="What was delivered" description="Add each item separately so the public items-distributed total stays accurate.">
            <div className="space-y-2.5">
              {items.map((item, index) => (
                <div key={index} className="flex items-end gap-2">
                  <div className="flex-1">
                    <Input
                      label={"Item " + (index + 1)}
                      value={item.name}
                      onChange={(event) => updateItem(index, "name", event.target.value)}
                      placeholder="e.g. Thermal blanket"
                    />
                  </div>
                  <div className="w-24">
                    <Input
                      label="Qty"
                      type="number"
                      min="1"
                      step="1"
                      value={item.quantity}
                      onChange={(event) => updateItem(index, "quantity", event.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setItems((current) => (current.length === 1 ? current : current.filter((_, position) => position !== index)))}
                    disabled={items.length === 1}
                    aria-label={"Remove item " + (index + 1)}
                    className="mb-0.5 flex h-11 w-9 items-center justify-center rounded-lg border border-sand text-ink-muted transition hover:border-red-200 hover:text-red-600 disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
              {errors.items ? <p role="alert" className="text-[10.5px] font-medium text-[#B42318]">{errors.items}</p> : null}
              <Button type="button" variant="outline" size="sm" onClick={() => setItems((current) => [...current, { name: "", quantity: "1" }])} leadingIcon={<Plus className="h-3.5 w-3.5" />}>
                Add another item
              </Button>
            </div>
          </FormSection>

          <FormSection title="Proof & publication" description="Use a handover sheet, delivery note or photo reference. No files are uploaded in this demo.">
            <Input
              label="Proof-of-delivery reference"
              required={form.published}
              value={form.proofRef}
              onChange={(event) => setField("proofRef", event.target.value)}
              error={errors.proofRef}
              placeholder="e.g. POD-0021 / handover photo set"
              hint="Required to publish or verify."
            />
            <Textarea label="Delivery notes" optional value={form.notes} onChange={(event) => setField("notes", event.target.value)} placeholder="Access notes, items substituted, follow-up needed…" maxLength={400} />
            <Checkbox
              label="Publish this delivery to the public transparency ledger"
              description="Published deliveries are included in the items-distributed total."
              checked={form.published}
              onChange={(event) => setField("published", event.target.checked)}
            />
          </FormSection>

          <div className="rounded-xl border border-ice-100 bg-ice-50/40 p-3">
            <p className="flex items-start gap-1.5 text-[10px] leading-4 text-ink-muted">
              <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
              Saving does not mark a delivery verified. Verification is a separate organizer action above.
            </p>
          </div>
        </form>
      </Modal>
    </div>
  );
}
