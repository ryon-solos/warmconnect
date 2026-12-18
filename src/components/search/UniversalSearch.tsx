import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Banknote,
  ClipboardCheck,
  CornerDownLeft,
  FileText,
  HandCoins,
  Layers,
  Megaphone,
  Search,
  Sparkles,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import {
  SEARCH_TYPE_LABELS,
  recentSearchCandidates,
  searchDatabase,
  type SearchResult,
  type SearchResultType,
  type SearchScope,
} from "../../lib/search";
import { cn } from "../../lib/utils";

const typeIcons: Record<SearchResultType, LucideIcon> = {
  campaign: Sparkles,
  donation: Banknote,
  volunteer_application: UserRound,
  pool_entry: FileText,
  ad_pool: Layers,
  ad: Megaphone,
  organizer_application: ClipboardCheck,
  grant: HandCoins,
  activity: Activity,
};

interface Shortcut {
  label: string;
  path: string;
  icon: LucideIcon;
}

const shortcutsByScope: Record<SearchScope, Shortcut[]> = {
  donor: [
    { label: "Make a contribution", path: "/donate", icon: Banknote },
    { label: "My contributions", path: "/dashboard/donations", icon: FileText },
    { label: "Supported campaigns", path: "/dashboard/campaigns", icon: Sparkles },
    { label: "My volunteer applications", path: "/dashboard/volunteer", icon: UserRound },
    { label: "Explore campaigns", path: "/campaigns", icon: Sparkles },
  ],
  organizer: [
    { label: "Your campaigns", path: "/organizer/campaigns", icon: Sparkles },
    { label: "Private pool & expenses", path: "/organizer/pool", icon: Banknote },
    { label: "Contributions", path: "/organizer/contributions", icon: FileText },
    { label: "Volunteer applications", path: "/organizer/volunteer-applications", icon: UserRound },
    { label: "Organizer transparency", path: "/organizer/transparency", icon: ClipboardCheck },
  ],
  advertiser: [
    { label: "Ad pools & pacing", path: "/advertiser/pools", icon: Layers },
    { label: "Ad creatives", path: "/advertiser/ads", icon: Megaphone },
    { label: "Daily statements", path: "/advertiser/reporting", icon: FileText },
    { label: "Prepaid wallet", path: "/advertiser/wallet", icon: Banknote },
    { label: "Advertiser guide", path: "/advertise", icon: Sparkles },
  ],
  admin: [
    { label: "Organizer applications", path: "/admin/organizer-applications", icon: ClipboardCheck },
    { label: "Ad creative review", path: "/admin/ad-review", icon: Megaphone },
    { label: "Direct Fund & grants", path: "/admin/direct-fund", icon: HandCoins },
    { label: "Public campaigns", path: "/campaigns", icon: Sparkles },
    { label: "Public ledger", path: "/transparency", icon: FileText },
  ],
};

const placeholderByScope: Record<SearchScope, string> = {
  donor: "Search campaigns, contributions, volunteer applications…",
  organizer: "Search campaigns, pool entries, donors, applicants…",
  advertiser: "Search your ad pools, creatives, campaigns…",
  admin: "Search applications, ads, grants, pools, campaigns…",
};

const scopeLabels: Record<SearchScope, string> = {
  donor: "Your records",
  organizer: "Organizer",
  advertiser: "Advertiser",
  admin: "WarmConnect team",
};

