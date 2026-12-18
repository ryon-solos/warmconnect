import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Download,
  HandHeart,
  Heart,
  ReceiptText,
  Search,
  ShieldCheck,
} from "lucide-react";
import type { Donation } from "../../types";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { DONATION_DESTINATION_LABELS } from "../../lib/constants";
import { campaignName, userDonations } from "../../lib/selectors";
import { downloadFile, formatCurrency, formatDate, formatDateTime } from "../../lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  DemoBadge,
  EmptyState,
  Modal,
  PageHeader,
  StatCard,
} from "../../components/ui";
import { DonationStatusBadge } from "../../components/domain/StatusBadges";

type DestinationFilter = "all" | "campaign" | "direct";

export function DashboardDonationsPage() {
  const { db, currentUser } = useStore();
  const { success } = useToast();
  const [searchParams] = useSearchParams();
  const [filter, setFilter] = useState<DestinationFilter>(
    searchParams.get("destination") === "direct"
      ? "direct"
      : searchParams.get("destination") === "campaign"
        ? "campaign"
        : "all",
  );
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [selected, setSelected] = useState<Donation | null>(null);

  const myDonations = useMemo(
    () => userDonations(db, currentUser?.id, currentUser?.email),
    [db, currentUser?.id, currentUser?.email],
  );

  if (!currentUser) return null;

  const completed = myDonations.filter((donation) => donation.status === "completed");
  const totalGiven = completed.reduce((sum, donation) => sum + donation.amount, 0);
  const totalFees = completed.reduce((sum, donation) => sum + donation.feeAmount, 0);
  const totalNet = completed.reduce((sum, donation) => sum + donation.netAmount, 0);
  const filtered = myDonations.filter((donation) => {
    if (filter !== "all" && donation.destination !== filter) return false;
    const haystack = [
      donation.reference,
      donation.purpose,
      donation.destination === "campaign" ? campaignName(db, donation.campaignId) : "direct fund",
      donation.status,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });

  function downloadReceipt(donation: Donation) {
    const recipient =
      donation.destination === "campaign"
        ? campaignName(db, donation.campaignId)
        : "WarmConnect Direct Fund";
    const lines = [
      "WarmConnect — Demo contribution record",
      "======================================",
      "",
      "THIS IS NOT A TAX RECEIPT. All records in this workspace are fictional demo data.",
      "",
      "Reference: " + donation.reference,
      "Date: " + formatDateTime(donation.createdAt),
      "Donor: " + donation.donorName,
      "Email: " + donation.donorEmail,
      "Status: " + donation.status,
      "Payment method: Simulated demo checkout",
      "Frequency: " + donation.frequency,
      "Destination: " + DONATION_DESTINATION_LABELS[donation.destination],
      "Recipient: " + recipient,
      "Purpose: " + donation.purpose,
      "",
      "Contribution amount: " + formatCurrency(donation.amount),
      "Platform fee (" + (donation.feeRate * 100).toFixed(0) + "%): " + formatCurrency(donation.feeAmount),
      "Net to recipient: " + formatCurrency(donation.netAmount),
      "",
      donation.destination === "campaign"
        ? "The net amount is credited to this campaign's private pool."
        : "The net amount is held in the Direct Fund for vetted-organization grants.",
      "",
      "No money was transferred and no tax deduction applies.",
    ];
    downloadFile(
      "warmconnect-demo-" + donation.reference + ".txt",
      lines.join("\n"),
      "text/plain;charset=utf-8",
    );
    success("Demo record downloaded", "This is a record of your sample contribution, not a tax receipt.");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Contributions"
        title="Your giving history"
        description="Every simulated contribution you have made, with its recipient, fee split and reference attached."
        action={
          <ButtonLink to="/donate" variant="accent" leadingIcon={<Heart className="h-4 w-4" aria-hidden="true" />}>
            Give again
          </ButtonLink>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Demo contributions · no money moved" />
        <p className="flex items-center gap-1 text-[10px] text-ink-muted">
          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          Records are not tax receipts
        </p>
      </div>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total contributed"
          value={formatCurrency(totalGiven)}
          detail={`${completed.length} completed record${completed.length === 1 ? "" : "s"}`}
          icon={HandHeart}
          accent="ember"
        />
        <StatCard
          label="Platform fees"
          value={formatCurrency(totalFees)}
          detail="5% on campaign gifts · 15% on Direct Fund gifts"
          icon={ReceiptText}
          accent="sand"
        />
        <StatCard
          label="To campaigns & fund"
          value={formatCurrency(totalNet)}
          detail="Net amount credited to recipients"
          icon={ShieldCheck}
          accent="pine"
        />
        <StatCard
          label="All records"
          value={myDonations.length}
          detail="Includes pending simulated gifts"
          icon={Heart}
          accent="ice"
        />
      </div>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter contributions by destination">
            {(
              [
                { value: "all", label: "All" },
                { value: "campaign", label: "Campaign gifts" },
                { value: "direct", label: "Direct Fund" },
              ] as const
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setFilter(option.value)}
                className={
                  filter === option.value
                    ? "rounded-full border border-pine-800/60 bg-gradient-to-b from-pine-600 to-pine-800 px-3.5 py-1.5 text-[11.5px] font-semibold text-white shadow-button"
                    : "rounded-full border border-ink/15 bg-gradient-to-b from-white to-cream/60 px-3.5 py-1.5 text-[11.5px] font-semibold text-ink-700 shadow-button-outline transition duration-200 hover:-translate-y-0.5 hover:border-pine-500 hover:text-pine-700 hover:shadow-button-outline-hover active:translate-y-px"
                }
                aria-pressed={filter === option.value}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className="w-full max-w-xs">
            <label htmlFor="donation-search" className="sr-only">
              Search contributions
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                id="donation-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search reference, campaign or purpose"
                className="h-10 w-full rounded-xl border border-ink/15 bg-white pl-9 pr-3 text-[13px] text-ink shadow-[inset_0_1px_2px_rgba(20,32,27,0.04)] outline-none transition duration-200 hover:border-ink/25 focus:border-pine-600 focus:ring-4 focus:ring-pine-700/15 placeholder:text-ink-muted/70"
              />
            </div>
          </div>
        </div>

        <div className="mt-5">
          {filtered.length ? (
            <ul className="divide-y divide-sand">
              {filtered.map((donation) => {
                const recipient =
                  donation.destination === "campaign"
                    ? campaignName(db, donation.campaignId)
                    : "WarmConnect Direct Fund";
                return (
                  <li key={donation.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[14px] font-semibold text-ink">{recipient}</p>
                          <Badge tone={donation.destination === "campaign" ? "info" : "amber"}>
                            {DONATION_DESTINATION_LABELS[donation.destination]}
                          </Badge>
                          <DonationStatusBadge status={donation.status} />
                        </div>
                        <p className="mt-1 text-[12px] leading-5 text-ink-muted">{donation.purpose}</p>
                        <p className="mt-1 font-mono text-[10.5px] text-ink-muted">
                          {donation.reference} · {formatDate(donation.createdAt)} ·{" "}
                          {donation.frequency === "monthly" ? "Monthly" : "One-time"}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-4 sm:flex-col sm:items-end sm:gap-1">
                        <div className="text-right">
                          <p className="text-[15px] font-semibold text-ink">
                            {formatCurrency(donation.amount)}
                          </p>
                          <p className="text-[10.5px] text-ink-muted">
                            Fee {formatCurrency(donation.feeAmount)} ({(donation.feeRate * 100).toFixed(0)}%) ·{" "}
                            <span className="font-medium text-pine-700">
                              {formatCurrency(donation.netAmount)} net
                            </span>
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        leadingIcon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
                        onClick={() => downloadReceipt(donation)}
                      >
                        Download record
                      </Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => setSelected(donation)}>
                        Details
                      </Button>
                      {donation.destination === "campaign" && donation.campaignId ? (
                        <ButtonLink
                          to={`/campaigns/${donation.campaignId}`}
                          size="sm"
                          variant="ghost"
                        >
                          View campaign
                        </ButtonLink>
                      ) : (
                        <ButtonLink to="/direct-fund" size="sm" variant="ghost">
                          View Direct Fund
                        </ButtonLink>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : myDonations.length ? (
            <EmptyState
              icon={Search}
              compact
              title="No matching contributions"
              description="Try a different filter or clear the search text."
              action={
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setFilter("all");
                    setQuery("");
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={Heart}
              compact
              title="No contributions yet"
              description="Give to a specific campaign (5% fee) or the WarmConnect Direct Fund (15% fee) to see your records here."
              action={
                <ButtonLink to="/campaigns" size="sm">
                  Browse campaigns
                </ButtonLink>
              }
            />
          )}
        </div>
      </Card>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Contribution details"
        description={selected ? `Reference ${selected.reference}` : undefined}
        footer={
          selected ? (
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => downloadReceipt(selected)}
                leadingIcon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Download record
              </Button>
              <Button type="button" size="sm" onClick={() => setSelected(null)}>
                Close
              </Button>
            </div>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-4">
            <dl className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  label: "Recipient",
                  value:
                    selected.destination === "campaign"
                      ? campaignName(db, selected.campaignId)
                      : "WarmConnect Direct Fund",
                },
                { label: "Destination", value: DONATION_DESTINATION_LABELS[selected.destination] },
                { label: "Status", value: selected.status },
                { label: "Date", value: formatDateTime(selected.createdAt) },
                { label: "Donor", value: `${selected.donorName} · ${selected.donorEmail}` },
                { label: "Frequency", value: selected.frequency },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
                  <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                    {item.label}
                  </dt>
                  <dd className="mt-1 text-[12.5px] font-medium leading-5 text-ink">{item.value}</dd>
                </div>
              ))}
            </dl>
            <div className="rounded-xl border border-sand p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                Fee breakdown
              </p>
              <dl className="mt-3 space-y-2 text-[12.5px]">
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-muted">Contribution</dt>
                  <dd className="font-semibold text-ink">{formatCurrency(selected.amount)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-muted">
                    Platform fee ({(selected.feeRate * 100).toFixed(0)}%)
                  </dt>
                  <dd className="font-semibold text-ink">{formatCurrency(selected.feeAmount)}</dd>
                </div>
                <div className="flex justify-between gap-3 border-t border-sand pt-2">
                  <dt className="text-ink-muted">
                    Net to {selected.destination === "campaign" ? "campaign private pool" : "Direct Fund"}
                  </dt>
                  <dd className="font-semibold text-pine-700">{formatCurrency(selected.netAmount)}</dd>
                </div>
              </dl>
            </div>
            <p className="text-[11px] leading-5 text-ink-muted">
              Purpose: {selected.purpose}. This is a fictional demo record stored only in this
              browser and is not a tax receipt.
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
