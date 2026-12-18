import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { useStore } from "../context/StoreContext";
import type { CampaignCategory } from "../types";
import { CAMPAIGN_CATEGORY_LABELS } from "../lib/constants";
import { campaignStats } from "../lib/selectors";
import { ButtonLink, DemoBadge, EmptyState, Input, Select } from "../components/ui";
import { CampaignCard } from "../components/domain/CampaignCard";

type StatusFilter = "all" | "active" | "completed";
type SortOption = "recent" | "progress" | "closing";

export function CampaignsPage() {
  const { db } = useStore();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [category, setCategory] = useState<"all" | CampaignCategory>("all");
  const [sort, setSort] = useState<SortOption>("recent");

  const campaigns = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = db.campaigns.filter((campaign) => {
      if (!campaign.published) return false;
      if (status !== "all" && campaign.status !== status) return false;
      if (category !== "all" && campaign.category !== category) return false;
      if (!needle) return true;
      return [campaign.title, campaign.tagline, campaign.location, campaign.description, ...campaign.essentials]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
    return filtered.sort((a, b) => {
      if (sort === "recent") return b.createdAt.localeCompare(a.createdAt);
      if (sort === "closing") return a.closesAt.localeCompare(b.closesAt);
      return campaignStats(db, b).progress - campaignStats(db, a).progress;
    });
  }, [db, query, status, category, sort]);

  const filtersActive = query !== "" || status !== "all" || category !== "all";

  function clearFilters() {
    setQuery("");
    setStatus("all");
    setCategory("all");
    setSort("recent");
  }

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="flex flex-col gap-6 border-b border-sand pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="eyebrow">Community campaigns</p>
            <DemoBadge label="Sample campaigns" />
          </div>
          <h1 className="mt-4 max-w-2xl text-[38px] font-semibold leading-[1.06] tracking-[-0.035em] text-ink sm:text-[48px]">
            Campaigns led by local organizers.
          </h1>
          <p className="mt-3 max-w-2xl text-[14px] leading-7 text-ink-muted">
            Each campaign covers one need in one place — blankets in Riverside, boots in Southbank.
            Donations send 95% to that campaign's private pool, and every card lets you watch an ad
            that sends 97% of the view cost to the same campaign.
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <ButtonLink to="/donate" variant="accent">
            Donate to a campaign
          </ButtonLink>
          <ButtonLink to="/organizers/apply" variant="outline">
            Apply as organizer
          </ButtonLink>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-sand bg-white p-4 sm:p-5">
        <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr_0.9fr_0.9fr]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 -translate-y-0 text-ink-muted" aria-hidden="true" />
            <Input
              label="Search campaigns"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Place, need or campaign name"
              className="pl-10"
            />
          </div>
          <Select
            label="Category"
            value={category}
            onChange={(event) => setCategory(event.target.value as "all" | CampaignCategory)}
          >
            <option value="all">All categories</option>
            {Object.entries(CAMPAIGN_CATEGORY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <Select
            label="Sort by"
            value={sort}
            onChange={(event) => setSort(event.target.value as SortOption)}
          >
            <option value="recent">Newest first</option>
            <option value="progress">Closest to goal</option>
            <option value="closing">Closing soonest</option>
          </Select>
          <div>
            <p className="text-[13px] font-semibold text-ink">Status</p>
            <div className="mt-1.5 flex rounded-xl bg-cream p-1" role="group" aria-label="Filter by campaign status">
              {(
                [
                  ["all", "All"],
                  ["active", "Active"],
                  ["completed", "Closed"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setStatus(value)}
                  aria-pressed={status === value}
                  className={`flex-1 rounded-lg px-2 py-2 text-[11.5px] font-semibold transition ${
                    status === value ? "bg-white text-ink shadow-sm" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-sand/70 pt-3">
          <p className="flex items-center gap-1.5 text-[11px] text-ink-muted">
            <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
            Showing <span className="font-semibold text-ink">{campaigns.length}</span> of{" "}
            {db.campaigns.filter((item) => item.published).length} demo campaigns
          </p>
          {filtersActive ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-pine-700 hover:text-pine-600"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              Clear filters
            </button>
          ) : null}
        </div>
      </div>

      {campaigns.length > 0 ? (
        <div className="mt-7 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {campaigns.map((campaign) => (
            <CampaignCard key={campaign.id} campaign={campaign} />
          ))}
        </div>
      ) : (
        <div className="mt-8">
          <EmptyState
            icon={Search}
            title="No campaigns match those filters"
            description="Try a different place, category or status — or clear the filters to see the full sample set."
            action={
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-full border border-sand bg-white px-4 py-2 text-[12px] font-semibold text-ink hover:border-ink/20"
              >
                Clear all filters
              </button>
            }
          />
        </div>
      )}

      <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-sand bg-cream/60 p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-pine-700 ring-1 ring-sand">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[13px] font-semibold text-ink">Want to start a campaign in your area?</p>
            <p className="mt-0.5 text-[11.5px] leading-5 text-ink-muted">
              Organizations and community groups apply through the organizer portal. The
              WarmConnect team reviews each application, schedules a video call or emails, and
              activates approved organizer accounts.
            </p>
          </div>
        </div>
        <ButtonLink to="/organizers/apply" variant="outline" size="sm">
          Organizer application
        </ButtonLink>
      </div>
    </div>
  );
}
