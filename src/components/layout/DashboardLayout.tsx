import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  BarChart3,
  Banknote,
  ClipboardCheck,
  CreditCard,
  Globe2,
  HandCoins,
  HeartHandshake,
  LayoutDashboard,
  Layers,
  LogOut,
  Megaphone,
  Menu,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { ROLE_LABELS } from "../../lib/constants";
import {
  advertiserForUser,
  organizerVolunteerApplications,
} from "../../lib/selectors";
import { cn } from "../../lib/utils";
import { Avatar } from "../ui";
import { BrandMark } from "./BrandMark";
import { DemoBanner } from "./DemoBanner";
import { NotificationCenter } from "./NotificationCenter";
import { UniversalSearch } from "../search/UniversalSearch";

type WorkspaceVariant = "donor" | "organizer" | "advertiser" | "admin";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  badge?: "organizerApps" | "adReview" | "volunteerApps" | "advertiserAds";
}

const donorNav: NavItem[] = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/dashboard/donations", label: "Contributions", icon: Banknote },
  { to: "/dashboard/campaigns", label: "Supported campaigns", icon: Sparkles },
  { to: "/dashboard/volunteer", label: "Volunteer applications", icon: HeartHandshake },
  { to: "/dashboard/settings", label: "Account settings", icon: Settings },
];

