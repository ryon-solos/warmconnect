import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  Banknote,
  ClipboardList,
  CornerDownLeft,
  FileText,
  HandCoins,
  MapPin,
  PackageCheck,
  Search,
  Sparkles,
  UserRound,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import {
  SEARCH_GROUP_LABELS,
  SEARCH_TYPE_LABELS,
  recentSearchCandidates,
  searchDatabase,
  type SearchResult,
  type SearchResultType,
  type SearchScope,
} from "../../lib/search";
import { cn } from "../../lib/utils";

const typeIcons: Record<SearchResultType, LucideIcon> = {
  request: ClipboardList,
  campaign: Sparkles,
  donation: Banknote,
  volunteer: UserRound,
  distribution: PackageCheck,
  expenditure: FileText,
  payment: Wallet,
  dispatch: MapPin,
  activity: Activity,
};

const organizerShortcuts: { label: string; path: string; icon: LucideIcon }[] = [
  { label: "Review assistance requests", path: "/organizer/requests", icon: ClipboardList },
  { label: "Automation & UPI payouts", path: "/organizer/automation", icon: HandCoins },
  { label: "Volunteers", path: "/organizer/volunteers", icon: UserRound },
  { label: "Contributions & spending", path: "/organizer/donations", icon: Banknote },
  { label: "Field companion app", path: "/companion", icon: BadgeCheck },
];

const userShortcuts: { label: string; path: string; icon: LucideIcon }[] = [
  { label: "My requests", path: "/dashboard/requests", icon: ClipboardList },
  { label: "My contributions", path: "/dashboard/donations", icon: Banknote },
  { label: "Volunteering & field payouts", path: "/dashboard/volunteer", icon: UserRound },
  { label: "Supported campaigns", path: "/dashboard/campaigns", icon: Sparkles },
  { label: "Field companion app", path: "/companion", icon: BadgeCheck },
];

