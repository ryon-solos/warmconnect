import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Banknote,
  Download,
  HandCoins,
  ReceiptText,
  Search,
  ShieldCheck,
} from "lucide-react";
import type { Donation } from "../../types";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import {
  campaignName,
  organizerCampaigns,
  organizerDonations,
} from "../../lib/selectors";
import {
  downloadFile,
  formatCurrency,
  formatDate,
  toCsv,
} from "../../lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  DemoBadge,
  EmptyState,
  PageHeader,
  StatCard,
} from "../../components/ui";
import { DonationStatusBadge } from "../../components/domain/StatusBadges";

export function OrganizerDonationsPage() {
  const { db, currentUser } = useStore();
  const { success } = useToast();
  const [campaignFilter, setCampaignFilter] = useState("all");
  const [query, setQuery] = useState("");

  const campaigns = useMemo(() => organizerCampaigns(db, currentUser?.id), [db, currentUser?.id]);
  const donations = useMemo(() => organizerDonations(db, currentUser?.id), [db, currentUser?.id]);

  if (!currentUser) return null;

  const completed = donations.filter((donation) => donation.status === "completed");
  const totalGross = completed.reduce((sum, donation) => sum + donation.amount, 0);
  const totalNet = completed.reduce((sum, donation) => sum + donation.netAmount, 0);
  const totalFees = completed.reduce((sum, donation) => sum + donation.feeAmount, 0);
  const donorCount = new Set(donations.map((donation) => donation.donorEmail.toLowerCase())).size;

  const filtered = donations.filter((donation) => {
    if (campaignFilter !== "all" && donation.campaignId !== campaignFilter) return false;
    const haystack = [
      donation.donorName,
      donation.donorEmail,
      donation.reference,
      donation.purpose,
      campaignName(db, donation.campaignId),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });

  function downloadCsv(rows: Donation[]) {
    const csv = toCsv([
      [
        "Date",
        "Reference",
        "Donor",
        "Email",
        "Campaign",
        "Amount (USD)",
        "Platform fee 5% (USD)",
        "Net to campaign pool (USD)",
        "Frequency",
        "Purpose",
        "Status",
      ],
      ...rows.map((donation) => [
        donation.createdAt,
        donation.reference,
        donation.donorName,
        donation.donorEmail,
        campaignName(db, donation.campaignId),
        donation.amount.toFixed(2),
        donation.feeAmount.toFixed(2),
        donation.netAmount.toFixed(2),
        donation.frequency,
        donation.purpose,
        donation.status,
      ]),
    ]);
    downloadFile("warmconnect-organizer-contributions.csv", csv);
    success("Contributions exported", "A CSV of your campaign contributions has been downloaded.");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Contributions"
        title="Contributions to your campaigns"
        description="Every contribution is designated to one of your campaigns. 5% supports the platform and 95% is credited to that campaign's private pool."
        action={
          <ButtonLink to="/organizer/pool" variant="outline">
            Open private pool
          </ButtonLink>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Demo contributions" />
        <p className="flex items-center gap-1.5 text-[10.5px] text-ink-muted">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Only contributions to campaigns you lead are shown here.
        </p>
      </div>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Gross contributions"
          value={formatCurrency(totalGross)}
          detail={`${completed.length} completed campaign gift${completed.length === 1 ? "" : "s"}`}
          icon={Banknote}
          accent="ember"
        />
        <StatCard
          label="Credited to pools"
          value={formatCurrency(totalNet)}
          detail="95% of each completed campaign contribution"
          icon={HandCoins}
          accent="pine"
        />
        <StatCard
          label="Platform fees (5%)"
          value={formatCurrency(totalFees)}
          detail="Retained by WarmConnect from completed gifts"
          icon={ReceiptText}
          accent="sand"
        />
        <StatCard
          label="Unique donors"
          value={donorCount}
          detail="Across campaigns you organize"
          icon={ShieldCheck}
          accent="ice"
        />
      </div>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label
                htmlFor="organizer-donation-campaign"
                className="mb-1.5 block text-[12px] font-semibold text-ink"
              >
                Campaign
              </label>
              <select
                id="organizer-donation-campaign"
                value={campaignFilter}
                onChange={(event) => setCampaignFilter(event.target.value)}
                className="h-10 rounded-xl border border-ink/15 bg-white px-3 text-[13px] text-ink shadow-[inset_0_1px_2px_rgba(20,32,27,0.04)] outline-none transition duration-200 hover:border-ink/25 focus:border-pine-600 focus:ring-4 focus:ring-pine-700/15"
              >
                <option value="all">All your campaigns</option>
                {campaigns.map((campaign) => (
                  <option key={campaign.id} value={campaign.id}>
                    {campaign.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="organizer-donation-search"
                className="mb-1.5 block text-[12px] font-semibold text-ink"
              >
                Search
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  id="organizer-donation-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Donor, reference or purpose"
                  className="h-10 w-full rounded-xl border border-ink/15 bg-white pl-9 pr-3 text-[13px] text-ink shadow-[inset_0_1px_2px_rgba(20,32,27,0.04)] outline-none transition duration-200 hover:border-ink/25 focus:border-pine-600 focus:ring-4 focus:ring-pine-700/15 placeholder:text-ink-muted/70 sm:w-64"
                />
              </div>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={filtered.length === 0}
            onClick={() => downloadCsv(filtered)}
            leadingIcon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Download CSV ({filtered.length})
          </Button>
        </div>

        <div className="mt-5">
          {filtered.length ? (
            <ul className="divide-y divide-sand">
              {filtered.map((donation) => (
                <li key={donation.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[13.5px] font-semibold text-ink">{donation.donorName}</p>
                        <DonationStatusBadge status={donation.status} />
                        <Badge tone="neutral">
                          {donation.frequency === "monthly" ? "Monthly" : "One-time"}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-[11px] text-ink-muted">{donation.donorEmail}</p>
                      <p className="mt-1 text-[12px] leading-5 text-ink-600">
                        Designated to{" "}
                        <Link
                          to={`/organizer/campaigns/${donation.campaignId}`}
                          className="font-semibold text-pine-700 hover:underline"
                        >
                          {campaignName(db, donation.campaignId)}
                        </Link>
                        {" · "}
                        {donation.purpose}
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-ink-muted">
                        {donation.reference} · {formatDate(donation.createdAt)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[15px] font-semibold text-ink">
                        {formatCurrency(donation.amount)}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-ink-muted">
                        Fee (5%): {formatCurrency(donation.feeAmount)}
                      </p>
                      <p className="text-[11px] font-semibold text-pine-700">
                        +{formatCurrency(donation.netAmount)} to pool
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : donations.length ? (
            <EmptyState
              icon={Search}
              compact
              title="No matching contributions"
              description="Try a different campaign, donor name or reference."
              action={
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setCampaignFilter("all");
                    setQuery("");
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={Banknote}
              compact
              title="No contributions yet"
              description="When a donor supports one of your campaigns, the gift and its 95/5 split will appear here."
              action={
                <ButtonLink to="/organizer/campaigns" size="sm" variant="outline">
                  View your campaigns
                </ButtonLink>
              }
            />
          )}
        </div>
      </Card>
    </div>
  );
}
