import { useMemo, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Check,
  Copy,
  CreditCard,
  HeartHandshake,
  Info,
  LockKeyhole,
  Minus,
  Package,
  Plus,
  Sparkles,
  Truck,
} from "lucide-react";
import type { Donation, DonationItem } from "../types";
import { useStore } from "../context/StoreContext";
import { useToast } from "../context/ToastContext";
import { campaignStats } from "../lib/selectors";
import { formatCurrency, formatDate, isEmail } from "../lib/utils";
import {
  isCheckoutDraft,
  saveCheckoutDraft,
  type CheckoutDraft,
} from "../lib/checkoutDraft";
import {
  Button,
  ButtonLink,
  Checkbox,
  DemoBadge,
  FormSection,
  Input,
  Select,
} from "../components/ui";
import { CampaignArt } from "../components/domain/CampaignArt";
import { DonationStatusBadge } from "../components/domain/StatusBadges";

const suggestedAmounts = [25, 50, 100, 250];

const purposeOptions = [
  "Warm bedding and blankets",
  "Winter clothing and footwear",
  "Emergency heating support",
  "Ice-storm emergency kits",
  "Where the need is greatest",
];

interface ItemRow {
  id: string;
  name: string;
  quantity: string;
}

interface FormState {
  type: "monetary" | "items";
  frequency: "one-time" | "monthly";
  campaignId: string;
  purpose: string;
  donorName: string;
  donorEmail: string;
  consent: boolean;
}

