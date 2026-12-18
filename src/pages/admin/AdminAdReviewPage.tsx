import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CalendarClock,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Gauge,
  Layers,
  Megaphone,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { Ad } from "../../types";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { AD_TARGET_LABELS } from "../../lib/constants";
import {
  adForPool,
  campaignName,
  pendingAdReviewCount,
  poolStats,
} from "../../lib/selectors";
import { formatCurrency, formatDate, formatDateTime } from "../../lib/utils";
import {
  Badge,
  Button,
  Card,
  DemoBadge,
  EmptyState,
  Modal,
  PageHeader,
  StatCard,
  Textarea,
} from "../../components/ui";
import {
  AdPoolStatusBadge,
  AdStatusBadge,
} from "../../components/domain/StatusBadges";

const filterOptions = [
  { value: "all", label: "All creatives" },
  { value: "in_review", label: "In review" },
  { value: "active", label: "Active" },
  { value: "rejected", label: "Rejected" },
  { value: "paused", label: "Paused" },
] as const;

type FilterValue = (typeof filterOptions)[number]["value"];

function ReviewAdModal({ ad, onClose }: { ad: Ad; onClose: () => void }) {
  const { db, reviewAd } = useStore();
  const { success, error: toastError } = useToast();
  const [note, setNote] = useState(ad.reviewNote ?? "");
  const [error, setError] = useState("");

  const advertiser = db.advertisers.find((item) => item.id === ad.advertiserId);
  const pool = db.adPools.find((item) => item.id === ad.poolId);
  const stats = pool ? poolStats(db, pool) : null;
  const recipientLabel = pool
    ? pool.target === "campaign"
      ? campaignName(db, pool.campaignId)
      : "WarmConnect Direct Fund"
    : "Unknown placement";
  const reviewed = ad.status === "active";

  function decide(decision: "approve" | "reject") {
    setError("");
    const result = reviewAd(ad.id, decision, note);
    if (!result.ok) {
      setError(result.error);
      toastError("Couldn't review creative", result.error);
      return;
    }
    success(
      decision === "approve" ? "Creative approved" : "Creative rejected",
      decision === "approve"
        ? `“${ad.headline}” is now active and can serve while ${pool?.name ?? "its pool"} has budget remaining.`
        : `“${ad.headline}” was rejected and cannot serve. The advertiser can see your note.`,
    );
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={reviewed ? "Creative details" : "Review ad creative"}
      description={`${advertiser?.companyName ?? "Advertiser"} · ${pool?.name ?? "Ad pool"}`}
      size="lg"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
          {!reviewed ? (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="danger"
                onClick={() => decide("reject")}
                leadingIcon={<XCircle className="h-4 w-4" aria-hidden="true" />}
              >
                Reject creative
              </Button>
              <Button
                type="button"
                variant="accent"
                onClick={() => decide("approve")}
                leadingIcon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
              >
                Approve & serve
              </Button>
            </div>
          ) : null}
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <AdStatusBadge status={ad.status} />
          {pool ? <AdPoolStatusBadge status={pool.status} /> : null}
          <span className="text-[11px] text-ink-muted">
            Submitted {formatDate(ad.createdAt)}
            {ad.reviewedAt ? ` · last reviewed ${formatDateTime(ad.reviewedAt)}` : ""}
          </span>
        </div>

        <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
            Creative preview
          </p>
          <p className="mt-2 text-[16px] font-semibold leading-snug tracking-[-0.015em] text-ink">
            {ad.headline}
          </p>
          <p className="mt-1.5 text-[12.5px] leading-6 text-ink-600">{ad.body}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex h-8 items-center rounded-full bg-pine-700 px-3.5 text-[11px] font-semibold text-white">
              {ad.cta}
            </span>
            <a
              href={ad.destinationUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1 text-[10.5px] font-medium text-pine-700 hover:underline"
            >
              {ad.destinationUrl}
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </div>

        <dl className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-sand bg-white p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
              Advertiser
            </dt>
            <dd className="mt-1 text-[12.5px] font-semibold text-ink">
              {advertiser?.companyName ?? "Unknown advertiser"}
            </dd>
            <dd className="mt-0.5 text-[11px] text-ink-muted">
              {advertiser?.contactName} · {advertiser?.email}
            </dd>
          </div>
          <div className="rounded-xl border border-sand bg-white p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
              Placement & recipient
            </dt>
            <dd className="mt-1 text-[12.5px] font-semibold text-ink">
              {pool ? AD_TARGET_LABELS[pool.target] : "Unknown pool"}
            </dd>
            <dd className="mt-0.5 text-[11px] text-ink-muted">{recipientLabel}</dd>
          </div>
          {pool ? (
            <div className="rounded-xl border border-sand bg-white p-3">
              <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                Prepaid budget & CPV
              </dt>
              <dd className="mt-1 text-[12px] font-semibold text-ink">
                {formatCurrency(pool.cpv)} per qualified view
              </dd>
              <dd className="mt-0.5 text-[11px] text-ink-muted">
                {formatCurrency(pool.spent)} spent of {formatCurrency(pool.budget)} hard cap ·{" "}
                {formatCurrency(pool.budget - pool.spent)} left
              </dd>
              <dd className="mt-0.5 text-[10.5px] text-ink-muted">
                97% ({formatCurrency(pool.cpv * 0.97)}) to recipient · 3% (
                {formatCurrency(pool.cpv * 0.03)}) platform
              </dd>
            </div>
          ) : null}
          {pool && stats ? (
            <div className="rounded-xl border border-sand bg-white p-3">
              <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                Flight & pacing
              </dt>
              <dd className="mt-1 flex items-center gap-1 text-[12px] font-medium text-ink">
                <CalendarClock className="h-3 w-3 text-ink-muted" aria-hidden="true" />
                {formatDate(pool.startsAt)} – {formatDate(pool.endsAt)}
              </dd>
              <dd className="mt-0.5 text-[11px] text-ink-muted">
                {stats.pacing.daysRemaining} day{stats.pacing.daysRemaining === 1 ? "" : "s"} left ·
                daily budget {formatCurrency(stats.pacing.dailyBudget)} ·{" "}
                {stats.pacing.dailyViewTarget} view target/day
              </dd>
              <dd className="mt-0.5 text-[10.5px] text-ink-muted">
                {stats.views} qualified view{stats.views === 1 ? "" : "s"} so far · runtime ~
                {stats.pacing.runtimeSeconds}s
              </dd>
            </div>
          ) : null}
        </dl>

        {ad.status === "rejected" ? (
          <div className="rounded-xl border border-[#F2CFC9] bg-[#FDF5F3] px-3.5 py-3 text-[11.5px] leading-5 text-[#8C231A]">
            This creative was rejected and cannot serve. You can re-approve it below if the policy
            issue has been resolved, or reject it again with an updated note.
          </div>
        ) : null}

        {reviewed ? (
          <div className="rounded-xl border border-[#CBE5D2] bg-[#F1F8F3] px-3.5 py-3 text-[11.5px] leading-5 text-[#1F5132]">
            Approved for delivery. {ad.reviewNote ? `Review note: ${ad.reviewNote}` : ""}
          </div>
        ) : (
          <div className="border-t border-sand pt-4">
            <Textarea
              label="Review note for the advertiser"
              optional
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="e.g. Approved — clear sponsor copy and working link. Or explain the policy change needed."
              hint="Shown to the advertiser with the creative status in their portal."
            />
          </div>
        )}

        <p className="flex items-start gap-1.5 text-[10.5px] leading-5 text-ink-muted">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Approved creatives can serve immediately on eligible campaign or homepage placements
          while the pool is active and within its flight dates.
        </p>

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-[#F2CFC9] bg-[#FDF5F3] px-3.5 py-2.5 text-[12px] font-medium text-[#8C231A]"
          >
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}

export function AdminAdReviewPage() {
  const { db } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const focus = searchParams.get("focus");
  const [filter, setFilter] = useState<FilterValue>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(focus);

  const pending = useMemo(() => pendingAdReviewCount(db), [db]);

  const ads = [...db.ads].sort((a, b) => {
    const order = { in_review: 0, rejected: 1, paused: 2, active: 3 } as const;
    return order[a.status] - order[b.status] || b.createdAt.localeCompare(a.createdAt);
  });

  const selected = ads.find((ad) => ad.id === selectedId) ?? null;
  const active = ads.filter((ad) => ad.status === "active").length;
  const rejected = ads.filter((ad) => ad.status === "rejected").length;
  const poolsWithoutCreative = db.adPools.filter((pool) => !adForPool(db, pool.id)).length;

  const filtered = ads.filter((ad) => {
    if (filter !== "all" && ad.status !== filter) return false;
    const pool = db.adPools.find((item) => item.id === ad.poolId);
    const advertiser = db.advertisers.find((item) => item.id === ad.advertiserId);
    const haystack = [
      ad.headline,
      ad.body,
      ad.cta,
      pool?.name ?? "",
      advertiser?.companyName ?? "",
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });

  function closeModal() {
    setSelectedId(null);
    if (searchParams.has("focus")) {
      const next = new URLSearchParams(searchParams);
      next.delete("focus");
      setSearchParams(next, { replace: true });
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Ad review"
        title="Review advertiser creatives"
        description="Every creative is reviewed by WarmConnect before it can serve. Approve it to start delivery from its prepaid pool, or reject it with a note explaining the policy issue."
        action={
          <Badge tone={pending ? "amber" : "success"} dot>
            {pending} awaiting review
          </Badge>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Creative policy review" />
        <p className="flex items-center gap-1.5 text-[10.5px] text-ink-muted">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Fictional sponsor copy only · never approve misleading or unsafe claims.
        </p>
      </div>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Awaiting review"
          value={pending}
          detail="Cannot serve until approved"
          icon={Clock3}
          accent="ember"
        />
        <StatCard
          label="Active creatives"
          value={active}
          detail="Approved and eligible to serve"
          icon={CheckCircle2}
          accent="pine"
        />
        <StatCard
          label="Rejected creatives"
          value={rejected}
          detail="Blocked with a review note"
          icon={XCircle}
          accent="sand"
        />
        <StatCard
          label="Pools without creative"
          value={poolsWithoutCreative}
          detail={`${db.adPools.length} funded pool${db.adPools.length === 1 ? "" : "s"} total`}
          icon={Layers}
          accent="ice"
        />
      </div>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter creatives by status">
            {filterOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setFilter(option.value)}
                aria-pressed={filter === option.value}
                className={
                  filter === option.value
                    ? "rounded-full border border-pine-800/60 bg-gradient-to-b from-pine-600 to-pine-800 px-3.5 py-1.5 text-[11.5px] font-semibold text-white shadow-button"
                    : "rounded-full border border-ink/15 bg-gradient-to-b from-white to-cream/60 px-3.5 py-1.5 text-[11.5px] font-semibold text-ink-700 shadow-button-outline transition duration-200 hover:-translate-y-0.5 hover:border-pine-500 hover:text-pine-700 hover:shadow-button-outline-hover active:translate-y-px"
                }
              >
                {option.label}
              </button>
            ))}
          </div>
          <div>
            <label htmlFor="ad-review-search" className="mb-1.5 block text-[12px] font-semibold text-ink">
              Search
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                id="ad-review-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Headline, sponsor, pool"
                className="h-10 w-full rounded-xl border border-ink/15 bg-white pl-9 pr-3 text-[13px] text-ink shadow-[inset_0_1px_2px_rgba(20,32,27,0.04)] outline-none transition duration-200 hover:border-ink/25 focus:border-pine-600 focus:ring-4 focus:ring-pine-700/15 placeholder:text-ink-muted/70 sm:w-64"
              />
            </div>
          </div>
        </div>

        <div className="mt-5">
          {filtered.length ? (
            <ul className="divide-y divide-sand">
              {filtered.map((ad) => {
                const pool = db.adPools.find((item) => item.id === ad.poolId);
                const advertiser = db.advertisers.find((item) => item.id === ad.advertiserId);
                const recipient =
                  pool?.target === "campaign"
                    ? campaignName(db, pool.campaignId)
                    : "WarmConnect Direct Fund";
                return (
                  <li key={ad.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[13.5px] font-semibold text-ink">{ad.headline}</p>
                          <AdStatusBadge status={ad.status} />
                          {pool ? <AdPoolStatusBadge status={pool.status} /> : null}
                        </div>
                        <p className="mt-1 text-[11px] text-ink-muted">
                          {advertiser?.companyName ?? "Advertiser"} · {pool?.name ?? "Ad pool"} ·{" "}
                          {recipient}
                        </p>
                        <p className="mt-1 line-clamp-2 text-[12px] leading-5 text-ink-600">
                          {ad.body}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-ink-muted">
                          <span className="inline-flex items-center gap-1">
                            <Gauge className="h-3 w-3" aria-hidden="true" />
                            {pool ? `${formatCurrency(pool.cpv)} CPV` : "No pool"}
                          </span>
                          <span>·</span>
                          <span>Submitted {formatDate(ad.createdAt)}</span>
                          {pool ? (
                            <>
                              <span>·</span>
                              <span>
                                {formatCurrency(pool.budget - pool.spent)} left of{" "}
                                {formatCurrency(pool.budget)}
                              </span>
                            </>
                          ) : null}
                        </p>
                        {ad.reviewNote ? (
                          <p className="mt-1.5 rounded-lg border border-sand bg-cream/50 px-3 py-2 text-[11px] leading-5 text-ink-600">
                            Reviewer note: {ad.reviewNote}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant={ad.status === "in_review" ? "accent" : "outline"}
                          onClick={() => setSelectedId(ad.id)}
                        >
                          {ad.status === "in_review"
                            ? "Review creative"
                            : ad.status === "rejected"
                              ? "Re-review"
                              : "View creative"}
                        </Button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : ads.length ? (
            <EmptyState
              icon={Search}
              compact
              title="No matching creatives"
              description="Try a different status filter or search term."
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
              icon={Megaphone}
              compact
              title="No ad creatives yet"
              description="Creatives submitted by advertisers appear here for WarmConnect review."
            />
          )}
        </div>
      </Card>

      {selected ? (
        <ReviewAdModal key={`${selected.id}-${selected.status}`} ad={selected} onClose={closeModal} />
      ) : null}
    </div>
  );
}