const organizerNav: NavItem[] = [
  { to: "/organizer", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/organizer/campaigns", label: "Campaigns", icon: Sparkles, end: true },
  { to: "/organizer/pool", label: "Private pool", icon: Wallet },
  { to: "/organizer/contributions", label: "Contributions", icon: Banknote },
  { to: "/organizer/volunteer-applications", label: "Volunteer applications", icon: Users, badge: "volunteerApps" },
  { to: "/organizer/transparency", label: "Transparency", icon: Globe2 },
];

const advertiserNav: NavItem[] = [
  { to: "/advertiser", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/advertiser/pools", label: "Ad pools", icon: Layers },
  { to: "/advertiser/ads", label: "Ad creatives", icon: Megaphone, badge: "advertiserAds" },
  { to: "/advertiser/reporting", label: "Reporting", icon: BarChart3 },
  { to: "/advertiser/wallet", label: "Prepaid wallet", icon: CreditCard },
];

const adminNav: NavItem[] = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/organizer-applications", label: "Organizer applications", icon: ClipboardCheck, badge: "organizerApps" },
  { to: "/admin/ad-review", label: "Ad review", icon: Megaphone, badge: "adReview" },
  { to: "/admin/direct-fund", label: "Direct Fund", icon: HandCoins },
];

const workspaceNames: Record<WorkspaceVariant, string> = {
  donor: "Community dashboard",
  organizer: "Organizer workspace",
  advertiser: "Advertiser portal",
  admin: "WarmConnect team",
};

export function DashboardLayout({ variant }: { variant: WorkspaceVariant }) {
  const { currentUser, logout, db } = useStore();
  const { info } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const dark = variant === "organizer" || variant === "admin";
  const nav =
    variant === "organizer"
      ? organizerNav
      : variant === "advertiser"
        ? advertiserNav
        : variant === "admin"
          ? adminNav
          : donorNav;

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [mobileOpen]);

  function handleLogout() {
    logout();
    info("Signed out", "You have been signed out of the demo workspace.");
  }

  const badges: Record<NonNullable<NavItem["badge"]>, number> = {
    organizerApps: db.organizerApplications.filter(
      (application) => application.status === "submitted" || application.status === "in_review",
    ).length,
    adReview: db.ads.filter((ad) => ad.status === "in_review").length,
    volunteerApps: organizerVolunteerApplications(db, currentUser?.id).filter(
      (application) => application.status === "pending",
    ).length,
    advertiserAds: (() => {
      const advertiser = advertiserForUser(db, currentUser);
      if (!advertiser) return 0;
      return db.ads.filter(
        (ad) => ad.advertiserId === advertiser.id && ad.status === "in_review",
      ).length;
    })(),
  };

  const SidebarContent = (
    <>
      <div className="flex items-center justify-between px-5 pt-5">
        <Link to="/" aria-label="WarmConnect home">
          <BrandMark inverted={dark} />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className={cn(
            "rounded-lg p-2 lg:hidden",
            dark ? "text-white/60 hover:bg-white/10" : "text-ink-muted hover:bg-cream",
          )}
          aria-label="Close dashboard menu"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div
        className={cn(
          "mx-4 mt-5 rounded-xl p-3.5",
          dark ? "border border-white/10 bg-white/5" : "border border-sand bg-cream",
        )}
      >
        <div className="flex items-center gap-2.5">
          <Avatar name={currentUser?.name ?? "Guest"} size="sm" />
          <div className="min-w-0">
            <p className={cn("truncate text-[13px] font-semibold", dark ? "text-white" : "text-ink")}>
              {currentUser?.name}
            </p>
            <p className={cn("truncate text-[10.5px]", dark ? "text-white/45" : "text-ink-muted")}>
              {workspaceNames[variant]}
            </p>
          </div>
        </div>
        <div
          className={cn(
            "mt-3 flex items-center gap-1.5 border-t pt-2.5 text-[9.5px] font-semibold uppercase tracking-[0.12em]",
            dark ? "border-white/10 text-ember-300" : "border-sand text-pine-700",
          )}
        >
          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          Role: {currentUser ? ROLE_LABELS[currentUser.role] : ""}
        </div>
      </div>

      <nav
        aria-label={`${workspaceNames[variant]} navigation`}
        className="mt-4 flex-1 space-y-0.5 px-2.5"
      >
        {nav.map((item) => {
          const Icon = item.icon;
          const badge = item.badge ? badges[item.badge] : 0;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "group relative flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] font-medium transition duration-200",
                  dark
                    ? isActive
                      ? "bg-white font-semibold text-pine-700 shadow-sm before:absolute before:left-0 before:top-1/2 before:h-5 before:w-1 before:-translate-y-1/2 before:rounded-r-full before:bg-ember-500"
                      : "text-white/65 hover:translate-x-0.5 hover:bg-white/[0.08] hover:text-white"
                    : isActive
                      ? "bg-gradient-to-r from-pine-50 to-cream/70 font-semibold text-pine-700 shadow-[inset_0_0_0_1px_rgba(27,70,52,0.08)] before:absolute before:left-0 before:top-1/2 before:h-5 before:w-1 before:-translate-y-1/2 before:rounded-r-full before:bg-ember-500"
                      : "text-ink-600 hover:translate-x-0.5 hover:bg-cream/70 hover:text-ink",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-700/30",
                )
              }
            >
              <span
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110",
              dark ? "bg-white/10 text-ember-300" : "bg-cream text-pine-700 ring-1 ring-sand",
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
              <span className="flex-1">{item.label}</span>
              {badge > 0 ? (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-semibold shadow-[0_0_0_2px_rgba(196,113,42,0.18)]",
                    dark ? "bg-ember-500 text-white" : "bg-ember-100 text-ember-700",
                  )}
                >
                  {badge}
                </span>
              ) : null}
            </NavLink>
          );
        })}
      </nav>

      <div className={cn("m-3 space-y-0.5 border-t pt-3", dark ? "border-white/10" : "border-sand")}>
        {variant === "organizer" ? (
          <Link
            to="/companion"
            className="group flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[12.5px] font-medium text-white/70 transition hover:bg-white/[0.08] hover:text-white"
          >
            <Smartphone className="h-4 w-4 transition-transform duration-200 group-hover:-rotate-6" aria-hidden="true" />
            Field companion app
          </Link>
        ) : null}
        {variant === "advertiser" ? (
          <Link
            to="/advertise"
            className="group flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[12.5px] font-medium text-ink-600 transition hover:bg-cream hover:text-pine-700"
          >
            <Megaphone className="h-4 w-4 transition-transform duration-200 group-hover:-rotate-6" aria-hidden="true" />
            Advertiser guide & pacing
          </Link>
        ) : null}
        <Link
          to="/"
          className={cn(
            "group flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[12.5px] font-medium transition",
            dark ? "text-white/70 hover:bg-white/[0.08] hover:text-white" : "text-ink-600 hover:bg-cream hover:text-pine-700",
          )}
        >
          <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true" />
          Back to public site
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className={cn(
            "group flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[12.5px] font-medium transition",
            dark
              ? "text-white/70 hover:bg-white/[0.08] hover:text-white"
              : "text-ink-600 hover:bg-ember-50 hover:text-ember-700",
          )}
        >
          <LogOut className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
          Sign out
        </button>
        <p
          className={cn(
            "px-3 pb-1 pt-2 text-[9.5px] leading-4",
            dark ? "text-white/30" : "text-ink-muted/70",
          )}
        >
          Demo mode · local browser storage
        </p>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <DemoBanner />
      <div className="flex min-h-[calc(100vh-36px)]">
        <aside
          className={cn(
            "sticky top-0 hidden h-[calc(100vh-36px)] w-[258px] shrink-0 flex-col border-r lg:flex",
            dark ? "border-white/10 bg-pine-glow" : "border-sand bg-gradient-to-b from-white to-cream/40",
          )}
        >
          {SidebarContent}
        </aside>

        {mobileOpen ? (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <button
              type="button"
              className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
            />
            <aside
              className={cn(
                "relative flex h-full w-[286px] flex-col overflow-y-auto rounded-r-2xl border-r border-sand shadow-lift animate-slide-in-left",
                dark ? "border-white/10 bg-pine-glow" : "bg-gradient-to-b from-white to-cream/40",
              )}
            >
              {SidebarContent}
            </aside>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-sand bg-white/90 px-4 shadow-[0_1px_0_rgba(20,32,27,0.04)] backdrop-blur-md sm:px-6 lg:hidden">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink/15 bg-white text-ink shadow-paper transition hover:border-pine-600/30 hover:bg-cream hover:text-pine-700 active:translate-y-px"
                aria-label="Open dashboard menu"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </button>
              <BrandMark />
            </div>
            <div className="flex items-center gap-2">
              <NotificationCenter role={variant} />
              <Avatar name={currentUser?.name ?? "Guest"} size="sm" />
            </div>
          </header>
          <div className="border-b border-sand bg-white px-4 py-2.5 lg:hidden">
            <UniversalSearch scope={variant} />
          </div>

          <div className="sticky top-0 z-30 hidden h-16 items-center gap-3 border-b border-sand bg-white/90 px-8 shadow-[0_1px_0_rgba(20,32,27,0.04)] backdrop-blur-md lg:flex">
            <div className="max-w-xl flex-1">
              <UniversalSearch scope={variant} />
            </div>
            <div className="ml-auto flex items-center gap-2">
              <span className="hidden items-center gap-1.5 rounded-lg bg-cream px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted xl:inline-flex">
                {workspaceNames[variant]}
              </span>
              <NotificationCenter role={variant} />
            </div>
          </div>

          <main
            id="main-content"
            className="mx-auto w-full max-w-6xl flex-1 px-5 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-9"
          >
            <Outlet />
          </main>

          <footer className="border-t border-sand px-4 py-4 text-center text-[10.5px] text-ink-muted sm:px-6">
            WarmConnect demo workspace · You are signed in as{" "}
            <span className="font-semibold text-ink-600">{currentUser?.role}</span> · All data is
            local and fictional.
          </footer>
        </div>
      </div>
    </div>
  );
}
