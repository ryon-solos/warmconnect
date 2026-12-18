import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Download,
  Eye,
  EyeOff,
  Globe2,
  ReceiptText,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import {
  POOL_EXPENSE_CATEGORY_LABELS,
} from "../../lib/constants";
import {
  campaignName,
  impactSeriesRows,
  monthlyImpactSeries,
  organizerCampaigns,
  publicLedger,
  publicLedgerRows,
} from "../../lib/selectors";
import {
  downloadFile,
  formatCurrency,
  formatDate,
  toCsv,
} from "../../lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  CardBody,
  CardHeader,
  DemoBadge,
  EmptyState,
  PageHeader,
  StatCard,
} from "../../components/ui";

export function OrganizerTransparencyPage() {
  const { db, currentUser, setPoolEntryPublished } = useStore();
  const { success, error: toastError } = useToast();
  const campaigns = useMemo(() => organizerCampaigns(db, currentUser?.id), [db, currentUser?.id]);
  const monthly = useMemo(() => monthlyImpactSeries(db, 6), [db]);
  const ledger = useMemo(() => publicLedger(db), [db]);

  if (!currentUser) return null;

  const ownCampaignIds = new Set(campaigns.map((campaign) => campaign.id));
  const ownExpenses = db.poolEntries
    .filter((entry) => entry.kind === "expense" && ownCampaignIds.has(entry.campaignId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const publishedExpenses = ownExpenses.filter((entry) => entry.published);
  const privateExpenses = ownExpenses.filter((entry) => !entry.published);
  const publishedTotal = publishedExpenses.reduce((sum, entry) => sum + entry.amount, 0);
  const privateTotal = privateExpenses.reduce((sum, entry) => sum + entry.amount, 0);
  const latestMonth = monthly[monthly.length - 1];

  function togglePublished(entryId: string, published: boolean) {
    const result = setPoolEntryPublished(entryId, published);
    if (!result.ok) {
      toastError("Couldn't update expense", result.error);
      return;
    }
    success(
      published ? "Expense published" : "Expense made private",
      published
        ? "This expense now appears in the public transparency ledger."
        : "This expense is now hidden from the public ledger.",
    );
  }

  function downloadImpactCsv() {
    downloadFile(
      "warmconnect-monthly-impact.csv",
      toCsv(impactSeriesRows(monthly)),
    );
    success("Impact data downloaded", "Six months of demo impact figures exported as CSV.");
  }

  function downloadLedgerCsv() {
    downloadFile("warmconnect-public-ledger.csv", toCsv(publicLedgerRows(ledger)));
    success("Ledger downloaded", "The published demo ledger has been exported as CSV.");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Transparency"
        title="Transparency & publishing"
        description="Review your campaign expenses, publish the ones with a receipt reference so they appear in the public ledger, and check platform-wide impact figures."
        action={
          <ButtonLink to="/transparency" variant="outline">
            View public transparency
          </ButtonLink>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Demo transparency data" />
        <p className="flex items-center gap-1.5 text-[10.5px] text-ink-muted">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Private pool entries stay internal until you publish them.
        </p>
      </div>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Your published expenses"
          value={formatCurrency(publishedTotal)}
          detail={`${publishedExpenses.length} expense${publishedExpenses.length === 1 ? "" : "s"} in the public ledger`}
          icon={Eye}
          accent="pine"
        />
        <StatCard
          label="Your private expenses"
          value={formatCurrency(privateTotal)}
          detail={`${privateExpenses.length} unpublished expense${privateExpenses.length === 1 ? "" : "s"}`}
          icon={EyeOff}
          accent="sand"
        />
        <StatCard
          label="Public ledger rows"
          value={ledger.length}
          detail="Contributions, ad funding, expenses and grants"
          icon={Globe2}
          accent="ice"
        />
        <StatCard
          label={`Contributions · ${latestMonth?.label ?? "this month"}`}
          value={formatCurrency(latestMonth?.contributions ?? 0)}
          detail={`${latestMonth?.views ?? 0} qualified ad views this month`}
          icon={TrendingUp}
          accent="ember"
        />
      </div>

      <Card>
        <CardHeader
          title="Your pool expenses"
          description="Publish expenses with a receipt reference to show them on the public transparency page. Unpublishing hides them again while keeping your private record."
          action={
            <ButtonLink to="/organizer/pool" variant="outline" size="sm">
              Record new expense
            </ButtonLink>
          }
        />
        <CardBody className="pt-4">
          {ownExpenses.length ? (
            <ul className="divide-y divide-sand">
              {ownExpenses.map((entry) => {
                const canPublish = entry.published || Boolean(entry.receiptRef);
                return (
                  <li key={entry.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone={entry.published ? "success" : "neutral"} dot>
                            {entry.published ? "Published" : "Private"}
                          </Badge>
                          {entry.category ? (
                            <Badge tone="neutral">
                              {POOL_EXPENSE_CATEGORY_LABELS[entry.category]}
                            </Badge>
                          ) : null}
                          <Badge tone="info">{campaignName(db, entry.campaignId)}</Badge>
                        </div>
                        <p className="mt-1.5 text-[12.5px] font-medium leading-5 text-ink">
                          {entry.description}
                        </p>
                        <p className="mt-1 text-[10.5px] text-ink-muted">
                          {entry.vendor ?? "Vendor"} · {formatDate(entry.createdAt)} · receipt{" "}
                          {entry.receiptRef ?? "not attached"}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end">
                        <span className="text-[13.5px] font-semibold text-ember-700">
                          −{formatCurrency(entry.amount)}
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant={entry.published ? "outline" : "primary"}
                          disabled={!canPublish}
                          onClick={() => togglePublished(entry.id, !entry.published)}
                          leadingIcon={
                            entry.published ? (
                              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            )
                          }
                        >
                          {entry.published ? "Unpublish" : "Publish"}
                        </Button>
                      </div>
                    </div>
                    {!canPublish ? (
                      <p className="mt-1.5 text-[10.5px] text-ink-muted">
                        This expense was recorded without a receipt reference, so it cannot be
                        published. Only expenses with a receipt reference can appear publicly.
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              icon={ReceiptText}
              compact
              title="No expenses recorded yet"
              description="Record an expense against a campaign's private pool and publish it with a receipt reference to show it in the public ledger."
              action={
                <ButtonLink to="/organizer/pool" size="sm" variant="outline">
                  Open private pool
                </ButtonLink>
              }
            />
          )}
        </CardBody>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="overflow-hidden">
          <CardHeader
            title="Monthly impact · last 6 months"
            description="Published platform-wide figures from this demo workspace."
            action={
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={downloadImpactCsv}
                leadingIcon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                CSV
              </Button>
            }
          />
          <CardBody className="pt-4">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[11.5px]">
                <thead>
                  <tr className="border-b border-sand text-[9.5px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                    <th className="pb-2 pr-3">Month</th>
                    <th className="pb-2 pr-3 text-right">Contributions</th>
                    <th className="pb-2 pr-3 text-right">Campaign ads</th>
                    <th className="pb-2 pr-3 text-right">Direct ads</th>
                    <th className="pb-2 pr-3 text-right">Expenses</th>
                    <th className="pb-2 pr-3 text-right">Grants</th>
                    <th className="pb-2 text-right">Views</th>
                  </tr>
                </thead>
                <tbody>
                  {monthly.map((point) => (
                    <tr key={point.key} className="border-b border-sand/70 last:border-0">
                      <td className="py-2.5 pr-3 font-semibold text-ink">{point.label}</td>
                      <td className="py-2.5 pr-3 text-right text-ink">
                        {formatCurrency(point.contributions)}
                      </td>
                      <td className="py-2.5 pr-3 text-right text-pine-700">
                        {formatCurrency(point.campaignAdFunding)}
                      </td>
                      <td className="py-2.5 pr-3 text-right text-ice-600">
                        {formatCurrency(point.directAdFunding)}
                      </td>
                      <td className="py-2.5 pr-3 text-right text-ember-700">
                        {formatCurrency(point.expenses)}
                      </td>
                      <td className="py-2.5 pr-3 text-right text-ink">
                        {formatCurrency(point.grants)}
                      </td>
                      <td className="py-2.5 text-right text-ink-muted">{point.views}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[10.5px] leading-5 text-ink-muted">
              Only published expenses appear in public expense totals. Campaign ad funding and
              Direct Fund ad funding are the 97% recipient shares of qualified ad views.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Public ledger"
            description="Published contributions, ad funding, expenses and Direct Fund grants."
            action={
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={downloadLedgerCsv}
                leadingIcon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                CSV
              </Button>
            }
          />
          <CardBody className="pt-4">
            {ledger.length ? (
              <>
                <ul className="divide-y divide-sand">
                  {ledger.slice(0, 8).map((row) => (
                    <li
                      key={`${row.type}-${row.reference}`}
                      className="flex items-start justify-between gap-3 py-2.5 first:pt-0"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            tone={
                              row.type === "Contribution"
                                ? "success"
                                : row.type === "Ad funding"
                                  ? "info"
                                  : row.type === "Expense"
                                    ? "ember"
                                    : "amber"
                            }
                          >
                            {row.type}
                          </Badge>
                          <span className="text-[10px] text-ink-muted">{row.recipient}</span>
                        </div>
                        <p className="mt-1 text-[11.5px] leading-5 text-ink-600">{row.description}</p>
                        <p className="mt-0.5 text-[10px] text-ink-muted">
                          {formatDate(row.date)} · {row.status}
                        </p>
                      </div>
                      <span className="shrink-0 text-[12px] font-semibold text-ink">
                        {row.amount > 0 ? "+" : ""}
                        {formatCurrency(row.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
                <Link
                  to="/transparency"
                  className="mt-4 inline-flex items-center gap-1 text-[11.5px] font-semibold text-pine-700 hover:text-pine-600"
                >
                  Open full public transparency
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </>
            ) : (
              <EmptyState
                icon={Globe2}
                compact
                title="No public ledger entries yet"
                description="Completed contributions, ad funding, published expenses and grants will appear here."
              />
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
