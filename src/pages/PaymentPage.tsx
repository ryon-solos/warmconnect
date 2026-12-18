import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Banknote,
  Check,
  Clock3,
  Copy,
  CreditCard,
  FlaskConical,
  Info,
  Landmark,
  LockKeyhole,
  MessageCircle,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Donation } from "../types";
import { useStore } from "../context/StoreContext";
import { useToast } from "../context/ToastContext";
import {
  clearCheckoutDraft,
  isCheckoutDraft,
  loadCheckoutDraft,
  saveCheckoutDraft,
  type CheckoutDraft,
} from "../lib/checkoutDraft";
import { activeAdapter, methodOptions } from "../lib/paymentAdapters";
import type { PaymentMethodId, PaymentProviderId } from "../lib/paymentTypes";
import { PAYMENT_PROVIDER_LABELS } from "../lib/payments";
import { splitDonation } from "../lib/economics";
import { campaignName, campaignStats } from "../lib/selectors";
import { cn, formatCurrency, formatDate } from "../lib/utils";
import { Badge, Button, ButtonLink, Checkbox, DemoBadge } from "../components/ui";
import { DonationStatusBadge } from "../components/domain/StatusBadges";

const methodIcons: Record<PaymentMethodId, LucideIcon> = {
  card: CreditCard,
  wallet: Wallet,
  bank: Landmark,
  paypal: Banknote,
  alipay: Smartphone,
  wechat: MessageCircle,
  demo: FlaskConical,
};

const METHOD_LABELS: Record<PaymentMethodId, string> = {
  card: "Credit or debit card",
  wallet: "Digital wallet",
  bank: "Bank transfer",
  paypal: "PayPal",
  alipay: "Alipay",
  wechat: "WeChat Pay",
  demo: "Demo test mode",
};

function actionLabel(method: PaymentMethodId, live: boolean): string {
  if (method === "demo") return "Record test contribution";
  if (method === "bank") return "Continue with bank transfer";
  if (method === "paypal") return "Continue with PayPal";
  if (method === "wallet") return "Continue with wallet";
  if (method === "alipay") return "Continue with Alipay";
  if (method === "wechat") return "Continue with WeChat Pay";
  return live ? "Continue to secure checkout" : "Authorize test contribution";
}

