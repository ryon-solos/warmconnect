import { useMemo, useState, type FormEvent } from "react";
import {
  CalendarClock,
  CreditCard,
  Gauge,
  Layers,
  Megaphone,
  Pause,
  Play,
  Plus,
  Wallet,
} from "lucide-react";
import type { AdPool, AdPoolTarget } from "../../types";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { AD_POLICY_NOTES } from "../../lib/economics";
import { AD_TARGET_LABELS } from "../../lib/constants";
import {
  adForPool,
  advertiserForUser,
  campaignName,
  poolStats,
} from "../../lib/selectors";
import {
  formatCurrency,
  formatDate,
  fromDateTimeLocal,
  localInputDaysFromNow,
  toDateTimeLocal,
} from "../../lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  CardBody,
  DemoBadge,
  EmptyState,
  FormSection,
  Input,
  Modal,
  PageHeader,
  Progress,
  Select,
  StatCard,
} from "../../components/ui";
import {
  AdPoolStatusBadge,
  AdStatusBadge,
} from "../../components/domain/StatusBadges";

interface PoolForm {
  name: string;
  target: AdPoolTarget;
  campaignId: string;
  budget: string;
  cpv: string;
  startsAt: string;
  endsAt: string;
}

function blankPoolForm(): PoolForm {
  return {
    name: "",
    target: "campaign",
    campaignId: "",
    budget: "200",
    cpv: "1.00",
    startsAt: toDateTimeLocal(new Date().toISOString()),
    endsAt: localInputDaysFromNow(14),
  };
}

