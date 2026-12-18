import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  Download,
  Eye,
  HandCoins,
  EyeOff,
  Package,
  Plus,
  ReceiptText,
  Search,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { EXPENDITURE_CATEGORY_LABELS } from "../../lib/constants";
import type { Expenditure } from "../../types";
import { campaignName, computeTotals, fundOverview } from "../../lib/selectors";
import { downloadFile, formatCurrency, formatDate, toCsv } from "../../lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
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
} from "../../components/ui";
import { DonationStatusBadge } from "../../components/domain/StatusBadges";

type Tab = "contributions" | "expenditures";
type TypeFilter = "all" | "monetary" | "items";
type PublishFilter = "all" | "published" | "internal";

interface ExpenseForm {
  campaignId: string;
  category: Expenditure["category"];
  description: string;
  amount: string;
  vendor: string;
  date: string;
  itemName: string;
  itemQuantity: string;
  receiptRef: string;
  published: boolean;
}

const emptyExpense = (): ExpenseForm => ({
  campaignId: "general",
  category: "supplies",
  description: "",
  amount: "",
  vendor: "",
  date: new Date().toISOString().slice(0, 10),
  itemName: "",
  itemQuantity: "",
  receiptRef: "",
  published: true,
});

export function OrganizerDonationsPage() {
  const { db, addExpenditure, setExpenditurePublished } = useStore();
  const { success, error } = useToast();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<Tab>(searchParams.get("tab") === "expenditures" ? "expenditures" : "contributions");
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [campaignFilter, setCampaignFilter] = useState("all");
  const [publishFilter, setPublishFilter] = useState<PublishFilter>("all");
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [form, setForm] = useState<ExpenseForm>(emptyExpense);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const totals = computeTotals(db);
  const payouts = fundOverview(db);

  useEffect(() => {
    const nextQuery = searchParams.get("q");
    if (nextQuery !== null) setQuery(nextQuery);
    if (searchParams.get("tab") === "expenditures") setTab("expenditures");
    if (searchParams.get("tab") === "contributions") setTab("contributions");
  }, [searchParams]);

  const campaigns = db.campaigns.filter((campaign) => campaign.published);
  const donations = useMemo(
    () =>
      db.donations
        .filter((donation) => {
          const haystack = [donation.reference, donation.donorName, donation.donorEmail, donation.purpose]
            .join(" ")
            .toLowerCase();
          return (
            haystack.includes(query.trim().toLowerCase()) &&
            (typeFilter === "all" || donation.type === typeFilter) &&
            (campaignFilter === "all" || donation.campaignId === campaignFilter)
          );
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [db.donations, query, typeFilter, campaignFilter],
  );
  const expenditures = useMemo(
    () =>
      db.expenditures
        .filter((record) => {
          const haystack = [record.reference, record.vendor, record.description, record.receiptRef]
            .join(" ")
            .toLowerCase();
          return (
            haystack.includes(query.trim().toLowerCase()) &&
            (campaignFilter === "all" || record.campaignId === campaignFilter) &&
            (publishFilter === "all" ||
              (publishFilter === "published" ? record.published : !record.published))
          );
        })
        .sort((a, b) => b.date.localeCompare(a.date)),
    [db.expenditures, query, campaignFilter, publishFilter],
  );

  function openExpense() {
    setForm(emptyExpense());
    setErrors({});
    setExpenseOpen(true);
  }

  function setField<K extends keyof ExpenseForm>(key: K, value: ExpenseForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  }

  function submitExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (form.description.trim().length < 3) next.description = "Describe what was purchased.";
    if (!form.vendor.trim()) next.vendor = "Add the supplier or payee.";
    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) next.amount = "Enter a valid amount greater than zero.";
    if (!form.date) next.date = "Add the purchase date.";
    if (form.published && !form.receiptRef.trim()) next.receiptRef = "A receipt reference is required before publishing.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    window.setTimeout(() => {
      const result = addExpenditure({
        campaignId: form.campaignId,
        category: form.category,
        description: form.description,
        amount,
        vendor: form.vendor,
        date: form.date,
        itemName: form.itemName || undefined,
        itemQuantity: form.itemQuantity ? Number(form.itemQuantity) : undefined,
        receiptRef: form.receiptRef || undefined,
        published: form.published,
      });
      setSaving(false);
      if (!result.ok) {
        error("Couldn't record expenditure", result.error);
        return;
      }
      success(
        form.published ? "Expenditure published" : "Expenditure saved internally",
        form.published
          ? "The receipt-backed record is now in the public ledger."
          : "This record is only visible to organizers until you publish it.",
      );
      setExpenseOpen(false);
      setTab("expenditures");
    }, 350);
  }

  function togglePublish(record: Expenditure) {
    const result = setExpenditurePublished(record.id, !record.published);
    if (result.ok) {
      success(
        record.published ? "Expenditure unpublished" : "Expenditure published",
        record.published
          ? "The record is now internal only. Public totals have been recalculated."
          : "The record is now visible in the public ledger.",
      );
    } else {
      error("Couldn't update publication", result.error);
    }
  }

  function exportRecords() {
    const rows: (string | number)[][] =
      tab === "contributions"
        ? [
            ["Reference", "Date", "Donor", "Email", "Type", "Campaign", "Purpose", "Amount", "Status", "Published"],
            ...donations.map((donation) => [
              donation.reference,
              donation.createdAt,
              donation.donorName,
              donation.donorEmail,
              donation.type,
              campaignName(db, donation.campaignId),
              donation.purpose,
              donation.type === "monetary" ? donation.amount : (donation.items ?? []).map((item) => item.name + " x" + item.quantity).join("; "),
              donation.status,
              donation.published ? "published" : "internal",
            ]),
          ]
        : [
            ["Reference", "Date", "Vendor", "Description", "Category", "Campaign", "Amount", "Receipt", "Published"],
            ...expenditures.map((record) => [
              record.reference,
              record.date,
              record.vendor,
              record.description,
              record.category,
              campaignName(db, record.campaignId),
              record.amount,
              record.receiptRef ?? "",
              record.published ? "published" : "internal",
            ]),
          ];
    downloadFile("warmconnect-" + tab + ".csv", toCsv(rows));
    success("Records exported", "A CSV of the current filter has been downloaded.");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Contributions & spending"
        title="Every dollar in motion"
        description="Review demo contributions and record receipt-backed purchases. Published expenditure feeds the public ledger."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportRecords} leadingIcon={<Download className="h-4 w-4" />}>Export</Button>
            <Button variant="accent" onClick={openExpense} leadingIcon={<Plus className="h-4 w-4" />}>Record expenditure</Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Organizer-only financial view" />
        <ButtonLink to="/transparency" variant="ghost" size="sm" trailingIcon={<ArrowRight className="h-3.5 w-3.5" />}>
          Public transparency page
        </ButtonLink>
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-4 border-ember-200 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pine-700 text-white">
            <HandCoins className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[12px] font-semibold text-ink">Volunteer UPI payouts & misuse checks</p>
            <p className="mt-0.5 text-[10.5px] leading-4 text-ink-muted">
              {payouts.flaggedCount} flagged · {payouts.pendingCount} awaiting approval · {payouts.approvedCount} ready to pay · {formatCurrency(payouts.paidValue)} paid via UPI. Every volunteer payment record is visible here with its risk score.
            </p>
          </div>
        </div>
        <ButtonLink to="/organizer/automation" variant="outline" size="sm" trailingIcon={<ArrowRight className="h-3.5 w-3.5" />}>
          Review payouts
        </ButtonLink>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Contributions" value={formatCurrency(totals.contributions)} detail={totals.monetaryDonations + " completed monetary gifts"} icon={TrendingUp} accent="ember" />
        <StatCard label="Published expenditure" value={formatCurrency(totals.expenditure)} detail={db.expenditures.filter((record) => record.published).length + " receipt-backed records"} icon={ReceiptText} accent="sand" />
        <StatCard label="Remaining funds" value={formatCurrency(totals.remaining)} detail="Contributions − published spend" icon={Banknote} accent="pine" />
        <StatCard label="Items purchased" value={totals.itemsPurchased.toLocaleString("en-US")} detail={totals.itemsDistributed.toLocaleString("en-US") + " distributed so far"} icon={Package} accent="ice" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand">
        <div className="flex gap-1" role="tablist" aria-label="Financial records">
          {([
            ["contributions", "Contributions", db.donations.length],
            ["expenditures", "Expenditure", db.expenditures.length],
          ] as [Tab, string, number][]).map(([value, label, count]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={
                tab === value
                  ? "border-b-2 border-ember-500 px-3 py-2.5 text-[12px] font-semibold text-ink"
                  : "border-b-2 border-transparent px-3 py-2.5 text-[12px] font-medium text-ink-muted transition hover:text-ink"
              }
            >
              {label} <span className="ml-1 text-[9.5px] text-ink-muted">{count}</span>
            </button>
          ))}
        </div>
        <p className="pb-2 text-[9.5px] text-ink-muted">
          <ShieldCheck className="mr-1 inline h-3 w-3" aria-hidden="true" />
          Internal notes and unpublished records never appear publicly
        </p>
      </div>

      <Card className="p-4 sm:p-5">
        <div className="grid gap-3 lg:grid-cols-[1fr_180px_200px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={tab === "contributions" ? "Search donor, reference or purpose" : "Search vendor, description or receipt"}
              aria-label="Search financial records"
              className="h-11 w-full rounded-xl border border-sand bg-white pl-9 pr-3 text-sm text-ink outline-none transition placeholder:text-ink-muted/70 focus:border-pine-600 focus:ring-2 focus:ring-pine-700/10"
            />
          </div>
          <Select
            label="Campaign"
            value={campaignFilter}
            onChange={(event) => setCampaignFilter(event.target.value)}
          >
            <option value="all">All campaigns</option>
            <option value="general">General fund</option>
            {campaigns.map((campaign) => (
              <option key={campaign.id} value={campaign.id}>{campaign.title}</option>
            ))}
          </Select>
          {tab === "contributions" ? (
            <Select label="Type" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as TypeFilter)}>
              <option value="all">All types</option>
              <option value="monetary">Monetary</option>
              <option value="items">In-kind</option>
            </Select>
          ) : (
            <Select label="Publication" value={publishFilter} onChange={(event) => setPublishFilter(event.target.value as PublishFilter)}>
              <option value="all">All records</option>
              <option value="published">Published</option>
              <option value="internal">Internal only</option>
            </Select>
          )}
        </div>
      </Card>

      {tab === "contributions" ? (
        donations.length === 0 ? (
          <EmptyState icon={Banknote} title="No contributions match" description="Clear the filters or wait for a demo supporter to give." />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-sand bg-white">
            <div className="overflow-x-auto">
              <table className="table-shell min-w-[960px]">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Donor</th>
                    <th>Reference</th>
                    <th>Campaign / purpose</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th className="text-right">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {donations.map((donation) => (
                    <tr key={donation.id}>
                      <td className="whitespace-nowrap text-[10.5px] text-ink-muted">{formatDate(donation.createdAt)}</td>
                      <td>
                        <p className="font-medium text-ink">{donation.donorName}</p>
                        <p className="max-w-[180px] truncate text-[9.5px] text-ink-muted">{donation.donorEmail}</p>
                      </td>
                      <td className="whitespace-nowrap font-mono text-[10px] text-ink-muted">{donation.reference}</td>
                      <td>
                        <p className="max-w-[220px] truncate text-[10.5px] text-ink-600">{campaignName(db, donation.campaignId)}</p>
                        <p className="max-w-[220px] truncate text-[9.5px] text-ink-muted">{donation.purpose}</p>
                      </td>
                      <td><Badge tone={donation.type === "monetary" ? "info" : "neutral"}>{donation.type === "monetary" ? "Monetary" : "In-kind"}</Badge></td>
                      <td><DonationStatusBadge status={donation.status} /></td>
                      <td className="whitespace-nowrap text-right font-semibold text-ink">
                        {donation.type === "monetary" ? formatCurrency(donation.amount) : (donation.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0) + " items"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-sand bg-cream/40 px-4 py-2.5 text-[9.5px] text-ink-muted">
              {donations.length} records · Demo checkout amounts are simulated and do not represent real payments.
            </div>
          </div>
        )
      ) : expenditures.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No expenditure records match"
          description="Record a purchase to start building the public spending trail."
          action={<Button onClick={openExpense}>Record expenditure</Button>}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-sand bg-white">
          <div className="overflow-x-auto">
            <table className="table-shell min-w-[960px]">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Reference</th>
                  <th>Purchase</th>
                  <th>Campaign</th>
                  <th>Receipt</th>
                  <th>Publication</th>
                  <th className="text-right">Amount</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {expenditures.map((record) => (
                  <tr key={record.id}>
                    <td className="whitespace-nowrap text-[10.5px] text-ink-muted">{formatDate(record.date)}</td>
                    <td className="whitespace-nowrap font-mono text-[10px] text-ink-muted">{record.reference}</td>
                    <td>
                      <p className="max-w-[230px] font-medium text-ink">{record.description}</p>
                      <p className="max-w-[230px] truncate text-[9.5px] text-ink-muted">
                        {record.vendor} · {EXPENDITURE_CATEGORY_LABELS[record.category]}
                        {record.itemQuantity ? " · " + record.itemQuantity + " items" : ""}
                      </p>
                    </td>
                    <td className="max-w-[160px] truncate text-[10.5px] text-ink-600">{campaignName(db, record.campaignId)}</td>
                    <td className="font-mono text-[9.5px] text-ink-muted">{record.receiptRef ?? "—"}</td>
                    <td>
                      {record.published ? (
                        <Badge tone="success" dot>Published</Badge>
                      ) : (
                        <Badge tone="neutral" dot>Internal</Badge>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-right font-semibold text-ink">{formatCurrency(record.amount)}</td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => togglePublish(record)}
                        disabled={!record.published && !record.receiptRef}
                        title={!record.published && !record.receiptRef ? "Add a receipt before publishing" : undefined}
                        className="inline-flex items-center gap-1 rounded-md border border-sand bg-white px-2.5 py-1.5 text-[10px] font-semibold text-ink transition hover:border-ink/20 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {record.published ? <EyeOff className="h-3 w-3" aria-hidden="true" /> : <Eye className="h-3 w-3" aria-hidden="true" />}
                        {record.published ? "Unpublish" : "Publish"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sand bg-cream/40 px-4 py-2.5 text-[9.5px] text-ink-muted">
            <span>{expenditures.length} records · {expenditures.filter((record) => !record.published).length} internal only</span>
            <span>Publishing requires a receipt reference.</span>
          </div>
        </div>
      )}

      <Modal
        open={expenseOpen}
        onClose={() => setExpenseOpen(false)}
        title="Record expenditure"
        description="Log a purchase against a campaign. Published records appear in the public ledger."
        size="lg"
        footer={
          <div className="flex flex-col-reverse justify-between gap-2 sm:flex-row sm:items-center">
            <p className="flex items-center gap-1 text-[9.5px] text-ink-muted">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Receipt required to publish
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setExpenseOpen(false)}>Cancel</Button>
              <Button size="sm" variant="accent" type="submit" form="expense-form" loading={saving}>
                Save record
              </Button>
            </div>
          </div>
        }
      >
        <form id="expense-form" onSubmit={submitExpense} noValidate className="space-y-5">
          <FormSection title="What was bought" description="Be specific enough that a supporter can trace the purchase.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Description" required value={form.description} onChange={(event) => setField("description", event.target.value)} error={errors.description} placeholder="e.g. 120 thermal blankets" />
              <Input label="Vendor or payee" required value={form.vendor} onChange={(event) => setField("vendor", event.target.value)} error={errors.vendor} placeholder="e.g. Northline Textiles" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Amount (USD)" type="number" min="1" step="0.01" required value={form.amount} onChange={(event) => setField("amount", event.target.value)} error={errors.amount} placeholder="0.00" />
              <Input label="Purchase date" type="date" required value={form.date} onChange={(event) => setField("date", event.target.value)} error={errors.date} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="Category" required value={form.category} onChange={(event) => setField("category", event.target.value as Expenditure["category"])}>
                {(Object.keys(EXPENDITURE_CATEGORY_LABELS) as Expenditure["category"][]).map((category) => (
                  <option key={category} value={category}>{EXPENDITURE_CATEGORY_LABELS[category]}</option>
                ))}
              </Select>
              <Select label="Campaign" value={form.campaignId} onChange={(event) => setField("campaignId", event.target.value)}>
                <option value="general">General winter relief fund</option>
                {campaigns.map((campaign) => (
                  <option key={campaign.id} value={campaign.id}>{campaign.title}</option>
                ))}
              </Select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Item purchased" optional value={form.itemName} onChange={(event) => setField("itemName", event.target.value)} placeholder="e.g. Thermal blanket" />
              <Input label="Item quantity" type="number" min="1" step="1" optional value={form.itemQuantity} onChange={(event) => setField("itemQuantity", event.target.value)} placeholder="e.g. 120" hint="Used for the public items-purchased total." />
            </div>
          </FormSection>

          <FormSection title="Evidence & publication" description="A reference lets the public trace the expense. Uploads are not supported in this demo.">
            <Input
              label="Receipt or invoice reference"
              required={form.published}
              value={form.receiptRef}
              onChange={(event) => setField("receiptRef", event.target.value)}
              error={errors.receiptRef}
              placeholder="e.g. INV-2041"
              hint="Required before a record can be published."
            />
            <Checkbox
              label="Publish this expenditure to the public transparency ledger"
              description="Published amounts count toward the public spend total immediately."
              checked={form.published}
              onChange={(event) => setField("published", event.target.checked)}
            />
          </FormSection>

          <div className="rounded-xl border border-ice-100 bg-ice-50/40 p-3">
            <p className="flex items-start gap-1.5 text-[10px] leading-4 text-ink-muted">
              <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
              This is a local demo record. It does not represent a real payment or a verified receipt.
              The organizer role is required to save it.
            </p>
          </div>
        </form>
      </Modal>
    </div>
  );
}
