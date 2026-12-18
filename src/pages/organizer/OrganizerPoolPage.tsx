import { useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Plus,
  ReceiptText,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import type { CampaignPoolEntry, PoolExpenseCategory } from "../../types";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import {
  POOL_ENTRY_KIND_LABELS,
  POOL_EXPENSE_CATEGORY_LABELS,
} from "../../lib/constants";
import { campaignPoolBalance } from "../../lib/economics";
import {
  campaignName,
  organizerCampaigns,
} from "../../lib/selectors";
import { formatCurrency, formatDate, formatDateTime } from "../../lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  DemoBadge,
  EmptyState,
  Input,
  PageHeader,
  Select,
  StatCard,
  Textarea,
} from "../../components/ui";

interface ExpenseForm {
  campaignId: string;
  category: PoolExpenseCategory;
  description: string;
  amount: string;
  vendor: string;
  receiptRef: string;
  published: boolean;
}

export function OrganizerPoolPage() {
  const { db, currentUser, addPoolExpense, setPoolEntryPublished } = useStore();
  const { success, error: toastError } = useToast();
  const [searchParams] = useSearchParams();
  const campaigns = useMemo(() => organizerCampaigns(db, currentUser?.id), [db, currentUser?.id]);
  const paramCampaignId = searchParams.get("campaignId");
  const initialCampaignId =
    paramCampaignId && campaigns.some((campaign) => campaign.id === paramCampaignId)
      ? paramCampaignId
      : "all";

  const [campaignFilter, setCampaignFilter] = useState(initialCampaignId);
  const [form, setForm] = useState<ExpenseForm>(() => ({
    campaignId:
      initialCampaignId !== "all" ? initialCampaignId : campaigns[0]?.id ?? "",
    category: "supplies",
    description: "",
    amount: "",
    vendor: "",
    receiptRef: "",
    published: false,
  }));
  const [formError, setFormError] = useState("");

  if (!currentUser) return null;

  const ownIds = new Set(campaigns.map((campaign) => campaign.id));
  const allEntries = db.poolEntries
    .filter((entry) => ownIds.has(entry.campaignId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const entries =
    campaignFilter === "all"
      ? allEntries
      : allEntries.filter((entry) => entry.campaignId === campaignFilter);

  const balances = campaigns.map((campaign) => ({
    campaign,
    balance: campaignPoolBalance(db, campaign.id),
  }));
  const totalBalance = balances.reduce((sum, item) => sum + item.balance, 0);
  const totalCredits = allEntries
    .filter((entry) => entry.direction === "credit")
    .reduce((sum, entry) => sum + entry.amount, 0);
  const totalDebits = allEntries
    .filter((entry) => entry.direction === "debit")
    .reduce((sum, entry) => sum + entry.amount, 0);
  const publishedExpenses = allEntries
    .filter((entry) => entry.kind === "expense" && entry.published)
    .reduce((sum, entry) => sum + entry.amount, 0);
  const selectedBalance = form.campaignId ? campaignPoolBalance(db, form.campaignId) : 0;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (!form.campaignId) {
      setFormError("Choose one of your campaigns.");
      return;
    }
    const result = addPoolExpense({
      campaignId: form.campaignId,
      category: form.category,
      description: form.description,
      amount: Number(form.amount),
      vendor: form.vendor,
      receiptRef: form.receiptRef || undefined,
      published: form.published,
    });
    if (!result.ok) {
      setFormError(result.error);
      toastError("Couldn't record expense", result.error);
      return;
    }
    success(
      result.data.published ? "Expense recorded and published" : "Expense recorded",
      `$${result.data.amount.toFixed(2)} was deducted from ${campaignName(db, result.data.campaignId)}'s private pool.`,
    );
    setForm({
      ...form,
      description: "",
      amount: "",
      vendor: "",
      receiptRef: "",
      published: false,
    });
  }

  function togglePublished(entry: CampaignPoolEntry, published: boolean) {
    const result = setPoolEntryPublished(entry.id, published);
    if (!result.ok) {
      toastError("Couldn't update ledger visibility", result.error);
      return;
    }
    success(
      published ? "Expense published" : "Expense made private",
      published
        ? "This expense now appears in the public transparency ledger."
        : "This expense is hidden from the public ledger and remains in your private pool records.",
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Private pool"
        title="Campaign pool ledger"
        description="Each campaign has its own private money pool. Record expenses against a campaign's pool and publish them with a receipt reference."
        action={
          <ButtonLink to="/organizer/campaigns" variant="outline">
            Your campaigns
          </ButtonLink>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Private organizer ledger" />
        <p className="flex items-center gap-1.5 text-[10.5px] text-ink-muted">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Full ledger is private to you; only published expenses appear publicly.
        </p>
      </div>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total pool balance"
          value={formatCurrency(totalBalance)}
          detail="All of your campaigns combined"
          icon={Wallet}
          accent="pine"
        />
        <StatCard
          label="Pool credits"
          value={formatCurrency(totalCredits)}
          detail="95% of donations + 97% of campaign ad views"
          icon={Plus}
          accent="ice"
        />
        <StatCard
          label="Pool expenses"
          value={formatCurrency(totalDebits)}
          detail="Debits recorded against your campaigns"
          icon={ReceiptText}
          accent="ember"
        />
        <StatCard
          label="Published expenses"
          value={formatCurrency(publishedExpenses)}
          detail="Included in the public transparency ledger"
          icon={Eye}
          accent="sand"
        />
      </div>

      {campaigns.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon={Wallet}
              title="No campaigns to fund yet"
              description="Create a campaign first. Donations and campaign ad revenue then build its private pool."
              action={
                <ButtonLink to="/organizer/campaigns" size="sm">
                  Create a campaign
                </ButtonLink>
              }
            />
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="space-y-6">
            <Card>
              <CardHeader
                title="Record an expense"
                description="Expenses are deducted from the selected campaign's private pool and can never exceed its balance."
              />
              <CardBody className="pt-4">
                <form onSubmit={submit} className="space-y-4" noValidate>
                  {formError ? (
                    <p
                      role="alert"
                      className="rounded-xl border border-[#F2CFC9] bg-[#FDF5F3] px-3.5 py-2.5 text-[12px] font-medium text-[#8C231A]"
                    >
                      {formError}
                    </p>
                  ) : null}
                  <Select
                    label="Campaign"
                    value={form.campaignId}
                    onChange={(event) => setForm({ ...form, campaignId: event.target.value })}
                  >
                    {campaigns.map((campaign) => (
                      <option key={campaign.id} value={campaign.id}>
                        {campaign.title}
                      </option>
                    ))}
                  </Select>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper px-3.5 py-2.5 text-[11.5px]">
                    <span className="text-ink-muted">Available in this campaign's pool</span>
                    <span className="font-semibold text-pine-700">{formatCurrency(selectedBalance)}</span>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Select
                      label="Expense category"
                      value={form.category}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          category: event.target.value as PoolExpenseCategory,
                        })
                      }
                    >
                      {(
                        Object.keys(POOL_EXPENSE_CATEGORY_LABELS) as PoolExpenseCategory[]
                      ).map((category) => (
                        <option key={category} value={category}>
                          {POOL_EXPENSE_CATEGORY_LABELS[category]}
                        </option>
                      ))}
                    </Select>
                    <Input
                      label="Amount (USD)"
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={form.amount}
                      onChange={(event) => setForm({ ...form, amount: event.target.value })}
                      placeholder="0.00"
                    />
                  </div>
                  <Input
                    label="Vendor or payee"
                    required
                    value={form.vendor}
                    onChange={(event) => setForm({ ...form, vendor: event.target.value })}
                    placeholder="e.g. Northside Outfitters"
                  />
                  <Textarea
                    label="What did the pool pay for?"
                    required
                    value={form.description}
                    onChange={(event) => setForm({ ...form, description: event.target.value })}
                    placeholder="e.g. 24 thermal blankets for the Saturday distribution"
                    rows={3}
                  />
                  <Input
                    label="Receipt reference"
                    optional
                    value={form.receiptRef}
                    onChange={(event) => setForm({ ...form, receiptRef: event.target.value })}
                    placeholder="e.g. REC-2026-014"
                    hint="Required before an expense can be published to the public ledger."
                  />
                  <Checkbox
                    label="Publish this expense to the public transparency ledger"
                    description="Published expenses show the description, vendor, category, amount and receipt reference publicly. You can unpublish later."
                    checked={form.published}
                    onChange={(event) => setForm({ ...form, published: event.target.checked })}
                  />
                  <Button
                    type="submit"
                    variant="accent"
                    leadingIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
                  >
                    Record expense
                  </Button>
                </form>
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Balances by campaign"
                description="Private pools are never combined across campaigns."
              />
              <CardBody className="pt-4">
                <ul className="divide-y divide-sand">
                  {balances.map(({ campaign, balance }) => (
                    <li
                      key={campaign.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-semibold text-ink">{campaign.title}</p>
                        <p className="mt-0.5 text-[10.5px] text-ink-muted">
                          {campaign.status} · closes {formatDate(campaign.closesAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[13px] font-semibold text-pine-700">
                          {formatCurrency(balance)}
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setForm({ ...form, campaignId: campaign.id });
                            setCampaignFilter(campaign.id);
                          }}
                        >
                          Select
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Ledger entries"
              description="Every credit and expense for your campaigns, newest first."
              action={
                <Link
                  to="/organizer/transparency"
                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-pine-700 hover:text-pine-600"
                >
                  Public ledger
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              }
            />
            <CardBody className="pt-4">
              <div className="max-w-xs">
                <Select
                  label="Filter by campaign"
                  value={campaignFilter}
                  onChange={(event) => setCampaignFilter(event.target.value)}
                >
                  <option value="all">All campaigns</option>
                  {campaigns.map((campaign) => (
                    <option key={campaign.id} value={campaign.id}>
                      {campaign.title}
                    </option>
                  ))}
                </Select>
              </div>

              {entries.length ? (
                <ul className="mt-5 divide-y divide-sand">
                  {entries.map((entry) => {
                    const published = entry.published;
                    const canPublish = Boolean(entry.receiptRef) || published;
                    return (
                      <li key={entry.id} className="py-3.5 first:pt-0">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge
                                tone={
                                  entry.kind === "expense"
                                    ? "ember"
                                    : entry.kind === "ad_revenue"
                                      ? "info"
                                      : entry.kind === "donation"
                                        ? "success"
                                        : "neutral"
                                }
                              >
                                {POOL_ENTRY_KIND_LABELS[entry.kind]}
                              </Badge>
                              <Badge tone={published ? "success" : "neutral"} dot>
                                {published ? "Published" : "Private"}
                              </Badge>
                              {entry.category ? (
                                <Badge tone="neutral">
                                  {POOL_EXPENSE_CATEGORY_LABELS[entry.category]}
                                </Badge>
                              ) : null}
                            </div>
                            <p className="mt-1.5 text-[12.5px] font-medium leading-5 text-ink">
                              {entry.description}
                            </p>
                            <p className="mt-1 text-[10.5px] text-ink-muted">
                              {campaignName(db, entry.campaignId)} · {formatDateTime(entry.createdAt)}
                              {entry.vendor ? ` · ${entry.vendor}` : ""}
                            </p>
                            {entry.kind === "expense" ? (
                              <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px] text-ink-muted">
                                <ReceiptText className="h-3 w-3" aria-hidden="true" />
                                Receipt: {entry.receiptRef ?? "not attached"}
                                {entry.createdBy ? ` · recorded by ${entry.createdBy}` : ""}
                              </p>
                            ) : null}
                          </div>
                          <div className="text-right">
                            <p
                              className={
                                entry.direction === "credit"
                                  ? "text-[13.5px] font-semibold text-pine-700"
                                  : "text-[13.5px] font-semibold text-ember-700"
                              }
                            >
                              {entry.direction === "credit" ? "+" : "−"}
                              {formatCurrency(entry.amount)}
                            </p>
                            <p className="mt-0.5 font-mono text-[9.5px] text-ink-muted">
                              {entry.reference}
                            </p>
                          </div>
                        </div>
                        {entry.kind === "expense" ? (
                          <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant={published ? "outline" : "primary"}
                              disabled={!canPublish}
                              onClick={() => togglePublished(entry, !published)}
                              leadingIcon={
                                published ? (
                                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                )
                              }
                            >
                              {published ? "Unpublish" : "Publish expense"}
                            </Button>
                            {!canPublish ? (
                              <span className="text-[10.5px] text-ink-muted">
                                Add a receipt reference when recording to publish later.
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptyState
                  icon={Wallet}
                  compact
                  title="No ledger entries"
                  description="Credits from donations and ad views, plus any expenses you record, will show up here."
                />
              )}
            </CardBody>
          </Card>
        </div>
      )}

      <p className="text-[10.5px] leading-5 text-ink-muted">
        Every expense is deducted against one campaign's pool only. Credit entries add to a pool;
        expense, payout and adjustment debits reduce it.
      </p>
    </div>
  );
}
