import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Globe2,
  History,
  Info,
  Layers,
  Leaf,
  MapPin,
  Package,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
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
import {
  EXPENDITURE_CATEGORY_LABELS,
  VERIFICATION_META,
} from "../lib/constants";
import {
  campaignStats,
  computeTotals,
  expenditureByCategory,
  monthlySeries,
  publicLedger,
  seriesToRows,
} from "../lib/selectors";
import { downloadFile, formatCurrency, formatDate, toCsv } from "../lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  DemoBadge,
  EmptyState,
  Progress,
  SectionHeading,
} from "../components/ui";

type Tab = "contributions" | "expenditure" | "distributions" | "audit";

const tabLabels: Record<Tab, string> = {
  contributions: "Contributions",
  expenditure: "Expenditure",
  distributions: "Distributions",
  audit: "Audit trail",
};

const pieColors = ["#14213D", "#E8632F", "#8AA8B8", "#5C7A66", "#C9A227"];

function maskName(name: string): string {
  const [first, ...rest] = name.trim().split(/\s+/);
  if (!first) return "Supporter";
  const lastInitial = rest.length ? ` ${rest[rest.length - 1].charAt(0).toUpperCase()}.` : "";
  return `${first}${lastInitial}`;
}

export function TransparencyPage() {
  const { db } = useStore();
  const { success } = useToast();
  const [tab, setTab] = useState<Tab>("contributions");
  const [showAll, setShowAll] = useState(false);

  const totals = useMemo(() => computeTotals(db, true), [db]);
  const series = useMemo(() => monthlySeries(db, 6, true), [db]);
  const spendByCategory = useMemo(
    () =>
      expenditureByCategory(db, true).map((row) => ({
        name: EXPENDITURE_CATEGORY_LABELS[row.name] ?? row.name,
        value: row.value,
      })),
    [db],
  );
  const ledger = useMemo(() => publicLedger(db), [db]);
  const verification = VERIFICATION_META[db.organization.status];

  const contributions = useMemo(
    () =>
      [...db.donations]
        .filter(
          (donation) =>
            donation.published && donation.type === "monetary" && donation.status === "completed",
        )
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [db.donations],
  );
  const expenditures = useMemo(
    () => [...db.expenditures].filter((record) => record.published).sort((a, b) => b.date.localeCompare(a.date)),
    [db.expenditures],
  );
  const distributions = useMemo(
    () => [...db.distributions].filter((record) => record.published).sort((a, b) => b.date.localeCompare(a.date)),
    [db.distributions],
  );
  const audit = useMemo(
    () => [...db.activity].filter((event) => event.published).sort((a, b) => b.at.localeCompare(a.at)),
    [db.activity],
  );
  const campaignRows = useMemo(
    () =>
      db.campaigns
        .filter((campaign) => campaign.published)
        .map((campaign) => ({
          campaign,
          stats: campaignStats(db, campaign),
          requests: db.requests.filter((request) => request.campaignId === campaign.id).length,
        })),
    [db],
  );

  function downloadBudget() {
    const date = new Date().toISOString().slice(0, 10);
    const rows: (string | number)[][] = [
      ["WarmConnect — public demo transparency report"],
      ["Generated", new Date().toISOString()],
      ["Data mode", "Local demo — all records are fictional sample data"],
      ["Organizer verification", verification.label],
      [],
      ["Summary", "Amount (USD)"],
      ["Contributions recorded", totals.contributions],
      ["Published expenditure", totals.expenditure],
      ["Remaining funds", totals.remaining],
      ["Items purchased", totals.itemsPurchased],
      ["Items distributed", totals.itemsDistributed],
      ["Requests fulfilled", totals.requestsFulfilled],
      ["Active campaigns", totals.activeCampaigns],
      [],
      ["Ledger"],
      ["Date", "Type", "Reference", "Description", "Campaign", "Amount (USD)", "Status"],
      ...ledger.map((row) => [
        row.date,
        row.type,
        row.reference,
        row.description,
        row.campaign,
        row.amount,
        row.status,
      ]),
    ];
    downloadFile(`warmconnect-demo-transparency-${date}.csv`, toCsv(rows));
    success("Report downloaded", "The full published ledger has been exported as a CSV.");
  }

  function downloadMonthly() {
    const date = new Date().toISOString().slice(0, 10);
    downloadFile(`warmconnect-demo-monthly-${date}.csv`, toCsv(seriesToRows(series)));
    success("Monthly report downloaded", "Six months of demo figures exported as a CSV.");
  }

  function downloadDistributions() {
    const date = new Date().toISOString().slice(0, 10);
    const rows: (string | number)[][] = [
      ["Date", "Reference", "Campaign", "Location", "Items", "Quantity", "Proof reference", "Status"],
      ...distributions.map((record) => [
        record.date,
        record.reference,
        db.campaigns.find((campaign) => campaign.id === record.campaignId)?.title ?? "General relief",
        record.location,
        record.items.map((item) => item.name).join("; "),
        record.items.reduce((sum, item) => sum + item.quantity, 0),
        record.proofRef,
        record.status,
      ]),
    ];
    downloadFile(`warmconnect-demo-distributions-${date}.csv`, toCsv(rows));
    success("Distribution report downloaded", "Published delivery records exported as a CSV.");
  }

  function changeTab(next: Tab) {
    setTab(next);
    setShowAll(false);
  }

  const visibleContributions = showAll ? contributions : contributions.slice(0, 7);
  const visibleExpenditures = showAll ? expenditures : expenditures.slice(0, 7);
  const visibleDistributions = showAll ? distributions : distributions.slice(0, 7);
  const visibleAudit = showAll ? audit : audit.slice(0, 8);

  const stats = [
    { label: "Contributions recorded", value: formatCurrency(totals.contributions), icon: TrendingUp, tone: "text-ink" },
    { label: "Published expenditure", value: formatCurrency(totals.expenditure), icon: ReceiptText, tone: "text-ink" },
    { label: "Remaining relief funds", value: formatCurrency(totals.remaining), icon: ShieldCheck, tone: "text-ember-600" },
    { label: "Items purchased", value: totals.itemsPurchased.toLocaleString("en-US"), icon: Package, tone: "text-ink" },
    { label: "Items distributed", value: totals.itemsDistributed.toLocaleString("en-US"), icon: Leaf, tone: "text-pine-600" },
    { label: "Requests fulfilled", value: String(totals.requestsFulfilled), icon: CheckCircle2, tone: "text-ink" },
  ];

  return (
    <div className="pb-16">
      <section className="border-b border-sand/80 bg-cream/40">
        <div className="container-page grid gap-10 py-12 sm:py-16 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="eyebrow">Public transparency</p>
              <DemoBadge label="All figures are sample data" />
            </div>
            <h1 className="mt-4 max-w-2xl font-display text-[40px] font-semibold leading-[1.04] tracking-[-0.03em] text-ink sm:text-[50px]">
              Every dollar, accounted for.
            </h1>
            <p className="mt-4 max-w-xl text-[14.5px] leading-7 text-ink-600">
              Contributions, purchases, deliveries and decisions are recorded in one plain-language
              ledger. Use this page to follow the money, see what was bought and check what reached
              the community.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <Button
                variant="primary"
                onClick={downloadBudget}
                leadingIcon={<Download className="h-4 w-4" aria-hidden="true" />}
              >
                Download full report (CSV)
              </Button>
              <Button
                variant="outline"
                onClick={downloadMonthly}
                leadingIcon={<BarChart3 className="h-4 w-4" aria-hidden="true" />}
              >
                Monthly figures (CSV)
              </Button>
            </div>
            <p className="mt-4 flex items-start gap-1.5 text-[10.5px] leading-5 text-ink-muted">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Reports download from your browser's local demo records. No data is sent anywhere.
            </p>
          </div>

          <div className="rounded-[28px] border border-sand bg-white p-5 shadow-soft sm:p-6">
            <div className="flex items-center justify-between gap-3 border-b border-sand pb-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                Organizer verification
              </p>
              <Badge tone={verification.tone} dot>
                {verification.label}
              </Badge>
            </div>
            <div className="mt-4 flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ice-50 text-ice-600">
                <Globe2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[14px] font-semibold text-ink">{db.organization.name}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-ink-muted">
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  {db.organization.location}
                </p>
              </div>
            </div>
            <p className="mt-3 text-[11.5px] leading-6 text-ink-600">{verification.description}</p>
            <div className="mt-3 rounded-xl bg-cream/70 p-3">
              <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-ink-muted">Audit note</p>
              <p className="mt-1 text-[10.5px] leading-5 text-ink-600">{db.organization.auditNote}</p>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-sand pt-3">
              <p className="text-[10px] text-ink-muted">
                Status checked against the ledger at {formatDate(new Date().toISOString())}
              </p>
              <Link to="#verification" className="shrink-0 text-[10.5px] font-semibold text-ember-600 hover:underline">
                What this means
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page -mt-px">
        <div className="mt-8 rounded-2xl border border-amber-200 bg-[#FFFBF3] p-4">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
            <div>
              <p className="text-[11.5px] font-semibold text-ink">This is a demonstration ledger.</p>
              <p className="mt-0.5 text-[11px] leading-5 text-ink-600">
                WarmConnect Collective is a fictional organizer. Every contribution, expense,
                distribution and status shown is generated sample data stored in your browser. The
                figures are internally consistent so you can test the workflows — they are not real
                charitable accounts.
              </p>
            </div>
            <Link to="#verification" className="ml-auto hidden shrink-0 text-[10.5px] font-semibold text-ember-600 hover:underline sm:block">
              Verification policy
            </Link>
          </div>
        </div>

        <section aria-label="Financial summary" className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="rounded-2xl border border-sand bg-white p-4 shadow-soft">
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cream text-ink-muted">
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <DemoBadge label="Demo" className="border-transparent bg-transparent px-0 text-[8px]" />
                </div>
                <p className={`mt-3 font-display text-[24px] font-semibold leading-none tracking-tight ${stat.tone}`}>
                  {stat.value}
                </p>
                <p className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.07em] text-ink-muted">
                  {stat.label}
                </p>
              </div>
            );
          })}
        </section>

        <div className="mt-3 flex flex-col items-start justify-between gap-2 rounded-xl border border-sand/80 bg-white/60 px-4 py-2.5 text-[10.5px] text-ink-muted sm:flex-row sm:items-center">
          <p>
            Remaining funds = contributions recorded − published expenditure. Active campaigns:{" "}
            <span className="font-semibold text-ink">{totals.activeCampaigns}</span> · Supporters:{" "}
            <span className="font-semibold text-ink">{totals.donors}</span> · Pending requests:{" "}
            <span className="font-semibold text-ink">{totals.pendingRequests}</span>
          </p>
          <button type="button" onClick={downloadBudget} className="inline-flex shrink-0 items-center gap-1 font-semibold text-ember-600 hover:underline">
            <Download className="h-3 w-3" aria-hidden="true" />
            Export ledger
          </button>
        </div>

        <section className="mt-10">
          <SectionHeading
            eyebrow="Monthly view"
            title="Six months, side by side."
            description="Contributions and published expenditure by month, based solely on the records in this demo workspace."
            action={
              <Button variant="ghost" size="sm" onClick={downloadMonthly} leadingIcon={<Download className="h-3.5 w-3.5" />}>
                Download CSV
              </Button>
            }
          />
          <div className="mt-6 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <Card className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[12.5px] font-semibold text-ink">Contributions vs. expenditure</p>
                  <p className="text-[10px] text-ink-muted">USD · published demo records</p>
                </div>
                <div className="flex items-center gap-3 text-[9.5px] text-ink-muted">
                  <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-ember-500" /> Contributions</span>
                  <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-ink/25" /> Expenditure</span>
                </div>
              </div>
              <div className="mt-4 h-[250px] w-full" role="img" aria-label="Bar chart of monthly contributions and expenditure">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={series} margin={{ top: 8, right: 4, left: -18, bottom: 0 }} barGap={2}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EAE3D6" />
                    <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#6B7280" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 9, fill: "#6B7280" }} axisLine={false} tickLine={false} tickFormatter={(value) => `$${Math.round(Number(value) / 1000)}k`} />
                    <Tooltip
                      cursor={{ fill: "rgba(20,33,61,0.03)" }}
                      contentStyle={{ borderRadius: 12, border: "1px solid #EAE3D6", fontSize: 11, boxShadow: "0 8px 24px rgba(20,33,61,0.08)" }}
                      formatter={(value) => formatCurrency(Number(value))}
                    />
                    <Bar dataKey="contributions" name="Contributions" fill="#E8632F" radius={[4, 4, 0, 0]} maxBarSize={26} />
                    <Bar dataKey="expenditure" name="Expenditure" fill="#C8CDD6" radius={[4, 4, 0, 0]} maxBarSize={26} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[12.5px] font-semibold text-ink">Where the money went</p>
                  <p className="text-[10px] text-ink-muted">Published expenditure by category</p>
                </div>
                <DemoBadge label="Demo" />
              </div>
              <div className="mt-2 flex flex-col items-center gap-2 sm:flex-row lg:flex-col xl:flex-row">
                <div className="h-[170px] w-full max-w-[200px]" role="img" aria-label="Donut chart of expenditure by category">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={spendByCategory} dataKey="value" nameKey="name" innerRadius={48} outerRadius={72} paddingAngle={2} stroke="none">
                        {spendByCategory.map((entry, index) => (
                          <Cell key={entry.name} fill={pieColors[index % pieColors.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ borderRadius: 12, border: "1px solid #EAE3D6", fontSize: 11 }}
                        formatter={(value) => formatCurrency(Number(value))}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="w-full space-y-1.5">
                  {spendByCategory.map((entry, index) => (
                    <li key={entry.name} className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="flex min-w-0 items-center gap-1.5 text-ink-600">
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: pieColors[index % pieColors.length] }} />
                        <span className="truncate">{entry.name}</span>
                      </span>
                      <span className="shrink-0 font-semibold text-ink">{formatCurrency(entry.value)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-3 border-t border-sand pt-2 text-[9.5px] leading-4 text-ink-muted">
                Total published expenditure: <span className="font-semibold text-ink">{formatCurrency(totals.expenditure)}</span>
              </div>
            </Card>
          </div>
        </section>

        <section className="mt-10">
          <SectionHeading
            eyebrow="Campaign breakdown"
            title="Follow each campaign to its essentials."
            description="Raised amounts are calculated from completed monetary contributions. Spent amounts include only published expenditure records."
            action={
              <ButtonLink to="/campaigns" variant="outline" size="sm">
                View campaigns
              </ButtonLink>
            }
          />
          <div className="mt-5 overflow-hidden rounded-2xl border border-sand bg-white shadow-soft">
            <div className="overflow-x-auto">
              <table className="table-shell min-w-[760px]">
                <thead>
                  <tr>
                    <th>Campaign</th>
                    <th>Status</th>
                    <th className="text-right">Raised</th>
                    <th className="text-right">Published spend</th>
                    <th className="text-right">Balance</th>
                    <th>Progress</th>
                    <th className="text-right">Items out</th>
                  </tr>
                </thead>
                <tbody>
                  {campaignRows.map(({ campaign, stats: campaignData }) => (
                    <tr key={campaign.id}>
                      <td>
                        <Link to={`/campaigns/${campaign.id}`} className="group inline-flex items-center gap-1 font-semibold text-ink hover:text-ember-600">
                          {campaign.title}
                          <ArrowUpRight className="h-3 w-3 opacity-0 transition group-hover:opacity-100" aria-hidden="true" />
                        </Link>
                        <p className="mt-0.5 text-[10px] text-ink-muted">{campaign.location}</p>
                      </td>
                      <td>
                        <Badge tone={campaign.status === "active" ? "success" : "neutral"}>
                          {campaign.status === "active" ? "Active" : campaign.status === "completed" ? "Closed" : "Paused"}
                        </Badge>
                      </td>
                      <td className="text-right font-semibold text-ink">{formatCurrency(campaignData.raised)}</td>
                      <td className="text-right text-ink-600">{formatCurrency(campaignData.spent)}</td>
                      <td className="text-right font-semibold text-ember-600">{formatCurrency(campaignData.balance)}</td>
                      <td>
                        <div className="flex w-28 items-center gap-2">
                          <Progress value={campaignData.progress} className="flex-1" />
                          <span className="w-7 text-right text-[10px] font-semibold text-ink-muted">{campaignData.progress}%</span>
                        </div>
                      </td>
                      <td className="text-right text-ink-600">{campaignData.itemsDistributed.toLocaleString("en-US")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sand bg-cream/40 px-4 py-2.5 text-[9.5px] text-ink-muted">
              <span>{campaignRows.length} campaigns in the demo · figures update when organizers record spending.</span>
              <span className="font-semibold text-ink">Tax receipts: not applicable in this demo</span>
            </div>
          </div>
        </section>

        <section className="mt-10">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow="Recorded history"
              title="The public ledger."
              description="A traceable trail of contributions, purchases, deliveries and organizer decisions. Donor contact details are never published."
            />
            <Button variant="outline" size="sm" onClick={downloadBudget} leadingIcon={<Download className="h-3.5 w-3.5" />}>
              Export all
            </Button>
          </div>

          <div className="mt-5 overflow-hidden rounded-2xl border border-sand bg-white shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand px-3 pt-3 sm:px-4">
              <div className="flex flex-wrap gap-1" role="tablist" aria-label="Ledger categories">
                {(Object.keys(tabLabels) as Tab[]).map((item) => (
                  <button
                    key={item}
                    role="tab"
                    aria-selected={tab === item}
                    onClick={() => changeTab(item)}
                    className={`rounded-t-lg px-3 py-2.5 text-[11.5px] font-semibold transition ${
                      tab === item ? "border-b-2 border-ember-500 text-ink" : "border-b-2 border-transparent text-ink-muted hover:text-ink"
                    }`}
                  >
                    {tabLabels[item]}
                    <span className="ml-1.5 text-[9.5px] font-medium text-ink-muted">
                      {item === "contributions"
                        ? contributions.length
                        : item === "expenditure"
                          ? expenditures.length
                          : item === "distributions"
                            ? distributions.length
                            : audit.length}
                    </span>
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 pb-2">
                <DemoBadge label="Demo records" />
                {tab === "distributions" ? (
                  <Button size="sm" variant="ghost" onClick={downloadDistributions} leadingIcon={<Download className="h-3 w-3" />}>
                    CSV
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="overflow-x-auto">
              {tab === "contributions" ? (
                <table className="table-shell min-w-[740px]">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Reference</th>
                      <th>Supporter</th>
                      <th>Campaign</th>
                      <th>Purpose</th>
                      <th className="text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleContributions.map((donation) => (
                      <tr key={donation.id}>
                        <td className="whitespace-nowrap text-ink-muted">{formatDate(donation.createdAt)}</td>
                        <td className="whitespace-nowrap font-mono text-[10px] text-ink-muted">{donation.reference}</td>
                        <td className="font-medium text-ink">{maskName(donation.donorName)}</td>
                        <td className="max-w-[210px] truncate text-ink-600">
                          {db.campaigns.find((campaign) => campaign.id === donation.campaignId)?.title ?? "General fund"}
                        </td>
                        <td className="max-w-[220px] truncate text-ink-muted">{donation.purpose}</td>
                        <td className="text-right font-semibold text-ink">{formatCurrency(donation.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : null}

              {tab === "expenditure" ? (
                <table className="table-shell min-w-[760px]">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Reference</th>
                      <th>Vendor</th>
                      <th>Category</th>
                      <th>Campaign</th>
                      <th>Description</th>
                      <th className="text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleExpenditures.map((record) => (
                      <tr key={record.id}>
                        <td className="whitespace-nowrap text-ink-muted">{formatDate(record.date)}</td>
                        <td className="whitespace-nowrap font-mono text-[10px] text-ink-muted">{record.reference}</td>
                        <td className="font-medium text-ink">{record.vendor}</td>
                        <td className="whitespace-nowrap">
                          <Badge>{EXPENDITURE_CATEGORY_LABELS[record.category] ?? record.category}</Badge>
                        </td>
                        <td className="max-w-[180px] truncate text-ink-muted">
                          {db.campaigns.find((campaign) => campaign.id === record.campaignId)?.title ?? "General fund"}
                        </td>
                        <td className="max-w-[240px] truncate text-ink-muted">
                          {record.description}
                          {record.itemQuantity ? ` · ${record.itemQuantity} items` : ""}
                        </td>
                        <td className="text-right font-semibold text-ink">{formatCurrency(record.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : null}

              {tab === "distributions" ? (
                <table className="table-shell min-w-[760px]">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Reference</th>
                      <th>Items delivered</th>
                      <th>Location</th>
                      <th>Campaign</th>
                      <th>Proof</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleDistributions.map((record) => (
                      <tr key={record.id}>
                        <td className="whitespace-nowrap text-ink-muted">{formatDate(record.date)}</td>
                        <td className="whitespace-nowrap font-mono text-[10px] text-ink-muted">{record.reference}</td>
                        <td className="max-w-[240px]">
                          <p className="font-medium text-ink">
                            {record.items.reduce((sum, item) => sum + item.quantity, 0)} items
                          </p>
                          <p className="truncate text-[10px] text-ink-muted">
                            {record.items.map((item) => `${item.name} ×${item.quantity}`).join(", ")}
                          </p>
                        </td>
                        <td className="text-ink-muted">{record.location}</td>
                        <td className="max-w-[170px] truncate text-ink-muted">
                          {db.campaigns.find((campaign) => campaign.id === record.campaignId)?.title ?? "General relief"}
                        </td>
                        <td className="font-mono text-[10px] text-ink-muted">{record.proofRef}</td>
                        <td>
                          <Badge tone={record.status === "verified" ? "success" : "amber"} dot>
                            {record.status === "verified" ? "Verified" : "Recorded"}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : null}

              {tab === "audit" ? (
                <table className="table-shell min-w-[680px]">
                  <thead>
                    <tr>
                      <th>When</th>
                      <th>Actor</th>
                      <th>Action</th>
                      <th>Detail</th>
                      <th>Area</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleAudit.map((event) => (
                      <tr key={event.id}>
                        <td className="whitespace-nowrap text-ink-muted">{formatDate(event.at)}</td>
                        <td className="whitespace-nowrap font-medium text-ink">{event.actor}</td>
                        <td className="whitespace-nowrap text-ink-600">{event.action}</td>
                        <td className="max-w-[360px] text-[11.5px] text-ink-muted">{event.detail}</td>
                        <td>
                          <Badge className="capitalize">{event.entity}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : null}
            </div>

            {((tab === "contributions" && contributions.length === 0) ||
              (tab === "expenditure" && expenditures.length === 0) ||
              (tab === "distributions" && distributions.length === 0) ||
              (tab === "audit" && audit.length === 0)) && (
              <div className="p-6">
                <EmptyState
                  icon={FileText}
                  title="No published records yet"
                  description="When organizers publish records for this category, they will appear here."
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sand bg-cream/35 px-4 py-3">
              <p className="text-[10px] text-ink-muted">
                {showAll
                  ? "Showing all published demo records."
                  : "Showing the latest published records. Every row is sample data."}
              </p>
              <button
                type="button"
                onClick={() => setShowAll((value) => !value)}
                className="text-[11px] font-semibold text-ember-600 transition hover:text-ember-700"
              >
                {showAll ? "Show fewer" : "Show all"}
              </button>
            </div>
          </div>
        </section>

        <section className="mt-10 grid gap-4 lg:grid-cols-2">
          <Card className="p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream text-ink">
                <Layers className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-[13px] font-semibold text-ink">How the totals are calculated</h3>
                <p className="mt-1 text-[11px] leading-5 text-ink-muted">
                  Contributions include completed monetary donations only — not in-kind pledges.
                  Expenditure includes published records; remaining funds are the difference. Items
                  distributed counts published delivery lines, not purchases. There is no double
                  counting between categories.
                </p>
              </div>
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream text-ink">
                <History className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-[13px] font-semibold text-ink">What gets published</h3>
                <p className="mt-1 text-[11px] leading-5 text-ink-muted">
                  Only records explicitly marked published appear here. Requests and volunteer
                  applications remain private; their statuses are never exposed alongside a person's
                  identity. Recorded changes are retained in the audit trail.
                </p>
              </div>
            </div>
          </Card>
        </section>

        <section id="verification" className="mt-12 scroll-mt-28">
          <SectionHeading
            eyebrow="Verification & disclosure"
            title="Know exactly what is being verified."
            description="A verification badge should mean something. This legend distinguishes independently verified organizers from pending applications and demonstration data."
          />
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {(Object.keys(VERIFICATION_META) as (keyof typeof VERIFICATION_META)[]).map((key) => {
              const meta = VERIFICATION_META[key];
              const current = key === db.organization.status;
              return (
                <div
                  key={key}
                  className={`rounded-2xl border bg-white p-5 shadow-soft ${
                    current ? "border-ice-300 ring-1 ring-ice-100" : "border-sand"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={meta.tone} dot>
                      {meta.label}
                    </Badge>
                    {current ? <span className="text-[9px] font-bold uppercase tracking-[0.1em] text-ice-600">This workspace</span> : null}
                  </div>
                  <p className="mt-3 text-[11.5px] leading-6 text-ink-muted">{meta.description}</p>
                  <div className="mt-3 flex items-center gap-1.5 border-t border-sand pt-2.5 text-[9.5px] text-ink-muted">
                    {key === "verified" ? (
                      <>
                        <ShieldCheck className="h-3 w-3 text-pine-600" aria-hidden="true" />
                        Requires independent document review
                      </>
                    ) : key === "pending" ? (
                      <>
                        <Info className="h-3 w-3 text-amber-600" aria-hidden="true" />
                        Provisional — not a verified claim
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3 w-3 text-ice-600" aria-hidden="true" />
                        Sample data — no real organization
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 rounded-2xl border border-sand bg-cream/50 p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-ink shadow-soft">
                  <Users className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[12px] font-semibold text-ink">See the organizer's published records</p>
                  <p className="mt-0.5 text-[10.5px] leading-5 text-ink-muted">
                    The demo organizer role can publish expenditures, distributions and campaigns.
                    Every published item flows directly into this ledger.
                  </p>
                </div>
              </div>
              <ButtonLink to="/login?next=%2Forganizer%2Ftransparency" variant="outline" size="sm" trailingIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                Open organizer view
              </ButtonLink>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
