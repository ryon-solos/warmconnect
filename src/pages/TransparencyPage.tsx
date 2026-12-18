import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Banknote,
  BarChart3,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Globe2,
  HandCoins,
  Layers,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useStore } from "../context/StoreContext";
import { useToast } from "../context/ToastContext";
import { VERIFICATION_META } from "../lib/constants";
import {
  campaignStats,
  computeTotals,
  directFundSummary,
  impactSeriesRows,
  latestActivity,
  monthlyImpactSeries,
  platformRevenue,
  publicLedger,
  publicLedgerRows,
  publishedExpensesByCategory,
} from "../lib/selectors";
import {
  downloadFile,
  formatCurrency,
  formatDate,
  formatDateTime,
  toCsv,
} from "../lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  CardBody,
  CardHeader,
  DemoBadge,
  EmptyState,
  Progress,
  SectionHeading,
  StatCard,
} from "../components/ui";

type Tab = "ledger" | "activity";
type LedgerType = "all" | "Contribution" | "Ad funding" | "Expense" | "Direct grant";

const pieColors = ["#14382B", "#C4712A", "#5C8A73", "#E7AE77", "#8AA8B8"];

const ledgerTypeOptions: { value: LedgerType; label: string }[] = [
  { value: "all", label: "All entries" },
  { value: "Contribution", label: "Contributions" },
  { value: "Ad funding", label: "Ad funding" },
  { value: "Expense", label: "Expenses" },
  { value: "Direct grant", label: "Direct grants" },
];

const ledgerTypeTones: Record<string, "success" | "info" | "amber" | "neutral"> = {
  Contribution: "success",
  "Ad funding": "info",
  Expense: "neutral",
  "Direct grant": "amber",
};

