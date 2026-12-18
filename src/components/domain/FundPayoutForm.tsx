import { useState, type FormEvent } from "react";
import { HandCoins, ShieldAlert, ShieldCheck } from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { budgetLabel, campaignFundBudget } from "../../lib/selectors";
import { formatCurrency } from "../../lib/utils";
import type { FundPaymentCategory, Volunteer } from "../../types";
import { Button, Input, Select, Textarea } from "../ui";

const categoryOptions: { value: FundPaymentCategory; label: string }[] = [
  { value: "supplies", label: "Supplies & goods" },
  { value: "transport", label: "Transport / delivery" },
  { value: "logistics", label: "Logistics / storage" },
  { value: "emergency", label: "Emergency essentials" },
  { value: "other", label: "Other" },
];

export function FundPayoutForm({
  volunteer,
  onSubmitted,
  compact = false,
}: {
  volunteer: Volunteer;
  onSubmitted?: () => void;
  compact?: boolean;
}) {
  const { db, submitFundPayment } = useStore();
  const { success, info, error } = useToast();
  const [form, setForm] = useState({
    amount: "",
    campaignId: "general",
    requestId: "",
    payeeName: "",
    upiId: "",
    category: "supplies" as FundPaymentCategory,
    purpose: "",
    receiptRef: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const activeCampaigns = db.campaigns.filter(
    (campaign) => campaign.published && campaign.status === "active",
  );
  const assignedRequests = db.requests.filter(
    (request) =>
      request.assignedVolunteerId === volunteer.id &&
      request.status !== "fulfilled" &&
      request.status !== "declined",
  );
  const budget = campaignFundBudget(db, form.campaignId);

  function setField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setFormError("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    window.setTimeout(() => {
      const result = submitFundPayment({
        volunteerId: volunteer.id,
        amount: Number(form.amount),
        campaignId: form.campaignId,
        requestId: form.requestId || undefined,
        payeeName: form.payeeName,
        upiId: form.upiId,
        purpose: form.purpose,
        category: form.category,
        receiptRef: form.receiptRef || undefined,
      });
      setSubmitting(false);
      if (!result.ok) {
        setFormError(result.error);
        error("Couldn't submit UPI payout request", result.error);
        return;
      }
      const payment = result.data;
      if (payment.status === "flagged") {
        info(
          "Payout held by risk screening",
          `Risk ${payment.riskScore}/100 · ${payment.riskReasons[0] ?? "Organizer review required"} — every record is visible to the organizer.`,
        );
      } else {
        success(
          "UPI payout request sent to organizer",
          `${formatCurrency(payment.amount)} to ${payment.payeeName} · risk ${payment.riskScore}/100. You'll be notified when approved.`,
        );
      }
      setForm({
        amount: "",
        campaignId: "general",
        requestId: "",
        payeeName: "",
        upiId: "",
        category: "supplies",
        purpose: "",
        receiptRef: "",
      });
      onSubmitted?.();
    }, 300);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-sand bg-cream/40 px-3.5 py-3">
        <div>
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ink">
            <ShieldCheck className="h-3.5 w-3.5 text-pine-700" aria-hidden="true" />
            Restricted campaign funds · organizer-approved UPI payout
          </p>
          <p className="mt-0.5 text-[10px] leading-4 text-ink-muted">
            Spend only on campaign essentials. Every payment, UPI ID and receipt is visible to organizers and screened for misuse.
          </p>
        </div>
        <span className="rounded-full bg-white px-2 py-1 text-[10px] font-semibold text-pine-700 ring-1 ring-sand">
          {formatCurrency(budget.available)} available
        </span>
      </div>

      <div className={compact ? "grid gap-3" : "grid gap-3 sm:grid-cols-2"}>
        <Select
          label="Spend from fund"
          required
          value={form.campaignId}
          onChange={(event) => setField("campaignId", event.target.value)}
        >
          <option value="general">General winter relief fund</option>
          {activeCampaigns.map((campaign) => (
            <option key={campaign.id} value={campaign.id}>
              {campaign.title}
            </option>
          ))}
        </Select>
        <Input
          label="Amount (USD)"
          required
          type="number"
          min="1"
          step="0.01"
          inputMode="decimal"
          value={form.amount}
          onChange={(event) => setField("amount", event.target.value)}
          placeholder="e.g. 45"
        />
        <Input
          label="Payee / vendor name"
          required
          value={form.payeeName}
          onChange={(event) => setField("payeeName", event.target.value)}
          placeholder="e.g. Riverside Hardware"
        />
        <Input
          label="Payee UPI ID"
          required
          value={form.upiId}
          onChange={(event) => setField("upiId", event.target.value)}
          placeholder="vendor@okaxis"
          hint="Double-check this ID — shared or repeated UPI IDs are automatically flagged."
        />
        <Select
          label="Category"
          required
          value={form.category}
          onChange={(event) => setField("category", event.target.value as FundPaymentCategory)}
        >
          {categoryOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        <Input
          label="Receipt / invoice reference"
          optional
          value={form.receiptRef}
          onChange={(event) => setField("receiptRef", event.target.value)}
          placeholder="e.g. RCP-2231"
          hint="Attaching a reference lowers the risk score."
        />
        {!compact ? (
          <Select
            label="Linked assistance request"
            optional
            value={form.requestId}
            onChange={(event) => setField("requestId", event.target.value)}
          >
            <option value="">Not linked to a request</option>
            {assignedRequests.map((request) => (
              <option key={request.id} value={request.id}>
                {request.id} · {request.location}
              </option>
            ))}
          </Select>
        ) : null}
        <div className={compact ? "" : "sm:col-span-2"}>
          <Textarea
            label="What is the funded money buying?"
            required
            value={form.purpose}
            onChange={(event) => setField("purpose", event.target.value)}
            placeholder="Describe the specific essentials, quantity and why they are needed for the campaign."
            className="min-h-[84px]"
            maxLength={400}
          />
        </div>
      </div>

      {formError ? (
        <p className="flex items-start gap-1.5 rounded-lg border border-[#F3CBC5] bg-[#FBEDEA] px-3 py-2 text-[11px] font-medium text-[#A32A1C]">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {formError}
        </p>
      ) : null}

      <input type="hidden" value={budgetLabel(db, form.campaignId)} readOnly />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[10px] leading-4 text-ink-muted">
          Submitting creates an approval request. Once approved, pay the vendor via UPI and record the transaction reference.
        </p>
        <Button type="submit" variant="primary" loading={submitting} leadingIcon={<HandCoins className="h-4 w-4" />}>
          Request UPI payout
        </Button>
      </div>
    </form>
  );
}
