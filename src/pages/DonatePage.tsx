import { useMemo, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  CheckCircle2,
  HeartHandshake,
  Info,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useStore } from "../context/StoreContext";
import { splitDonation } from "../lib/economics";
import { campaignStats } from "../lib/selectors";
import { formatCurrency, isEmail } from "../lib/utils";
import {
  isCheckoutDraft,
  saveCheckoutDraft,
  type CheckoutDraft,
} from "../lib/checkoutDraft";
import {
  Button,
  Checkbox,
  DemoBadge,
  FormSection,
  Input,
  Select,
} from "../components/ui";
import { CampaignArt } from "../components/domain/CampaignArt";

const suggestedAmounts = [25, 50, 100, 250];

const campaignPurposes = [
  "Winter essentials for this campaign",
  "Emergency cold-weather support",
  "Where this campaign needs it most",
];

export function DonatePage() {
  const { db, currentUser } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const queryCampaign = searchParams.get("campaign");
  const queryDestination = searchParams.get("destination");
  const queryAmount = Number(searchParams.get("amount"));
  const locationState = location.state as { draft?: unknown } | null;
  const restored = isCheckoutDraft(locationState?.draft) ? locationState.draft : null;

  const activeCampaigns = useMemo(
    () =>
      db.campaigns.filter(
        (campaign) => campaign.published && campaign.status === "active",
      ),
    [db.campaigns],
  );

  const initialDestination: CheckoutDraft["destination"] =
    restored?.destination ??
    (queryDestination === "direct"
      ? "direct"
      : queryCampaign && activeCampaigns.some((campaign) => campaign.id === queryCampaign)
        ? "campaign"
        : "campaign");
  const initialCampaignId =
    restored?.campaignId &&
    activeCampaigns.some((campaign) => campaign.id === restored.campaignId)
      ? restored.campaignId
      : queryCampaign && activeCampaigns.some((campaign) => campaign.id === queryCampaign)
        ? queryCampaign
        : activeCampaigns[0]?.id ?? "";

  const [destination, setDestination] = useState<"campaign" | "direct">(initialDestination);
  const [campaignId, setCampaignId] = useState(initialCampaignId);
  const [customAmount, setCustomAmount] = useState(
    restored
      ? String(restored.amount)
      : Number.isFinite(queryAmount) && queryAmount >= 5
        ? String(queryAmount)
        : "50",
  );
  const [selectedAmount, setSelectedAmount] = useState<number | null>(
    restored || Number.isFinite(queryAmount) ? null : 50,
  );
  const [frequency, setFrequency] = useState<"one-time" | "monthly">(
    restored?.frequency ?? "one-time",
  );
  const [purpose, setPurpose] = useState(restored?.purpose ?? campaignPurposes[0]);
  const [donorName, setDonorName] = useState(restored?.donorName ?? currentUser?.name ?? "");
  const [donorEmail, setDonorEmail] = useState(restored?.donorEmail ?? currentUser?.email ?? "");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const amount = customAmount !== "" ? Number(customAmount) : (selectedAmount ?? 0);
  const selectedCampaign = db.campaigns.find((campaign) => campaign.id === campaignId);
  const stats = selectedCampaign ? campaignStats(db, selectedCampaign) : null;
  const split =
    Number.isFinite(amount) && amount > 0
      ? splitDonation(destination, Math.min(amount, 50_000))
      : { feeRate: 0, feeAmount: 0, netAmount: 0 };
  const feePercent = destination === "direct" ? 15 : 5;
  const netPercent = destination === "direct" ? 85 : 95;
  const recipientLabel =
    destination === "direct"
      ? "WarmConnect Direct Fund"
      : (selectedCampaign?.title ?? "Selected campaign");

  function clearError(key: string) {
    setErrors((current) => ({ ...current, [key]: "" }));
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (destination === "campaign" && !selectedCampaign) {
      next.campaignId = "Choose a specific active campaign to support.";
    }
    if (!Number.isFinite(amount) || amount < 5) {
      next.amount = "Enter a contribution of at least $5.";
    } else if (amount > 50_000) {
      next.amount = "Online contributions are capped at $50,000 in this demo.";
    }
    if (donorName.trim().length < 2) next.donorName = "Please enter the name for the receipt.";
    if (!isEmail(donorEmail)) next.donorEmail = "Enter a valid email address for the receipt.";
    if (!consent) next.consent = "Please confirm these details before continuing.";
    setErrors(next);
    if (Object.keys(next).length > 0) {
      const first = document.querySelector<HTMLElement>('[aria-invalid="true"]');
      first?.focus();
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    return true;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validate()) return;
    const draft: CheckoutDraft = {
      donorName: donorName.trim(),
      donorEmail: donorEmail.trim(),
      amount: Math.round(amount * 100) / 100,
      frequency,
      destination,
      campaignId: destination === "campaign" ? campaignId : undefined,
      purpose:
        destination === "direct"
          ? "WarmConnect Direct Fund — vetted organizations"
          : purpose.trim() || "Winter essentials for this campaign",
    };
    saveCheckoutDraft(draft);
    navigate("/payment", { state: { draft } });
  }

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="max-w-3xl">
        <div className="flex flex-wrap items-center gap-2">
          <p className="eyebrow">Give directly</p>
          <DemoBadge label="Demo checkout · no charge" />
        </div>
        <h1 className="mt-4 text-[38px] font-semibold leading-[1.06] tracking-[-0.035em] text-ink sm:text-[48px]">
          Back a campaign — or the Direct Fund.
        </h1>
        <p className="mt-3 max-w-2xl text-[14px] leading-7 text-ink-muted">
          Pick one specific campaign and 95% of your gift goes into its private pool for the head
          organizer to spend. Choose the WarmConnect Direct Fund and 85% goes to grants for vetted
          organizations.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_0.65fr] lg:items-start"
      >
        <div className="rounded-2xl border border-sand bg-white p-5 sm:p-7">
          <FormSection step="1" title="Where should it go?">
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setDestination("campaign");
                  clearError("campaignId");
                }}
                aria-pressed={destination === "campaign"}
                className={`rounded-xl border p-4 text-left transition ${
                  destination === "campaign"
                    ? "border-pine-600 bg-pine-100/40 ring-1 ring-pine-600/20"
                    : "border-sand bg-white hover:border-ink/20 hover:bg-cream/40"
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                    <Sparkles className="h-4 w-4 text-pine-700" aria-hidden="true" />
                    A specific campaign
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-pine-700 ring-1 ring-sand">
                    95% to pool
                  </span>
                </span>
                <span className="mt-1.5 block text-[11.5px] leading-5 text-ink-muted">
                  The 5% platform fee stays with WarmConnect. The net amount is credited to the
                  campaign's private pool.
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDestination("direct");
                  clearError("campaignId");
                }}
                aria-pressed={destination === "direct"}
                className={`rounded-xl border p-4 text-left transition ${
                  destination === "direct"
                    ? "border-pine-600 bg-pine-100/40 ring-1 ring-pine-600/20"
                    : "border-sand bg-white hover:border-ink/20 hover:bg-cream/40"
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                    <HeartHandshake className="h-4 w-4 text-ember-600" aria-hidden="true" />
                    WarmConnect Direct Fund
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-ember-700 ring-1 ring-sand">
                    85% to vetted orgs
                  </span>
                </span>
                <span className="mt-1.5 block text-[11.5px] leading-5 text-ink-muted">
                  The 15% platform fee funds operations. WarmConnect allocates the net funds as
                  grants to vetted organizations.
                </span>
              </button>
            </div>

            {destination === "campaign" ? (
              <>
                <Select
                  label="Choose a campaign"
                  required
                  value={campaignId}
                  onChange={(event) => {
                    setCampaignId(event.target.value);
                    clearError("campaignId");
                  }}
                  error={errors.campaignId}
                >
                  <option value="">Select an active campaign</option>
                  {activeCampaigns.map((campaign) => (
                    <option key={campaign.id} value={campaign.id}>
                      {campaign.title} — {campaign.location}
                    </option>
                  ))}
                </Select>
                {selectedCampaign ? (
                  <div className="flex items-center gap-3 rounded-xl border border-sand bg-cream/40 p-3">
                    <div className="h-14 w-20 shrink-0 overflow-hidden rounded-xl">
                      <CampaignArt campaign={selectedCampaign} compact />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-semibold text-ink">
                        {selectedCampaign.title}
                      </p>
                      <p className="text-[10.5px] text-ink-muted">
                        Led by {selectedCampaign.organizationName}
                        {stats
                          ? ` · ${formatCurrency(stats.grossRaised)} raised · ${stats.progress}% of goal`
                          : ""}
                      </p>
                      <Link
                        to={`/campaigns/${selectedCampaign.id}`}
                        className="mt-0.5 inline-block text-[10.5px] font-semibold text-pine-700 hover:underline"
                      >
                        View campaign details
                      </Link>
                    </div>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="flex items-start gap-2.5 rounded-xl border border-sand bg-cream/60 p-3.5">
                <HeartHandshake className="mt-0.5 h-4 w-4 shrink-0 text-ember-600" aria-hidden="true" />
                <p className="text-[11.5px] leading-5 text-ink-600">
                  The WarmConnect team allocates Direct Fund money as grants to vetted
                  organizations and publishes every grant in the public ledger.{" "}
                  <Link to="/direct-fund" className="font-semibold text-pine-700 hover:underline">
                    See vetted organizations
                  </Link>
                  .
                </p>
              </div>
            )}
          </FormSection>

          <hr className="border-sand" />

          <FormSection step="2" title="Choose your amount">
            <div>
              <p className="text-[13px] font-semibold text-ink">Amount (USD)</p>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {suggestedAmounts.map((value) => {
                  const active = customAmount === "" && selectedAmount === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        setSelectedAmount(value);
                        setCustomAmount("");
                        clearError("amount");
                      }}
                      aria-pressed={active}
                      className={`rounded-xl border px-2 py-2.5 text-[13px] font-semibold transition ${
                        active
                          ? "border-pine-700 bg-pine-700 text-white"
                          : "border-sand bg-white text-ink-600 hover:border-ink/25"
                      }`}
                    >
                      ${value}
                    </button>
                  );
                })}
              </div>
              <div className="relative mt-2">
                <span
                  className="pointer-events-none absolute left-3.5 top-[36px] text-[13px] font-semibold text-ink-muted"
                  aria-hidden="true"
                >
                  $
                </span>
                <Input
                  label="Or enter a custom amount"
                  inputMode="decimal"
                  value={customAmount}
                  onChange={(event) => {
                    const next = event.target.value.replace(/[^0-9.]/g, "");
                    setCustomAmount(next);
                    setSelectedAmount(null);
                    clearError("amount");
                  }}
                  placeholder="75"
                  className="pl-7"
                  error={errors.amount}
                  hint="Minimum $5 · maximum $50,000 in this demo."
                />
              </div>
            </div>

            <div>
              <p className="text-[13px] font-semibold text-ink">Frequency</p>
              <div className="mt-2 flex gap-1.5 rounded-xl bg-cream p-1">
                {(
                  [
                    ["one-time", "One-time"],
                    ["monthly", "Monthly"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setFrequency(value)}
                    aria-pressed={frequency === value}
                    className={`flex-1 rounded-lg px-3 py-2 text-[11.5px] font-semibold transition ${
                      frequency === value ? "bg-white text-ink shadow-sm" : "text-ink-muted"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {frequency === "monthly" ? (
                <p className="mt-1.5 flex items-start gap-1.5 text-[10.5px] leading-4 text-ink-muted">
                  <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                  This demo records a single sample monthly commitment. No recurring billing is
                  created.
                </p>
              ) : null}
            </div>

            {destination === "campaign" ? (
              <Input
                label="Purpose note (optional)"
                value={purpose}
                onChange={(event) => setPurpose(event.target.value)}
                placeholder="e.g. Winter essentials for this campaign"
              />
            ) : null}
          </FormSection>

          <hr className="border-sand" />

          <FormSection
            step="3"
            title="Your details"
            description="Used for your receipt and the contribution record in this demo."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Input
                label="Full name"
                required
                autoComplete="name"
                value={donorName}
                onChange={(event) => {
                  setDonorName(event.target.value);
                  clearError("donorName");
                }}
                error={errors.donorName}
                placeholder="Your name"
              />
              <Input
                label="Email address"
                type="email"
                required
                autoComplete="email"
                value={donorEmail}
                onChange={(event) => {
                  setDonorEmail(event.target.value);
                  clearError("donorEmail");
                }}
                error={errors.donorEmail}
                placeholder="you@example.com"
              />
            </div>
            <Checkbox
              label={
                <>
                  I confirm these details are correct and I'm ready to continue.{" "}
                  <span className="text-ember-500">*</span>
                </>
              }
              description="You'll review the amount and choose a payment method on the next step. No card details are collected here."
              checked={consent}
              onChange={(event) => {
                setConsent(event.target.checked);
                clearError("consent");
              }}
              error={errors.consent}
            />
          </FormSection>
        </div>

        <aside className="lg:sticky lg:top-28">
          <div className="rounded-2xl border border-sand bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">
                Your contribution
              </h2>
              <DemoBadge label="Demo" />
            </div>
            <div className="mt-4 rounded-xl bg-cream/70 p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                You give
              </p>
              <p className="mt-1 text-[32px] font-semibold leading-none tracking-[-0.03em] text-ink">
                {formatCurrency(Number.isFinite(amount) ? Math.max(0, amount) : 0)}
              </p>
              <p className="mt-1.5 text-[11px] text-ink-muted">
                {frequency === "monthly" ? "Monthly contribution" : "One-time contribution"}
              </p>
            </div>

            <dl className="mt-4 space-y-2.5 border-b border-sand pb-4 text-[11.5px]">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-ink-muted">Designated to</dt>
                <dd className="max-w-[62%] text-right font-medium leading-5 text-ink">
                  {recipientLabel}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-ink-muted">Platform fee ({feePercent}%)</dt>
                <dd className="text-right font-medium text-ink">{formatCurrency(split.feeAmount)}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-ink-muted">
                  {destination === "direct" ? "To vetted organizations" : "To campaign private pool"} (
                  {netPercent}%)
                </dt>
                <dd className="text-right font-semibold text-pine-700">
                  {formatCurrency(split.netAmount)}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex items-start gap-2 rounded-xl border border-ice-200 bg-ice-50/70 p-3.5">
              <BadgeCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ice-600" aria-hidden="true" />
              <p className="text-[10.5px] leading-5 text-ink-600">
                {destination === "direct"
                  ? "Direct Fund gifts are tracked separately and can only be disbursed as grants to vetted organizations by the WarmConnect team."
                  : "The campaign's head organizer can spend this private pool on documented expenses. Published receipts appear in the public ledger."}
              </p>
            </div>

            <Button
              type="submit"
              variant="accent"
              size="lg"
              fullWidth
              className="mt-5"
              trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            >
              Continue to payment
            </Button>

            <div className="mt-4 space-y-2 border-t border-sand pt-3.5">
              <p className="flex items-center gap-1.5 text-[10px] text-ink-muted">
                <LockKeyhole className="h-3 w-3 shrink-0" aria-hidden="true" />
                No card details on this page.
              </p>
              <p className="flex items-center gap-1.5 text-[10px] text-ink-muted">
                <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                You'll confirm the amount before paying.
              </p>
              <p className="flex items-center gap-1.5 text-[10px] text-ink-muted">
                <Banknote className="h-3 w-3 shrink-0" aria-hidden="true" />
                The record stays in this browser only.
              </p>
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-sand bg-cream/60 p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-pine-700">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              No money changes hands here
            </p>
            <p className="mt-1 text-[10.5px] leading-5 text-ink-muted">
              This is a demonstration checkout. Every completed record appears on the{" "}
              <Link
                to="/transparency"
                className="font-semibold text-ink underline decoration-sand underline-offset-2 hover:decoration-ink"
              >
                transparency page
              </Link>{" "}
              with its fee and net amount.
            </p>
          </div>

          <p className="mt-3 px-1 text-[10px] leading-5 text-ink-muted">
            Want to add money to a campaign without paying?{" "}
            <Link to="/campaigns" className="font-semibold text-pine-700 hover:underline">
              Watch a sponsored ad
            </Link>{" "}
            and 97% of the view cost goes to that campaign or the Direct Fund.
          </p>
        </aside>
      </form>
    </div>
  );
}