export function UniversalSearch({ scope }: { scope: SearchScope }) {
  const { db, currentUser } = useStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.isContentEditable;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
      } else if (event.key === "/" && !typing && !open) {
        event.preventDefault();
        setOpen(true);
      } else if (event.key === "Escape" && open) {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setActiveIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const results = useMemo(
    () => searchDatabase(db, query, scope, currentUser),
    [db, query, scope, currentUser],
  );
  const recents = useMemo(
    () => (query.trim() ? [] : recentSearchCandidates(db, scope, currentUser)),
    [db, query, scope, currentUser],
  );
  const shortcuts = shortcutsByScope[scope];
  const totalNavigable = query.trim() ? results.length : shortcuts.length;

  function close() {
    setOpen(false);
    setQuery("");
  }

  function choosePath(path: string) {
    navigate(path);
    close();
  }

  function onInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (totalNavigable ? (index + 1) % totalNavigable : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (totalNavigable ? (index - 1 + totalNavigable) % totalNavigable : 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (!query.trim()) {
        const shortcut = shortcuts[activeIndex];
        if (shortcut) choosePath(shortcut.path);
      } else {
        const result = results[activeIndex];
        if (result) choosePath(result.path);
      }
    }
  }

  function ResultRow({
    result,
    index,
    active,
  }: {
    result: SearchResult;
    index?: number;
    active?: boolean;
  }) {
    const Icon = typeIcons[result.type];
    const content = (
      <>
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-pine-700 shadow-sm ring-1 ring-sand transition-transform duration-200 group-hover:scale-105">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold text-ink">{result.title}</span>
          <span className="mt-0.5 block line-clamp-2 text-[11.5px] leading-4 text-ink-muted">
            {result.subtitle}
          </span>
        </span>
        <span className="mt-1 shrink-0 rounded-md bg-cream px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-ink-muted">
          {SEARCH_TYPE_LABELS[result.type]}
        </span>
      </>
    );
    if (index !== undefined) {
      return (
        <button
          type="button"
          onMouseEnter={() => setActiveIndex(index)}
          onClick={() => choosePath(result.path)}
          className={cn(
            "group flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-left transition-all duration-200",
            active
              ? "bg-gradient-to-r from-cream to-ember-50/60 shadow-sm ring-1 ring-ink/5"
              : "hover:bg-cream/60",
          )}
        >
          {content}
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={() => choosePath(result.path)}
        className="flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-left transition-all duration-200 hover:bg-cream/60"
      >
        {content}
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group flex h-10 w-full items-center gap-2.5 rounded-xl border border-ink/15 bg-gradient-to-b from-white to-cream/50 px-3 text-left text-[13px] text-ink-muted shadow-button-outline transition-[transform,box-shadow,border-color,background-color] duration-200 hover:-translate-y-0.5 hover:border-pine-600/35 hover:text-ink hover:shadow-button-outline-hover active:translate-y-px active:scale-[0.995] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-700/30"
        aria-label="Open universal search"
      >
        <Search className="h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200 group-hover:scale-110 group-hover:text-pine-700" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate">{placeholderByScope[scope]}</span>
        <kbd className="hidden shrink-0 items-center gap-0.5 rounded-md border border-sand bg-white px-1.5 py-0.5 font-mono text-[10px] text-ink-muted shadow-paper sm:inline-flex">
          ⌘K
        </kbd>
      </button>

      {open
        ? createPortal(
            <div className="fixed inset-0 z-[90] flex animate-fade-in items-start justify-center bg-ink/50 p-0 backdrop-blur-sm sm:p-6 sm:pt-[9vh]">
              <button
                type="button"
                className="absolute inset-0 h-full w-full cursor-default"
                onClick={close}
                aria-label="Close search"
                tabIndex={-1}
              />
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Universal search"
                className="relative z-10 flex max-h-[92vh] w-full max-w-2xl animate-scale-in flex-col overflow-hidden rounded-t-2xl border border-ink/10 bg-white shadow-lift sm:rounded-2xl"
              >
                <div className="h-1 bg-gradient-to-r from-pine-600 via-ember-400 to-sky-400" aria-hidden="true" />
                <div className="flex items-center gap-3 border-b border-sand bg-gradient-to-r from-white to-cream/40 px-4 py-3.5 sm:px-5">
                  <Search className="h-5 w-5 shrink-0 text-pine-700" aria-hidden="true" />
                  <input
                    ref={inputRef}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={onInputKeyDown}
                    placeholder={placeholderByScope[scope]}
                    className="h-8 min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-muted/70"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <span className="hidden shrink-0 rounded-md bg-cream px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted sm:inline">
                    {scopeLabels[scope]}
                  </span>
                  <button
                    type="button"
                    onClick={close}
                    className="group rounded-lg border border-transparent p-1.5 text-ink-muted transition hover:border-ink/10 hover:bg-white hover:text-ink"
                    aria-label="Close search"
                  >
                    <X className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" aria-hidden="true" />
                  </button>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto px-2.5 py-3 sm:px-3">
                  {!query.trim() ? (
                    <div className="space-y-4">
                      <div>
                        <p className="px-2 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                          Quick actions
                        </p>
                        <div className="mt-1.5 space-y-0.5">
                          {shortcuts.map((shortcut, index) => {
                            const Icon = shortcut.icon;
                            return (
                              <button
                                key={shortcut.path}
                                type="button"
                                onMouseEnter={() => setActiveIndex(index)}
                                onClick={() => choosePath(shortcut.path)}
                                className={cn(
                                  "group flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-all duration-200",
                                  activeIndex === index
                                    ? "bg-gradient-to-r from-cream to-ember-50/60 shadow-sm ring-1 ring-ink/5"
                                    : "hover:bg-cream/60",
                                )}
                              >
                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-pine-700 shadow-sm ring-1 ring-sand transition-transform duration-200 group-hover:scale-105">
                                  <Icon className="h-4 w-4" aria-hidden="true" />
                                </span>
                                <span className="flex-1 text-[13px] font-medium text-ink">
                                  {shortcut.label}
                                </span>
                                <ArrowRight className="h-3.5 w-3.5 text-ink-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-pine-700" aria-hidden="true" />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      {recents.length > 0 ? (
                        <div>
                          <p className="px-2 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                            Recent records to jump back into
                          </p>
                          <div className="mt-1.5 space-y-0.5">
                            {recents.map((result) => (
                              <ResultRow key={`recent-${result.type}-${result.id}`} result={result} />
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : results.length === 0 ? (
                    <div className="px-4 py-10 text-center">
                      <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-cream text-ink-muted">
                        <Search className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <p className="mt-3 text-sm font-semibold text-ink">No matches for “{query.trim()}”</p>
                      <p className="mx-auto mt-1 max-w-sm text-[12px] leading-5 text-ink-muted">
                        Search by campaign name, reference, donor, applicant, pool or vendor.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-0.5">
                      <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                        Results · {results.length}
                      </p>
                      {results.map((result, index) => (
                        <ResultRow
                          key={`${result.type}-${result.id}`}
                          result={result}
                          index={index}
                          active={activeIndex === index}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-sand bg-cream/40 px-4 py-2.5 text-[10px] text-ink-muted sm:px-5">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <kbd className="rounded border border-sand bg-white px-1 font-mono">↑</kbd>
                      <kbd className="rounded border border-sand bg-white px-1 font-mono">↓</kbd>
                      navigate
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CornerDownLeft className="h-3 w-3" aria-hidden="true" /> open
                    </span>
                    <span className="hidden items-center gap-1 sm:inline-flex">
                      <kbd className="rounded border border-sand bg-white px-1 font-mono">esc</kbd> close
                    </span>
                  </div>
                  <span className="hidden truncate sm:inline">Searches only records this role can access</span>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