export function DonatePage() {
  const { db, currentUser, createDonation } = useStore();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const queryCampaign = searchParams.get("campaign");
  const queryType = searchParams.get("type");
  const queryAmount = Number(searchParams.get("amount"));
  const locationState = location.state as { draft?: unknown } | null;
  const restored = isCheckoutDraft(locationState?.draft) ? locationState.draft : null;

  const activeCampaigns = useMemo(
    () => db.campaigns.filter((campaign) => campaign.published && campaign.status === "active"),
    [db.campaigns],
  );
  const initialCampaign =
    restored?.campaignId && activeCampaigns.some((campaign) => campaign.id === restored.campaignId)
      ? restored.campaignId
      : queryCampaign && activeCampaigns.some((campaign) => campaign.id === queryCampaign)
        ? queryCampaign
        : "general";

  const [form, setForm] = useState<FormState>({
    type: restored ? "monetary" : queryType === "items" ? "items" : "monetary",
    frequency: restored?.frequency ?? "one-time",
    campaignId: initialCampaign,
    purpose: restored?.purpose ?? "Where the need is greatest",
    donorName: restored?.donorName ?? currentUser?.name ?? "",
    donorEmail: restored?.donorEmail ?? currentUser?.email ?? "",
    consent: false,
  });
  const [selectedAmount, setSelectedAmount] = useState<number | null>(
    restored ? null : Number.isFinite(queryAmount) && queryAmount >= 5 ? null : 50,
  );
  const [customAmount, setCustomAmount] = useState(
    restored ? String(restored.amount) : Number.isFinite(queryAmount) && queryAmount >= 5 ? String(queryAmount) : "",
  );
  const [items, setItems] = useState<ItemRow[]>([{ id: "item-1", name: "", quantity: "1" }]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<Donation | null>(null);
  const [copied, setCopied] = useState(false);

  const amount = customAmount !== "" ? Number(customAmount) : (selectedAmount ?? 0);
  const selectedCampaign = db.campaigns.find((campaign) => campaign.id === form.campaignId);
  const stats = selectedCampaign ? campaignStats(db, selectedCampaign) : null;
  const itemTotal = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  }

  function updateItem(id: string, patch: Partial<ItemRow>) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    setErrors((current) => ({ ...current, items: "" }));
  }

  function addItem() {
    if (items.length >= 6) return;
    setItems((current) => [
      ...current,
      { id: `item-${Date.now()}-${current.length}`, name: "", quantity: "1" },
    ]);
  }

  function removeItem(id: string) {
    setItems((current) => (current.length > 1 ? current.filter((item) => item.id !== id) : current));
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (form.donorName.trim().length < 2) next.donorName = "Please enter the name for the receipt.";
    if (!isEmail(form.donorEmail)) next.donorEmail = "Enter a valid email address for the demo receipt.";
    if (form.type === "monetary") {
      if (!Number.isFinite(amount) || amount < 5) {
        next.amount = "Enter a contribution of at least $5.";
      } else if (amount > 50_000) {
        next.amount = "Online contributions are capped at $50,000. Contact the team for a larger gift.";
      }
    } else {
      const valid = items.filter(
        (item) => item.name.trim().length >= 2 && Number(item.quantity) >= 1 && Number(item.quantity) <= 100,
      );
      if (valid.length === 0) {
        next.items = "Add at least one item with a name and a quantity between 1 and 100.";
      }
    }
    if (!form.consent) {
      next.consent = "Please confirm your details before continuing.";
    }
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

    if (form.type === "monetary") {
      const draft: CheckoutDraft = {
        donorName: form.donorName.trim(),
        donorEmail: form.donorEmail.trim(),
        amount: Math.round(amount * 100) / 100,
        frequency: form.frequency,
        campaignId: form.campaignId,
        purpose: form.purpose,
      };
      saveCheckoutDraft(draft);
      navigate("/payment", { state: { draft } });
      return;
    }

    setSubmitting(true);
    window.setTimeout(() => {
      const donationItems: DonationItem[] = items
        .filter((item) => item.name.trim())
        .map((item) => ({ name: item.name.trim(), quantity: Number(item.quantity) || 1 }));
      const result = createDonation({
        donorName: form.donorName,
        donorEmail: form.donorEmail,
        campaignId: form.campaignId === "general" ? "general" : form.campaignId,
        amount: 0,
        frequency: form.frequency,
        type: "items",
        purpose: "In-kind winter essentials",
        items: donationItems,
      });
      setSubmitting(false);
      if (!result.ok) {
        error("We couldn't record that pledge", result.error);
        return;
      }
      setConfirmation(result.data);
      setCopied(false);
      success("Item pledge recorded", "Your pledge is now in the organizer workspace.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 550);
  }

  async function copyReference() {
    if (!confirmation) return;
    try {
      await navigator.clipboard.writeText(confirmation.reference);
      setCopied(true);
      success("Reference copied");
    } catch {
      error("Could not copy", `Your reference is ${confirmation.reference}`);
    }
  }

  function resetForm() {
    setConfirmation(null);
    setForm((current) => ({
      ...current,
      donorName: currentUser?.name ?? "",
      donorEmail: currentUser?.email ?? "",
      consent: false,
    }));
    setItems([{ id: "item-1", name: "", quantity: "1" }]);
    setErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (confirmation) {
    const confirmationCampaign = db.campaigns.find((campaign) => campaign.id === confirmation.campaignId);
    return (
      <div className="container-page py-10 sm:py-14">
        <div className="mx-auto max-w-3xl">
          <div className="overflow-hidden rounded-[32px] border border-sand bg-white shadow-soft">
            <div className="relative overflow-hidden border-b border-sand bg-[#F6F3EB] px-6 py-9 text-center sm:px-10">
              <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full border border-ember-100" aria-hidden="true" />
              <div className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full border border-ember-100" aria-hidden="true" />
              <span className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-pine-100 text-pine-600">
                <Check className="h-7 w-7" aria-hidden="true" />
              </span>
              <h1 className="relative mt-4 font-display text-3xl font-semibold tracking-[-0.02em] text-ink">
                {confirmation.type === "monetary" ? "Warmth is on its way." : "Your supplies are pledged."}
              </h1>
              <p className="relative mx-auto mt-2 max-w-md text-[13.5px] leading-6 text-ink-muted">
                {confirmation.type === "monetary"
                  ? "Your simulated contribution has been recorded against the relief ledger. No real payment was taken."
                  : "Your in-kind pledge has been recorded in this demo. No collection or delivery has been arranged."}
              </p>
              <div className="relative mt-4 inline-flex items-center gap-2 rounded-full border border-sand bg-white px-3 py-1.5 shadow-soft">
                <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Reference</span>
                <span className="font-mono text-[12px] font-semibold tracking-wide text-ink">{confirmation.reference}</span>
                <button type="button" onClick={copyReference} className="text-ink-muted transition hover:text-ink" aria-label="Copy donation reference">
                  {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                </button>
              </div>
            </div>

            <div className="px-6 py-6 sm:px-10 sm:py-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-sand pb-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Demo receipt</p>
                  <p className="mt-0.5 text-[12.5px] text-ink-600">
                    Recorded {formatDate(confirmation.createdAt)} · {confirmation.donorEmail}
                  </p>
                </div>
                <DonationStatusBadge status={confirmation.status} />
              </div>

              <dl className="space-y-3 py-5">
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-[12px] text-ink-muted">
                    {confirmation.type === "monetary" ? "Contribution" : "In-kind pledge"}
                  </dt>
                  <dd className="text-right text-[13px] font-semibold text-ink">
                    {confirmation.type === "monetary"
                      ? formatCurrency(confirmation.amount)
                      : `${confirmation.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0} essential items`}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-[12px] text-ink-muted">Designated to</dt>
                  <dd className="text-right text-[13px] font-medium text-ink">
                    {confirmation.campaignId === "general"
                      ? "General winter relief fund"
                      : confirmationCampaign?.title ?? "Winter relief campaign"}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-[12px] text-ink-muted">Frequency</dt>
                  <dd className="text-right text-[13px] font-medium capitalize text-ink">
                    {confirmation.frequency} {confirmation.type === "monetary" ? "demo record" : "pledge"}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-[12px] text-ink-muted">Payment status</dt>
                  <dd className="text-right text-[13px] font-medium text-pine-600">
                    Completed · simulated demo only
                  </dd>
                </div>
              </dl>

              <div className="rounded-2xl border border-ice-200 bg-ice-50/70 p-4">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ice-600">
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                  This is a demonstration checkout
                </p>
                <p className="mt-1 text-[11.5px] leading-5 text-ink-600">
                  No card details were collected, no money moved and no goods will be purchased or
                  delivered. The record exists only in your browser and is shown on the transparency
                  page to demonstrate how a public ledger works.
                </p>
              </div>

              <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                <ButtonLink to="/transparency" variant="primary">
                  See it in the ledger
                </ButtonLink>
                {confirmationCampaign ? (
                  <ButtonLink to={`/campaigns/${confirmationCampaign.id}`} variant="outline">
                    Back to the campaign
                  </ButtonLink>
                ) : (
                  <ButtonLink to="/campaigns" variant="outline">
                    Explore campaigns
                  </ButtonLink>
                )}
                <Button variant="ghost" onClick={resetForm}>
                  Make another contribution
                </Button>
              </div>
              <p className="mt-4 text-[10.5px] text-ink-muted">
                {currentUser ? (
                  <>
                    This record is linked to your account.{" "}
                    <Link to="/dashboard/donations" className="font-semibold text-ember-600 hover:underline">
                      View contribution history
                    </Link>
                  </>
                ) : (
                  <>
                    Want to keep a record across visits?{" "}
                    <Link to="/register" className="font-semibold text-ember-600 hover:underline">
                      Create a demo account
                    </Link>
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="max-w-3xl">
        <div className="flex flex-wrap items-center gap-2">
          <p className="eyebrow">Make a difference</p>
          <DemoBadge label="Demo checkout · no charge" />
        </div>
        <h1 className="mt-3 font-display text-[38px] font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-[46px]">
          Turn a contribution into a warmer night.
        </h1>
        <p className="mt-3 max-w-2xl text-[14px] leading-7 text-ink-muted">
          Choose where your support goes and how you'd like to give. Every record is attached to the
          campaign ledger so you can follow the impact of this sample workspace.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_0.65fr] lg:items-start">
        <div className="space-y-4">
          <div className="rounded-[28px] border border-sand bg-white p-5 shadow-soft sm:p-7">
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-cream p-1.5">
              {(
                [
                  { value: "monetary", label: "Give money", icon: Banknote },
                  { value: "items", label: "Give essential items", icon: Package },
                ] as const
              ).map((option) => {
                const Icon = option.icon;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => update("type", option.value)}
                    aria-pressed={form.type === option.value}
                    className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-[12px] font-semibold transition sm:text-[12.5px] ${
                      form.type === option.value ? "bg-white text-ink shadow-sm" : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 space-y-6">
              <FormSection step="1" title={form.type === "monetary" ? "Choose your contribution" : "Choose the supplies"}>
                {form.type === "monetary" ? (
                  <>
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
                                setErrors((current) => ({ ...current, amount: "" }));
                              }}
                              aria-pressed={active}
                              className={`rounded-xl border px-2 py-2.5 text-[13px] font-semibold transition ${
                                active
                                  ? "border-ink bg-ink text-cream"
                                  : "border-sand bg-white text-ink-600 hover:border-ink/25"
                              }`}
                            >
                              ${value}
                            </button>
                          );
                        })}
                      </div>
                      <div className="relative mt-2">
                        <span className="pointer-events-none absolute left-3.5 top-[36px] text-[13px] font-semibold text-ink-muted" aria-hidden="true">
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
                            setErrors((current) => ({ ...current, amount: "" }));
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
                            onClick={() => update("frequency", value)}
                            aria-pressed={form.frequency === value}
                            className={`flex-1 rounded-lg px-3 py-2 text-[11.5px] font-semibold transition ${
                              form.frequency === value ? "bg-white text-ink shadow-sm" : "text-ink-muted"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      {form.frequency === "monthly" ? (
                        <p className="mt-1.5 flex items-start gap-1.5 text-[10.5px] leading-4 text-ink-muted">
                          <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                          This demo records a single sample monthly commitment. No recurring billing is
                          created.
                        </p>
                      ) : null}
                    </div>
                  </>
                ) : (
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13px] font-semibold text-ink">Items you can pledge</p>
                      <span className="text-[10.5px] text-ink-muted">{itemTotal} total items</span>
                    </div>
                    <div className="mt-2 space-y-2">
                      {items.map((item, index) => (
                        <div key={item.id} className="flex items-start gap-2 rounded-2xl border border-sand bg-cream/30 p-2.5">
                          <div className="min-w-0 flex-1">
                            <label htmlFor={`item-name-${item.id}`} className="sr-only">
                              Item {index + 1} name
                            </label>
                            <input
                              id={`item-name-${item.id}`}
                              type="text"
                              value={item.name}
                              onChange={(event) => updateItem(item.id, { name: event.target.value })}
                              placeholder="e.g. New twin blankets"
                              maxLength={80}
                              className="h-9 w-full rounded-lg border border-sand bg-white px-2.5 text-[12px] text-ink placeholder:text-ink-muted/60 focus:border-ember-300 focus:outline-none focus:ring-2 focus:ring-ember-100"
                            />
                          </div>
                          <div className="flex items-center rounded-lg border border-sand bg-white">
                            <button
                              type="button"
                              onClick={() => updateItem(item.id, { quantity: String(Math.max(1, (Number(item.quantity) || 1) - 1)) })}
                              className="flex h-9 w-8 items-center justify-center text-ink-muted hover:text-ink"
                              aria-label={`Decrease quantity for item ${index + 1}`}
                            >
                              <Minus className="h-3 w-3" aria-hidden="true" />
                            </button>
                            <label htmlFor={`item-qty-${item.id}`} className="sr-only">
                              Quantity for item {index + 1}
                            </label>
                            <input
                              id={`item-qty-${item.id}`}
                              type="number"
                              min={1}
                              max={100}
                              value={item.quantity}
                              onChange={(event) => updateItem(item.id, { quantity: event.target.value })}
                              className="h-9 w-9 border-x border-sand bg-transparent text-center text-[11.5px] font-semibold text-ink focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => updateItem(item.id, { quantity: String(Math.min(100, (Number(item.quantity) || 0) + 1)) })}
                              className="flex h-9 w-8 items-center justify-center text-ink-muted hover:text-ink"
                              aria-label={`Increase quantity for item ${index + 1}`}
                            >
                              <Plus className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            disabled={items.length === 1}
                            className="mt-1 text-[10px] font-semibold text-ink-muted transition hover:text-[#B42318] disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                    {errors.items ? (
                      <p className="mt-1.5 text-[12px] font-medium text-[#B42318]" role="alert">
                        {errors.items}
                      </p>
                    ) : null}
                    <button
                      type="button"
                      onClick={addItem}
                      disabled={items.length >= 6}
                      className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-semibold text-ember-600 hover:text-ember-700 disabled:opacity-40"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                      Add another item
                    </button>
                    <div className="mt-3 flex items-start gap-2 rounded-xl bg-cream/70 p-3 text-[10.5px] leading-5 text-ink-muted">
                      <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      In a live deployment an organizer would arrange drop-off or collection after
                      reviewing your pledge. Nothing is collected in this demo.
                    </div>
                  </div>
                )}
              </FormSection>

              <hr className="border-sand" />

              <FormSection step="2" title="Choose where it goes" description="Campaigns are sample records. The general fund supports the most urgent verified needs.">
                <Select
                  label="Campaign or fund"
                  value={form.campaignId}
                  onChange={(event) => update("campaignId", event.target.value)}
                >
                  <option value="general">General winter relief fund</option>
                  {activeCampaigns.map((campaign) => (
                    <option key={campaign.id} value={campaign.id}>
                      {campaign.title} — {campaign.location}
                    </option>
                  ))}
                </Select>
                {form.type === "monetary" ? (
                  <Select
                    label="Purpose"
                    value={form.purpose}
                    onChange={(event) => update("purpose", event.target.value)}
                  >
                    {purposeOptions.map((purpose) => (
                      <option key={purpose} value={purpose}>
                        {purpose}
                      </option>
                    ))}
                  </Select>
                ) : null}
                {selectedCampaign ? (
                  <div className="flex items-center gap-3 rounded-2xl border border-sand bg-cream/40 p-2.5">
                    <div className="h-12 w-16 shrink-0 overflow-hidden rounded-xl">
                      <CampaignArt campaign={selectedCampaign} compact />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[11.5px] font-semibold text-ink">{selectedCampaign.title}</p>
                      <p className="text-[10px] text-ink-muted">
                        {stats ? `${formatCurrency(stats.raised)} raised · ${stats.progress}% of goal` : null}
                      </p>
                    </div>
                  </div>
                ) : null}
              </FormSection>

              <hr className="border-sand" />

              <FormSection step="3" title="Your details" description="Used only for your receipt and the contribution record.">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Input
                    label="Full name"
                    required
                    autoComplete="name"
                    value={form.donorName}
                    onChange={(event) => update("donorName", event.target.value)}
                    error={errors.donorName}
                    placeholder="Your name"
                  />
                  <Input
                    label="Email address"
                    type="email"
                    required
                    autoComplete="email"
                    value={form.donorEmail}
                    onChange={(event) => update("donorEmail", event.target.value)}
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
                  description="You'll review the amount and choose a payment method on the next step. This page never asks for card details."
                  checked={form.consent}
                  onChange={(event) => update("consent", event.target.checked)}
                  error={errors.consent}
                />
              </FormSection>
            </div>
          </div>
        </div>

        <aside className="lg:sticky lg:top-28">
          <div className="rounded-[28px] border border-sand bg-white p-5 shadow-soft">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold text-ink">Your support</h2>
              <DemoBadge label="Demo" />
            </div>
            <div className="mt-4 rounded-2xl bg-cream/70 p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                {form.type === "monetary" ? "Contribution" : "Items pledged"}
              </p>
              <p className="mt-1 font-display text-[32px] font-semibold leading-none tracking-tight text-ink">
                {form.type === "monetary" ? formatCurrency(amount || 0) : `${itemTotal} items`}
              </p>
              <p className="mt-1.5 text-[11px] text-ink-muted">
                {form.type === "monetary"
                  ? form.frequency === "monthly"
                    ? "Monthly contribution"
                    : "One-time contribution"
                  : "In-kind pledge"}
              </p>
            </div>

            <dl className="mt-4 space-y-2.5 text-[11.5px]">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-ink-muted">Designated to</dt>
                <dd className="max-w-[60%] text-right font-medium leading-5 text-ink">
                  {selectedCampaign?.title ?? "General fund"}
                </dd>
              </div>
              {form.type === "monetary" ? (
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-ink-muted">Purpose</dt>
                  <dd className="max-w-[60%] text-right font-medium leading-5 text-ink">{form.purpose}</dd>
                </div>
              ) : null}
              <div className="flex items-start justify-between gap-3">
                <dt className="text-ink-muted">Payment method</dt>
                <dd className="text-right font-medium text-ink">
                  <span className="inline-flex items-center gap-1">
                    <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                    {form.type === "monetary" ? "Choose at payment" : "Not required"}
                  </span>
                </dd>
              </div>
            </dl>

            <Button
              type="submit"
              variant="accent"
              size="lg"
              fullWidth
              className="mt-5"
              loading={submitting}
              trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            >
              {submitting
                ? "Recording…"
                : form.type === "monetary"
                  ? "Continue to payment"
                  : "Pledge these items"}
            </Button>

            <div className="mt-4 space-y-2 border-t border-sand pt-3.5">
              <p className="flex items-center gap-1.5 text-[10px] text-ink-muted">
                <LockKeyhole className="h-3 w-3 shrink-0" aria-hidden="true" />
                No card details on this page.
              </p>
              <p className="flex items-center gap-1.5 text-[10px] text-ink-muted">
                <BadgeCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                You'll confirm the amount before paying.
              </p>
              <p className="flex items-center gap-1.5 text-[10px] text-ink-muted">
                <HeartHandshake className="h-3 w-3 shrink-0" aria-hidden="true" />
                Receipt and records stay in this browser.
              </p>
            </div>
          </div>

          <div className="mt-3 rounded-2xl border border-ice-200 bg-ice-50/60 p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ice-600">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Prefer to give supplies?
            </p>
            <p className="mt-1 text-[10.5px] leading-5 text-ink-600">
              Switch to “Give essential items” above to pledge blankets, coats, boots or kits.
            </p>
          </div>

          <div className="mt-3 rounded-2xl border border-sand bg-cream/60 p-4">
            <p className="text-[10.5px] leading-5 text-ink-muted">
              Suggested amounts are illustrative. Every completed demo contribution appears on the{" "}
              <Link to="/transparency" className="font-semibold text-ink underline decoration-sand underline-offset-2 hover:decoration-ink">
                transparency page
              </Link>{" "}
              and is tied to campaign records.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
