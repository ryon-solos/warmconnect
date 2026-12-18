import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  Banknote,
  Building2,
  CheckCircle2,
  HandCoins,
  MapPin,
  Send,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { directFundSummary, platformRevenue } from "../../lib/selectors";
import { formatCurrency, formatDate, formatDateTime } from "../../lib/utils";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DemoBadge,
  EmptyState,
  FormSection,
  Input,
  PageHeader,
  Select,
  StatCard,
  Textarea,
} from "../../components/ui";

const quickGrantAmounts = [100, 250, 500];

export function AdminDirectFundPage() {
  const { db, addDirectGrant } = useStore();
  const { success, error: toastError } = useToast();
  const summary = directFundSummary(db);
  const platform = platformRevenue(db);
  const organizations = db.vettedOrganizations;
  const activeOrganizations = organizations.filter((org) => org.status === "active");
  const grants = [...db.directGrants].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const campaignPoolsAd = platform.adPlatform;
  const directAdPlatformShare = summary.platformAdShare;

  const [organizationId, setOrganizationId] = useState(activeOrganizations[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!organizationId) {
      setError("Choose a vetted organization to receive this grant.");
      return;
    }
    if (!amount.trim()) {
      setError("Enter a grant amount.");
      return;
    }
    const result = addDirectGrant({
      organizationId,
      amount: Number(amount),
      note,
    });
    if (!result.ok) {
      setError(result.error);
      toastError("Couldn't record grant", result.error);
      return;
    }
    success(
      "Direct Fund grant recorded",
      `${formatCurrency(result.data.amount)} was allocated to ${result.data.organizationName} (${result.data.reference}).`,
    );
    setAmount("");
    setNote("");
  }

  const canGrant = activeOrganizations.length > 0 && summary.available > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Direct Fund"
        title="WarmConnect Direct Fund grants"
        description="Direct donations carry a 15% platform fee (85% to the fund) and homepage ad views send 97% of each qualified view's cost to the fund. Disburse grants to vetted organizations from the available balance."
        action={
          <Badge tone={summary.available > 0 ? "success" : "neutral"} dot>
            {formatCurrency(summary.available)} available
          </Badge>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Demo fund accounting" />
        <p className="flex items-center gap-1.5 text-[10.5px] text-ink-muted">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Grants can never exceed the available Direct Fund balance.
        </p>
      </div>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Available to grant"
          value={formatCurrency(summary.available)}
          detail={`${formatCurrency(summary.grantsTotal)} granted to date`}
          icon={Wallet}
          accent="pine"
        />
        <StatCard
          label="Direct donations (85% net)"
          value={formatCurrency(summary.netDonations)}
          detail={`${formatCurrency(summary.grossDonations)} gross from ${summary.donorCount} donor${summary.donorCount === 1 ? "" : "s"} · 15% fee`}
          icon={Banknote}
          accent="ice"
        />
        <StatCard
          label="Direct ad funding (97%)"
          value={formatCurrency(summary.adRevenue)}
          detail={`${summary.views.toLocaleString("en-US")} qualified homepage views`}
          icon={TrendingUp}
          accent="ember"
        />
        <StatCard
          label="Total fund inflows"
          value={formatCurrency(summary.netDonations + summary.adRevenue)}
          detail={`${formatCurrency(summary.netDonations)} donations + ${formatCurrency(summary.adRevenue)} ads`}
          icon={HandCoins}
          accent="sand"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <CardHeader
            title="Record a Direct Fund grant"
            description="Grants are recorded in the public transparency ledger with the recipient organization."
          />
          <CardBody className="pt-4">
            {canGrant ? (
              <form onSubmit={submit} className="space-y-5" noValidate>
                {error ? (
                  <p
                    role="alert"
                    className="rounded-xl border border-[#F2CFC9] bg-[#FDF5F3] px-3.5 py-2.5 text-[12px] font-medium text-[#8C231A]"
                  >
                    {error}
                  </p>
                ) : null}

                <FormSection title="Recipient & amount">
                  <Select
                    label="Vetted organization"
                    required
                    value={organizationId}
                    onChange={(event) => setOrganizationId(event.target.value)}
                    hint="Only active, vetted organizations can receive grants."
                  >
                    {activeOrganizations.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.name} · {org.location}
                      </option>
                    ))}
                  </Select>
                  <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper px-4 py-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                      Available Direct Fund balance
                    </p>
                    <p className="mt-1 text-[24px] font-semibold leading-none tracking-[-0.03em] text-pine-700">
                      {formatCurrency(summary.available)}
                    </p>
                    <p className="mt-1 text-[10.5px] text-ink-muted">
                      A grant cannot be larger than this available balance.
                    </p>
                  </div>
                  <Input
                    label="Grant amount (USD)"
                    type="number"
                    min={1}
                    max={summary.available}
                    step={1}
                    required
                    value={amount}
                    onChange={(event) => {
                      setAmount(event.target.value);
                      setError("");
                    }}
                    placeholder="250"
                    hint={`Maximum ${formatCurrency(summary.available)}.`}
                  />
                  <div className="flex flex-wrap gap-2">
                    {quickGrantAmounts.map((value) => (
                      <button
                        key={value}
                        type="button"
                        disabled={value > summary.available}
                        onClick={() => setAmount(String(value))}
                        className={
                          Number(amount) === value
                            ? "rounded-full border border-pine-800/60 bg-gradient-to-b from-pine-600 to-pine-800 px-3.5 py-1.5 text-[11.5px] font-semibold text-white shadow-button"
                            : "rounded-full border border-ink/15 bg-gradient-to-b from-white to-cream/60 px-3.5 py-1.5 text-[11.5px] font-semibold text-ink-700 shadow-button-outline transition duration-200 hover:-translate-y-0.5 hover:border-pine-500 hover:text-pine-700 hover:shadow-button-outline-hover active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40"
                        }
                      >
                        {formatCurrency(value)}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setAmount(summary.available.toFixed(2))}
                      className="rounded-full border border-ink/15 bg-gradient-to-b from-white to-cream/60 px-3.5 py-1.5 text-[11.5px] font-semibold text-ink-700 shadow-button-outline transition duration-200 hover:-translate-y-0.5 hover:border-pine-500 hover:text-pine-700 hover:shadow-button-outline-hover active:translate-y-px"
                    >
                      Use full balance
                    </button>
                  </div>
                </FormSection>

                <FormSection title="Grant purpose">
                  <Textarea
                    label="Note for the public ledger"
                    required
                    rows={3}
                    value={note}
                    onChange={(event) => {
                      setNote(event.target.value);
                      setError("");
                    }}
                    placeholder="e.g. Winter bedding restock for 40 emergency shelter beds."
                    hint="At least 5 characters. Shown publicly with the grant entry."
                  />
                </FormSection>

                <Button
                  type="submit"
                  variant="accent"
                  leadingIcon={<Send className="h-4 w-4" aria-hidden="true" />}
                >
                  Record grant
                </Button>
              </form>
            ) : (
              <EmptyState
                icon={HandCoins}
                title={
                  activeOrganizations.length === 0
                    ? "No active vetted organizations"
                    : "Direct Fund balance is fully allocated"
                }
                description={
                  activeOrganizations.length === 0
                    ? "Add or reactivate a vetted organization before recording grants."
                    : "Direct donations and qualified direct ad views will replenish the available balance. Existing grants are listed below."
                }
              />
            )}
          </CardBody>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Fund balance breakdown"
              description="How Direct Fund money is earned and allocated."
            />
            <CardBody className="pt-4">
              <dl className="space-y-2.5 text-[12px]">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
                  <dt className="text-ink-muted">Direct donations (gross)</dt>
                  <dd className="font-semibold text-ink">
                    {formatCurrency(summary.grossDonations)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
                  <dt className="text-ink-muted">15% platform fee on Direct gifts</dt>
                  <dd className="font-semibold text-ink">
                    − {formatCurrency(summary.grossDonations - summary.netDonations)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
                  <dt className="text-ink-muted">Direct ad funding (97% of direct views)</dt>
                  <dd className="font-semibold text-pine-700">
                    + {formatCurrency(summary.adRevenue)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
                  <dt className="text-ink-muted">Grants disbursed</dt>
                  <dd className="font-semibold text-ink">− {formatCurrency(summary.grantsTotal)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-pine-700/15 bg-pine-50 p-3">
                  <dt className="font-semibold text-ink">Available balance</dt>
                  <dd className="font-semibold text-pine-700">
                    {formatCurrency(summary.available)}
                  </dd>
                </div>
              </dl>
              <p className="mt-3 text-[10.5px] leading-5 text-ink-muted">
                Platform ad share across all placements is {formatCurrency(platform.adPlatform)} (3% of
                all qualified views); direct placements contributed{" "}
                {formatCurrency(directAdPlatformShare)} of that, and campaign placements contributed{" "}
                {formatCurrency(Math.max(0, campaignPoolsAd - directAdPlatformShare))}.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Vetted organizations"
              description="Organizations eligible to receive Direct Fund grants."
            />
            <CardBody className="pt-4">
              {organizations.length ? (
                <ul className="space-y-3">
                  {organizations.map((org) => (
                    <li key={org.id} className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
                            <Building2 className="h-3.5 w-3.5 text-pine-700" aria-hidden="true" />
                            {org.name}
                          </p>
                          <p className="mt-1 flex items-center gap-1 text-[11px] text-ink-muted">
                            <MapPin className="h-3 w-3" aria-hidden="true" />
                            {org.location} · verified {formatDate(org.verifiedAt)}
                          </p>
                        </div>
                        <Badge tone={org.status === "active" ? "success" : "neutral"} dot>
                          {org.status === "active" ? "Active" : "Paused"}
                        </Badge>
                      </div>
                      <p className="mt-1.5 text-[11.5px] leading-5 text-ink-600">{org.focus}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={Building2}
                  compact
                  title="No vetted organizations"
                  description="Vetted organizations ready for grants appear here."
                />
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader
          title="Direct Fund grants ledger"
          description="Every grant recorded against the Direct Fund, newest first."
          action={
            grants.length ? (
              <Badge tone="neutral">
                {grants.length} grant{grants.length === 1 ? "" : "s"} ·{" "}
                {formatCurrency(summary.grantsTotal)}
              </Badge>
            ) : null
          }
        />
        <CardBody className="pt-4">
          {grants.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-[11.5px]">
                <thead>
                  <tr className="border-b border-sand text-[9.5px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                    <th className="pb-2.5 pr-3">Date</th>
                    <th className="pb-2.5 pr-3">Reference</th>
                    <th className="pb-2.5 pr-3">Organization</th>
                    <th className="pb-2.5 pr-3">Purpose</th>
                    <th className="pb-2.5 pr-3 text-right">Amount</th>
                    <th className="pb-2.5">Recorded by</th>
                  </tr>
                </thead>
                <tbody>
                  {grants.map((grant) => (
                    <tr key={grant.id} className="border-b border-sand/70 last:border-0">
                      <td className="whitespace-nowrap py-2.5 pr-3 text-ink-muted">
                        {formatDate(grant.createdAt)}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pr-3 font-mono text-[10.5px] text-ink-muted">
                        {grant.reference}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-ink">{grant.organizationName}</td>
                      <td className="py-2.5 pr-3 text-ink-600">{grant.note}</td>
                      <td className="whitespace-nowrap py-2.5 pr-3 text-right font-semibold text-pine-700">
                        {formatCurrency(grant.amount)}
                      </td>
                      <td className="py-2.5 text-ink-muted">
                        {grant.createdBy ?? "WarmConnect team"}
                        <span className="block text-[10px]">{formatDateTime(grant.createdAt)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={HandCoins}
              compact
              title="No grants recorded yet"
              description="Record a grant above to allocate Direct Fund money to a vetted organization."
            />
          )}
          <p className="mt-3 flex items-start gap-1.5 text-[10.5px] leading-5 text-ink-muted">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-700" aria-hidden="true" />
            Direct Fund grants appear in the public ledger at{" "}
            <Link to="/transparency" className="font-semibold text-pine-700 hover:underline">
              Transparency
            </Link>{" "}
            alongside donations, ad funding and published campaign expenses.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
