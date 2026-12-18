import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Banknote,
  Download,
  Heart,
  Package,
  ReceiptText,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { campaignName, supportedCampaigns } from "../../lib/selectors";
import { downloadFile, formatCurrency, formatDate } from "../../lib/utils";
import type { Donation } from "../../types";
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

type TypeFilter = "all" | "monetary" | "items";

export function DashboardDonationsPage() {
  const { db, currentUser } = useStore();
  const { success } = useToast();
  const [searchParams] = useSearchParams();
  const [filter, setFilter] = useState<TypeFilter>("all");
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [selected, setSelected] = useState<Donation | null>(null);

  useEffect(() => {
    const nextQuery = searchParams.get("q");
    if (nextQuery !== null) setQuery(nextQuery);
  }, [searchParams]);

  const myDonations = useMemo(() => {
    if (!currentUser) return [];
    return db.donations
      .filter(
        (donation) =>
          donation.userId === currentUser.id ||
          donation.donorEmail.toLowerCase() === currentUser.email.toLowerCase(),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [db.donations, currentUser]);

  if (!currentUser) return null;

  const totalGiven = myDonations
    .filter((donation) => donation.type === "monetary" && donation.status === "completed")
    .reduce((sum, donation) => sum + donation.amount, 0);
  const itemsGiven = myDonations
    .filter((donation) => donation.type === "items")
    .reduce(
      (sum, donation) => sum + (donation.items?.reduce((itemSum, item) => itemSum + item.quantity, 0) ?? 0),
      0,
    );
  const campaigns = supportedCampaigns(db, currentUser.id, currentUser.email);
  const filtered = myDonations.filter((donation) => {
    const matchesType = filter === "all" || donation.type === filter;
    const haystack = [donation.reference, donation.purpose, campaignName(db, donation.campaignId)]
      .join(" ")
      .toLowerCase();
    return matchesType && haystack.includes(query.trim().toLowerCase());
  });

  function downloadReceipt(donation: Donation) {
    const lines = [
      "WarmConnect — Demo contribution record",
      "======================================",
      "",
      "THIS IS NOT A TAX RECEIPT. All records in this workspace are fictional demo data.",
      "",
      "Reference: " + donation.reference,
      "Date: " + formatDate(donation.createdAt),
      "Donor: " + donation.donorName,
      "Email: " + donation.donorEmail,
      "Status: " + donation.status,
      "Payment method: Simulated demo checkout",
      "Frequency: " + donation.frequency,
      "Purpose: " + donation.purpose,
      "Campaign: " + campaignName(db, donation.campaignId),
      "",
      donation.type === "monetary"
        ? "Amount: " + formatCurrency(donation.amount)
        : "In-kind items: " +
          (donation.items ?? []).map((item) => item.name + " x" + item.quantity).join(", "),
      "",
      "No money was transferred and no tax deduction applies.",
    ];
    downloadFile("warmconnect-demo-" + donation.reference + ".txt", lines.join("\n"), "text/plain;charset=utf-8");
    success("Demo record downloaded", "This is a record of your sample contribution, not a tax receipt.");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Contributions"
        title="Your giving history"
        description="Every simulated contribution you've made in this workspace, with the campaign and reference attached."
        action={<ButtonLink to="/donate" variant="accent" leadingIcon={<Heart className="h-4 w-4" />}>Give again</ButtonLink>}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Demo contributions · no money moved" />
        <p className="flex items-center gap-1 text-[10px] text-ink-muted">
          <ShieldCheck className="h-3 w-3" aria-hidden="true" /> Receipts are not tax-deductible
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total given" value={formatCurrency(totalGiven)} detail="Completed demo contributions" icon={Banknote} accent="ember" />
        <StatCard label="Contributions" value={myDonations.length} detail={`${myDonations.filter((d) => d.type === "monetary").length} monetary · ${myDonations.filter((d) => d.type === "items").length} in-kind`} icon={ReceiptText} accent="sand" />
        <StatCard label="Campaigns backed" value={campaigns.length} detail="Plus any general-fund gifts" icon={Sparkles} accent="ice" />
        <StatCard label="Items pledged" value={itemsGiven.toLocaleString("en-US")} detail="Winter essentials offered in-kind" icon={Package} accent="pine" />
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1 rounded-full border border-sand bg-cream/50 p-1">
            {([
              ["all", "All"],
              ["monetary", "Monetary"],
              ["items", "In-kind"],
            ] as [TypeFilter, string][]).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                aria-pressed={filter === value}
                className={
                  filter === value
                    ? "rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-ink shadow-soft"
                    : "rounded-md px-3 py-1.5 text-[11px] font-medium text-ink-muted transition hover:text-ink"
                }
              >
                {label}
              </button>
            ))}
          </div>
          <div className="relative sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search reference or campaign"
              aria-label="Search contributions"
              className="h-10 w-full rounded-xl border border-sand bg-white pl-9 pr-3 text-[12.5px] text-ink outline-none transition placeholder:text-ink-muted/70 focus:border-pine-600 focus:ring-2 focus:ring-pine-700/10"
            />
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        myDonations.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="No contributions yet"
            description="Whether it's a one-time gift or a box of blankets, your support will show up here with a reference you can track."
            action={<ButtonLink to="/donate">Find a way to help</ButtonLink>}
          />
        ) : (
          <EmptyState
            icon={Search}
            title="No matching contributions"
            description="Try another type or clear the search."
            action={
              <Button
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
        )
      ) : (
        <div className="overflow-hidden rounded-xl2 border border-sand bg-white">
          <div className="overflow-x-auto">
            <table className="table-shell min-w-[760px]">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Reference</th>
                  <th>Purpose</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th className="text-right">Value</th>
                  <th className="text-right">Record</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((donation) => (
                  <tr key={donation.id}>
                    <td className="whitespace-nowrap text-ink-muted">{formatDate(donation.createdAt)}</td>
                    <td className="whitespace-nowrap font-mono text-[10.5px] text-ink-muted">{donation.reference}</td>
                    <td>
                      <p className="max-w-[220px] font-medium text-ink">{donation.purpose}</p>
                      <p className="max-w-[220px] truncate text-[10px] text-ink-muted">
                        {campaignName(db, donation.campaignId)} · {donation.frequency}
                      </p>
                    </td>
                    <td>
                      <Badge tone={donation.type === "monetary" ? "info" : "neutral"}>
                        {donation.type === "monetary" ? "Monetary" : "In-kind"}
                      </Badge>
                    </td>
                    <td><DonationStatusBadge status={donation.status} /></td>
                    <td className="whitespace-nowrap text-right font-semibold text-ink">
                      {donation.type === "monetary"
                        ? formatCurrency(donation.amount)
                        : `${donation.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0} items`}
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(donation)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-ember-600 hover:text-ember-700"
                      >
                        View <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-sand bg-cream/40 px-4 py-2.5 text-[9.5px] text-ink-muted">
            {filtered.length} recorded demo contribution{filtered.length === 1 ? "" : "s"} · No real payment was processed.
          </div>
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Contribution record"
        description="A demo record for your own reference — not a tax receipt."
        footer={
          selected ? (
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setSelected(null)}>Close</Button>
              <Button size="sm" onClick={() => downloadReceipt(selected)} leadingIcon={<Download className="h-3.5 w-3.5" />}>
                Download record
              </Button>
            </div>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <DonationStatusBadge status={selected.status} />
              <Badge tone="info">Demo checkout</Badge>
              <Badge>{selected.frequency === "monthly" ? "Monthly (demo)" : "One-time"}</Badge>
            </div>
            <p className="text-[34px] font-semibold leading-none tracking-tight text-ink">
              {selected.type === "monetary"
                ? formatCurrency(selected.amount)
                : `${selected.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0} items`}
            </p>
            <dl className="grid gap-3 rounded-xl border border-sand bg-cream/50 p-4 text-[11.5px] sm:grid-cols-2">
              <div>
                <dt className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-muted">Reference</dt>
                <dd className="mt-0.5 font-mono font-medium text-ink">{selected.reference}</dd>
              </div>
              <div>
                <dt className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-muted">Date</dt>
                <dd className="mt-0.5 font-medium text-ink">{formatDate(selected.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-muted">Campaign</dt>
                <dd className="mt-0.5 font-medium text-ink">{campaignName(db, selected.campaignId)}</dd>
              </div>
              <div>
                <dt className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-muted">Purpose</dt>
                <dd className="mt-0.5 font-medium text-ink">{selected.purpose}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-muted">Donor</dt>
                <dd className="mt-0.5 font-medium text-ink">{selected.donorName} · {selected.donorEmail}</dd>
              </div>
              {selected.items?.length ? (
                <div className="sm:col-span-2">
                  <dt className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-muted">Items</dt>
                  <dd className="mt-1 space-y-1">
                    {selected.items.map((item) => (
                      <div key={item.name} className="flex justify-between gap-2 text-ink">
                        <span>{item.name}</span>
                        <span className="font-semibold">×{item.quantity}</span>
                      </div>
                    ))}
                  </dd>
                </div>
              ) : null}
            </dl>
            <div className="flex items-start gap-2 rounded-xl border border-sand bg-cream/70 p-3">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
              <p className="text-[10.5px] leading-5 text-ink-600">
                This is a simulated record. No charge was made, no tax deduction applies and no
                receipt from a registered charity exists. Monthly gifts are not actually recurring.
              </p>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
