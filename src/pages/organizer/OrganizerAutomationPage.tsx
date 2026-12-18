import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  HandCoins,
  MapPin,
  RefreshCw,
  Search,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Wallet,
  XCircle,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import {
  budgetLabel,
  campaignFundBudget,
  fundOverview,
  fundStatusLabel,
} from "../../lib/selectors";
import {
  downloadFile,
  formatCurrency,
  formatDate,
  formatDateTime,
  timeAgo,
  toCsv,
} from "../../lib/utils";
import {
  buildUpiUri,
  openNativeUpi,
} from "../../lib/upi";
import type { FundPayment, FundPaymentStatus } from "../../types";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  DemoBadge,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  StatCard,
  Textarea,
  type BadgeTone,
} from "../../components/ui";

type PageTab = "payouts" | "dispatches" | "activity";
type PayoutFilter = "all" | "review" | FundPaymentStatus;

const statusMeta: Record<FundPaymentStatus, { label: string; tone: BadgeTone }> = {
  pending_approval: { label: "Awaiting approval", tone: "amber" },
  approved: { label: "Approved · ready to pay", tone: "info" },
  paid: { label: "Paid via UPI", tone: "success" },
  flagged: { label: "Held by risk check", tone: "danger" },
  rejected: { label: "Rejected", tone: "neutral" },
};