export function UniversalSearch({ scope }: { scope: SearchScope }) {
  const { db, currentUser } = useStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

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
  const shortcuts = scope === "organizer" ? organizerShortcuts : userShortcuts;
  const navigable = query.trim() ? results : shortcuts;
  const totalNavigable = navigable.length;

  const groupedResults = useMemo(() => {
    const groups: { type: SearchResultType; label: string; items: SearchResult[] }[] = [];
    for (const result of results) {
      const existing = groups.find((group) => group.type === result.type);
      if (existing) existing.items.push(result);
      else groups.push({ type: result.type, label: SEARCH_GROUP_LABELS[result.type], items: [result] });
    }
    return groups;
  }, [results]);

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

  function selectResultByIndex(flatIndex: number) {
    const result = results[flatIndex];
    if (result) choosePath(result.path);
  }

  let flatIndex = query.trim() ? 0 : -1;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group flex h-10 w-full items-center gap-2.5 rounded-xl border border-sand bg-cream/50 px-3 text-left text-[13px] text-ink-muted transition hover:border-ink/20 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-700/25"
        aria-label="Open universal search"
      >
        <Search className="h-4 w-4 shrink-0 text-ink-muted transition group-hover:text-pine-700" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate">
          {scope === "organizer"
            ? "Search requests, volunteers, payouts, UPI IDs…"
            : "Search your requests, campaigns, contributions…"}
        </span>
        <kbd className="hidden shrink-0 items-center gap-0.5 rounded-md border border-sand bg-white px-1.5 py-0.5 font-mono text-[10px] text-ink-muted sm:inline-flex">
          ⌘K
        </kbd>
      </button>

      {open
        ? createPortal(
            <div className="fixed inset-0 z-[90] flex items-start justify-center bg-ink/45 p-0 backdrop-blur-[3px] sm:p-6 sm:pt-[9vh]">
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
                className="relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-sand bg-white shadow-lift animate-fade-up sm:rounded-2xl"
              >
                <div className="flex items-center gap-3 border-b border-sand px-4 py-3.5 sm:px-5">
                  <Search className="h-5 w-5 shrink-0 text-pine-700" aria-hidden="true" />
                  <input
                    ref={inputRef}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={onInputKeyDown}
                    placeholder={
                      scope === "organizer"
                        ? "Try a request ID, volunteer, vendor, UPI ID, or “flagged”…"
                        : "Try a request ID, campaign, contribution reference…"
                    }
                    className="h-8 min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-muted/70"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <span className="hidden shrink-0 rounded-md bg-cream px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted sm:inline">
                    {scope === "organizer" ? "Organizer" : "Your records"}
                  </span>
                  <button
                    type="button"
                    onClick={close}
                    className="rounded-lg p-1.5 text-ink-muted transition hover:bg-cream hover:text-ink"
                    aria-label="Close search"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-2.5 py-3 sm:px-3">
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
                                  "flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition",
                                  activeIndex === index ? "bg-cream" : "hover:bg-cream/60",
                                )}
                              >
                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-pine-700 ring-1 ring-sand">
                                  <Icon className="h-4 w-4" aria-hidden="true" />
                                </span>
                                <span className="flex-1 text-[13px] font-medium text-ink">{shortcut.label}</span>
                                <ArrowRight className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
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
                            {recents.map((result) => {
                              const Icon = typeIcons[result.type];
                              return (
                                <button
                                  key={`recent-${result.type}-${result.id}`}
                                  type="button"
                                  onClick={() => choosePath(result.path)}
                                  className="flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-left transition hover:bg-cream/60"
                                >
                                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cream text-ink-muted">
                                    <Icon className="h-4 w-4" aria-hidden="true" />
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-[13px] font-medium text-ink">{result.title}</span>
                                    <span className="mt-0.5 block truncate text-[11px] text-ink-muted">{result.subtitle}</span>
                                  </span>
                                  <span className="mt-1 shrink-0 rounded-md bg-cream px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-ink-muted">
                                    {SEARCH_TYPE_LABELS[result.type]}
                                  </span>
                                </button>
                              );
                            })}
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
                        {scope === "organizer"
                          ? "Search by request ID, person, vendor, UPI ID, campaign, receipt or payment reference."
                          : "Search your own requests, contributions, supported campaigns and volunteer payouts."}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {groupedResults.map((group) => (
                        <div key={group.type}>
                          <p className="flex items-center justify-between px-2 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                            <span>{group.label}</span>
                            <span className="font-mono text-[9px] text-ink-muted/70">{group.items.length}</span>
                          </p>
                          <div className="mt-1.5 space-y-0.5">
                            {group.items.map((result) => {
                              const Icon = typeIcons[result.type];
                              const index = flatIndex;
                              flatIndex += 1;
                              return (
                                <button
                                  key={`${result.type}-${result.id}`}
                                  type="button"
                                  onMouseEnter={() => setActiveIndex(index)}
                                  onClick={() => selectResultByIndex(index)}
                                  className={cn(
                                    "flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-left transition",
                                    activeIndex === index ? "bg-cream" : "hover:bg-cream/60",
                                  )}
                                >
                                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-pine-700 ring-1 ring-sand">
                                    <Icon className="h-4 w-4" aria-hidden="true" />
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-[13px] font-semibold text-ink">{result.title}</span>
                                    <span className="mt-0.5 block line-clamp-2 text-[11.5px] leading-4 text-ink-muted">{result.subtitle}</span>
                                  </span>
                                  <span className="mt-1 shrink-0 rounded-md bg-cream px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-ink-muted">
                                    {SEARCH_TYPE_LABELS[result.type]}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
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
                  <span className="hidden truncate sm:inline">
                    Searches {scope === "organizer" ? "requests, campaigns, donations, volunteers, distributions, expenditures, payouts & automation" : "your requests, donations, campaigns and volunteer payouts"}
                  </span>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
