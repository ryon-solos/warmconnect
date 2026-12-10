import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  Banknote,
  ClipboardList,
  Globe2,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { cn } from "../../lib/utils";
import { Avatar } from "../ui";
import { BrandMark } from "./BrandMark";
import { DemoBanner } from "./DemoBanner";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const userNav: NavItem[] = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/dashboard/requests", label: "My requests", icon: ClipboardList },
  { to: "/dashboard/donations", label: "Contributions", icon: Banknote },
  { to: "/dashboard/volunteer", label: "Volunteering", icon: HeartHandshake },
  { to: "/dashboard/campaigns", label: "Supported campaigns", icon: Sparkles },
  { to: "/dashboard/settings", label: "Account settings", icon: Settings },
];

const organizerNav: NavItem[] = [
  { to: "/organizer", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/organizer/requests", label: "Request management", icon: ClipboardList },
  { to: "/organizer/donations", label: "Contributions & spending", icon: Banknote },
  { to: "/organizer/campaigns", label: "Campaigns", icon: Sparkles },
  { to: "/organizer/volunteers", label: "Volunteers", icon: Users },
  { to: "/organizer/distributions", label: "Distributions", icon: PackageCheck },
  { to: "/organizer/transparency", label: "Transparency", icon: Globe2 },
];

export function DashboardLayout({ variant }: { variant: "user" | "organizer" }) {
  const { currentUser, logout, isOrganizer, db } = useStore();
  const { info } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const organizer = variant === "organizer";
  const nav = organizer ? organizerNav : userNav;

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

  const pendingRequests = db.requests.filter(
    (request) => request.status === "submitted" || request.status === "under_review",
  ).length;
  const pendingVolunteers = db.volunteers.filter((volunteer) => volunteer.status === "pending").length;

  const SidebarContent = (
    <>
      <div className="flex items-center justify-between px-5 pt-5">
        <Link to="/" aria-label="WarmConnect home">
          <BrandMark inverted={organizer} />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className={cn(
            "rounded-md p-2 lg:hidden",
            organizer ? "text-white/60 hover:bg-white/10" : "text-ink-muted hover:bg-cream",
          )}
          aria-label="Close dashboard menu"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className={cn("mx-4 mt-5 rounded-md p-3.5", organizer ? "border border-dashed border-white/30" : "border border-dashed border-ink/30 bg-amber-50")}>
        <div className="flex items-center gap-2.5">
          <Avatar name={currentUser?.name ?? "Guest"} size="sm" />
          <div className="min-w-0">
            <p className={cn("truncate text-[13px] font-semibold", organizer ? "text-cream" : "text-ink")}>
              {currentUser?.name}
            </p>
            <p className={cn("truncate text-[10.5px]", organizer ? "text-white/45" : "text-ink-muted")}>
              {organizer ? "Organizer workspace" : "Community member"}
            </p>
          </div>
        </div>
        {organizer ? (
          <div className="mt-3 flex items-center gap-1.5 border-t border-white/10 pt-2.5 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-ember-300">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            Signed in with organizer role
          </div>
        ) : null}
      </div>

      <nav aria-label={organizer ? "Organizer navigation" : "Dashboard navigation"} className="mt-4 flex-1 space-y-0.5 px-2.5">
        {nav.map((item) => {
          const Icon = item.icon;
          const badge =
            organizer && item.to === "/organizer/requests"
              ? pendingRequests
              : organizer && item.to === "/organizer/volunteers"
                ? pendingVolunteers
                : 0;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2.5 rounded-md px-3 py-2.5 text-[13px] font-medium transition",
                  organizer
                    ? isActive
                      ? "bg-paper font-semibold text-ink shadow-[inset_4px_0_0_#BC4E26]"
                      : "text-white/65 hover:bg-white/[0.06] hover:text-white"
                    : isActive
                      ? "bg-amber-100 font-semibold text-ink shadow-[inset_4px_0_0_#BC4E26]"
                      : "text-ink-600 hover:bg-white/60 hover:text-ink",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember-400",
                )
              }
            >
              <Icon className={cn("h-4 w-4", organizer ? "opacity-80" : "text-ink-muted")} aria-hidden="true" />
              <span className="flex-1">{item.label}</span>
              {badge > 0 ? (
                <span
                  className={cn(
                    "rounded-sm px-1.5 py-0.5 font-mono text-[10px] font-semibold",
                    organizer ? "bg-ember-500 text-white" : "bg-ember-100 text-ember-700",
                  )}
                >
                  {badge}
                </span>
              ) : null}
            </NavLink>
          );
        })}
      </nav>

      <div className={cn("m-3 space-y-0.5 border-t pt-3", organizer ? "border-white/10" : "border-sand")}>
        {isOrganizer && !organizer ? (
          <Link
            to="/organizer"
            className={cn(
              "flex items-center gap-2.5 rounded-md px-3 py-2.5 text-[12.5px] font-medium transition",
              "text-ember-600 hover:bg-ember-50",
            )}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Organizer workspace
          </Link>
        ) : null}
        {isOrganizer && organizer ? (
          <Link
            to="/dashboard"
            className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-[12.5px] font-medium text-white/65 transition hover:bg-white/[0.06] hover:text-white"
          >
            <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
            My personal dashboard
          </Link>
        ) : null}
        <Link
          to="/"
          className={cn(
            "flex items-center gap-2.5 rounded-md px-3 py-2.5 text-[12.5px] font-medium transition",
            organizer ? "text-white/65 hover:bg-white/[0.06] hover:text-white" : "text-ink-600 hover:bg-cream",
          )}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to public site
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className={cn(
            "flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-[12.5px] font-medium transition",
            organizer ? "text-white/65 hover:bg-white/[0.06] hover:text-white" : "text-ink-600 hover:bg-cream",
          )}
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Sign out
        </button>
        <p className={cn("px-3 pb-1 pt-2 text-[9.5px] leading-4", organizer ? "text-white/30" : "text-ink-muted/70")}>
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
            organizer ? "border-ink bg-pine-700" : "border-r-2 border-ink/70 bg-paper",
          )}
        >
          {SidebarContent}
        </aside>

        {mobileOpen ? (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <button
              type="button"
              className="absolute inset-0 bg-ink/45"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
            />
            <aside
              className={cn(
                "relative flex h-full w-[286px] flex-col overflow-y-auto rounded-r-xl border-r-2 border-ink shadow-lift animate-fade-in",
                organizer ? "bg-pine-700" : "bg-paper",
              )}
            >
              {SidebarContent}
            </aside>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b-2 border-ink/70 bg-paper px-4 sm:px-6 lg:px-8 lg:hidden">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-md border-[1.5px] border-ink bg-paper text-ink shadow-hard-sm"
                aria-label="Open dashboard menu"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </button>
              <BrandMark />
            </div>
            <Avatar name={currentUser?.name ?? "Guest"} size="sm" />
          </header>

          <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-5 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-9">
            <Outlet />
          </main>

          <footer className="border-t border-sand/60 px-4 py-4 text-center text-[10.5px] text-ink-muted sm:px-6">
            WarmConnect demo workspace · You are signed in as{" "}
            <span className="font-semibold text-ink-600">{currentUser?.role}</span> · All data is local
            and fictional.
          </footer>
        </div>
      </div>
    </div>
  );
}