export function AdvertiserPoolsPage() {
  const { db, currentUser, createPool, topUpPool, setPoolStatus } = useStore();
  const { success, error: toastError } = useToast();
  const advertiser = useMemo(() => advertiserForUser(db, currentUser), [db, currentUser]);
  const activeCampaigns = useMemo(
    () => db.campaigns.filter((campaign) => campaign.status === "active" && campaign.published),
    [db.campaigns],
  );
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<PoolForm>(() => blankPoolForm());
  const [formError, setFormError] = useState("");
  const [topUpPoolId, setTopUpPoolId] = useState<string | null>(null);
  const [topUpAmount, setTopUpAmount] = useState("50");
  const [topUpError, setTopUpError] = useState("");

  if (!currentUser) return null;

  if (!advertiser) {
    return (
      <Card className="p-6">
        <EmptyState
          icon={Megaphone}
          title="No advertiser profile linked"
          description="Sign in with the advertiser demo account to manage prepaid ad pools."
          action={
            <ButtonLink to="/advertise" size="sm" variant="outline">
              Advertiser guide
            </ButtonLink>
          }
        />
      </Card>
    );
  }

  const pools = db.adPools
    .filter((pool) => pool.advertiserId === advertiser.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const totalBudget = pools.reduce((sum, pool) => sum + pool.budget, 0);
  const totalSpent = pools.reduce((sum, pool) => sum + pool.spent, 0);
  const totalRemaining = pools.reduce((sum, pool) => sum + (pool.budget - pool.spent), 0);
  const activePools = pools.filter((pool) => pool.status === "active").length;
  const topUpTarget = pools.find((pool) => pool.id === topUpPoolId) ?? null;
  const firstOpenCampaign = activeCampaigns[0]?.id ?? "";

  function openCreate() {
    const next = blankPoolForm();
    next.campaignId = firstOpenCampaign;
    setForm(next);
    setFormError("");
    setOpen(true);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const startsAt = fromDateTimeLocal(form.startsAt);
    const endsAt = fromDateTimeLocal(form.endsAt);
    if (!startsAt || !endsAt) {
      setFormError("Choose a valid start and end date for the pool.");
      return;
    }
    if (form.target === "campaign" && !form.campaignId) {
      setFormError("Choose an active campaign, or target the WarmConnect Direct Fund.");
      return;
    }
    const result = createPool({
      name: form.name,
      target: form.target,
      campaignId: form.target === "campaign" ? form.campaignId : undefined,
      budget: Number(form.budget),
      cpv: Number(form.cpv),
      startsAt,
      endsAt,
    });
    if (!result.ok) {
      setFormError(result.error);
      toastError("Couldn't fund ad pool", result.error);
      return;
    }
    success(
      "Ad pool funded",
      `$${result.data.budget.toFixed(2)} moved from your wallet into ${result.data.name}. Submit a creative for review next.`,
    );
    setOpen(false);
    setForm(blankPoolForm());
  }

  function openTopUp(pool: AdPool) {
    setTopUpPoolId(pool.id);
    setTopUpAmount("50");
    setTopUpError("");
  }

  function submitTopUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!topUpTarget) return;
    setTopUpError("");
    const result = topUpPool(topUpTarget.id, Number(topUpAmount));
    if (!result.ok) {
      setTopUpError(result.error);
      toastError("Couldn't top up pool", result.error);
      return;
    }
    success(
      "Ad pool topped up",
      `$${Number(topUpAmount).toFixed(2)} was added to ${topUpTarget.name}. The hard cap increased by the same amount.`,
    );
    setTopUpPoolId(null);
  }

  function togglePoolStatus(pool: AdPool, status: "active" | "paused") {
    const result = setPoolStatus(pool.id, status);
    if (!result.ok) {
      toastError("Couldn't update pool status", result.error);
      return;
    }
    success(
      status === "active" ? "Pool resumed" : "Pool paused",
      status === "active"
        ? `${pool.name} can serve qualified views again until its hard cap is reached.`
        : `${pool.name} will stop serving ads until you resume it.`,
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Ad pools"
        title="Prepaid ad pools"
        description="Top up your wallet, then fund a pool against an active campaign or the Direct Fund. Each pool's budget is a hard cap and is deducted from your wallet up front."
        action={
          <Button
            type="button"
            variant="accent"
            onClick={openCreate}
            leadingIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            New ad pool
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Prepaid pools · hard capped" />
        <p className="text-[10.5px] text-ink-muted">
          Wallet available:{" "}
          <span className="font-semibold text-ink">{formatCurrency(advertiser.walletBalance)}</span>{" "}
          · {activePools} active pool{activePools === 1 ? "" : "s"}
        </p>
      </div>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Wallet balance"
          value={formatCurrency(advertiser.walletBalance)}
          detail="Top up in the prepaid wallet"
          icon={CreditCard}
          accent="pine"
        />
        <StatCard
          label="Prepaid pool budgets"
          value={formatCurrency(totalBudget)}
          detail={`${pools.length} pool${pools.length === 1 ? "" : "s"} funded`}
          icon={Layers}
          accent="ice"
        />
        <StatCard
          label="Spent on qualified views"
          value={formatCurrency(totalSpent)}
          detail="CPV billed once per qualified view"
          icon={Gauge}
          accent="ember"
        />
        <StatCard
          label="Remaining hard cap"
          value={formatCurrency(totalRemaining)}
          detail="No view can ever be billed past this"
          icon={Wallet}
          accent="sand"
        />
      </div>

      {pools.length ? (
        <div className="grid gap-5 lg:grid-cols-2">
          {pools.map((pool) => {
            const stats = poolStats(db, pool);
            const pacing = stats.pacing;
            const ad = adForPool(db, pool.id);
            const recipientLabel =
              pool.target === "campaign"
                ? campaignName(db, pool.campaignId)
                : "WarmConnect Direct Fund";
            return (
              <Card key={pool.id} className="flex flex-col p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[16px] font-semibold leading-snug tracking-[-0.015em] text-ink">
                        {pool.name}
                      </h2>
                      <AdPoolStatusBadge status={pool.status} />
                    </div>
                    <p className="mt-1 text-[11.5px] text-ink-muted">
                      {AD_TARGET_LABELS[pool.target]} · {recipientLabel}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-ink-muted">
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="h-3 w-3" aria-hidden="true" />
                        {formatDate(pool.startsAt)} – {formatDate(pool.endsAt)}
                      </span>
                      <span>·</span>
                      <span>{pacing.daysRemaining} day{pacing.daysRemaining === 1 ? "" : "s"} left</span>
                      <span>·</span>
                      <span>{stats.views} qualified view{stats.views === 1 ? "" : "s"}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[13px] font-semibold text-ink">
                      {formatCurrency(pacing.remaining)} left
                    </p>
                    <p className="text-[10px] text-ink-muted">
                      of {formatCurrency(pool.budget)} hard cap
                    </p>
                  </div>
                </div>

                <Progress
                  value={pacing.percentSpent}
                  className="mt-4"
                  label={`${pool.name} budget spent`}
                />
                <div className="mt-1.5 flex items-center justify-between text-[10.5px] text-ink-muted">
                  <span>
                    {formatCurrency(pool.spent)} spent · {formatCurrency(pool.cpv)} CPV · 97% to
                    recipient
                  </span>
                  <span>{Math.round(pacing.percentSpent)}% spent</span>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-2.5 text-[11px] sm:grid-cols-4">
                  <div className="rounded-lg bg-cream/60 px-3 py-2">
                    <dt className="text-ink-muted">Daily budget pace</dt>
                    <dd className="mt-0.5 font-semibold text-ink">
                      {formatCurrency(pacing.dailyBudget)}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-cream/60 px-3 py-2">
                    <dt className="text-ink-muted">Flex daily ceiling</dt>
                    <dd className="mt-0.5 font-semibold text-ink">
                      {formatCurrency(pacing.flexDailyBudget)}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-cream/60 px-3 py-2">
                    <dt className="text-ink-muted">Daily view target</dt>
                    <dd className="mt-0.5 font-semibold text-ink">{pacing.dailyViewTarget}</dd>
                  </div>
                  <div className="rounded-lg bg-cream/60 px-3 py-2">
                    <dt className="text-ink-muted">Ad runtime</dt>
                    <dd className="mt-0.5 font-semibold text-ink">~{pacing.runtimeSeconds}s</dd>
                  </div>
                </dl>
                <p className="mt-2 text-[10px] leading-4 text-ink-muted">{AD_POLICY_NOTES.metaDaily} The pool's prepaid budget remains the hard stop.</p>

                <div className="mt-4 rounded-xl border border-sand p-3.5">
                  {ad ? (
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                            Creative
                          </p>
                          <p className="mt-1 text-[12.5px] font-semibold text-ink">{ad.headline}</p>
                        </div>
                        <AdStatusBadge status={ad.status} />
                      </div>
                      {ad.reviewNote ? (
                        <p className="mt-1.5 text-[10.5px] leading-5 text-ink-muted">
                          WarmConnect note: {ad.reviewNote}
                        </p>
                      ) : (
                        <p className="mt-1.5 text-[10.5px] leading-5 text-ink-muted">
                          {ad.status === "active"
                            ? "Approved and serving on eligible placements while this pool is active."
                            : ad.status === "in_review"
                              ? "Waiting for WarmConnect ad review before serving."
                              : "This creative is paused."}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[12px] font-semibold text-ink">No creative yet</p>
                        <p className="mt-0.5 text-[10.5px] text-ink-muted">
                          A reviewed creative is required before this pool can serve.
                        </p>
                      </div>
                      <Badge tone="amber">Creative needed</Badge>
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <ButtonLink
                      to={`/advertiser/ads?poolId=${pool.id}`}
                      size="sm"
                      variant={ad ? "outline" : "primary"}
                    >
                      {ad ? "Open creative" : "Submit creative"}
                    </ButtonLink>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => openTopUp(pool)}
                    leadingIcon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Top up pool
                  </Button>
                  {pool.status === "active" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => togglePoolStatus(pool, "paused")}
                      leadingIcon={<Pause className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      Pause
                    </Button>
                  ) : null}
                  {pool.status === "paused" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => togglePoolStatus(pool, "active")}
                      leadingIcon={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      Resume
                    </Button>
                  ) : null}
                  {pool.status === "completed" ? (
                    <span className="inline-flex items-center px-2 text-[10.5px] text-ink-muted">
                      Budget fully spent — top up to reopen this pool.
                    </span>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardBody>
            <EmptyState
              icon={Layers}
              title="No ad pools yet"
              description="Fund your first prepaid pool against an active campaign or the WarmConnect Direct Fund. The budget comes out of your wallet immediately."
              action={
                <Button type="button" onClick={openCreate} leadingIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>
                  Create an ad pool
                </Button>
              }
            />
          </CardBody>
        </Card>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Fund a new ad pool"
        description="The full pool budget is deducted from your prepaid wallet now and acts as a hard cap for all future views."
        size="lg"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="pool-form" variant="accent">
              Fund pool
            </Button>
          </div>
        }
      >
        <form id="pool-form" onSubmit={submit} className="space-y-5" noValidate>
          {formError ? (
            <p
              role="alert"
              className="rounded-xl border border-[#F2CFC9] bg-[#FDF5F3] px-3.5 py-2.5 text-[12px] font-medium text-[#8C231A]"
            >
              {formError}
            </p>
          ) : null}
          <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper px-4 py-3 text-[11.5px]">
            <span className="text-ink-muted">Prepaid wallet available: </span>
            <span className="font-semibold text-pine-700">
              {formatCurrency(advertiser.walletBalance)}
            </span>
          </div>
          <FormSection title="Pool basics">
            <Input
              label="Pool name"
              required
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="e.g. Hearth & Home · Blanket Drive boost"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Recipient"
                value={form.target}
                onChange={(event) => {
                  const target = event.target.value as AdPoolTarget;
                  setForm({
                    ...form,
                    target,
                    campaignId: target === "direct" ? "" : form.campaignId || firstOpenCampaign,
                  });
                }}
              >
                <option value="campaign">A specific campaign's private pool</option>
                <option value="direct">WarmConnect Direct Fund (homepage)</option>
              </Select>
              {form.target === "campaign" ? (
                <Select
                  label="Campaign"
                  value={form.campaignId}
                  onChange={(event) => setForm({ ...form, campaignId: event.target.value })}
                >
                  <option value="">Select an active campaign</option>
                  {activeCampaigns.map((campaign) => (
                    <option key={campaign.id} value={campaign.id}>
                      {campaign.title}
                    </option>
                  ))}
                </Select>
              ) : (
                <div className="flex items-center rounded-lg border border-sand bg-cream/50 px-3.5 text-[11.5px] leading-5 text-ink-muted">
                  Homepage placements serve approved Direct Fund pools. 97% of each qualified view
                  goes to the fund.
                </div>
              )}
            </div>
          </FormSection>

          <FormSection title="Budget and cost per view">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Pool budget (USD)"
                type="number"
                min={10}
                step={10}
                required
                value={form.budget}
                onChange={(event) => setForm({ ...form, budget: event.target.value })}
                hint="Deducted from your prepaid wallet immediately. This is the hard cap."
              />
              <Input
                label="Cost per qualified view (USD)"
                type="number"
                min={0.05}
                max={10}
                step={0.05}
                required
                value={form.cpv}
                onChange={(event) => setForm({ ...form, cpv: event.target.value })}
                hint="Between $0.05 and $10.00. 97% goes to the recipient, 3% to WarmConnect."
              />
            </div>
          </FormSection>

          <FormSection title="Flight dates">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Starts at"
                type="datetime-local"
                required
                value={form.startsAt}
                onChange={(event) => setForm({ ...form, startsAt: event.target.value })}
              />
              <Input
                label="Ends at"
                type="datetime-local"
                required
                value={form.endsAt}
                onChange={(event) => setForm({ ...form, endsAt: event.target.value })}
                hint="Daily pacing spreads the remaining budget across the days left until this date."
              />
            </div>
          </FormSection>
          <p className="text-[10.5px] leading-5 text-ink-muted">
            {AD_POLICY_NOTES.hardCap} {AD_POLICY_NOTES.cpv}
          </p>
        </form>
      </Modal>

      <Modal
        open={Boolean(topUpTarget)}
        onClose={() => setTopUpPoolId(null)}
        title={topUpTarget ? `Top up · ${topUpTarget.name}` : "Top up pool"}
        description="Top-up funds move from your prepaid wallet and increase the pool's hard cap by the same amount."
        size="sm"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setTopUpPoolId(null)}>
              Cancel
            </Button>
            <Button type="submit" form="topup-form" variant="accent">
              Add funds
            </Button>
          </div>
        }
      >
        <form id="topup-form" onSubmit={submitTopUp} className="space-y-4" noValidate>
          {topUpError ? (
            <p
              role="alert"
              className="rounded-xl border border-[#F2CFC9] bg-[#FDF5F3] px-3.5 py-2.5 text-[12px] font-medium text-[#8C231A]"
            >
              {topUpError}
            </p>
          ) : null}
          {topUpTarget ? (
            <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper px-4 py-3 text-[11.5px] leading-5">
              <p>
                <span className="text-ink-muted">Wallet available: </span>
                <span className="font-semibold text-pine-700">
                  {formatCurrency(advertiser.walletBalance)}
                </span>
              </p>
              <p className="mt-1">
                <span className="text-ink-muted">Pool hard cap: </span>
                <span className="font-semibold text-ink">{formatCurrency(topUpTarget.budget)}</span>{" "}
                <span className="text-ink-muted">
                  ({formatCurrency(topUpTarget.spent)} spent, {formatCurrency(topUpTarget.budget - topUpTarget.spent)} left)
                </span>
              </p>
            </div>
          ) : null}
          <Input
            label="Top-up amount (USD)"
            type="number"
            min={10}
            step={10}
            required
            value={topUpAmount}
            onChange={(event) => setTopUpAmount(event.target.value)}
            hint="Minimum $10. Your wallet must cover the full amount."
          />
          <div className="flex flex-wrap gap-2">
            {[25, 50, 100, 250].map((amount) => (
              <button
                key={amount}
                type="button"
                onClick={() => setTopUpAmount(String(amount))}
                className="rounded-full border border-ink/15 bg-gradient-to-b from-white to-cream/60 px-3 py-1 text-[11px] font-semibold text-ink-700 shadow-button-outline transition duration-200 hover:-translate-y-0.5 hover:border-pine-500 hover:text-pine-700 hover:shadow-button-outline-hover active:translate-y-px"
              >
                ${amount}
              </button>
            ))}
          </div>
        </form>
      </Modal>
    </div>
  );
}
