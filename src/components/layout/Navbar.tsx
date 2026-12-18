import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Megaphone,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { ROLE_LABELS } from "../../lib/constants";
import { cn, roleHomePath } from "../../lib/utils";
import { Avatar, Button, ButtonLink } from "../ui";
import { BrandMark } from "./BrandMark";

const links = [
  { to: "/campaigns", label: "Campaigns" },
  { to: "/direct-fund", label: "Direct Fund" },
  { to: "/advertise", label: "Advertise" },
  { to: "/organizers/apply", label: "For organizers" },
  { to: "/transparency", label: "Transparency" },
];

export function Navbar() {
  const { currentUser, logout } = useStore();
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

  const dashboardHref = currentUser ? roleHomePath(currentUser.role) : "/login";
  const roleLabel = currentUser ? ROLE_LABELS[currentUser.role] : "";
  const WorkspaceIcon = currentUser?.role === "advertiser" ? Megaphone : currentUser?.role === "organizer" || currentUser?.role === "admin" ? ShieldCheck : UserRound;

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 border-b border-sand/90 bg-white/90 shadow-[0_1px_0_rgba(20,32,27,0.04)] backdrop-blur-md supports-[backdrop-filter]:bg-white/80"
    >
      <div className="mx-auto grid h-[72px] max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="shrink-0 justify-self-start rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-700/30 focus-visible:ring-offset-2"
          aria-label="WarmConnect home"
        >
          <BrandMark />
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-0.5 lg:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                cn(
                  "relative flex h-[72px] items-center rounded-lg px-2.5 text-[13.5px] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-700/30 xl:px-3 xl:text-[14px]",
                  isActive
                    ? "font-semibold text-ink after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:rounded-full after:bg-gradient-to-r after:from-ember-500 after:to-pine-600 after:shadow-[0_0_10px_rgba(196,113,42,0.4)]"
                    : "font-medium text-ink-600 hover:bg-pine-50/70 hover:text-pine-700",
                )
              }
            >
              {({ isActive }) => (
                <span className="inline-flex items-center gap-1.5">
                  {isActive ? (
                    <span className="live-dot h-1.5 w-1.5 rounded-full bg-ember-500" aria-hidden="true" />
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
                className="group flex items-center gap-2 rounded-full border border-ink/10 bg-gradient-to-b from-white to-cream/60 py-1 pl-1 pr-3 text-left shadow-paper transition duration-200 hover:border-pine-600/30 hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-700/30"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <Avatar name={currentUser.name} size="sm" />
                <span className="text-[13px] font-semibold text-ink">
                  {currentUser.name.split(" ")[0]}
                </span>
                <ChevronDown
                  className={cn("h-3.5 w-3.5 text-ink-muted transition", menuOpen && "rotate-180")}
                  aria-hidden="true"
                />
              </button>
              {menuOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 origin-top-right overflow-hidden rounded-xl border border-ink/10 bg-white p-1.5 shadow-lift animate-scale-in"
                >
                  <div className="border-b border-sand px-3 py-2.5">
                    <p className="truncate text-[13px] font-semibold text-ink">{currentUser.name}</p>
                    <p className="truncate text-[11px] text-ink-muted">{currentUser.email}</p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-pine-600">
                      <WorkspaceIcon className="h-3 w-3" aria-hidden="true" /> {roleLabel}
                    </p>
                  </div>
                  <Link
                    role="menuitem"
                    to={dashboardHref}
                    className="group/item flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] font-medium text-ink-600 transition hover:bg-cream hover:text-pine-700"
                  >
                    <LayoutDashboard className="h-4 w-4 text-ink-muted transition group-hover/item:text-pine-700" aria-hidden="true" />
                    {currentUser.role === "organizer"
                      ? "Organizer workspace"
                      : currentUser.role === "advertiser"
                        ? "Advertiser portal"
                        : currentUser.role === "admin"
                          ? "WarmConnect admin"
                          : "Your dashboard"}
                  </Link>
                  <Link
                    role="menuitem"
                    to="/companion"
                    className="group/item flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] font-medium text-ink-600 transition hover:bg-cream hover:text-pine-700"
                  >
                    <ShieldCheck className="h-4 w-4 text-ink-muted transition group-hover/item:text-pine-700" aria-hidden="true" />
                    Organizer field companion
                  </Link>
                  <button
                    role="menuitem"
                    type="button"
                    onClick={handleLogout}
                    className="group/item flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[13px] font-medium text-ink-600 transition hover:bg-ember-50 hover:text-ember-700"
                  >
                    <LogOut className="h-4 w-4 text-ink-muted transition group-hover/item:text-ember-700" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex h-10 items-center rounded-xl border border-ink/15 bg-gradient-to-b from-white to-cream/50 px-4 text-[13.5px] font-semibold text-ink shadow-button-outline transition duration-200 hover:-translate-y-0.5 hover:border-pine-600/40 hover:text-pine-700 hover:shadow-button-outline-hover active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-700/30"
            >
              Log in
            </Link>
          )}
          <ButtonLink
            to="/donate"
            size="md"
            trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
          >
            Donate
          </ButtonLink>
        </div>

        <div className="col-start-3 flex items-center justify-end gap-2 lg:hidden">
          {!currentUser ? (
            <Link
              to="/login"
              className="inline-flex h-9 items-center rounded-lg border border-ink/15 bg-white px-3 text-[12.5px] font-semibold text-ink shadow-paper transition active:translate-y-px"
            >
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
            className="group flex h-10 w-10 items-center justify-center rounded-xl border border-ink/15 bg-white text-ink shadow-paper transition duration-200 hover:-translate-y-0.5 hover:border-pine-600/30 hover:bg-cream hover:text-pine-700 active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-700/30"
          >
            {mobileOpen ? (
              <X className="h-5 w-5 transition-transform duration-200 group-hover:rotate-90" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5 transition-transform duration-200 group-hover:scale-110" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen
        ? createPortal(
            <div
              id="mobile-menu"
              style={{ top: mobileTop }}
              className="fixed inset-x-0 bottom-0 z-40 flex flex-col overflow-y-auto border-t border-sand bg-gradient-to-b from-white to-canvas px-4 pb-8 pt-4 animate-fade-in lg:hidden"
            >
              <nav aria-label="Mobile navigation" className="space-y-0.5">
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) =>
                    cn(
                      "flex items-center justify-between border-b border-sand px-2 py-3.5 text-[16px] transition",
                      isActive ? "font-semibold text-pine-700" : "font-medium text-ink-600 hover:text-ink",
                    )
                  }
                >
                  Home
                  <span className="text-ink-muted" aria-hidden="true">→</span>
                </NavLink>
                {links.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    className={({ isActive }) =>
                      cn(
                        "group flex items-center justify-between border-b border-sand px-2 py-3.5 text-[16px] transition",
                        isActive
                          ? "font-semibold text-pine-700"
                          : "font-medium text-ink-600 hover:text-ink",
                      )
                    }
                  >
                    {link.label}
                    <span
                      className="text-ink-muted transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    >
                      →
                    </span>
                  </NavLink>
                ))}
                {currentUser ? (
                  <NavLink
                    to={dashboardHref}
                    className="flex items-center justify-between border-b border-sand px-2 py-3.5 text-[16px] font-medium text-ink-600 transition hover:text-ink"
                  >
                    {roleLabel} workspace
                    <span className="text-ink-muted" aria-hidden="true">→</span>
                  </NavLink>
                ) : null}
              </nav>
              <div className="mt-6 grid gap-2.5">
                <ButtonLink
                  to="/donate"
                  size="lg"
                  fullWidth
                  trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                >
                  Donate to a campaign
                </ButtonLink>
                {currentUser ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    fullWidth
                    onClick={handleLogout}
                    leadingIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
                  >
                    Sign out
                  </Button>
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
