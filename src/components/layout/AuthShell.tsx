import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck, Sparkles } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { DemoBadge } from "../ui";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[0.92fr_1.08fr]">
      <aside className="relative hidden overflow-hidden bg-pine-glow p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 animate-float rounded-full border border-white/10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -left-20 top-1/3 h-64 w-64 rounded-full bg-sky-400/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 right-1/4 h-72 w-72 rounded-full bg-ember-400/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-12 top-24 h-2.5 w-2.5 rounded-full bg-ember-300 shadow-[0_0_0_6px_rgba(231,174,119,0.16)]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-28 top-44 h-1.5 w-1.5 rounded-full bg-sky-300"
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

        <div className="relative mt-12 max-w-md rounded-xl border border-white/15 bg-white/[0.07] p-5 shadow-[0_20px_50px_-30px_rgba(0,0,0,0.6)] backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-white/85">
              <Sparkles className="h-3.5 w-3.5 text-ember-300" aria-hidden="true" />
              v3 fee rules
            </p>
            <DemoBadge label="Demo data" className="border-white/15 bg-white/5 text-white/60" />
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
                className="flex items-center justify-between gap-3 rounded-lg border-b border-white/[0.07] pb-2.5 transition-colors last:border-0 last:pb-0 hover:text-white"
              >
                <dt className="text-[11px] text-white/50">{label}</dt>
                <dd className="font-mono text-[14px] font-semibold text-ember-200">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-[9.5px] leading-4 text-white/40">
            Illustrative rules from the demo workspace. All accounts, campaigns and figures are
            sample data stored in this browser.
          </p>
        </div>

        <div className="relative mt-10 flex items-start gap-2.5 border-t border-white/10 pt-5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ice-300" aria-hidden="true" />
          <p className="max-w-sm text-[10.5px] leading-5 text-white/45">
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
            className="group ml-auto inline-flex items-center gap-1.5 rounded-xl border border-ink/10 bg-white px-3.5 py-2 text-[12px] font-semibold text-ink-muted shadow-paper transition duration-200 hover:-translate-y-0.5 hover:border-pine-600/30 hover:text-pine-700 hover:shadow-soft active:translate-y-px"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true" />
            Back to public site
          </Link>
        </header>
        <main className="flex flex-1 items-center justify-center px-4 pb-16 pt-6 sm:px-8">
          <div className="w-full max-w-[420px] animate-fade-up">{children}</div>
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
