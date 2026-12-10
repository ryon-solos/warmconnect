import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck, Sparkles } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { DemoBadge } from "../ui";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[0.92fr_1.08fr]">
      <aside className="relative hidden overflow-hidden bg-pine-700 p-10 text-cream lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="pointer-events-none absolute right-16 top-16 rotate-12 text-amber-200/30" aria-hidden="true">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <path d="M24 4v10M24 34v10M4 24h10M34 24h10M9.9 9.9l7 7M31.1 31.1l7 7M38.1 9.9l-7 7M16.9 31.1l-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </div>

        <div className="relative">
          <Link to="/" aria-label="WarmConnect home">
            <BrandMark inverted />
          </Link>
          <div className="mt-16 max-w-md">
            <p className="-rotate-1 font-hand text-[24px] font-semibold leading-none text-amber-200">
              together, winters are warmer
            </p>
            <h2 className="mt-4 font-display text-[42px] font-semibold leading-[1.05] tracking-[-0.01em] text-cream xl:text-[48px]">
              No one should face winter alone.
            </h2>
            <p className="mt-4 text-[14px] leading-7 text-white/55">
              One place for asking, giving and checking what actually got delivered — written down where anyone can see it.
            </p>
          </div>
        </div>

        <div className="relative mt-12 max-w-md rotate-[0.4deg] rounded-lg border border-dashed border-white/35 bg-white/[0.04] p-5">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-white/80">
              <Sparkles className="h-3.5 w-3.5 text-ember-300" aria-hidden="true" />
              Sample ledger snapshot
            </p>
            <DemoBadge label="Demo data" className="border-white/15 bg-white/5 text-white/55" />
          </div>
          <dl className="mt-4 space-y-2.5">
            {[
              ["Contributions recorded", "$42,350"],
              ["Published expenditure", "− $35,200"],
              ["Remaining relief funds", "$7,150"],
              ["Essential items distributed", "2,457"],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3 border-b border-white/[0.07] pb-2.5 last:border-0 last:pb-0">
                <dt className="text-[11px] text-white/45">{label}</dt>
                <dd className="font-mono text-[14px] font-semibold text-white/90">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-[9.5px] leading-4 text-white/30">
            Illustrative opening figures from the demo workspace. Your own changes will be reflected
            in the live ledger.
          </p>
        </div>

        <div className="relative mt-10 flex items-start gap-2.5 border-t border-white/10 pt-5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ice-300" aria-hidden="true" />
          <p className="max-w-sm text-[10.5px] leading-5 text-white/35">
            This is a demonstration product. Data is stored locally in your browser, and no real
            assistance, payments or communications are processed.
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
            className="ml-auto inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-[12px] font-semibold text-ink-muted transition hover:bg-white hover:text-ink"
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
          <Link to="/transparency#verification" className="underline decoration-sand underline-offset-2 hover:text-ink">
            how this demo works
          </Link>
        </footer>
      </div>
    </div>
  );
}
