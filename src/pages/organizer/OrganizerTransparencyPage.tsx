import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Eye,
  FileCheck2,
  FileText,
  Globe2,
  History,
  Lock,
  PackageCheck,
  ReceiptText,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { VERIFICATION_META } from "../../lib/constants";
import { computeTotals } from "../../lib/selectors";
import { downloadFile, formatCurrency, formatDate, formatDateTime, toCsv } from "../../lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  DemoBadge,
  EmptyState,
  PageHeader,
  StatCard,
} from "../../components/ui";

type PublishTab = "expenditure" | "distributions";

export function OrganizerTransparencyPage() {
  const {
    db,
    setExpenditurePublished,
    setDistributionPublished,
  } = useStore();
  const { success, error } = useToast();
  const [tab, setTab] = useState<PublishTab>("expenditure");
  const totals = computeTotals(db);
  const verification = VERIFICATION_META[db.organization.status];

  const unpublishedExpenses = db.expenditures
    .filter((record) => !record.published)
    .sort((a, b) => b.date.localeCompare(a.date));
  const unpublishedDistributions = db.distributions
    .filter((record) => !record.published)
    .sort((a, b) => b.date.localeCompare(a.date));
  const publishedExpenses = db.expenditures.filter((record) => record.published);
  const publishedDistributions = db.distributions.filter((record) => record.published);
  const readyExpenses = publishedExpenses.filter((record) => record.receiptRef).length;
  const readyDistributions = publishedDistributions.filter((record) => record.proofRef).length;
  const publicEvents = [...db.activity].filter((event) => event.published).sort((a, b) => b.at.localeCompare(a.at));
  const allEvents = [...db.activity].sort((a, b) => b.at.localeCompare(a.at));

  function publishExpense(id: string, published: boolean) {
    const result = setExpenditurePublished(id, published);
    if (result.ok) success(published ? "Expenditure published" : "Expenditure unpublished", "Public spending totals were recalculated from source records.");
    else error("Couldn't update publication", result.error);
  }

  function publishDistribution(id: string, published: boolean) {
    const result = setDistributionPublished(id, published);
    if (result.ok) success(published ? "Distribution published" : "Distribution unpublished", "The public delivery ledger was updated.");
    else error("Couldn't update publication", result.error);
  }

  function exportAudit() {
    const rows: (string | number)[][] = [
      ["Timestamp", "Actor", "Action", "Detail", "Entity", "Public"],
      ...allEvents.map((event) => [event.at, event.actor, event.action, event.detail, event.entity, event.published ? "public" : "internal"]),
    ];
    downloadFile("warmconnect-audit-trail.csv", toCsv(rows));
    success("Audit trail exported", "All organizer activity, including internal entries, was downloaded.");
  }

  function exportPublishedLedger() {
    const expenseRows = publishedExpenses.map((record) => [
      "expenditure",
      record.date,
      record.reference,
      record.description,
      record.vendor,
      record.amount,
      record.receiptRef ?? "",
    ]);
    const distributionRows = publishedDistributions.map((record) => [
      "distribution",
      record.date,
      record.reference,
      record.items.map((item) => item.name + " x" + item.quantity).join("; "),
      record.location,
      record.items.reduce((sum, item) => sum + item.quantity, 0),
      record.proofRef,
    ]);
    const rows = [
      ["type", "date", "reference", "description", "counterparty_or_location", "amount_or_quantity", "proof"],
      ...expenseRows,
      ...distributionRows,
    ];
    downloadFile("warmconnect-public-ledger.csv", toCsv(rows));
    success("Public ledger exported", "Only published records are included in this report.");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Trust & transparency"
        title="Publishing centre"
        description="Decide what becomes public. Every published record should trace back to a receipt, a delivery proof and a real recorded action."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportAudit} leadingIcon={<Download className="h-4 w-4" />}>Audit CSV</Button>
            <ButtonLink to="/transparency" variant="primary" leadingIcon={<Globe2 className="h-4 w-4" />}>Public page</ButtonLink>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Demo governance workspace" />
        <p className="flex items-center gap-1 text-[9.5px] text-ink-muted">
          <Lock className="h-3 w-3" aria-hidden="true" /> Publication state is enforced by record flags
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Published spend" value={formatCurrency(totals.expenditure)} detail={publishedExpenses.length + " receipt-backed records"} icon={ReceiptText} accent="sand" />
        <StatCard label="Published items" value={totals.itemsDistributed.toLocaleString("en-US")} detail={publishedDistributions.length + " delivery records"} icon={PackageCheck} accent="pine" />
        <StatCard label="Awaiting publication" value={unpublishedExpenses.length + unpublishedDistributions.length} detail={unpublishedExpenses.length + " expenditure · " + unpublishedDistributions.length + " deliveries"} icon={ShieldAlert} accent="ember" />
        <StatCard label="Public audit entries" value={publicEvents.length} detail={allEvents.length + " recorded in total"} icon={History} accent="ice" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Organization verification</p>
              <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">{db.organization.name}</h2>
            </div>
            <Badge tone={verification.tone}>{verification.label}</Badge>
          </div>
          <p className="mt-3 text-[11px] leading-5 text-ink-muted">{verification.description}</p>
          <div className="mt-4 grid gap-3 rounded-2xl border border-sand bg-cream/30 p-4 text-[10.5px] sm:grid-cols-2">
            <div>
              <p className="text-[9px] uppercase tracking-wide text-ink-muted">Location</p>
              <p className="mt-0.5 font-medium text-ink">{db.organization.location}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-wide text-ink-muted">Public contact</p>
              <p className="mt-0.5 truncate font-medium text-ink">{db.organization.contactEmail}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-wide text-ink-muted">Registration</p>
              <p className="mt-0.5 font-medium text-ink">{db.organization.registrationId ?? "Not registered — demonstration organization"}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-wide text-ink-muted">Review note</p>
              <p className="mt-0.5 font-medium text-ink">{db.organization.auditNote}</p>
            </div>
          </div>
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-ice-100 bg-ice-50/40 p-3">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ice-600" aria-hidden="true" />
            <p className="text-[9.5px] leading-4 text-ink-muted">
              Verification status is demonstration metadata, not a real accreditation. The public page shows
              the same status so supporters can see exactly what is and is not verified.
            </p>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Publication checklist</p>
              <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">Before you go public</h2>
            </div>
            <FileCheck2 className="h-5 w-5 text-ember-500" aria-hidden="true" />
          </div>
          <div className="mt-4 space-y-2.5">
            {[
              {
                ok: readyExpenses === publishedExpenses.length,
                title: "Every published expense has a receipt reference",
                detail: readyExpenses + " of " + publishedExpenses.length + " published records have receipts.",
              },
              {
                ok: readyDistributions === publishedDistributions.length,
                title: "Every published delivery has proof",
                detail: readyDistributions + " of " + publishedDistributions.length + " published records have proof.",
              },
              {
                ok: true,
                title: "Donor names are masked publicly",
                detail: "The public ledger shows initials and gift type, not full contact details.",
              },
              {
                ok: true,
                title: "Request contact data stays private",
                detail: "Public tracking strips email, phone, address and internal notes.",
              },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-2.5 rounded-xl border border-sand p-3">
                <span className={item.ok ? "mt-0.5 text-pine-600" : "mt-0.5 text-amber-600"}>
                  {item.ok ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <ShieldAlert className="h-4 w-4" aria-hidden="true" />}
                </span>
                <div>
                  <p className="text-[10.5px] font-semibold text-ink">{item.title}</p>
                  <p className="mt-0.5 text-[9.5px] leading-4 text-ink-muted">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-end">
            <ButtonLink to="/transparency#methodology" variant="ghost" size="sm" trailingIcon={<ArrowRight className="h-3.5 w-3.5" />}>
              Read methodology
            </ButtonLink>
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand px-5 py-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Records awaiting review</p>
            <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">Publication queue</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("expenditure")}
              className={
                tab === "expenditure"
                  ? "rounded-full bg-ink px-3 py-1.5 text-[10.5px] font-semibold text-cream"
                  : "rounded-full border border-sand px-3 py-1.5 text-[10.5px] font-semibold text-ink"
              }
            >
              Expenditure <span className="ml-1 opacity-70">{unpublishedExpenses.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("distributions")}
              className={
                tab === "distributions"
                  ? "rounded-full bg-ink px-3 py-1.5 text-[10.5px] font-semibold text-cream"
                  : "rounded-full border border-sand px-3 py-1.5 text-[10.5px] font-semibold text-ink"
              }
            >
              Deliveries <span className="ml-1 opacity-70">{unpublishedDistributions.length}</span>
            </button>
          </div>
        </div>

        {tab === "expenditure" ? (
          unpublishedExpenses.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={CheckCircle2} compact title="All expenditure is published" description="New internal spending records will appear here for publication." />
            </div>
          ) : (
            <div className="divide-y divide-sand">
              {unpublishedExpenses.map((record) => (
                <div key={record.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] font-semibold text-ink">{record.reference}</span>
                      <Badge tone={record.receiptRef ? "success" : "amber"}>{record.receiptRef ? "Receipt on file" : "No receipt"}</Badge>
                      <Badge>Internal</Badge>
                    </div>
                    <p className="mt-1 text-[11.5px] font-medium text-ink">{record.description}</p>
                    <p className="text-[9.5px] text-ink-muted">
                      {formatDate(record.date)} · {record.vendor} · {formatCurrency(record.amount)} · receipt {record.receiptRef ?? "missing"}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => publishExpense(record.id, true)}
                      disabled={!record.receiptRef}
                      leadingIcon={<Eye className="h-3 w-3" />}
                    >
                      Publish
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : unpublishedDistributions.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={CheckCircle2} compact title="All deliveries are published" description="New delivery records will appear here for publication." />
          </div>
        ) : (
          <div className="divide-y divide-sand">
            {unpublishedDistributions.map((record) => (
              <div key={record.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] font-semibold text-ink">{record.reference}</span>
                    <Badge tone={record.proofRef ? "success" : "amber"}>{record.proofRef ? "Proof on file" : "No proof"}</Badge>
                    <Badge>Internal</Badge>
                  </div>
                  <p className="mt-1 truncate text-[11.5px] font-medium text-ink">
                    {record.items.map((item) => item.name + " ×" + item.quantity).join(", ")}
                  </p>
                  <p className="text-[9.5px] text-ink-muted">
                    {formatDate(record.date)} · {record.location} · proof {record.proofRef || "missing"}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => publishDistribution(record.id, true)}
                    disabled={!record.proofRef}
                    leadingIcon={<Eye className="h-3 w-3" />}
                  >
                    Publish
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="border-t border-sand bg-cream/40 px-5 py-2.5 text-[9.5px] text-ink-muted">
          Publishing requires proof. Internal records never appear on the public page.
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sand px-5 py-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Full trace</p>
            <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">Audit trail</h2>
            <p className="mt-1 text-[10px] text-ink-muted">Every organizer action is recorded. Public entries also appear on the transparency page.</p>
          </div>
          <Button variant="outline" size="sm" onClick={exportPublishedLedger} leadingIcon={<Download className="h-3.5 w-3.5" />}>
            Download public ledger
          </Button>
        </div>
        {allEvents.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={FileText} compact title="No activity yet" description="Actions will appear here as you work." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-shell min-w-[820px]">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Detail</th>
                  <th>Visibility</th>
                </tr>
              </thead>
              <tbody>
                {allEvents.slice(0, 24).map((event) => (
                  <tr key={event.id}>
                    <td className="whitespace-nowrap text-[10px] text-ink-muted">{formatDateTime(event.at)}</td>
                    <td className="whitespace-nowrap text-[10.5px] font-medium text-ink">{event.actor}</td>
                    <td className="whitespace-nowrap text-[10.5px] text-ink-600">{event.action}</td>
                    <td className="max-w-[380px] text-[10px] text-ink-muted">{event.detail}</td>
                    <td>{event.published ? <Badge tone="success">Public</Badge> : <Badge>Internal</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sand bg-cream/40 px-5 py-2.5 text-[9.5px] text-ink-muted">
          <span>Showing {Math.min(allEvents.length, 24)} of {allEvents.length} events</span>
          <Link to="/transparency#audit" className="font-semibold text-ember-600 hover:underline">See what the public sees</Link>
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { to: "/organizer/donations", icon: ReceiptText, title: "Spending records", body: "Add receipts and correct publication state." },
          { to: "/organizer/distributions", icon: PackageCheck, title: "Delivery records", body: "Link items, requests and proof." },
          { to: "/transparency", icon: Globe2, title: "Public transparency", body: "Review the supporter-facing ledger." },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.to} to={item.to} className="group rounded-2xl border border-sand bg-white p-4 shadow-soft transition hover:border-ink/20">
              <Icon className="h-4 w-4 text-ember-500" aria-hidden="true" />
              <p className="mt-2 flex items-center gap-1 text-[11.5px] font-semibold text-ink group-hover:text-ember-600">
                {item.title} <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </p>
              <p className="mt-0.5 text-[9.5px] leading-4 text-ink-muted">{item.body}</p>
            </Link>
          );
        })}
      </div>

      <p className="flex items-center gap-1.5 text-[9.5px] text-ink-muted">
        <ClipboardCheck className="h-3 w-3" aria-hidden="true" />
        This workspace is a demonstration. No accreditation, audit or real-world financial control is implied.
      </p>
    </div>
  );
}