export function OrganizerAutomationPage() {
  const {
    db,
    updateAutomationSettings,
    runAutomation,
    reviewFundPayment,
    markFundPaymentPaid,
  } = useStore();
  const { success, error } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState<PageTab>(() => {
    const requested = searchParams.get("tab");
    return requested === "dispatches" || requested === "activity" ? requested : "payouts";
  });
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [payoutFilter, setPayoutFilter] = useState<PayoutFilter>("all");
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(
    searchParams.get("focus"),
  );
  const [payingPaymentId, setPayingPaymentId] = useState<string | null>(null);
  const [upiReference, setUpiReference] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsForm, setSettingsForm] = useState({
    enabled: db.automation.enabled,
    autoDispatch: db.automation.autoDispatch,
    autoRiskScreening: db.automation.autoRiskScreening,
    matchRadiusKm: String(db.automation.matchRadiusKm),
    singlePaymentLimit: String(db.automation.singlePaymentLimit),
    highRiskScore: String(db.automation.highRiskScore),
  });

  useEffect(() => {
    const q = searchParams.get("q");
    if (q !== null) setQuery(q);
    const nextTab = searchParams.get("tab");
    if (nextTab === "dispatches" || nextTab === "activity" || nextTab === "payouts") setTab(nextTab);
    const focus = searchParams.get("focus");
    if (focus) setSelectedPaymentId(focus);
  }, [searchParams]);

  useEffect(() => {
    setSettingsForm({
      enabled: db.automation.enabled,
      autoDispatch: db.automation.autoDispatch,
      autoRiskScreening: db.automation.autoRiskScreening,
      matchRadiusKm: String(db.automation.matchRadiusKm),
      singlePaymentLimit: String(db.automation.singlePaymentLimit),
      highRiskScore: String(db.automation.highRiskScore),
    });
  }, [db.automation.updatedAt]);

  const overview = fundOverview(db);
  const payments = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return [...db.fundPayments]
      .filter((payment) => {
        const haystack = [
          payment.reference,
          payment.volunteerName,
          payment.payeeName,
          payment.upiId,
          payment.upiReference ?? "",
          payment.receiptRef ?? "",
          payment.purpose,
          payment.status,
          fundStatusLabel(payment.status),
          ...payment.riskReasons,
          budgetLabel(db, payment.campaignId),
        ]
          .join(" ")
          .toLowerCase();
        const matchesQuery = !needle || haystack.includes(needle);
        const matchesFilter =
          payoutFilter === "all"
            ? true
            : payoutFilter === "review"
              ? payment.status === "pending_approval" || payment.status === "flagged"
              : payment.status === payoutFilter;
        return matchesQuery && matchesFilter;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [db, query, payoutFilter]);

  const dispatches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return [...db.dispatches]
      .filter((dispatch) => {
        if (!needle) return true;
        const request = db.requests.find((item) => item.id === dispatch.requestId);
        const volunteer = db.volunteers.find((item) => item.id === dispatch.volunteerId);
        return [dispatch.requestId, dispatch.id, dispatch.reason, dispatch.status, volunteer?.name ?? "", request?.location ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(needle);
      })
      .sort((a, b) => b.notifiedAt.localeCompare(a.notifiedAt));
  }, [db, query]);

  const automationActivity = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return [...db.activity]
      .filter((item) => item.entity === "automation" || item.entity === "payment")
      .filter((item) =>
        !needle ||
        [item.id, item.actor, item.action, item.detail].join(" ").toLowerCase().includes(needle),
      )
      .sort((a, b) => b.at.localeCompare(a.at));
  }, [db.activity, query]);

  const selectedPayment = selectedPaymentId
    ? db.fundPayments.find((payment) => payment.id === selectedPaymentId) ?? null
    : null;
  const payingPayment = payingPaymentId
    ? db.fundPayments.find((payment) => payment.id === payingPaymentId) ?? null
    : null;

  function closePaymentModal() {
    setSelectedPaymentId(null);
    setReviewNote("");
    if (searchParams.get("focus")) {
      const next = new URLSearchParams(searchParams);
      next.delete("focus");
      setSearchParams(next, { replace: true });
    }
  }

  function saveSettings() {
    setSavingSettings(true);
    window.setTimeout(() => {
      const result = updateAutomationSettings({
        enabled: settingsForm.enabled,
        autoDispatch: settingsForm.autoDispatch,
        autoRiskScreening: settingsForm.autoRiskScreening,
        matchRadiusKm: Number(settingsForm.matchRadiusKm),
        singlePaymentLimit: Number(settingsForm.singlePaymentLimit),
        highRiskScore: Number(settingsForm.highRiskScore),
      });
      setSavingSettings(false);
      if (!result.ok) {
        error("Couldn't save automation settings", result.error);
        return;
      }
      success("Automation settings saved", "The new radius, limits and thresholds apply immediately.");
    }, 250);
  }

  function runNow() {
    const result = runAutomation();
    if (!result.ok) {
      error("Couldn't run automation", result.error);
      return;
    }
    const { dispatches: sent, riskFlagged, notifications, expired } = result.data;
    if (sent + riskFlagged + notifications + expired === 0) {
      success("Automation checked", "No new dispatches, flags or notifications were needed.");
    } else {
      success(
        "Automation run complete",
        `${sent} nearby volunteer alert${sent === 1 ? "" : "s"} · ${riskFlagged} payout${riskFlagged === 1 ? "" : "s"} screened · ${notifications} notification${notifications === 1 ? "" : "s"} created.`,
      );
    }
  }

  function decidePayment(payment: FundPayment, decision: "approve" | "reject" | "flag") {
    const note =
      decision === "approve" && payment.status === "flagged" && !reviewNote.trim()
        ? "Organizer overrode the automated risk hold after manual review."
        : reviewNote.trim() || undefined;
    const result = reviewFundPayment(payment.id, decision, note);
    if (!result.ok) {
      error("Couldn't update payout", result.error);
      return;
    }
    success(
      decision === "approve"
        ? "Payout approved"
        : decision === "reject"
          ? "Payout rejected"
          : "Payout flagged",
      decision === "approve"
        ? `${payment.volunteerName} can now pay ${payment.payeeName} via UPI. The expense will sync to the ledger when paid.`
        : decision === "reject"
          ? "The record is blocked and stays visible in the organizer audit trail."
          : "The payout is held for manual review and cannot be paid yet.",
    );
    closePaymentModal();
  }

  function openPayModal(payment: FundPayment) {
    setPayingPaymentId(payment.id);
    setUpiReference("");
    setSelectedPaymentId(null);
  }

  function copyUpiIntent(payment: FundPayment) {
    const uri = buildUpiUri({
      upiId: payment.upiId,
      payeeName: payment.payeeName,
      amount: payment.amount,
      note: `${payment.reference} ${payment.purpose}`,
    });
    const opened = openNativeUpi(uri);
    if (!opened) {
      navigator.clipboard?.writeText(uri).catch(() => undefined);
    }
    success(
      opened ? "Opening UPI app" : "UPI payment link ready",
      opened
        ? "Complete the payment in your UPI app, then paste the transaction reference."
        : "On a phone or the Android field app this opens the UPI app. The payment link was copied for desktop testing.",
    );
  }

  function confirmPaymentPaid() {
    if (!payingPayment) return;
    const result = markFundPaymentPaid(payingPayment.id, upiReference);
    if (!result.ok) {
      error("Couldn't record payment", result.error);
      return;
    }
    success(
      "UPI payment recorded",
      `${formatCurrency(payingPayment.amount)} to ${payingPayment.payeeName} is now in the expenditure ledger and organizer audit trail.`,
    );
    setPayingPaymentId(null);
    setUpiReference("");
  }

  function exportPayouts() {
    const rows: (string | number)[][] = [
      [
        "Reference",
        "Date",
        "Volunteer",
        "Campaign",
        "Payee",
        "UPI ID",
        "Amount",
        "Category",
        "Purpose",
        "Status",
        "Risk score",
        "Risk reasons",
        "Receipt",
        "UPI reference",
        "Linked request",
        "Expenditure",
      ],
      ...db.fundPayments.map((payment) => [
        payment.reference,
        payment.createdAt,
        payment.volunteerName,
        budgetLabel(db, payment.campaignId),
        payment.payeeName,
        payment.upiId,
        payment.amount,
        payment.category,
        payment.purpose,
        payment.status,
        payment.riskScore,
        payment.riskReasons.join(" | "),
        payment.receiptRef ?? "",
        payment.upiReference ?? "",
        payment.requestId ?? "",
        payment.expenditureId ?? "",
      ]),
    ];
    downloadFile("warmconnect-volunteer-upi-payouts.csv", toCsv(rows));
    success("Payout records exported", "Every volunteer UPI request, risk score and receipt is included.");
  }

  function payoutTone(payment: FundPayment) {
    return statusMeta[payment.status];
  }

  const filters: { value: PayoutFilter; label: string; count: number }[] = [
    { value: "all", label: "All payouts", count: db.fundPayments.length },
    { value: "review", label: "Needs review", count: overview.pendingCount + overview.flaggedCount },
    { value: "approved", label: "Ready to pay", count: overview.approvedCount },
    { value: "paid", label: "Paid", count: overview.paidCount },
    { value: "rejected", label: "Rejected", count: db.fundPayments.filter((p) => p.status === "rejected").length },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Automation & fund controls"
        title="Nearby dispatch and misuse-safe payouts"
        description="Automation alerts the nearest suitable volunteers, screens every volunteer UPI request for fraud signals and routes approvals to organizers. Every funded payment is recorded here."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportPayouts} leadingIcon={<Download className="h-4 w-4" />}>
              Export payouts
            </Button>
            <Button variant="accent" onClick={runNow} leadingIcon={<RefreshCw className="h-4 w-4" />}>
              Run automation now
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Demo automation · UPI records are simulated locally" />
        <p className="flex items-center gap-1.5 text-[10px] text-ink-muted">
          <Smartphone className="h-3 w-3" aria-hidden="true" /> Field companion shows only alerts and approvals
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Needs review"
          value={overview.pendingCount + overview.flaggedCount}
          detail={`${overview.flaggedCount} flagged · ${formatCurrency(overview.pendingValue + overview.flaggedValue)} held`}
          icon={ShieldAlert}
          accent="ember"
        />
        <StatCard
          label="Ready to pay"
          value={overview.approvedCount}
          detail="Approved payouts awaiting UPI send"
          icon={HandCoins}
          accent="ice"
        />
        <StatCard
          label="Paid via UPI"
          value={formatCurrency(overview.paidValue)}
          detail={`${overview.paidCount} reconciled payment${overview.paidCount === 1 ? "" : "s"}`}
          icon={Wallet}
          accent="pine"
        />
        <StatCard
          label="Available funds"
          value={formatCurrency(overview.totalAvailable)}
          detail="After expenditure & pending holds"
          icon={ShieldCheck}
          accent="sand"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
        <Card className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Automation engine</p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">Dispatch & risk settings</h2>
            </div>
            <Badge tone={db.automation.enabled ? "success" : "neutral"} dot>
              {db.automation.enabled ? "Running" : "Paused"}
            </Badge>
          </div>
          <div className="mt-4 space-y-3">
            <Checkbox
              label="Enable automation"
              description="Master switch for nearby volunteer alerts and risk screening."
              checked={settingsForm.enabled}
              onChange={(event) => setSettingsForm({ ...settingsForm, enabled: event.target.checked })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Checkbox
                label="Auto-notify nearby volunteers"
                description="Matches approved requests to the best nearby volunteer by distance, skills and load."
                checked={settingsForm.autoDispatch}
                onChange={(event) => setSettingsForm({ ...settingsForm, autoDispatch: event.target.checked })}
              />
              <Checkbox
                label="Auto-screen UPI payouts"
                description="Scores each payout for overspend, duplicates, shared UPI IDs, timing and missing proof."
                checked={settingsForm.autoRiskScreening}
                onChange={(event) => setSettingsForm({ ...settingsForm, autoRiskScreening: event.target.checked })}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                label="Match radius (km)"
                type="number"
                min={5}
                max={1000}
                value={settingsForm.matchRadiusKm}
                onChange={(event) => setSettingsForm({ ...settingsForm, matchRadiusKm: event.target.value })}
              />
              <Input
                label="Single payout limit ($)"
                type="number"
                min={1}
                value={settingsForm.singlePaymentLimit}
                onChange={(event) => setSettingsForm({ ...settingsForm, singlePaymentLimit: event.target.value })}
              />
              <Input
                label="Risk hold threshold"
                type="number"
                min={1}
                max={100}
                hint="0–100; scores at or above this pause for review."
                value={settingsForm.highRiskScore}
                onChange={(event) => setSettingsForm({ ...settingsForm, highRiskScore: event.target.value })}
              />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-sand pt-4">
            <p className="text-[10px] text-ink-muted">
              Last updated {db.automation.updatedAt ? timeAgo(db.automation.updatedAt) : "just now"}
            </p>
            <Button variant="primary" onClick={saveSettings} loading={savingSettings} leadingIcon={<Settings2 className="h-4 w-4" />}>
              Save settings
            </Button>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Misuse detection</p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">How flags are raised</h2>
            </div>
            <Bot className="h-5 w-5 text-ember-500" aria-hidden="true" />
          </div>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {[
              { icon: AlertTriangle, title: "Overspend & budget", body: "Payout exceeds remaining campaign funds or the single-payment limit." },
              { icon: Copy, title: "Duplicate & shared payee", body: "Same amount within 72 hours, or a UPI ID already used by another volunteer." },
              { icon: Clock, title: "Velocity & timing", body: "Three or more requests in 24 hours, or off-hours requests." },
              { icon: ClipboardCheck, title: "Weak evidence", body: "No receipt reference, vague purpose, or missing request/campaign link." },
              { icon: MapPin, title: "Assignment mismatch", body: "Volunteer is not assigned to the linked request, or it is already closed." },
              { icon: ShieldAlert, title: "Pattern flags", body: "First-time payee, unusual amount, or funds leaving an inactive campaign." },
            ].map((rule) => {
              const Icon = rule.icon;
              return (
                <div key={rule.title} className="rounded-xl border border-sand bg-cream/30 p-3">
                  <div className="flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5 text-ember-600" aria-hidden="true" />
                    <p className="text-[11.5px] font-semibold text-ink">{rule.title}</p>
                  </div>
                  <p className="mt-1 text-[10px] leading-4 text-ink-muted">{rule.body}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-pine-50 px-3.5 py-3 text-[10.5px] leading-4 text-pine-700">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            Seed sample: a flagged $620 “Quick Cash Services” payout is waiting in the review queue so you can test approve, reject and hold actions.
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand px-4 py-3 sm:px-5">
          <div className="flex flex-wrap gap-1" role="tablist" aria-label="Automation records">
            {([
              { value: "payouts", label: `UPI payouts (${db.fundPayments.length})` },
              { value: "dispatches", label: `Dispatches (${db.dispatches.length})` },
              { value: "activity", label: "Automation activity" },
            ] as { value: PageTab; label: string }[]).map((item) => (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={tab === item.value}
                onClick={() => setTab(item.value)}
                className={
                  "rounded-lg px-3 py-2 text-[11.5px] font-semibold transition " +
                  (tab === item.value ? "bg-pine-700 text-white" : "text-ink-muted hover:bg-cream hover:text-ink")
                }
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search payee, UPI ID, volunteer, request…"
              className="h-9 w-full rounded-lg border border-sand bg-white pl-8 pr-3 text-[12px] text-ink outline-none placeholder:text-ink-muted/70 focus:border-pine-600 focus:ring-2 focus:ring-pine-700/10"
              aria-label="Search automation records"
            />
          </div>
        </div>

        {tab === "payouts" ? (
          <>
            <div className="flex flex-wrap gap-1.5 border-b border-sand bg-cream/30 px-4 py-2.5 sm:px-5">
              {filters.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setPayoutFilter(filter.value)}
                  className={
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition " +
                    (payoutFilter === filter.value
                      ? "bg-pine-700 text-white"
                      : "border border-sand bg-white text-ink-muted hover:text-ink")
                  }
                >
                  {filter.label}
                  <span className={payoutFilter === filter.value ? "text-white/75" : "text-ink-muted"}>{filter.count}</span>
                </button>
              ))}
            </div>
            {payments.length === 0 ? (
              <div className="px-5 py-8">
                <EmptyState
                  icon={Wallet}
                  compact
                  title="No payouts match this view"
                  description="Volunteer UPI requests submitted from the field companion will appear here with their risk assessment."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table-shell min-w-[980px] w-full">
                  <thead>
                    <tr>
                      <th>Payout</th>
                      <th>Volunteer</th>
                      <th>Payee & UPI ID</th>
                      <th>Fund</th>
                      <th>Amount</th>
                      <th>Risk</th>
                      <th>Status</th>
                      <th className="text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((payment) => {
                      const meta = payoutTone(payment);
                      const budget = campaignFundBudget(db, payment.campaignId);
                      return (
                        <tr key={payment.id} className="align-top">
                          <td>
                            <p className="font-mono text-[11px] font-semibold text-ink">{payment.reference}</p>
                            <p className="mt-0.5 text-[10px] text-ink-muted">{timeAgo(payment.createdAt)} · {payment.category}</p>
                            <p className="mt-0.5 max-w-[200px] text-[10.5px] leading-4 text-ink-600 line-clamp-2">{payment.purpose}</p>
                          </td>
                          <td>
                            <p className="text-[11.5px] font-semibold text-ink">{payment.volunteerName}</p>
                            <p className="mt-0.5 text-[10px] text-ink-muted">{payment.requestId ?? "No request link"}</p>
                          </td>
                          <td>
                            <p className="text-[11.5px] font-medium text-ink">{payment.payeeName}</p>
                            <p className="mt-0.5 font-mono text-[10px] text-ink-muted">{payment.upiId}</p>
                            {payment.upiReference ? (
                              <p className="mt-0.5 text-[10px] text-pine-700">UPI ref {payment.upiReference}</p>
                            ) : null}
                          </td>
                          <td>
                            <p className="max-w-[150px] text-[10.5px] text-ink-600 line-clamp-2">{budgetLabel(db, payment.campaignId)}</p>
                            <p className="mt-0.5 text-[10px] text-ink-muted">{formatCurrency(budget.available)} available</p>
                          </td>
                          <td className="whitespace-nowrap font-semibold text-ink">{formatCurrency(payment.amount)}</td>
                          <td>
                            <span
                              className={
                                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold " +
                                (payment.riskScore >= db.automation.highRiskScore
                                  ? "bg-[#FDECEA] text-[#B42318]"
                                  : payment.riskScore >= db.automation.highRiskScore * 0.6
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-pine-50 text-pine-700")
                              }
                            >
                              {payment.riskScore}/100
                            </span>
                            {payment.riskReasons.length > 0 ? (
                              <p className="mt-1 max-w-[160px] text-[9.5px] leading-3.5 text-ink-muted line-clamp-2">
                                {payment.riskReasons[0]}
                              </p>
                            ) : (
                              <p className="mt-1 text-[9.5px] text-ink-muted">No risk signals</p>
                            )}
                          </td>
                          <td>
                            <Badge tone={meta.tone} dot>{meta.label}</Badge>
                            {payment.receiptRef ? (
                              <p className="mt-1 text-[9.5px] text-ink-muted">Receipt {payment.receiptRef}</p>
                            ) : (
                              <p className="mt-1 text-[9.5px] text-[#B42318]">No receipt yet</p>
                            )}
                          </td>
                          <td className="text-right">
                            <div className="flex justify-end gap-1.5">
                              <Button size="sm" variant="outline" onClick={() => { setSelectedPaymentId(payment.id); setReviewNote(""); }}>
                                Review
                              </Button>
                              {payment.status === "approved" ? (
                                <Button size="sm" variant="primary" onClick={() => openPayModal(payment)}>
                                  Pay
                                </Button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : null}

        {tab === "dispatches" ? (
          dispatches.length === 0 ? (
            <div className="px-5 py-8">
              <EmptyState
                icon={MapPin}
                compact
                title="No automated dispatches yet"
                description="Approve an unassigned request and automation will alert the nearest suitable volunteer based on distance, activity and workload."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table-shell min-w-[900px] w-full">
                <thead>
                  <tr>
                    <th>Request</th>
                    <th>Volunteer</th>
                    <th>Distance</th>
                    <th>Match score</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Notified</th>
                  </tr>
                </thead>
                <tbody>
                  {dispatches.map((dispatch) => {
                    const request = db.requests.find((item) => item.id === dispatch.requestId);
                    const volunteer = db.volunteers.find((item) => item.id === dispatch.volunteerId);
                    const tone: BadgeTone =
                      dispatch.status === "accepted" || dispatch.status === "completed"
                        ? "success"
                        : dispatch.status === "declined" || dispatch.status === "expired"
                          ? "neutral"
                          : "amber";
                    return (
                      <tr key={dispatch.id}>
                        <td>
                          <p className="font-mono text-[11px] font-semibold text-ink">{dispatch.requestId}</p>
                          <p className="mt-0.5 text-[10px] text-ink-muted">{request?.location ?? "Unknown location"}</p>
                        </td>
                        <td className="text-[11.5px] font-medium text-ink">{volunteer?.name ?? "Unknown volunteer"}</td>
                        <td className="text-[11px] text-ink-600">{dispatch.distanceKm.toFixed(1)} km</td>
                        <td className="font-semibold text-ink">{dispatch.matchScore}</td>
                        <td className="max-w-[280px] text-[10.5px] leading-4 text-ink-muted">{dispatch.reason}</td>
                        <td><Badge tone={tone} dot>{dispatch.status}</Badge></td>
                        <td className="text-[10.5px] text-ink-muted">{timeAgo(dispatch.notifiedAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : null}

        {tab === "activity" ? (
          automationActivity.length === 0 ? (
            <div className="px-5 py-8">
              <EmptyState icon={Bot} compact title="No automation activity yet" description="Risk holds, dispatch alerts and payout reviews will be logged here." />
            </div>
          ) : (
            <div className="divide-y divide-sand/70">
              {automationActivity.slice(0, 80).map((item) => (
                <div key={item.id} className="flex items-start gap-3 px-4 py-3.5 sm:px-5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cream text-ink-muted">
                    {item.entity === "payment" ? <Wallet className="h-4 w-4" aria-hidden="true" /> : <Bot className="h-4 w-4" aria-hidden="true" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-[11.5px] font-semibold text-ink">{item.action} · {item.actor}</p>
                      <p className="text-[10px] text-ink-muted">{formatDateTime(item.at)}</p>
                    </div>
                    <p className="mt-0.5 text-[10.5px] leading-4 text-ink-muted">{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : null}
      </Card>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Fund design guardrails</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">Better ways to spend funded money</h2>
            <p className="mt-1 max-w-2xl text-[11.5px] leading-5 text-ink-muted">
              Rather than handing volunteers unrestricted cash, WarmConnect uses restricted, receipt-backed UPI payouts tied to a campaign and request. Organizers approve before money moves and every payment is reconciled to an expenditure record.
            </p>
          </div>
          <Badge tone="info">Receipt-backed · category-capped · auditable</Badge>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            { icon: HandCoins, title: "Escrowed approval", body: "Requests reserve budget as soon as they are submitted, so two volunteers can't spend the same funds." },
            { icon: ClipboardCheck, title: "Proof before payout", body: "Receipt/invoice references are collected up front; missing proof adds risk points and holds the payout." },
            { icon: ShieldAlert, title: "Automatic misuse flags", body: "Shared UPI IDs, duplicates, over-limit amounts, closed requests and payout velocity trigger organizer review." },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-xl border border-sand p-4">
                <Icon className="h-4 w-4 text-pine-700" aria-hidden="true" />
                <p className="mt-2 text-[12px] font-semibold text-ink">{item.title}</p>
                <p className="mt-1 text-[10.5px] leading-4 text-ink-muted">{item.body}</p>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Payment review modal */}
      <Modal
        open={Boolean(selectedPayment)}
        onClose={closePaymentModal}
        title={selectedPayment ? `Payout ${selectedPayment.reference}` : "Payout"}
        description={
          selectedPayment
            ? `${selectedPayment.volunteerName} → ${selectedPayment.payeeName} · ${formatDate(selectedPayment.createdAt)}`
            : undefined
        }
        size="lg"
      >
        {selectedPayment ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={statusMeta[selectedPayment.status].tone} dot>
                {statusMeta[selectedPayment.status].label}
              </Badge>
              <Badge tone={selectedPayment.riskScore >= db.automation.highRiskScore ? "danger" : selectedPayment.riskScore >= 30 ? "amber" : "success"}>
                Risk {selectedPayment.riskScore}/100
              </Badge>
              <span className="font-mono text-[10.5px] text-ink-muted">{formatCurrency(selectedPayment.amount)}</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-sand p-3.5">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-muted">Purpose</p>
                <p className="mt-1 text-[12px] leading-5 text-ink">{selectedPayment.purpose}</p>
                <p className="mt-2 text-[10px] text-ink-muted">
                  {selectedPayment.category} · {budgetLabel(db, selectedPayment.campaignId)}
                </p>
              </div>
              <div className="rounded-xl border border-sand p-3.5">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-muted">Payee</p>
                <p className="mt-1 text-[12px] font-semibold text-ink">{selectedPayment.payeeName}</p>
                <p className="mt-0.5 font-mono text-[10.5px] text-ink-muted">{selectedPayment.upiId}</p>
                <p className="mt-2 text-[10px] text-ink-muted">
                  Receipt: {selectedPayment.receiptRef ?? "Not attached"}
                  {selectedPayment.requestId ? ` · Request ${selectedPayment.requestId}` : ""}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-sand bg-cream/30 p-3.5">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" /> Automated risk signals
              </p>
              {selectedPayment.riskReasons.length === 0 ? (
                <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-pine-700">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> No misuse signals detected for this payout.
                </p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {selectedPayment.riskReasons.map((reason) => (
                    <li key={reason} className="flex items-start gap-2 text-[11px] leading-4 text-ink-600">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-ember-500" />
                      {reason}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {selectedPayment.upiReference ? (
              <div className="rounded-xl border border-pine-200 bg-pine-50 p-3.5 text-[11px] leading-5 text-pine-700">
                Paid via UPI reference <span className="font-mono font-semibold">{selectedPayment.upiReference}</span>
                {selectedPayment.expenditureId ? " · synced to the expenditure ledger." : ""}
              </div>
            ) : null}

            {selectedPayment.status === "pending_approval" || selectedPayment.status === "flagged" ? (
              <>
                <Textarea
                  label="Review note"
                  optional
                  value={reviewNote}
                  onChange={(event) => setReviewNote(event.target.value)}
                  placeholder={
                    selectedPayment.status === "flagged"
                      ? "Explain why the risk hold is being overridden or rejected…"
                      : "Add context for approving or rejecting this payout…"
                  }
                />
                <div className="flex flex-wrap justify-end gap-2 border-t border-sand pt-4">
                  <Button variant="outline" onClick={() => decidePayment(selectedPayment, "reject")} leadingIcon={<XCircle className="h-4 w-4" />}>
                    Reject payout
                  </Button>
                  {selectedPayment.status === "pending_approval" ? (
                    <Button variant="outline" onClick={() => decidePayment(selectedPayment, "flag")} leadingIcon={<ShieldAlert className="h-4 w-4" />}>
                      Hold for review
                    </Button>
                  ) : null}
                  <Button variant="primary" onClick={() => decidePayment(selectedPayment, "approve")} leadingIcon={<Check className="h-4 w-4" />}>
                    {selectedPayment.status === "flagged" ? "Approve override" : "Approve payout"}
                  </Button>
                </div>
              </>
            ) : null}

            {selectedPayment.status === "approved" ? (
              <div className="flex flex-wrap justify-end gap-2 border-t border-sand pt-4">
                <Button variant="outline" onClick={closePaymentModal}>Close</Button>
                <Button variant="primary" onClick={() => openPayModal(selectedPayment)} leadingIcon={<Wallet className="h-4 w-4" />}>
                  Record UPI payment
                </Button>
              </div>
            ) : null}

            {selectedPayment.status === "paid" || selectedPayment.status === "rejected" ? (
              <div className="flex justify-end border-t border-sand pt-4">
                <Button variant="outline" onClick={closePaymentModal}>Close</Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      {/* Pay via UPI modal */}
      <Modal
        open={Boolean(payingPayment)}
        onClose={() => setPayingPaymentId(null)}
        title={payingPayment ? `Send ${formatCurrency(payingPayment.amount)} via UPI` : "UPI payment"}
        description="The Android field app opens your UPI app directly. After paying, paste the UPI transaction reference so the ledger and organizer dashboard stay complete."
        size="md"
      >
        {payingPayment ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-sand bg-cream/40 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-muted">Payee</p>
                  <p className="mt-1 text-[13px] font-semibold text-ink">{payingPayment.payeeName}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-ink-muted">{payingPayment.upiId}</p>
                </div>
                <p className="text-lg font-semibold text-ink">{formatCurrency(payingPayment.amount)}</p>
              </div>
              <p className="mt-3 text-[10.5px] leading-4 text-ink-muted">{payingPayment.purpose}</p>
              <p className="mt-1 text-[10px] text-ink-muted">
                Requested by {payingPayment.volunteerName} · {payingPayment.reference}
              </p>
            </div>
            <Button variant="outline" fullWidth onClick={() => copyUpiIntent(payingPayment)} leadingIcon={<HandCoins className="h-4 w-4" />}>
              Open or copy UPI payment link
            </Button>
            <Input
              label="UPI transaction reference"
              required
              value={upiReference}
              onChange={(event) => setUpiReference(event.target.value)}
              placeholder="e.g. UPI-928471 or the 12-digit UTR"
              hint="This reference is stored on the payout, expenditure record and audit trail."
            />
            <p className="rounded-xl bg-amber-50 p-3 text-[10px] leading-4 text-amber-700">
              Demo note: no real money is moved by this browser demo. Linking to a UPI app works on supported mobile devices; recording the reference completes the demo ledger entry.
            </p>
            <div className="flex justify-end gap-2 border-t border-sand pt-4">
              <Button variant="outline" onClick={() => setPayingPaymentId(null)}>Cancel</Button>
              <Button variant="primary" onClick={confirmPaymentPaid} disabled={upiReference.trim().length < 4} leadingIcon={<CheckCircle2 className="h-4 w-4" />}>
                Confirm payment recorded
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