function EmptyCheckout() {
  return (
    <div className="container-page py-14 sm:py-20">
      <div className="mx-auto max-w-xl rounded-2xl border border-sand bg-white p-7 text-center sm:p-10">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-cream text-ink-muted">
          <ReceiptText className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-3xl font-semibold tracking-[-0.02em] text-ink">
          Nothing to check out yet.
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-[13px] leading-6 text-ink-muted">
          Contributions start on the donate page. Pick a campaign or the Direct Fund, enter an
          amount, then choose how to pay.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <ButtonLink to="/donate" variant="accent" leadingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
            Start a contribution
          </ButtonLink>
          <ButtonLink to="/campaigns" variant="outline">
            Explore campaigns
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

function StepRail() {
  return (
    <ol className="flex flex-wrap items-center gap-2 text-[10px] font-semibold" aria-label="Checkout progress">
      <li className="flex items-center gap-1.5 rounded-full bg-pine-100 px-2.5 py-1 text-pine-700">
        <Check className="h-3 w-3" aria-hidden="true" />
        1. Details
      </li>
      <li className="h-px w-4 bg-sand" aria-hidden="true" />
      <li className="flex items-center gap-1.5 rounded-full bg-pine-700 px-2.5 py-1 text-white" aria-current="step">
        2. Payment
      </li>
      <li className="h-px w-4 bg-sand" aria-hidden="true" />
      <li className="rounded-full border border-sand bg-white px-2.5 py-1 text-ink-muted">3. Receipt</li>
    </ol>
  );
}

export function PaymentPage() {
  const { db, currentUser, createDonation } = useStore();
  const { success, error: toastError } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [draft] = useState<CheckoutDraft | null>(() => {
    const state = location.state as { draft?: unknown } | null;
    if (isCheckoutDraft(state?.draft)) {
      saveCheckoutDraft(state.draft);
      return state.draft;
    }
    return loadCheckoutDraft();
  });
  const adapter = activeAdapter();
  const methods = methodOptions();
  const [method, setMethod] = useState<PaymentMethodId>("card");
  const [consent, setConsent] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<Donation | null>(null);
  const live = adapter.mode === "live";
  const amount = draft?.amount ?? 0;
  const direct = draft?.destination === "direct";
  const campaign = !direct && draft ? db.campaigns.find((item) => item.id === draft.campaignId) : undefined;
  const stats = campaign ? campaignStats(db, campaign) : null;
  const selected = methods.find((option) => option.id === method) ?? methods[0];
  const providerLabel = PAYMENT_PROVIDER_LABELS[adapter.provider];
  const split = splitDonation(draft?.destination ?? "campaign", amount);
  const recipientLabel = direct
    ? "WarmConnect Direct Fund"
    : campaign?.title ?? "Selected campaign";

  async function handlePayment() {
    if (!draft || processing) return;
    if (!consent) {
      setError("Confirm the payment authorization before continuing.");
      return;
    }
    if (!selected?.available) {
      setError("That payment method is not available. Choose another option.");
      return;
    }
    setProcessing(true);
    setError("");
    const outcome = await adapter.charge({
      amount: draft.amount,
      frequency: draft.frequency,
      purpose: draft.purpose,
      destination: draft.destination,
      campaignId: draft.campaignId,
      donorEmail: draft.donorEmail,
      method,
    });
    if (outcome.status === "failed") {
      setProcessing(false);
      setError(outcome.error ?? "The payment could not be completed. Please try again.");
      toastError("Payment not completed", outcome.error ?? "Please try again.");
      return;
    }
    const paymentStatus = outcome.status === "succeeded" ? "completed" : "pending";
    const result = createDonation({
      donorName: draft.donorName,
      donorEmail: draft.donorEmail,
      destination: draft.destination,
      campaignId: draft.campaignId,
      amount: draft.amount,
      frequency: draft.frequency,
      purpose: draft.purpose,
      payment: {
        provider: outcome.provider,
        mode: adapter.mode,
        method,
        status: paymentStatus,
        transactionId: outcome.transactionId,
        message: outcome.error,
        updatedAt: new Date().toISOString(),
      },
    });
    setProcessing(false);
    if (!result.ok) {
      setError(result.error);
      toastError("We could not save the receipt", result.error);
      return;
    }
    clearCheckoutDraft();
    setReceipt(result.data);
    success(
      paymentStatus === "completed" ? "Contribution recorded" : "Payment pending",
      paymentStatus === "completed"
        ? direct
          ? `$${result.data.netAmount.toFixed(2)} (85%) is available for Direct Fund grants.`
          : `$${result.data.netAmount.toFixed(2)} (95%) was added to the campaign's private pool.`
        : "The record is saved as pending until the transfer settles.",
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (!draft) return <EmptyCheckout />;
  if (receipt) {
    return <PaymentReceipt donation={receipt} signedIn={Boolean(currentUser)} />;
  }

  return (
    <div className="container-page py-10 sm:py-14">
      <button
        type="button"
        onClick={() => navigate("/donate", { state: { draft } })}
        className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-ink-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Edit contribution details
      </button>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <p className="eyebrow">Secure checkout</p>
        {live ? (
          <Badge tone="success">Live provider · {providerLabel}</Badge>
        ) : (
          <DemoBadge label="Test mode · no charge" />
        )}
      </div>
      <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[36px] font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-[44px]">
            Nearly done — check this over.
          </h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-6 text-ink-muted">
            Choose a payment method and review the amount. Nothing is charged until you authorize it
            below.
          </p>
        </div>
        <StepRail />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="overflow-hidden rounded-2xl border border-sand bg-white">
          <div className="border-b border-sand px-5 py-4 sm:px-6">
            <h2 className="text-xl font-semibold text-ink">How would you like to pay?</h2>
            <p className="mt-1 text-[11.5px] leading-5 text-ink-muted">
              {live
                ? "Your details are handed to the provider. WarmConnect never receives your full card number."
                : "This test checkout simulates a provider response. No card details are collected and no money moves."}
            </p>
          </div>
          <div className="space-y-5 p-5 sm:p-6">
            <div role="radiogroup" aria-label="Payment method" className="grid gap-2.5 sm:grid-cols-2">
              {methods.map((option) => {
                const Icon = methodIcons[option.id];
                const checked = method === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    onClick={() => {
                      setMethod(option.id);
                      setConsent(false);
                      setError("");
                    }}
                    disabled={!option.available}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-pine-700/20 disabled:cursor-not-allowed disabled:opacity-50",
                      checked
                        ? "border-pine-600 bg-pine-100/50 ring-1 ring-pine-600/20"
                        : "border-sand bg-white hover:border-ink/20 hover:bg-cream/40",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                        checked ? "bg-pine-700 text-white" : "bg-cream text-ink-600",
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-semibold text-ink">{option.label}</span>
                        <span
                          className={cn(
                            "flex h-4 w-4 shrink-0 items-center justify-center rounded-md border",
                            checked ? "border-pine-700 bg-pine-700 text-white" : "border-sand",
                          )}
                        >
                          {checked ? <Check className="h-2.5 w-2.5" aria-hidden="true" /> : null}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-[10.5px] leading-4 text-ink-muted">
                        {option.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl border border-sand bg-cream/70 p-4">
              <div className="flex items-start gap-2.5">
                <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-pine-700" aria-hidden="true" />
                <div>
                  <p className="text-[11.5px] font-semibold text-ink">
                    {live ? "Handled by " + providerLabel : "Test checkout — no card details"}
                  </p>
                  <p className="mt-1 text-[11px] leading-5 text-ink-muted">
                    {live
                      ? "The payment provider opens its own secure surface for card, wallet or bank details. This browser bundle only holds a publishable key."
                      : "This page asks for no card number, expiry or security code. The authorization is simulated locally so the workflow can be tested safely."}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-sand bg-cream/60 p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                Selected method
              </p>
              <p className="text-[12.5px] font-semibold text-ink">
                {selected?.label ?? METHOD_LABELS[method]}
              </p>
              <p className="text-[11px] leading-5 text-ink-muted">{selected?.note}</p>
            </div>

            <Checkbox
              label={
                live ? (
                  <>
                    I authorize {providerLabel} to process {formatCurrency(amount)} for this
                    contribution. <span className="text-ember-600">*</span>
                  </>
                ) : (
                  <>
                    I understand this is a test payment. No money will move and no real card is
                    charged. <span className="text-ember-600">*</span>
                  </>
                )
              }
              description={
                live
                  ? "The provider may ask you to authenticate the payment. Keep the receipt for your records."
                  : "A sample contribution record will be created in this browser so you can see the full receipt flow."
              }
              checked={consent}
              onChange={(event) => {
                setConsent(event.target.checked);
                setError("");
              }}
            />

            {error ? (
              <p
                role="alert"
                className="rounded-xl border border-[#F2CFC9] bg-[#FDF5F3] px-3.5 py-2.5 text-[12px] font-medium text-[#8C231A]"
              >
                {error}
              </p>
            ) : null}

            <div className="flex flex-col gap-3 border-t border-sand pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-1.5 text-[10px] text-ink-muted">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {live ? "Provider-hosted payment fields" : "No raw card data is collected"}
              </p>
              <Button
                type="button"
                variant="accent"
                size="lg"
                loading={processing}
                onClick={handlePayment}
                trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                className="sm:min-w-[230px]"
              >
                {processing ? "Authorizing…" : actionLabel(method, live)}
              </Button>
            </div>
          </div>
        </section>

        <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-2xl border border-sand bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-semibold text-ink">Your contribution</h2>
              <ReceiptText className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            </div>
            <div className="mt-4 rounded-xl bg-cream/70 p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Amount</p>
              <p className="mt-1 text-[34px] font-semibold leading-none tracking-tight text-ink">
                {formatCurrency(amount)}
              </p>
              <p className="mt-1.5 text-[11px] text-ink-muted">
                {draft.frequency === "monthly" ? "Monthly contribution" : "One-time contribution"}
              </p>
            </div>
            <dl className="mt-4 space-y-2.5 text-[11.5px]">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-ink-muted">Designated to</dt>
                <dd className="max-w-[60%] text-right font-medium leading-5 text-ink">
                  {recipientLabel}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-ink-muted">Purpose</dt>
                <dd className="max-w-[60%] text-right font-medium leading-5 text-ink">{draft.purpose}</dd>
              </div>
              {campaign && stats ? (
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-ink-muted">Campaign progress</dt>
                  <dd className="text-right font-medium text-ink">{stats.progress}% of goal</dd>
                </div>
              ) : null}
              <div className="flex items-start justify-between gap-3">
                <dt className="text-ink-muted">Donor</dt>
                <dd className="max-w-[60%] text-right font-medium leading-5 text-ink">
                  {draft.donorName}
                  <span className="block text-[10px] font-normal text-ink-muted">{draft.donorEmail}</span>
                </dd>
              </div>
            </dl>

            <div className="mt-4 space-y-2 rounded-xl border border-sand bg-cream/50 p-3.5 text-[11px]">
              <p className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">Platform fee ({direct ? "15" : "5"}%)</span>
                <span className="font-semibold text-ink">{formatCurrency(split.feeAmount)}</span>
              </p>
              <p className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">
                  {direct ? "To vetted organizations (85%)" : "To campaign private pool (95%)"}
                </span>
                <span className="font-semibold text-pine-700">{formatCurrency(split.netAmount)}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate("/donate", { state: { draft } })}
              className="mt-4 inline-flex w-full items-center justify-center gap-1 rounded-full border border-sand px-3 py-2 text-[10.5px] font-semibold text-ink transition hover:border-ink/30 hover:bg-cream/50"
            >
              <ArrowLeft className="h-3 w-3" aria-hidden="true" />
              Edit details
            </button>
            <div className="mt-4 flex items-start gap-2 border-t border-sand pt-3.5 text-[10px] leading-4 text-ink-muted">
              <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
              <p>
                {live
                  ? "The final amount is shown on the provider's secure page before you approve it."
                  : "No charge is made. The receipt is stored in this browser and appears in the sample ledger."}
              </p>
            </div>
          </div>
          <div className="rounded-xl border border-sand bg-cream/60 p-4">
            <p className="flex items-center gap-1.5 text-[10.5px] font-semibold text-ink">
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Every gift is receipted
            </p>
            <p className="mt-1 text-[10.5px] leading-5 text-ink-muted">
              You will get an on-screen reference and can find the record in your dashboard.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function PaymentReceipt({
  donation,
  signedIn,
}: {
  donation: Donation;
  signedIn: boolean;
}) {
  const { db } = useStore();
  const { success, error } = useToast();
  const [copied, setCopied] = useState(false);
  const pending = donation.status === "pending";
  const demo = donation.payment?.mode !== "live";
  const method = donation.payment?.method ?? "demo";
  const provider =
    donation.payment && donation.payment.provider in PAYMENT_PROVIDER_LABELS
      ? PAYMENT_PROVIDER_LABELS[donation.payment.provider as PaymentProviderId]
      : "Demo checkout";
  const direct = donation.destination === "direct";
  const recipient = direct ? "WarmConnect Direct Fund" : campaignName(db, donation.campaignId);

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(donation.reference);
      setCopied(true);
      success("Reference copied");
    } catch {
      error("Could not copy", "Your reference is " + donation.reference);
    }
  }

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <div className="overflow-hidden rounded-2xl border border-sand bg-white">
          <div className="relative overflow-hidden border-b border-sand bg-cream/60 px-6 py-9 text-center sm:px-10">
            <span
              className={cn(
                "relative mx-auto flex h-14 w-14 items-center justify-center rounded-full",
                pending ? "bg-[#FDF1DE] text-[#9A5B17]" : "bg-[#E7F3EC] text-[#1F7A4D]",
              )}
            >
              {pending ? (
                <Clock3 className="h-7 w-7" aria-hidden="true" />
              ) : (
                <Check className="h-7 w-7" aria-hidden="true" />
              )}
            </span>
            <h1 className="relative mt-4 text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-[36px]">
              {pending ? "Your payment is pending." : "Done — it's in the book."}
            </h1>
            <p className="relative mx-auto mt-2 max-w-md text-[13.5px] leading-6 text-ink-muted">
              {pending
                ? "The contribution is saved and will count once the transfer settles."
                : direct
                  ? "The receipt is ready and 85% of your gift is now available for Direct Fund grants."
                  : "The receipt is ready and 95% of your gift is now in the campaign's private pool."}
            </p>
            <div className="relative mt-4 inline-flex items-center gap-2 rounded-full border border-sand bg-white px-3.5 py-1.5">
              <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                Reference
              </span>
              <span className="font-mono text-[12px] font-semibold tracking-wide text-ink">
                {donation.reference}
              </span>
              <button
                type="button"
                onClick={copyReference}
                className="text-ink-muted transition hover:text-ink"
                aria-label="Copy payment reference"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="px-6 py-6 sm:px-10 sm:py-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                  {demo ? "Demo receipt" : "Payment receipt"}
                </p>
                <p className="mt-0.5 text-[12.5px] text-ink-600">
                  {formatDate(donation.createdAt)} · {donation.donorEmail}
                </p>
              </div>
              <DonationStatusBadge status={donation.status} />
            </div>

            <dl className="space-y-3 py-5">
              <div className="flex items-start justify-between gap-4">
                <dt className="text-[12px] text-ink-muted">Contribution</dt>
                <dd className="text-right text-[13px] font-semibold text-ink">
                  {formatCurrency(donation.amount)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-[12px] text-ink-muted">Frequency</dt>
                <dd className="text-right text-[13px] font-medium text-ink">
                  {donation.frequency === "monthly" ? "Monthly (sample)" : "One-time"}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-[12px] text-ink-muted">Designated to</dt>
                <dd className="max-w-[60%] text-right text-[13px] font-medium text-ink">{recipient}</dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-[12px] text-ink-muted">Purpose</dt>
                <dd className="max-w-[65%] text-right text-[13px] font-medium text-ink">
                  {donation.purpose}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-[12px] text-ink-muted">Payment method</dt>
                <dd className="text-right text-[13px] font-medium text-ink">
                  {METHOD_LABELS[method]}
                  <span className="block text-[10px] font-normal text-ink-muted">{provider}</span>
                </dd>
              </div>
              {donation.payment?.transactionId ? (
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-[12px] text-ink-muted">Transaction</dt>
                  <dd className="font-mono text-[11px] text-ink-600">
                    {donation.payment.transactionId}
                  </dd>
                </div>
              ) : null}
            </dl>

            <div className="rounded-xl border border-sand bg-cream/60 p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                Where this contribution goes
              </p>
              <dl className="mt-3 space-y-2 text-[12px]">
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-muted">Gross contribution</dt>
                  <dd className="font-semibold text-ink">{formatCurrency(donation.amount)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-muted">
                    Platform fee ({(donation.feeRate * 100).toFixed(0)}%)
                  </dt>
                  <dd className="font-medium text-ink">{formatCurrency(donation.feeAmount)}</dd>
                </div>
                <div className="flex justify-between gap-3 border-t border-sand pt-2">
                  <dt className="font-medium text-ink-600">
                    {direct
                      ? "Available for Direct Fund grants (85%)"
                      : "Credited to campaign private pool (95%)"}
                  </dt>
                  <dd className="font-semibold text-pine-700">{formatCurrency(donation.netAmount)}</dd>
                </div>
              </dl>
            </div>

            <div
              className={cn(
                "mt-4 rounded-xl border p-4",
                pending ? "border-[#F3E2C8] bg-[#FDF8EF]" : "border-ice-200 bg-ice-50/60",
              )}
            >
              <p
                className={cn(
                  "flex items-center gap-1.5 text-[11px] font-semibold",
                  pending ? "text-[#8A5A1E]" : "text-ice-600",
                )}
              >
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
                {demo ? "Test payment — no charge" : "Keep this receipt"}
              </p>
              <p className="mt-1 text-[11.5px] leading-5 text-ink-600">
                {demo
                  ? "No card details were collected, no money moved and no goods will be purchased. This record lives in your browser and demonstrates the full receipt and ledger flow."
                  : "Your payment was handled by the configured provider. Retain this reference for any support request."}
              </p>
              {pending ? (
                <p className="mt-2 text-[11px] leading-5 text-ink-600">
                  Pending contributions do not count toward campaign totals until confirmed.
                </p>
              ) : null}
            </div>

            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <ButtonLink to="/transparency" variant="primary">
                See the ledger
              </ButtonLink>
              <ButtonLink to="/donate" variant="outline">
                Make another contribution
              </ButtonLink>
              {signedIn ? (
                <ButtonLink to="/dashboard/donations" variant="ghost">
                  My contributions
                </ButtonLink>
              ) : (
                <ButtonLink to="/campaigns" variant="ghost">
                  Explore campaigns
                </ButtonLink>
              )}
            </div>
            <p className="mt-4 text-[10.5px] leading-5 text-ink-muted">
              Need to correct something? Contact the team with reference{" "}
              <span className="font-mono font-semibold text-ink">{donation.reference}</span>.
            </p>
          </div>
        </div>
        <p className="mt-4 text-center text-[10px] text-ink-muted">
          <Link to="/" className="font-semibold hover:text-ink">
            Return to WarmConnect
          </Link>
        </p>
      </div>
    </div>
  );
}
