import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck, Sparkles } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { DemoBadge } from "../ui";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[0.92fr_1.08fr]">
      <aside className="relative hidden overflow-hidden bg-pine-700 p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/10"
          aria-hidden="true"
        />

        <div className="relative">
          <Link to="/" aria-label="WarmConnect home">
            <BrandMark inverted />
          </Link>
          <div className="mt-16 max-w-md">
            <p className="eyebrow !text-ember-300">Organizer-led winter relief</p>
            <h2 className="mt-4 text-[42px] font-semibold leading-[1.05] tracking-[-0.035em] text-white xl:text-[48px]">
              Fund a campaign. Watch where it went.
            </h2>
            <p className="mt-4 text-[14px] leading-7 text-white/55">
              Donors back a specific campaign or the WarmConnect Direct Fund. Organizers run the
              campaign and its private pool. Advertisers pre-fund sponsor pools that pay 97% to the
              recipient.
            </p>
          </div>
        </div>

        <div className="relative mt-12 max-w-md rounded-xl border border-white/10 bg-white/[0.05] p-5">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-white/80">
              <Sparkles className="h-3.5 w-3.5 text-ember-300" aria-hidden="true" />
              v3 fee rules
            </p>
            <DemoBadge label="Demo data" className="border-white/15 bg-white/5 text-white/55" />
          </div>
          <dl className="mt-4 space-y-2.5">
            {[
              ["Campaign donation → private pool", "95%"],
              ["Direct Fund donation → vetted orgs", "85%"],
              ["Campaign ad view → campaign pool", "97%"],
              ["Homepage / Direct ad view → Direct Fund", "97%"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-3 border-b border-white/[0.07] pb-2.5 last:border-0 last:pb-0"
              >
                <dt className="text-[11px] text-white/45">{label}</dt>
                <dd className="font-mono text-[14px] font-semibold text-white/90">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-[9.5px] leading-4 text-white/30">
            Illustrative rules from the demo workspace. All accounts, campaigns and figures are
            sample data stored in this browser.
          </p>
        </div>

        <div className="relative mt-10 flex items-start gap-2.5 border-t border-white/10 pt-5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ice-300" aria-hidden="true" />
          <p className="max-w-sm text-[10.5px] leading-5 text-white/35">
            This is a demonstration product. Data is stored locally in your browser, and no real
            payments, advertising or communications are processed.
          </p>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="flex items-center justify-between px-4 py-4 sm:px-8">
          <Link to="/" className="lg:hidden" aria-label="WarmConnect home">
            <BrandMark />
          </Link>
          <Link
            to="/"
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-semibold text-ink-muted transition hover:bg-cream hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to public site
          </Link>
        </header>
        <main className="flex flex-1 items-center justify-center px-4 pb-16 pt-6 sm:px-8">
          <div className="w-full max-w-[420px]">{children}</div>
        </main>
        <footer className="px-4 pb-6 text-center text-[10px] text-ink-muted sm:px-8">
          WarmConnect demo workspace · sample accounts and data ·{" "}
          <Link to="/transparency#verification" className="underline underline-offset-2 hover:text-ink">
            how this demo works
          </Link>
        </footer>
      </div>
    </div>
  );
}
