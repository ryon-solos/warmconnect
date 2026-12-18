import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ChevronDown,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { cn } from "../../lib/utils";
import { Avatar, ButtonLink } from "../ui";
import { BrandMark } from "./BrandMark";

const links = [
  { to: "/", label: "Home", end: true },
  { to: "/request-help", label: "Get help" },
  { to: "/campaigns", label: "Campaigns" },
  { to: "/donate", label: "Donate" },
  { to: "/volunteer", label: "Volunteer" },
  { to: "/transparency", label: "Transparency" },
];

export function Navbar() {
  const { currentUser, isOrganizer, logout } = useStore();
  const { info } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileTop, setMobileTop] = useState(112);
  const menuRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const measure = () => {
      const bottom = headerRef.current?.getBoundingClientRect().bottom;
      if (typeof bottom === "number") setMobileTop(bottom);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => {
      document.body.style.overflow = original;
      window.removeEventListener("resize", measure);
    };
  }, [mobileOpen]);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  function handleLogout() {
    logout();
    setMenuOpen(false);
    info("Signed out", "You have been securely signed out of the demo workspace.");
    navigate("/");
  }

  const dashboardHref = isOrganizer ? "/organizer" : "/dashboard";

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 border-b border-sand bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85"
    >
      <div className="mx-auto grid h-[72px] max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="shrink-0 justify-self-start rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-700/30 focus-visible:ring-offset-2"
          aria-label="WarmConnect home"
        >
          <BrandMark />
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                cn(
                  "relative flex h-[72px] items-center px-3 text-[14px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-700/30",
                  isActive
                    ? "font-semibold text-ink after:absolute after:inset-x-3 after:bottom-0 after:h-[2px] after:rounded-full after:bg-pine-700"
                    : "font-medium text-ink-600 hover:text-ink",
                )
              }
            >
              {({ isActive }) => (
                <span className="inline-flex items-center gap-1.5">
                  {isActive ? (
                    <span className="h-1 w-1 rounded-full bg-ember-500" aria-hidden="true" />
                  ) : null}
                  {link.label}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center justify-end gap-2 lg:flex">
          {currentUser ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((value) => !value)}
                className="flex items-center gap-2 rounded-full border border-sand bg-white py-1 pl-1 pr-3 text-left transition hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-700/30"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <Avatar name={currentUser.name} size="sm" />
                <span className="text-[13px] font-semibold text-ink">
                  {currentUser.name.split(" ")[0]}
                </span>
                <ChevronDown className={cn("h-3.5 w-3.5 text-ink-muted transition", menuOpen && "rotate-180")} aria-hidden="true" />
              </button>
              {menuOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-sand bg-white p-1.5 shadow-lift animate-fade-in"
                >
                  <div className="border-b border-sand px-3 py-2.5">
                    <p className="truncate text-[13px] font-semibold text-ink">{currentUser.name}</p>
                    <p className="truncate text-[11px] text-ink-muted">{currentUser.email}</p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-pine-600">
                      {isOrganizer ? (
                        <>
                          <ShieldCheck className="h-3 w-3" aria-hidden="true" /> Organizer
                        </>
                      ) : (
                        <>
                          <UserRound className="h-3 w-3" aria-hidden="true" /> Community member
                        </>
                      )}
                    </p>
                  </div>
                  <Link
                    role="menuitem"
                    to={dashboardHref}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] font-medium text-ink-600 transition hover:bg-cream hover:text-ink"
                  >
                    <LayoutDashboard className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                    {isOrganizer ? "Organizer workspace" : "Your dashboard"}
                  </Link>
                  {isOrganizer ? (
                    <Link
                      role="menuitem"
                      to="/dashboard"
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] font-medium text-ink-600 transition hover:bg-cream hover:text-ink"
                    >
                      <UserRound className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                      My personal dashboard
                    </Link>
                  ) : null}
                  <Link
                    role="menuitem"
                    to="/volunteer"
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] font-medium text-ink-600 transition hover:bg-cream hover:text-ink"
                  >
                    <HeartHandshake className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                    Volunteer with us
                  </Link>
                  <button
                    role="menuitem"
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[13px] font-medium text-ink-600 transition hover:bg-cream hover:text-ink"
                  >
                    <LogOut className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <Link
              to="/login"
              className="rounded-lg px-3 py-2 text-[14px] font-semibold text-ink transition hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-700/30"
            >
              Log in
            </Link>
          )}
          <ButtonLink to="/donate" size="md" trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
            Donate
          </ButtonLink>
        </div>

        <div className="col-start-3 flex items-center justify-end gap-2 lg:hidden">
          {!currentUser ? (
            <Link to="/login" className="text-[13px] font-semibold text-ink">
              Log in
            </Link>
          ) : (
            <Link to={dashboardHref} aria-label="Dashboard" className="rounded-full">
              <Avatar name={currentUser.name} size="sm" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-sand bg-white text-ink transition hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-700/30"
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileOpen
        ? createPortal(
            <div
              id="mobile-menu"
              style={{ top: mobileTop }}
              className="fixed inset-x-0 bottom-0 z-40 flex flex-col overflow-y-auto border-t border-sand bg-white px-4 pb-8 pt-4 animate-fade-in lg:hidden"
            >
          <nav aria-label="Mobile navigation" className="space-y-0.5">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cn(
                    "flex items-center justify-between border-b border-sand px-2 py-3.5 text-[16px] transition",
                    isActive ? "font-semibold text-pine-700" : "font-medium text-ink-600 hover:text-ink",
                  )
                }
              >
                {link.label}
                <span className="text-ink-muted" aria-hidden="true">→</span>
              </NavLink>
            ))}
            <NavLink
              to="/ad-support"
              className={({ isActive }) =>
                cn(
                  "flex items-center justify-between border-b border-sand px-2 py-3.5 text-[16px] transition",
                  isActive ? "font-semibold text-pine-700" : "font-medium text-ink-600 hover:text-ink",
                )
              }
            >
              Ad-to-support
              <span className="text-ink-muted" aria-hidden="true">→</span>
            </NavLink>
            {currentUser ? (
              <NavLink
                to={dashboardHref}
                className="flex items-center justify-between border-b border-sand px-2 py-3.5 text-[16px] font-medium text-ink-600 transition hover:text-ink"
              >
                {isOrganizer ? "Organizer workspace" : "Your dashboard"}
                <span className="text-ink-muted" aria-hidden="true">→</span>
              </NavLink>
            ) : null}
          </nav>
          <div className="mt-6 grid gap-2.5">
            <ButtonLink to="/donate" size="lg" fullWidth trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
              Make a difference
            </ButtonLink>
            {currentUser ? (
              <button
                type="button"
                onClick={handleLogout}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-sand bg-white text-sm font-semibold text-ink transition hover:bg-cream"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </button>
            ) : (
              <ButtonLink to="/login" variant="outline" size="lg" fullWidth>
                Log in to your account
              </ButtonLink>
            )}
          </div>
              <p className="mt-auto pt-8 text-center text-[11px] leading-5 text-ink-muted">
                WarmConnect is a demonstration product. Sample data only.
              </p>
            </div>,
            document.body,
          )
        : null}
    </header>
  );
}
