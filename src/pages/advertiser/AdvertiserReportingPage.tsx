import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BarChart3,
  Download,
  Eye,
  Gauge,
  Layers,
  Megaphone,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { AD_TARGET_LABELS } from "../../lib/constants";
import {
  AD_POLICY_NOTES,
  campaignPoolBalance,
} from "../../lib/economics";
import {
  adForPool,
  advertiserDailySeries,
  advertiserForUser,
  advertiserSummary,
  campaignName,
  dailyStatementRows,
  dailyStatements,
  poolStats,
} from "../../lib/selectors";
import { downloadFile, formatCurrency, formatDate, toCsv } from "../../lib/utils";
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
import { AdStatusBadge } from "../../components/domain/StatusBadges";

function formatDayLabel(dayKey: string): string {
  const [year, month, day] = dayKey.split("-").map(Number);
  return `${new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, (month ?? 1) - 1, day ?? 1)),
  )} ${day}`;
}

export function AdvertiserReportingPage() {
  const { db, currentUser } = useStore();
  const { success } = useToast();
  const advertiser = useMemo(() => advertiserForUser(db, currentUser), [db, currentUser]);
  const [poolFilter, setPoolFilter] = useState("all");
  const [days, setDays] = useState(14);

  if (!currentUser) return null;

  if (!advertiser) {
    return (
      <Card className="p-6">
        <EmptyState
          icon={Megaphone}
          title="No advertiser profile linked"
          description="Sign in with the advertiser demo account to view delivery reporting and daily statements."
          action={
            <ButtonLink to="/advertise" size="sm" variant="outline">
              Advertiser guide
            </ButtonLink>
          }
        />
      </Card>
    );
  }

  const summary = advertiserSummary(db, advertiser.id);
  const pools = db.adPools
    .filter((pool) => pool.advertiserId === advertiser.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const series = advertiserDailySeries(db, advertiser.id, days);
  const statements = dailyStatements(db, {
    advertiserId: advertiser.id,
    poolId: poolFilter === "all" ? undefined : poolFilter,
  });
  const filteredStatements = statements;
  const filteredViews = db.adViews.filter(
    (view) =>
      view.advertiserId === advertiser.id &&
      view.qualified &&
      (poolFilter === "all" || view.poolId === poolFilter),
  );
  const filteredSpend = filteredViews.reduce((sum, view) => sum + view.cost, 0);
  const filteredRecipient = filteredViews.reduce((sum, view) => sum + view.recipientShare, 0);
  const filteredPlatform = filteredViews.reduce((sum, view) => sum + view.platformShare, 0);
  const selectedPool = pools.find((pool) => pool.id === poolFilter) ?? null;
  const chartData = series.map((point) => ({
    ...point,
    label: formatDayLabel(point.date),
  }));

  function downloadStatements() {
    if (filteredStatements.length === 0) return;
    downloadFile(
      "warmconnect-daily-statements.csv",
      toCsv(dailyStatementRows(filteredStatements)),
    );
    success(
      "Daily statements downloaded",
      `${filteredStatements.length} pool-day statement row${filteredStatements.length === 1 ? "" : "s"} exported as CSV.`,
    );
  }

  function downloadSeries() {
    downloadFile(
      "warmconnect-daily-delivery.csv",
      toCsv([
        ["Date", "Qualified views", "Spend (USD)", "Recipient 97% (USD)"],
        ...series.map((point) => [
          point.date,
          point.views,
          point.spend.toFixed(2),
          point.recipient.toFixed(4),
        ]),
      ]),
    );
    success("Delivery series downloaded", `${days} days of qualified views and spend exported as CSV.`);
  }

  const deliveryRows = filteredStatements;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Reporting"
        title="Delivery, spend & daily statements"
        description="Follow qualified views, prepaid budget pacing and the exact 97/3 split for every view. Each pool's prepaid budget is a hard cap and can never be overspent."
        action={
          <ButtonLink to="/advertiser/pools" variant="outline">
            Manage pools
          </ButtonLink>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Demo delivery figures" />
        <p className="flex items-center gap-1.5 text-[10.5px] text-ink-muted">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Only qualified views (10+ watched seconds) are billed once.
        </p>
      </div>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Qualified views"
          value={summary.totalViews.toLocaleString("en-US")}
          detail={`${summary.todayViews} today · ${days}-day chart below`}
          icon={Eye}
          accent="pine"
        />
        <StatCard
          label="Total prepaid spend"
          value={formatCurrency(summary.totalSpent)}
          detail={`${formatCurrency(summary.todaySpend)} spent today`}
          icon={TrendingUp}
          accent="ember"
        />
        <StatCard
          label="Recipient share (97%)"
          value={formatCurrency(summary.campaignContribution + summary.directContribution)}
          detail={`${formatCurrency(summary.campaignContribution)} to campaigns · ${formatCurrency(summary.directContribution)} Direct Fund`}
          icon={BarChart3}
          accent="ice"
        />
        <StatCard
          label="Platform share (3%)"
          value={formatCurrency(summary.platformShare)}
          detail="Supports WarmConnect"
          icon={Gauge}
          accent="sand"
        />
      </div>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label
                htmlFor="report-pool-filter"
                className="mb-1.5 block text-[12px] font-semibold text-ink"
              >
                Pool
              </label>
              <select
                id="report-pool-filter"
                value={poolFilter}
                onChange={(event) => setPoolFilter(event.target.value)}
                className="h-10 rounded-xl border border-ink/15 bg-white px-3 text-[13px] text-ink shadow-[inset_0_1px_2px_rgba(20,32,27,0.04)] outline-none transition duration-200 hover:border-ink/25 focus:border-pine-600 focus:ring-4 focus:ring-pine-700/15"
              >
                <option value="all">All pools</option>
                {pools.map((pool) => (
                  <option key={pool.id} value={pool.id}>
                    {pool.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="report-days"
                className="mb-1.5 block text-[12px] font-semibold text-ink"
              >
                Chart window
              </label>
              <select
                id="report-days"
                value={days}
                onChange={(event) => setDays(Number(event.target.value))}
                className="h-10 rounded-xl border border-ink/15 bg-white px-3 text-[13px] text-ink shadow-[inset_0_1px_2px_rgba(20,32,27,0.04)] outline-none transition duration-200 hover:border-ink/25 focus:border-pine-600 focus:ring-4 focus:ring-pine-700/15"
              >
                <option value={7}>Last 7 days</option>
                <option value={14}>Last 14 days</option>
                <option value={30}>Last 30 days</option>
              </select>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={downloadSeries}
            leadingIcon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Download delivery CSV
          </Button>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="rounded-xl border border-sand p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-[12.5px] font-semibold text-ink">Qualified views per day</p>
                <p className="text-[10.5px] text-ink-muted">
                  Last {days} days across{" "}
                  {poolFilter === "all" ? "all of your pools" : selectedPool?.name ?? "selected pool"}.
                </p>
              </div>
              <Badge tone="info">Views</Badge>
            </div>
            <div className="mt-3 h-[230px] w-full" role="img" aria-label="Area chart of daily qualified ad views">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 6, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="adViewsFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#14382B" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#14382B" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ECEEEA" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: "#6B756F" }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                    minTickGap={14}
                  />
                  <YAxis
                    tick={{ fontSize: 9, fill: "#6B756F" }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #E4E6E2",
                      fontSize: 11,
                      boxShadow: "0 8px 24px rgba(20,32,27,0.08)",
                    }}
                    formatter={(value, name) => {
                      if (name === "views") return [String(value), "Qualified views"];
                      if (name === "spend") return [formatCurrency(Number(value)), "Spend"];
                      return [formatCurrency(Number(value)), "Recipient 97%"];
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="views"
                    name="views"
                    stroke="#14382B"
                    strokeWidth={2}
                    fill="url(#adViewsFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-[10.5px] leading-5 text-ink-muted">
              {AD_POLICY_NOTES.cpv} {AD_POLICY_NOTES.metaDaily}
            </p>
          </div>

          <div className="grid gap-4">
            <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                {poolFilter === "all" ? "All pools" : "Selected pool"}
              </p>
              <dl className="mt-3 space-y-2.5 text-[12px]">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-muted">Qualified views</dt>
                  <dd className="font-semibold text-ink">
                    {filteredViews.length.toLocaleString("en-US")}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-muted">Spend deducted</dt>
                  <dd className="font-semibold text-ink">{formatCurrency(filteredSpend)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-pine-700">Recipient 97%</dt>
                  <dd className="font-semibold text-pine-700">
                    {formatCurrency(filteredRecipient)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-muted">Platform 3%</dt>
                  <dd className="font-semibold text-ink">{formatCurrency(filteredPlatform)}</dd>
                </div>
              </dl>
            </div>
            <div className="rounded-xl border border-ice-200 bg-ice-50/60 p-4 text-[11.5px] leading-5 text-ink-600">
              <p className="font-semibold text-ink">Why views are billed once</p>
              <p className="mt-1">
                A qualified view is recorded only after at least 10 watched seconds. Each qualified
                view deducts its pool's CPV exactly once. Stopping early does not qualify or bill
                anything, and a pool whose remaining budget is below its CPV stops serving.
              </p>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Pool pacing & hard caps"
          description="Daily budget = remaining prepaid budget ÷ days remaining. Larger daily budgets raise the daily view target and lengthen the ad runtime."
        />
        <CardBody className="pt-4">
          {pools.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-[11.5px]">
                <thead>
                  <tr className="border-b border-sand text-[9.5px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                    <th className="pb-2.5 pr-3">Pool</th>
                    <th className="pb-2.5 pr-3">Creative</th>
                    <th className="pb-2.5 pr-3 text-right">Budget</th>
                    <th className="pb-2.5 pr-3 text-right">Spent</th>
                    <th className="pb-2.5 pr-3 text-right">Remaining</th>
                    <th className="pb-2.5 pr-3 text-right">Daily budget</th>
                    <th className="pb-2.5 pr-3 text-right">Target views/day</th>
                    <th className="pb-2.5 pr-3 text-right">Runtime</th>
                    <th className="pb-2.5 text-right">Days left</th>
                  </tr>
                </thead>
                <tbody>
                  {pools.map((pool) => {
                    const stats = poolStats(db, pool);
                    const ad = adForPool(db, pool.id);
                    const pacing = stats.pacing;
                    return (
                      <tr key={pool.id} className="border-b border-sand/70 last:border-0">
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-ink">{pool.name}</p>
                          <p className="mt-0.5 text-[10px] text-ink-muted">
                            {AD_TARGET_LABELS[pool.target]} · {formatCurrency(pool.cpv)} CPV ·{" "}
                            {pool.status === "completed"
                              ? "hard cap reached"
                              : pool.status === "paused"
                                ? "paused"
                                : "active"}
                          </p>
                        </td>
                        <td className="py-3 pr-3">
                          {ad ? <AdStatusBadge status={ad.status} /> : <Badge tone="amber">None</Badge>}
                        </td>
                        <td className="py-3 pr-3 text-right text-ink">{formatCurrency(pool.budget)}</td>
                        <td className="py-3 pr-3 text-right text-ink">{formatCurrency(pool.spent)}</td>
                        <td className="py-3 pr-3 text-right font-semibold text-pine-700">
                          {formatCurrency(pacing.remaining)}
                        </td>
                        <td className="py-3 pr-3 text-right text-ink">
                          {formatCurrency(pacing.dailyBudget)}
                        </td>
                        <td className="py-3 pr-3 text-right text-ink">{pacing.dailyViewTarget}</td>
                        <td className="py-3 pr-3 text-right text-ink">~{pacing.runtimeSeconds}s</td>
                        <td className="py-3 text-right text-ink-muted">{pacing.daysRemaining}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={Layers}
              compact
              title="No pools to report yet"
              description="Fund a prepaid pool and submit a creative for review to start collecting delivery figures."
              action={
                <ButtonLink to="/advertiser/pools" size="sm">
                  Fund an ad pool
                </ButtonLink>
              }
            />
          )}
          <p className="mt-3 text-[10.5px] leading-5 text-ink-muted">
            {AD_POLICY_NOTES.hardCap} {AD_POLICY_NOTES.metaDaily}
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Daily statements"
          description="One row per pool per day, with qualified views, spend and the 97/3 split."
          action={
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={deliveryRows.length === 0}
              onClick={downloadStatements}
              leadingIcon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Download CSV ({deliveryRows.length})
            </Button>
          }
        />
        <CardBody className="pt-4">
          {deliveryRows.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-[11.5px]">
                <thead>
                  <tr className="border-b border-sand text-[9.5px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                    <th className="pb-2.5 pr-3">Date</th>
                    <th className="pb-2.5 pr-3">Pool</th>
                    <th className="pb-2.5 pr-3">Recipient</th>
                    <th className="pb-2.5 pr-3 text-right">Views</th>
                    <th className="pb-2.5 pr-3 text-right">Spend</th>
                    <th className="pb-2.5 pr-3 text-right">Recipient 97%</th>
                    <th className="pb-2.5 text-right">Platform 3%</th>
                  </tr>
                </thead>
                <tbody>
                  {deliveryRows.map((row) => (
                    <tr
                      key={`${row.poolId}-${row.date}`}
                      className="border-b border-sand/70 last:border-0"
                    >
                      <td className="whitespace-nowrap py-2.5 pr-3 text-ink-muted">
                        {formatDate(row.date)}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-ink">{row.poolName}</td>
                      <td className="py-2.5 pr-3 text-ink-600">{row.recipientLabel}</td>
                      <td className="py-2.5 pr-3 text-right text-ink">{row.views}</td>
                      <td className="py-2.5 pr-3 text-right font-semibold text-ink">
                        {formatCurrency(row.spend)}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-semibold text-pine-700">
                        {formatCurrency(row.recipientShare)}
                      </td>
                      <td className="py-2.5 text-right text-ink-muted">
                        {formatCurrency(row.platformShare)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={BarChart3}
              compact
              title="No qualified views yet"
              description="When viewers watch an approved creative for at least 10 seconds, each qualified view appears here."
            />
          )}
          <p className="mt-3 text-[10.5px] leading-5 text-ink-muted">
            Statements use qualified views only. Campaign pools receive 97% of each view's CPV into
            the campaign's private pool; Direct Fund views credit the fund at the same 97/3 split.
          </p>
        </CardBody>
      </Card>

      {selectedPool ? (
        <Card className="border-ice-200 bg-ice-50/60 p-5">
          <div className="flex items-start gap-3">
            <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-pine-700" aria-hidden="true" />
            <p className="text-[12px] leading-6 text-ink-600">
              <span className="font-semibold text-ink">{selectedPool.name}</span> targets{" "}
              {selectedPool.target === "campaign"
                ? campaignName(db, selectedPool.campaignId)
                : "the WarmConnect Direct Fund"}
              . Its prepaid pool is a hard cap: {formatCurrency(selectedPool.budget - selectedPool.spent)}{" "}
              of {formatCurrency(selectedPool.budget)} remains. Every qualified view at{" "}
              {formatCurrency(selectedPool.cpv)} CPV adds{" "}
              {formatCurrency(selectedPool.cpv * 0.97)} to the recipient
              {selectedPool.target === "campaign" && selectedPool.campaignId
                ? ` (currently ${formatCurrency(campaignPoolBalance(db, selectedPool.campaignId))} in the campaign's private pool)`
                : ""}
              . {selectedPool.status === "active" ? "Pacing follows the schedule shown above." : ""}
            </p>
          </div>
        </Card>
      ) : null}

      {pools.length > 0 ? (
        <p className="text-[10.5px] leading-5 text-ink-muted">
          Statement lines are grouped by pool and UTC day. Pool spend is deducted from your
          prepaid pool balance only — your wallet was already debited when you funded the pool.
        </p>
      ) : null}
    </div>
  );
}
