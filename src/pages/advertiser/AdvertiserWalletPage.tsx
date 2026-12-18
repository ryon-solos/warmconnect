import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowDownToLine,
  CreditCard,
  Layers,
  Megaphone,
  Plus,
  ReceiptText,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import type { WalletEntry } from "../../types";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import {
  advertiserForUser,
  advertiserSummary,
} from "../../lib/selectors";
import { formatCurrency, formatDateTime } from "../../lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  CardBody,
  CardHeader,
  DemoBadge,
  EmptyState,
  Input,
  PageHeader,
  StatCard,
} from "../../components/ui";

const walletKindLabels: Record<WalletEntry["kind"], string> = {
  top_up: "Top-up",
  pool_funding: "Pool funding",
  refund: "Refund",
  adjustment: "Adjustment",
};

const quickAmounts = [50, 100, 250, 500];

export function AdvertiserWalletPage() {
  const { db, currentUser, topUpWallet } = useStore();
  const { success, error: toastError } = useToast();
  const advertiser = useMemo(() => advertiserForUser(db, currentUser), [db, currentUser]);
  const [amount, setAmount] = useState("100");
  const [formError, setFormError] = useState("");

  if (!currentUser) return null;

  if (!advertiser) {
    return (
      <Card className="p-6">
        <EmptyState
          icon={Megaphone}
          title="No advertiser profile linked"
          description="Sign in with the advertiser demo account to manage your prepaid wallet."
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
  const entries = db.walletEntries
    .filter((entry) => entry.advertiserId === advertiser.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const totalToppedUp = entries
    .filter((entry) => entry.kind === "top_up")
    .reduce((sum, entry) => sum + entry.amount, 0);
  const totalAllocated = entries
    .filter((entry) => entry.kind === "pool_funding")
    .reduce((sum, entry) => sum + Math.abs(entry.amount), 0);
  const pools = db.adPools
    .filter((pool) => pool.advertiserId === advertiser.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const poolName = new Map(pools.map((pool) => [pool.id, pool.name]));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const parsed = Number(amount);
    const result = topUpWallet(parsed);
    if (!result.ok) {
      setFormError(result.error);
      toastError("Couldn't top up wallet", result.error);
      return;
    }
    success(
      "Prepaid wallet topped up",
      `${formatCurrency(result.data.amount)} of simulated prepaid credit is now available to fund or top up ad pools.`,
    );
    setFormError("");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Prepaid wallet"
        title="Your advertising wallet"
        description="Advertisers pre-fund a wallet before creating pools. Funding a pool or topping it up moves money from this wallet into that pool's hard-capped budget — there is no post-paid billing."
        action={
          <ButtonLink to="/advertiser/pools" variant="outline">
            Manage pools
          </ButtonLink>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Simulated prepaid funds" />
        <p className="flex items-center gap-1.5 text-[10.5px] text-ink-muted">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          No real payment is taken and no card details are stored.
        </p>
      </div>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Wallet balance"
          value={formatCurrency(advertiser.walletBalance)}
          detail="Available to fund new pools or top-ups"
          icon={CreditCard}
          accent="pine"
        />
        <StatCard
          label="Total topped up"
          value={formatCurrency(totalToppedUp)}
          detail="Simulated prepaid credit added"
          icon={ArrowDownToLine}
          accent="ice"
        />
        <StatCard
          label="Allocated to pools"
          value={formatCurrency(totalAllocated)}
          detail={`${pools.length} pool${pools.length === 1 ? "" : "s"} funded`}
          icon={Layers}
          accent="ember"
        />
        <StatCard
          label="Pool budget remaining"
          value={formatCurrency(summary.remaining)}
          detail={`of ${formatCurrency(summary.totalBudget)} total prepaid`}
          icon={Wallet}
          accent="sand"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader
            title="Top up your wallet"
            description="Adds simulated prepaid credit. Minimum top-up is $10."
          />
          <CardBody className="pt-4">
            <form onSubmit={submit} className="space-y-4" noValidate>
              {formError ? (
                <p
                  role="alert"
                  className="rounded-xl border border-[#F2CFC9] bg-[#FDF5F3] px-3.5 py-2.5 text-[12px] font-medium text-[#8C231A]"
                >
                  {formError}
                </p>
              ) : null}
              <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                  Current wallet balance
                </p>
                <p className="mt-1 text-[26px] font-semibold leading-none tracking-[-0.03em] text-pine-700">
                  {formatCurrency(advertiser.walletBalance)}
                </p>
              </div>
              <Input
                label="Top-up amount (USD)"
                type="number"
                min={10}
                step={10}
                required
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value);
                  setFormError("");
                }}
                placeholder="100"
                hint="This is a simulated top-up stored only in your browser."
              />
              <div className="flex flex-wrap gap-2">
                {quickAmounts.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setAmount(String(value))}
                    className={
                      Number(amount) === value
                        ? "rounded-full border border-pine-800/60 bg-gradient-to-b from-pine-600 to-pine-800 px-3.5 py-1.5 text-[11.5px] font-semibold text-white shadow-button"
                        : "rounded-full border border-ink/15 bg-gradient-to-b from-white to-cream/60 px-3.5 py-1.5 text-[11.5px] font-semibold text-ink-700 shadow-button-outline transition duration-200 hover:-translate-y-0.5 hover:border-pine-500 hover:text-pine-700 hover:shadow-button-outline-hover active:translate-y-px"
                    }
                  >
                    ${value}
                  </button>
                ))}
              </div>
              <Button
                type="submit"
                variant="accent"
                leadingIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              >
                Add simulated credit
              </Button>
            </form>

            <div className="mt-5 rounded-xl border border-ice-200 bg-ice-50/60 p-3.5 text-[11px] leading-5 text-ink-600">
              <p className="font-semibold text-ink">How prepaid pools use this wallet</p>
              <p className="mt-1">
                When you fund a pool, its full budget moves out of the wallet immediately and
                becomes that pool's hard cap. Qualified views then deduct CPV from the pool's
                budget only — your wallet is never charged again for those views. Topping up a
                pool moves additional wallet funds into its hard cap.
              </p>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Wallet activity"
            description="Every simulated top-up and pool funding transfer for this advertiser."
          />
          <CardBody className="pt-4">
            {entries.length ? (
              <ul className="divide-y divide-sand">
                {entries.map((entry) => {
                  const credit = entry.amount >= 0;
                  return (
                    <li
                      key={entry.id}
                      className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone={credit ? "success" : entry.kind === "pool_funding" ? "info" : "neutral"}>
                            {walletKindLabels[entry.kind]}
                          </Badge>
                          {entry.poolId ? (
                            <span className="text-[10px] text-ink-muted">
                              {poolName.get(entry.poolId) ?? entry.poolId}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-[12px] font-medium leading-5 text-ink">
                          {entry.note}
                        </p>
                        <p className="mt-0.5 text-[10px] text-ink-muted">
                          {formatDateTime(entry.createdAt)}
                        </p>
                      </div>
                      <span
                        className={
                          credit
                            ? "shrink-0 text-[13px] font-semibold text-pine-700"
                            : "shrink-0 text-[13px] font-semibold text-ink"
                        }
                      >
                        {credit ? "+" : "−"}
                        {formatCurrency(Math.abs(entry.amount))}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState
                icon={ReceiptText}
                compact
                title="No wallet activity yet"
                description="Top up your prepaid wallet to start funding ad pools."
              />
            )}
          </CardBody>
        </Card>
      </div>

      {pools.length ? (
        <Card>
          <CardHeader
            title="Funded pool budgets"
            description="Each pool's hard cap and remaining balance after qualified view deductions."
            action={
              <ButtonLink to="/advertiser/pools" size="sm" variant="outline">
                Open pools
              </ButtonLink>
            }
          />
          <CardBody className="pt-4">
            <ul className="divide-y divide-sand">
              {pools.map((pool) => (
                <li
                  key={pool.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-ink">{pool.name}</p>
                    <p className="mt-0.5 text-[10.5px] text-ink-muted">
                      {formatCurrency(pool.cpv)} CPV · {formatCurrency(pool.spent)} spent ·{" "}
                      {pool.status === "completed"
                        ? "budget fully spent"
                        : pool.status === "paused"
                          ? "paused"
                          : "active"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[12.5px] font-semibold text-pine-700">
                      {formatCurrency(pool.budget - pool.spent)} left
                    </p>
                    <p className="text-[10px] text-ink-muted">
                      of {formatCurrency(pool.budget)} hard cap
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}
