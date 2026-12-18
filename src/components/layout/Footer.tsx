import { Link } from "react-router-dom";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { ResetDemo } from "./ResetDemo";
import { ButtonLink } from "../ui";

const columns = [
  {
    title: "Explore",
    links: [
      { to: "/", label: "Home" },
      { to: "/campaigns", label: "Community campaigns" },
      { to: "/direct-fund", label: "WarmConnect Direct Fund" },
      { to: "/transparency", label: "Transparency ledger" },
    ],
  },
  {
    title: "Get involved",
    links: [
      { to: "/donate", label: "Donate to a campaign" },
      { to: "/advertise", label: "Advertise with purpose" },
      { to: "/organizers/apply", label: "Apply as an organizer" },
      { to: "/companion", label: "Organizer field companion" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="relative mt-0 overflow-hidden bg-pine-glow text-white">
      <div
        className="pointer-events-none absolute -right-24 top-0 h-72 w-72 rounded-full bg-ember-400/10 blur-3xl"
        aria-hidden="true"
      />
      <div className="h-1 w-full bg-gradient-to-r from-ember-400 via-ember-500 to-sky-400" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-14 sm:px-6 lg:px-8 lg:pt-16">
        <div className="grid gap-10 border-b border-white/10 pb-12 lg:grid-cols-[1.4fr_0.7fr_0.7fr_1fr]">
          <div>
            <BrandMark inverted />
            <p className="mt-4 max-w-sm text-[13.5px] leading-6 text-white/60">
              Organizers lead local winter campaigns. Donors back a specific campaign or the
              WarmConnect Direct Fund, and sponsorship pools pay 97% of each qualified view to the
              recipient — written down for anyone to check.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <ButtonLink to="/campaigns" size="sm" variant="inverse">
                Explore campaigns
              </ButtonLink>
              <ButtonLink
                to="/donate"
                variant="outline"
                size="sm"
                className="border-white/30 bg-transparent bg-none text-white shadow-none hover:border-white hover:bg-white/10 hover:text-white hover:shadow-none"
              >
                Donate
              </ButtonLink>
            </div>
          </div>

          {columns.map((column) => (
            <div key={column.title}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/45">
                {column.title}
              </p>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className="group inline-flex items-center gap-1 text-[13.5px] text-white/75 transition hover:text-white"
                    >
                      <span className="link-underline">{link.label}</span>
                      <ArrowUpRight
                        className="h-3 w-3 -translate-x-1 opacity-0 transition duration-200 group-hover:translate-x-0 group-hover:opacity-70"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/45">Write to us</p>
            <ul className="mt-4 space-y-3 text-[13px] text-white/70">
              <li>
                <a href="mailto:hello@warmconnect.demo" className="group flex items-start gap-2.5 transition hover:text-white">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-ember-300 transition-transform duration-200 group-hover:-rotate-6" aria-hidden="true" />
                  hello@warmconnect.demo
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-ember-300" aria-hidden="true" />
                +1 (503) 555-0100
                <span className="sr-only">Demonstration phone number</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ember-300" aria-hidden="true" />
                Riverside Community Hub
                <br />
                Portland, OR
              </li>
            </ul>
            <p className="mt-3 text-[10.5px] leading-4 text-white/35">
              Demo contact details. No real organization is operating this workspace.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] leading-5 text-white/40">
            © {new Date().getFullYear()} WarmConnect — a demonstration build. Not a registered charity.
            All figures shown are clearly-labelled sample data.
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-white/45">
            <Link to="/transparency#verification" className="link-underline transition hover:text-white">
              Organizer verification
            </Link>
            <Link to="/advertise#ad-policy" className="link-underline transition hover:text-white">
              Ad policy
            </Link>
            <ResetDemo className="text-white/45 hover:text-white" />
          </div>
        </div>
      </div>
    </footer>
  );
}
