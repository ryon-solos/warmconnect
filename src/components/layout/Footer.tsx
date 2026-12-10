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
      { to: "/transparency", label: "Transparency ledger" },
      { to: "/ad-support", label: "Ad-to-support" },
    ],
  },
  {
    title: "Get involved",
    links: [
      { to: "/request-help", label: "Request assistance" },
      { to: "/donate", label: "Donate or give supplies" },
      { to: "/volunteer", label: "Volunteer" },
      { to: "/track", label: "Track a request" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-0 border-t-4 border-ember-600 bg-pine-700 text-[#EDE6DA]">
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-14 sm:px-6 lg:px-8 lg:pt-16">
        <div className="grid gap-10 border-b border-white/10 pb-12 lg:grid-cols-[1.4fr_0.7fr_0.7fr_1fr]">
          <div>
            <BrandMark inverted />
            <p className="mt-4 max-w-sm text-[13.5px] leading-6 text-white/60">
              Neighbours helping neighbours stay warm. People ask for what they need, other people chip in, and we write down where it all went.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <ButtonLink to="/request-help" variant="accent" size="sm">
                Get help
              </ButtonLink>
              <ButtonLink
                to="/donate"
                variant="outline"
                size="sm"
                className="border-cream/40 bg-transparent text-cream shadow-none hover:border-cream hover:bg-white/10"
              >
                Make a difference
              </ButtonLink>
            </div>
          </div>

          {columns.map((column) => (
            <div key={column.title}>
              <p className="font-hand text-[21px] font-semibold leading-none text-amber-200">
                {column.title}
              </p>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className="group inline-flex items-center gap-1 text-[13.5px] text-white/70 underline decoration-transparent underline-offset-4 transition hover:text-white hover:decoration-amber-200"
                    >
                      {link.label}
                      <ArrowUpRight className="h-3 w-3 opacity-0 transition group-hover:opacity-60" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <p className="font-hand text-[21px] font-semibold leading-none text-amber-200">Write to us</p>
            <ul className="mt-4 space-y-3 text-[13px] text-white/70">
              <li>
                <a href="mailto:hello@warmconnect.demo" className="flex items-start gap-2.5 transition hover:text-white">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
                  hello@warmconnect.demo
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
                +1 (503) 555-0100
                <span className="sr-only">Demonstration phone number</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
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
            <Link to="/transparency#verification" className="transition hover:text-white">
              Organizer verification
            </Link>
            <Link to="/ad-support#ad-policy" className="transition hover:text-white">
              Ad policy
            </Link>
            <ResetDemo className="text-white/45 hover:text-white" />
          </div>
        </div>
      </div>
    </footer>
  );
}