export function TransparencyPage() {
  const { db } = useStore();
  const { success } = useToast();
  const [tab, setTab] = useState<Tab>("ledger");
  const [ledgerType, setLedgerType] = useState<LedgerType>("all");
  const [showAllLedger, setShowAllLedger] = useState(false);

  const totals = useMemo(() => computeTotals(db), [db]);
  const platform = useMemo(() => platformRevenue(db), [db]);
  const directFund = useMemo(() => directFundSummary(db), [db]);
  const series = useMemo(() => monthlyImpactSeries(db, 6), [db]);
  const spendByCategory = useMemo(() => publishedExpensesByCategory(db), [db]);
  const ledger = useMemo(() => publicLedger(db), [db]);
  const publicActivity = useMemo(
    () =>
      [...db.activity]
        .filter((event) => event.published)
        .sort((a, b) => b.at.localeCompare(a.at)),
    [db.activity],
  );
  const campaignRows = useMemo(
    () =>
      db.campaigns
        .filter((campaign) => campaign.published)
        .map((campaign) => ({ campaign, stats: campaignStats(db, campaign) })),
    [db],
  );
  const recentActivity = useMemo(() => latestActivity(db, 4, true), [db]);
  const verification = VERIFICATION_META[db.organization.status];

  const filteredLedger = ledger.filter(
    (row) => ledgerType === "all" || row.type === ledgerType,
  );
  const visibleLedger = showAllLedger ? filteredLedger : filteredLedger.slice(0, 12);
  const totalExpensesPublished = spendByCategory.reduce((sum, row) => sum + row.value, 0);

  const monthlyChartData = series.map((point) => ({
    label: point.label,
    Contributions: point.contributions,
    "Campaign ads (97%)": point.campaignAdFunding,
    "Direct ads (97%)": point.directAdFunding,
    Expenses: point.expenses,
    Grants: point.grants,
  }));

  function downloadReport() {
    const rows: (string | number)[][] = [
      ["WarmConnect — public demo transparency report"],
      ["Generated", new Date().toISOString()],
      ["Data mode", "Local browser demo — all records are fictional sample data"],
      ["Organization verification", verification.label],
      [],
      ["Summary", "Amount (USD / count)"],
      ["Total contributions", totals.totalContributions.toFixed(2)],
      ["Campaign donations (gross)", totals.campaignGross.toFixed(2)],
      ["Direct Fund donations (gross)", totals.directGross.toFixed(2)],
      ["Qualified ad views", totals.adViews],
      ["Ad spend (prepaid)", totals.adSpend.toFixed(2)],
      ["Ad funding to recipients (97%)", totals.recipientAdFunding.toFixed(2)],
      ["Campaign private pool balances", totals.totalPoolBalance.toFixed(2)],
      ["Platform revenue — campaign fees (5%)", platform.campaignFees.toFixed(2)],
      ["Platform revenue — Direct Fund fees (15%)", platform.directFees.toFixed(2)],
      ["Platform revenue — ad share (3%)", platform.adPlatform.toFixed(2)],
      ["Platform revenue — total", platform.total.toFixed(2)],
      ["Direct Fund available", directFund.available.toFixed(2)],
      ["Direct Fund grants", directFund.grantsTotal.toFixed(2)],
      [],
      ["Monthly impact"],
      ...impactSeriesRows(series),
      [],
      ["Public ledger"],
      ...publicLedgerRows(ledger),
      [],
      ["Public activity"],
      ["Time", "Actor", "Action", "Detail", "Area"],
      ...publicActivity.map((event) => [
        event.at,
        event.actor,
        event.action,
        event.detail,
        event.entity,
      ]),
    ];
    downloadFile("warmconnect-transparency-report.csv", toCsv(rows));
    success(
      "Transparency report downloaded",
      `${ledger.length} ledger entries, ${publicActivity.length} activity events and 6 months of impact figures exported as CSV.`,
    );
  }

  function downloadLedger() {
    downloadFile("warmconnect-public-ledger.csv", toCsv(publicLedgerRows(filteredLedger)));
    success(
      "Public ledger downloaded",
      `${filteredLedger.length} ledger row${filteredLedger.length === 1 ? "" : "s"} exported as CSV.`,
    );
  }

  function downloadActivity() {
    downloadFile(
      "warmconnect-public-activity.csv",
      toCsv([
        ["Time", "Actor", "Action", "Detail", "Area"],
        ...publicActivity.map((event) => [
          event.at,
          event.actor,
          event.action,
          event.detail,
          event.entity,
        ]),
      ]),
    );
    success(
      "Activity log downloaded",
      `${publicActivity.length} published activity event${publicActivity.length === 1 ? "" : "s"} exported as CSV.`,
    );
  }

  return (
    <div className="pb-16">
      <section className="bg-hero-mesh border-b border-sand">
        <div className="container-page animate-fade-up py-12 sm:py-14">
          <div className="flex flex-wrap items-center gap-2">
            <p className="eyebrow">Public transparency</p>
            <DemoBadge label="Sample ledger data" />
          </div>
          <div className="mt-4 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h1 className="text-[40px] font-semibold leading-[1.05] tracking-[-0.04em] text-ink sm:text-[48px]">
                Open books for every campaign <span className="text-gradient-warm">and the Direct Fund.</span>
              </h1>
              <p className="mt-4 text-[15px] leading-7 text-ink-600">
                Follow money from donation or prepaid ad view to campaign pools, Direct Fund grants
                and published campaign expenses. Every row below is generated from the records in
                this browser — the same records the dashboards use.
              </p>
              <p className="mt-3 flex items-start gap-2 text-[11.5px] leading-5 text-ink-muted">
                <ShieldCheck
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-600"
                  aria-hidden="true"
                />
                {verification.label}: {verification.description}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Button
                type="button"
                variant="accent"
                size="lg"
                onClick={downloadReport}
                leadingIcon={<Download className="h-4 w-4" aria-hidden="true" />}
              >
                Download full report (CSV)
              </Button>
              <ButtonLink
                to="/direct-fund"
                variant="outline"
                size="lg"
                leadingIcon={<HandCoins className="h-4 w-4" aria-hidden="true" />}
              >
                About the Direct Fund
              </ButtonLink>
            </div>
          </div>

          <div className="stagger-in mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total contributions"
              value={formatCurrency(totals.totalContributions)}
              detail={`${formatCurrency(totals.campaignGross)} campaigns · ${formatCurrency(totals.directGross)} Direct Fund`}
              icon={Banknote}
              accent="pine"
            />
            <StatCard
              label="Ad funding to recipients (97%)"
              value={formatCurrency(totals.recipientAdFunding)}
              detail={`${totals.adViews.toLocaleString("en-US")} qualified views · ${formatCurrency(totals.adSpend)} prepaid spend`}
              icon={Eye}
              accent="ember"
            />
            <StatCard
              label="Campaign private pools"
              value={formatCurrency(totals.totalPoolBalance)}
              detail="Across all campaigns, after published and internal expenses"
              icon={Wallet}
              accent="ice"
            />
            <StatCard
              label="Direct Fund available"
              value={formatCurrency(directFund.available)}
              detail={`${formatCurrency(directFund.grantsTotal)} granted to vetted organizations`}
              icon={HandCoins}
              accent="sand"
            />
          </div>
        </div>
      </section>

      <section className="container-page pt-12">
        <SectionHeading
          reveal
          eyebrow="Money rules"
          title="Every fee and split, stated up front."
          description="Donations and ad views follow fixed rules. Platform revenue is reported separately from money that reaches campaigns and vetted organizations."
        />
        <div className="stagger-in mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              title: "Campaign gift",
              split: "95% / 5%",
              body: "95% goes straight into that campaign's private pool for its head organizer. 5% supports WarmConnect.",
              icon: Sparkles,
            },
            {
              title: "Direct Fund gift",
              split: "85% / 15%",
              body: "85% goes to the WarmConnect Direct Fund for grants to vetted organizations. 15% supports the platform.",
              icon: HandCoins,
            },
            {
              title: "Campaign ad view",
              split: "97% / 3%",
              body: "97% of each qualified view's prepaid cost is credited to that campaign's private pool. 3% supports WarmConnect.",
              icon: Eye,
            },
            {
              title: "Homepage Direct ad view",
              split: "97% / 3%",
              body: "97% of each qualified Direct Fund placement view is credited to the Direct Fund. 3% supports WarmConnect.",
              icon: Globe2,
            },
          ].map((rule, index) => {
            const Icon = rule.icon;
            const tones = [
              "from-pine-100 to-pine-200/80 text-pine-700 ring-pine-200",
              "from-ember-100 to-ember-200/80 text-ember-700 ring-ember-200",
              "from-sky-100 to-sky-200/80 text-sky-700 ring-sky-200",
              "from-gold-100 to-gold-200/70 text-gold-700 ring-gold-200",
            ];
            return (
              <Card key={rule.title} className="card-interactive group bg-gradient-to-br from-white to-cream/25 p-5 hover:border-pine-300">
                <div className="flex items-start justify-between gap-3">
                  <span className={`icon-tile h-9 w-9 rounded-lg bg-gradient-to-br ring-1 ${tones[index % tones.length]}`}>
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="rounded-full border border-pine-200/80 bg-pine-50 px-2 py-0.5 font-mono text-[13px] font-semibold text-pine-700 shadow-paper">
                    {rule.split}
                  </span>
                </div>
                <h3 className="mt-3 text-[14px] font-semibold text-ink">{rule.title}</h3>
                <p className="mt-1.5 text-[12px] leading-5 text-ink-muted">{rule.body}</p>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="container-page pt-12">
        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <Card data-reveal="left">
            <CardHeader
              title="Monthly impact"
              description="Last 6 months of contributions, recipient ad funding, published expenses and Direct Fund grants."
              action={<Badge tone="info">USD</Badge>}
            />
            <CardBody className="pt-4">
              <div
                className="h-[250px] w-full"
                role="img"
                aria-label="Bar chart of monthly contributions, ad funding, published expenses and grants"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyChartData} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ECEEEA" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 10, fill: "#6B756F" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 9, fill: "#6B756F" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid #E4E6E2",
                        fontSize: 11,
                        boxShadow: "0 8px 24px rgba(20,32,27,0.08)",
                      }}
                      formatter={(value) => formatCurrency(Number(value))}
                    />
                    <Bar dataKey="Contributions" stackId="in" fill="#14382B" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="Campaign ads (97%)" stackId="in" fill="#5C8A73" />
                    <Bar dataKey="Direct ads (97%)" stackId="in" fill="#8AA8B8" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="Expenses" fill="#C4712A" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="Grants" fill="#E7AE77" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[10px] text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm bg-[#14382B]" aria-hidden="true" />
                  Contributions
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm bg-[#5C8A73]" aria-hidden="true" />
                  Campaign ad funding (97%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm bg-[#8AA8B8]" aria-hidden="true" />
                  Direct ad funding (97%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm bg-[#C4712A]" aria-hidden="true" />
                  Published expenses
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm bg-[#E7AE77]" aria-hidden="true" />
                  Direct grants
                </span>
              </div>
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-[11px]">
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
                    {series.map((point) => (
                      <tr key={point.key} className="border-b border-sand/60 last:border-0">
                        <td className="py-2 pr-3 font-medium text-ink">{point.label}</td>
                        <td className="py-2 pr-3 text-right text-ink">
                          {formatCurrency(point.contributions)}
                        </td>
                        <td className="py-2 pr-3 text-right text-pine-700">
                          {formatCurrency(point.campaignAdFunding)}
                        </td>
                        <td className="py-2 pr-3 text-right text-pine-700">
                          {formatCurrency(point.directAdFunding)}
                        </td>
                        <td className="py-2 pr-3 text-right text-ink">
                          {formatCurrency(point.expenses)}
                        </td>
                        <td className="py-2 pr-3 text-right text-ink">
                          {formatCurrency(point.grants)}
                        </td>
                        <td className="py-2 text-right text-ink-muted">{point.views}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardBody>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader
                title="Published expenses by category"
                description="Only expenses published by head organizers with a receipt reference appear here."
              />
              <CardBody className="pt-4">
                {spendByCategory.length && totalExpensesPublished > 0 ? (
                  <div className="grid gap-4 sm:grid-cols-[150px_1fr] sm:items-center">
                    <div
                      className="mx-auto h-[150px] w-[150px]"
                      role="img"
                      aria-label="Pie chart of published expenses by category"
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={spendByCategory}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={38}
                            outerRadius={66}
                            paddingAngle={2}
                          >
                            {spendByCategory.map((entry, index) => (
                              <Cell key={entry.name} fill={pieColors[index % pieColors.length]} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              borderRadius: 12,
                              border: "1px solid #E4E6E2",
                              fontSize: 11,
                            }}
                            formatter={(value) => formatCurrency(Number(value))}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <ul className="space-y-2 text-[11.5px]">
                      {spendByCategory.map((entry, index) => (
                        <li key={entry.name} className="flex items-center justify-between gap-3">
                          <span className="inline-flex items-center gap-2 text-ink-600">
                            <span
                              className="h-2.5 w-2.5 rounded-sm"
                              style={{ background: pieColors[index % pieColors.length] }}
                              aria-hidden="true"
                            />
                            {entry.name}
                          </span>
                          <span className="font-semibold text-ink">
                            {formatCurrency(entry.value)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <EmptyState
                    icon={ReceiptText}
                    compact
                    title="No published expenses yet"
                    description="When a head organizer publishes a campaign expense with a receipt reference, it appears here."
                  />
                )}
                <Link
                  to="/campaigns"
                  className="mt-4 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-pine-700 hover:underline"
                >
                  See campaign pool balances
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Platform revenue"
                description="The 5% campaign fee, 15% Direct Fund fee and 3% ad share combined."
                action={<Badge tone="neutral">{formatCurrency(platform.total)} total</Badge>}
              />
              <CardBody className="pt-4">
                <dl className="space-y-2.5 text-[12px]">
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-sand bg-cream/40 p-3">
                    <dt className="text-ink-muted">Campaign donation fees (5%)</dt>
                    <dd className="font-semibold text-ink">
                      {formatCurrency(platform.campaignFees)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-sand bg-cream/40 p-3">
                    <dt className="text-ink-muted">Direct Fund donation fees (15%)</dt>
                    <dd className="font-semibold text-ink">{formatCurrency(platform.directFees)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-sand bg-cream/40 p-3">
                    <dt className="text-ink-muted">Ad platform share (3%)</dt>
                    <dd className="font-semibold text-ink">{formatCurrency(platform.adPlatform)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-pine-700/15 bg-pine-50 p-3">
                    <dt className="font-semibold text-ink">Total platform revenue</dt>
                    <dd className="font-semibold text-pine-700">{formatCurrency(platform.total)}</dd>
                  </div>
                </dl>
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Direct Fund ledger totals"
                description="Donations at 85% and homepage ad funding at 97%, less grants."
              />
              <CardBody className="pt-4">
                <dl className="grid grid-cols-2 gap-3 text-[11.5px]">
                  <div className="rounded-xl border border-sand bg-cream/40 p-3">
                    <dt className="text-ink-muted">Net donations (85%)</dt>
                    <dd className="mt-1 font-semibold text-ink">
                      {formatCurrency(directFund.netDonations)}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-sand bg-cream/40 p-3">
                    <dt className="text-ink-muted">Ad funding (97%)</dt>
                    <dd className="mt-1 font-semibold text-pine-700">
                      {formatCurrency(directFund.adRevenue)}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-sand bg-cream/40 p-3">
                    <dt className="text-ink-muted">Grants paid</dt>
                    <dd className="mt-1 font-semibold text-ink">
                      {formatCurrency(directFund.grantsTotal)}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-sand bg-cream/40 p-3">
                    <dt className="text-ink-muted">Available</dt>
                    <dd className="mt-1 font-semibold text-pine-700">
                      {formatCurrency(directFund.available)}
                    </dd>
                  </div>
                </dl>
                <p className="mt-3 flex items-start gap-1.5 text-[10.5px] leading-5 text-ink-muted">
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-700"
                    aria-hidden="true"
                  />
                  {directFund.views.toLocaleString("en-US")} qualified homepage view
                  {directFund.views === 1 ? "" : "s"} have credited the Direct Fund in this demo.
                </p>
              </CardBody>
            </Card>
          </div>
        </div>
      </section>

      <section className="container-page pt-14">
        <SectionHeading
          reveal
          eyebrow="Campaign transparency"
          title="Where each campaign stands."
          description="Gross campaign donations, 97% ad funding added to each private pool, published and internal expenses, and the balance left to spend."
        />
        <div className="stagger-in mt-7 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {campaignRows.map(({ campaign, stats }) => (
            <Card key={campaign.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[15px] font-semibold leading-snug tracking-[-0.01em] text-ink">
                  {campaign.title}
                </h3>
                <Badge tone={campaign.status === "active" ? "success" : "neutral"} dot>
                  {campaign.status}
                </Badge>
              </div>
              <p className="mt-1 text-[11px] text-ink-muted">
                {campaign.organizationName} · {campaign.location}
              </p>
              <Progress
                value={stats.progress}
                className="mt-4"
                size="sm"
                label={`${campaign.title} progress`}
              />
              <div className="mt-2 flex items-center justify-between text-[10.5px] text-ink-muted">
                <span>{stats.progress}% of {formatCurrency(campaign.targetAmount)} goal</span>
                <span>Closes {formatDate(campaign.closesAt)}</span>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-2.5 border-t border-sand pt-4 text-[11.5px]">
                <div>
                  <dt className="text-ink-muted">Gross donations</dt>
                  <dd className="mt-0.5 font-semibold text-ink">
                    {formatCurrency(stats.grossRaised)}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Ad funding (97%)</dt>
                  <dd className="mt-0.5 font-semibold text-pine-700">
                    {formatCurrency(stats.adRevenue)}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Expenses recorded</dt>
                  <dd className="mt-0.5 font-semibold text-ink">{formatCurrency(stats.spent)}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Private pool balance</dt>
                  <dd className="mt-0.5 font-semibold text-pine-700">
                    {formatCurrency(stats.poolBalance)}
                  </dd>
                </div>
              </dl>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <ButtonLink to={`/campaigns/${campaign.id}`} size="sm" variant="outline">
                  View campaign
                </ButtonLink>
                <span className="text-[10px] text-ink-muted">
                  {stats.views} qualified ad view{stats.views === 1 ? "" : "s"}
                </span>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="container-page pt-14">
        <Card data-reveal="up">
          <CardHeader
            title="Public ledger & activity"
            description="Every published contribution, ad funding batch, published campaign expense and Direct Fund grant, plus the audit trail of public actions."
            action={
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={tab === "ledger" ? downloadLedger : downloadActivity}
                  leadingIcon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Download {tab === "ledger" ? "ledger" : "activity"} CSV
                </Button>
              </div>
            }
          />
          <CardBody className="pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-4">
              <div className="segmented flex gap-1" role="tablist" aria-label="Transparency views">
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "ledger"}
                  onClick={() => setTab("ledger")}
                  className={`segmented-btn inline-flex items-center gap-1.5 ${
                    tab === "ledger" ? "segmented-btn-active" : ""
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  Public ledger ({ledger.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "activity"}
                  onClick={() => setTab("activity")}
                  className={`segmented-btn inline-flex items-center gap-1.5 ${
                    tab === "activity" ? "segmented-btn-active" : ""
                  }`}
                >
                  <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                  Activity log ({publicActivity.length})
                </button>
              </div>
              {tab === "ledger" ? (
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter ledger by type">
                  {ledgerTypeOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={ledgerType === option.value}
                      onClick={() => {
                        setLedgerType(option.value);
                        setShowAllLedger(false);
                      }}
                      className={`rounded-full border px-3 py-1 text-[10.5px] font-semibold shadow-paper transition-all duration-200 hover:-translate-y-px active:translate-y-0 ${
                        ledgerType === option.value
                          ? "border-pine-600/40 bg-gradient-to-b from-pine-50 to-pine-100 text-pine-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_2px_6px_-3px_rgba(20,32,27,0.25)]"
                          : "border-sand bg-white text-ink-600 hover:border-pine-300 hover:text-pine-700"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            {tab === "ledger" ? (
              filteredLedger.length ? (
                <>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[880px] text-left text-[11.5px]">
                      <thead>
                        <tr className="border-b border-sand text-[9.5px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                          <th className="pb-2.5 pr-3">Date</th>
                          <th className="pb-2.5 pr-3">Type</th>
                          <th className="pb-2.5 pr-3">Reference</th>
                          <th className="pb-2.5 pr-3">Description</th>
                          <th className="pb-2.5 pr-3">Recipient</th>
                          <th className="pb-2.5 pr-3">Status</th>
                          <th className="pb-2.5 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleLedger.map((row) => (
                          <tr
                            key={`${row.reference}-${row.date}-${row.amount}`}
                            className="border-b border-sand/70 last:border-0"
                          >
                            <td className="whitespace-nowrap py-2.5 pr-3 text-ink-muted">
                              {formatDate(row.date)}
                            </td>
                            <td className="whitespace-nowrap py-2.5 pr-3">
                              <Badge tone={ledgerTypeTones[row.type] ?? "neutral"}>
                                {row.type}
                              </Badge>
                            </td>
                            <td className="whitespace-nowrap py-2.5 pr-3 font-mono text-[10.5px] text-ink-muted">
                              {row.reference}
                            </td>
                            <td className="max-w-[340px] py-2.5 pr-3 text-ink-600">
                              {row.description}
                            </td>
                            <td className="py-2.5 pr-3 font-medium text-ink">{row.recipient}</td>
                            <td className="whitespace-nowrap py-2.5 pr-3 text-ink-muted">
                              {row.status}
                            </td>
                            <td
                              className={
                                row.amount < 0
                                  ? "whitespace-nowrap py-2.5 text-right font-semibold text-ember-600"
                                  : "whitespace-nowrap py-2.5 text-right font-semibold text-pine-700"
                              }
                            >
                              {row.amount < 0 ? "−" : "+"}
                              {formatCurrency(Math.abs(row.amount))}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {filteredLedger.length > 12 ? (
                    <div className="mt-4 text-center">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setShowAllLedger((value) => !value)}
                      >
                        {showAllLedger
                          ? "Show fewer entries"
                          : `Show all ${filteredLedger.length} entries`}
                      </Button>
                    </div>
                  ) : null}
                </>
              ) : (
                <div className="mt-5">
                  <EmptyState
                    icon={FileText}
                    compact
                    title="No ledger entries for this filter"
                    description="Try another entry type or reset the filter to see everything."
                    action={
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setLedgerType("all")}
                      >
                        Show all entries
                      </Button>
                    }
                  />
                </div>
              )
            ) : publicActivity.length ? (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-[11.5px]">
                  <thead>
                    <tr className="border-b border-sand text-[9.5px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                      <th className="pb-2.5 pr-3">When</th>
                      <th className="pb-2.5 pr-3">Actor</th>
                      <th className="pb-2.5 pr-3">Action</th>
                      <th className="pb-2.5 pr-3">Detail</th>
                      <th className="pb-2.5">Area</th>
                    </tr>
                  </thead>
                  <tbody>
                    {publicActivity.slice(0, 60).map((event) => (
                      <tr key={event.id} className="border-b border-sand/70 last:border-0">
                        <td className="whitespace-nowrap py-2.5 pr-3 text-ink-muted">
                          {formatDateTime(event.at)}
                        </td>
                        <td className="whitespace-nowrap py-2.5 pr-3 font-medium text-ink">
                          {event.actor}
                        </td>
                        <td className="whitespace-nowrap py-2.5 pr-3 font-semibold text-pine-700">
                          {event.action}
                        </td>
                        <td className="max-w-[420px] py-2.5 pr-3 text-ink-600">{event.detail}</td>
                        <td className="whitespace-nowrap py-2.5">
                          <Badge tone="neutral">{event.entity}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {publicActivity.length > 60 ? (
                  <p className="mt-3 text-[10.5px] text-ink-muted">
                    Showing the 60 most recent public events. Download the CSV for the full log.
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="mt-5">
                <EmptyState
                  icon={Activity}
                  compact
                  title="No public activity yet"
                  description="Public actions such as approved expenses, grants and qualified ad views appear here."
                />
              </div>
            )}

            <p className="mt-4 flex items-start gap-1.5 text-[10.5px] leading-5 text-ink-muted">
              <ShieldCheck
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-600"
                aria-hidden="true"
              />
              Only published campaign expenses appear in the public ledger. Private pool records
              without a receipt reference stay visible to the campaign's head organizer only.
            </p>
          </CardBody>
        </Card>
      </section>

      {recentActivity.length ? (
        <section className="container-page pt-10">
          <Card className="surface-color p-5 shadow-soft hover:shadow-lift sm:p-6" data-reveal="up">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="eyebrow">Latest published activity</p>
                <h2 className="mt-1.5 text-[18px] font-semibold tracking-[-0.015em] text-ink">
                  What just changed in the ledger.
                </h2>
              </div>
              <Layers className="h-5 w-5 text-pine-700" aria-hidden="true" />
            </div>
            <ul className="mt-4 grid gap-3 md:grid-cols-2">
              {recentActivity.map((event) => (
                <li
                  key={event.id}
                  className="interactive-tile rounded-xl border border-sand bg-gradient-to-r from-cream/50 to-white px-3.5 py-3 shadow-paper hover:border-ember-200"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[12px] font-semibold text-ink">{event.action}</p>
                    <span className="text-[10px] text-ink-muted">{formatDateTime(event.at)}</span>
                  </div>
                  <p className="mt-1 text-[11.5px] leading-5 text-ink-600">{event.detail}</p>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      ) : null}

      <section className="container-page pt-10">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl2 border border-sand bg-gradient-to-r from-cream via-ember-50/60 to-pine-50/60 px-5 py-4 shadow-paper">
          <p className="flex items-center gap-2 text-[11.5px] leading-5 text-ink-600">
            <BarChart3 className="h-4 w-4 shrink-0 text-pine-700" aria-hidden="true" />
            All figures are generated from fictional sample records stored in your browser only.
          </p>
          <ButtonLink to="/organizers/apply" size="sm" variant="outline">
            Apply to run a campaign
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}
