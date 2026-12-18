import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock3,
  CreditCard,
  Eye,
  Gauge,
  Layers,
  Megaphone,
  Play,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { useStore } from "../context/StoreContext";
import {
  AD_MAX_RUNTIME_SECONDS,
  AD_MIN_RUNTIME_SECONDS,
  DAILY_FLEX_RATE,
  DEMO_PLAYBACK_SPEED,
  MIN_QUALIFIED_SECONDS,
} from "../lib/economics";
import { AD_PACING_HINTS } from "../lib/copy";
import { roleHomePath } from "../lib/utils";
import {
  Badge,
  ButtonLink,
  Card,
  DemoBadge,
  SectionHeading,
} from "../components/ui";

const steps = [
  {
    icon: CreditCard,
    title: "1 · Top up a prepaid wallet",
    body: "Add prepaid credit to your advertiser wallet. Money only leaves the wallet when you fund a pool — nothing is post-paid or billed later.",
  },
  {
    icon: Layers,
    title: "2 · Fund a hard-capped pool",
    body: "Choose a campaign or the WarmConnect Direct Fund, set a budget and a cost per qualified view (CPV). The funded amount is the hard cap.",
  },
  {
    icon: Megaphone,
    title: "3 · Submit a creative for review",
    body: "Each pool carries one creative. WarmConnect reviews it before it can serve, then it appears on the campaign card or homepage placement.",
  },
  {
    icon: Eye,
    title: "4 · Qualified views are billed once",
    body: `A view qualifies after ${MIN_QUALIFIED_SECONDS} watched seconds (simulated at ${DEMO_PLAYBACK_SPEED}× speed in the demo). Each qualified view bills the pool once at its CPV and shows the split on screen.`,
  },
];

export function AdvertisePage() {
  const { currentUser } = useStore();
  const isAdvertiser = currentUser?.role === "advertiser";
  const flexPercent = Math.round(DAILY_FLEX_RATE * 100);

  return (
    <div className="pb-16">
      <section className="bg-hero-mesh border-b border-sand">
        <div className="container-page py-12 sm:py-16">
          <div className="grid gap-10 lg:grid-cols-[1.12fr_0.88fr] lg:items-center">
            <div className="animate-fade-up">
              <div className="flex flex-wrap items-center gap-2">
                <p className="eyebrow">Advertise with purpose</p>
                <DemoBadge label="Prepaid CPV marketplace" />
              </div>
              <h1 className="mt-4 text-[40px] font-semibold leading-[1.05] tracking-[-0.04em] text-ink sm:text-[52px]">
                Prepay a sponsor pool. <span className="text-gradient-warm">Every view says where the money went.</span>
              </h1>
              <p className="mt-4 max-w-xl text-[15px] leading-7 text-ink-600">
                WarmConnect is a prepaid watch-to-donate marketplace. Sponsors fund a pool against
                one campaign or the WarmConnect Direct Fund. Viewers watch a clearly labelled
                sponsor message, and 97% of each qualified view's cost goes to that recipient while
                3% supports the platform.
              </p>
              <div className="mt-7 flex flex-wrap gap-2.5">
                <ButtonLink
                  to={isAdvertiser ? roleHomePath("advertiser") : "/login?next=%2Fadvertiser"}
                  variant="accent"
                  size="lg"
                  leadingIcon={<Megaphone className="h-4 w-4" aria-hidden="true" />}
                  trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                >
                  {isAdvertiser ? "Open advertiser portal" : "Open advertiser portal"}
                </ButtonLink>
                <ButtonLink
                  to={isAdvertiser ? "/advertiser/wallet" : "/register?as=advertiser"}
                  variant="outline"
                  size="lg"
                  leadingIcon={<Wallet className="h-4 w-4" aria-hidden="true" />}
                >
                  {isAdvertiser ? "Top up prepaid wallet" : "Create advertiser account"}
                </ButtonLink>
              </div>
              <p className="mt-4 text-[11px] leading-5 text-ink-muted">
                Demo advertiser login: <span className="font-mono font-semibold text-ink">advertiser@warmconnect.demo</span>{" "}
                · password <span className="font-mono font-semibold text-ink">demo1234</span>. No
                real ads are served and no real money moves.
              </p>
            </div>

            <Card className="surface-color relative animate-fade-up overflow-hidden p-6 shadow-soft [animation-delay:140ms] hover:shadow-lift sm:p-7">
              <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-pine-600 via-ember-400 to-sky-400" aria-hidden="true" />
              <div className="flex items-center justify-between gap-3">
                <p className="eyebrow">What a viewer sees</p>
                <Badge tone="info">97% / 3% split</Badge>
              </div>
              <div className="mt-4 rounded-xl border border-sand bg-gradient-to-br from-cream/70 via-white to-ember-50/50 p-4 shadow-paper">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                  <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                  Sponsored · clearly labelled
                </p>
                <p className="mt-2 text-[18px] font-semibold leading-snug tracking-[-0.015em] text-ink">
                  “Warm up your winter commute.”
                </p>
                <p className="mt-1.5 text-[12px] leading-6 text-ink-600">
                  A sample fictional sponsor message. Viewers can cancel any time before the view
                  qualifies — cancelling is never billed.
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="interactive-tile rounded-lg bg-white px-2 py-2 shadow-paper ring-1 ring-sand">
                    <p className="text-[9px] font-bold uppercase tracking-[0.08em] text-ink-muted">CPV</p>
                    <p className="mt-0.5 text-[13px] font-semibold text-ink">$0.50</p>
                  </div>
                  <div className="interactive-tile rounded-lg bg-gradient-to-b from-pine-50 to-white px-2 py-2 shadow-paper ring-1 ring-pine-200">
                    <p className="text-[9px] font-bold uppercase tracking-[0.08em] text-pine-700">Recipient 97%</p>
                    <p className="mt-0.5 text-[13px] font-semibold text-pine-700">$0.4850</p>
                  </div>
                  <div className="interactive-tile rounded-lg bg-gradient-to-b from-sky-50 to-white px-2 py-2 shadow-paper ring-1 ring-sky-200">
                    <p className="text-[9px] font-bold uppercase tracking-[0.08em] text-sky-700">Platform 3%</p>
                    <p className="mt-0.5 text-[13px] font-semibold text-ink">$0.0150</p>
                  </div>
                </div>
              </div>
              <ul className="mt-4 space-y-2 text-[11.5px] leading-5 text-ink-600">
                <li className="flex items-start gap-2">
                  <Play className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-600" aria-hidden="true" />
                  Demo playback runs at {DEMO_PLAYBACK_SPEED}× speed; runtime is{" "}
                  {AD_MIN_RUNTIME_SECONDS}–{AD_MAX_RUNTIME_SECONDS}s depending on the pool's daily budget.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-600" aria-hidden="true" />
                  After each qualified view, the viewer sees the exact billed amount, the 97%
                  recipient share and the 3% platform share.
                </li>
              </ul>
            </Card>
          </div>
        </div>
      </section>

      <section className="container-page pt-12">
        <SectionHeading
          reveal
          eyebrow="How it works"
          title="Four steps from wallet to measured views."
          description="Every pool is prepaid, per-view priced and tied to one recipient. There are no impressions, no untracked clicks and no overspend."
        />
        <div className="stagger-in mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const tones = [
              "from-pine-100 to-pine-200/80 text-pine-700 ring-pine-200",
              "from-ember-100 to-ember-200/80 text-ember-700 ring-ember-200",
              "from-sky-100 to-sky-200/80 text-sky-700 ring-sky-200",
              "from-gold-100 to-gold-200/70 text-gold-700 ring-gold-200",
            ];
            return (
              <Card key={step.title} className="card-interactive group bg-gradient-to-br from-white to-cream/25 p-5 hover:border-pine-300">
                <span className={`icon-tile h-10 w-10 bg-gradient-to-br ring-1 ${tones[index % tones.length]}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-[16px] font-semibold leading-snug tracking-[-0.01em] text-ink">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-[12.5px] leading-6 text-ink-muted">{step.body}</p>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="container-page pt-14">
        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <Card className="surface-color p-6 shadow-soft hover:shadow-lift sm:p-7" data-reveal="left">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow">Budget pacing</p>
                <h2 className="mt-2 text-[26px] font-semibold leading-tight tracking-[-0.03em] text-ink">
                  Larger daily budgets reach more viewers — and unlock longer runtimes.
                </h2>
              </div>
              <span className="icon-tile h-11 w-11 shrink-0 rounded-xl bg-gradient-to-br from-ember-100 to-ember-200/80 text-ember-700 ring-ember-200">
                <Gauge className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="interactive-tile rounded-xl border border-pine-200/70 bg-gradient-to-br from-pine-50/80 to-white p-4 shadow-paper">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-pine-700">Daily budget</p>
                <p className="mt-1 text-[13px] font-semibold text-ink">remaining ÷ days left</p>
                <p className="mt-1 text-[10.5px] leading-5 text-ink-muted">
                  The pool's remaining prepaid budget spread across its remaining days.
                </p>
              </div>
              <div className="interactive-tile rounded-xl border border-ember-200/70 bg-gradient-to-br from-ember-50/80 to-white p-4 shadow-paper">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ember-700">Daily view target</p>
                <p className="mt-1 text-[13px] font-semibold text-ink">floor(daily ÷ CPV)</p>
                <p className="mt-1 text-[10.5px] leading-5 text-ink-muted">
                  Pools with the highest daily view pace are preferred when serving.
                </p>
              </div>
              <div className="interactive-tile rounded-xl border border-sky-200/70 bg-gradient-to-br from-sky-50/80 to-white p-4 shadow-paper">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-sky-700">Creative runtime</p>
                <p className="mt-1 text-[13px] font-semibold text-ink">
                  {AD_MIN_RUNTIME_SECONDS}–{AD_MAX_RUNTIME_SECONDS}s
                </p>
                <p className="mt-1 text-[10.5px] leading-5 text-ink-muted">
                  {AD_MIN_RUNTIME_SECONDS}s base, +1s per $10/day of daily budget, capped at{" "}
                  {AD_MAX_RUNTIME_SECONDS}s.
                </p>
              </div>
            </div>
            <ul className="mt-5 space-y-2.5 text-[12px] leading-6 text-ink-600">
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-pine-600" aria-hidden="true" />
                {AD_PACING_HINTS.dailyBudget}
              </li>
              <li className="flex items-start gap-2">
                <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-pine-600" aria-hidden="true" />
                {AD_PACING_HINTS.flexibility} For example, a pool with a $20.00/day base shows a{" "}
                ${(20 * (1 + DAILY_FLEX_RATE)).toFixed(2)} reference (+{flexPercent}%) next to its
                strict hard-capped daily figure.
              </li>
              <li className="flex items-start gap-2">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-pine-600" aria-hidden="true" />
                {AD_PACING_HINTS.hardCap}
              </li>
            </ul>
          </Card>

          <Card className="surface-color p-6 shadow-soft hover:shadow-lift sm:p-7" id="ad-policy" data-reveal="right">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow">Ad policy & billing</p>
                <h2 className="mt-2 text-[26px] font-semibold leading-tight tracking-[-0.03em] text-ink">
                  Clear rules, written down.
                </h2>
              </div>
              <span className="icon-tile h-11 w-11 shrink-0 rounded-xl bg-gradient-to-br from-sky-100 to-sky-200/80 text-sky-700 ring-sky-200">
                <BarChart3 className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>
            <ul className="mt-5 space-y-4">
              {[
                {
                  title: "Qualified view definition",
                  body: `${AD_PACING_HINTS.qualification} Cancelling before the threshold costs nothing.`,
                },
                {
                  title: "Where the money goes",
                  body: `${AD_PACING_HINTS.split} Campaign pools credit the campaign's private pool; Direct Fund pools credit the Direct Fund.`,
                },
                {
                  title: "One creative per pool",
                  body: "Each prepaid pool carries one creative. To run a different message or targeting, fund a new pool with its own budget and CPV.",
                },
                {
                  title: "Review before serving",
                  body: "WarmConnect's team reviews every creative. Rejected creatives do not serve, and pools without an approved active creative stay paused.",
                },
                {
                  title: "No overspend",
                  body: "Spend is deducted only when a view qualifies. When the remaining pool budget drops below the CPV, the pool completes and stops serving automatically.",
                },
              ].map((item) => (
                <li key={item.title} className="border-b border-sand pb-4 last:border-0 last:pb-0">
                  <p className="text-[12.5px] font-semibold text-ink">{item.title}</p>
                  <p className="mt-1 text-[11.5px] leading-6 text-ink-muted">{item.body}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </section>

      <section className="container-page pt-14">
        <div className="relative overflow-hidden rounded-2xl border border-sand bg-gradient-to-br from-cream via-ember-50/70 to-pine-50/70 px-6 py-10 shadow-soft sm:px-10" data-reveal="scale">
          <div className="scroll-drift pointer-events-none absolute -right-16 -top-16 h-48 w-48 animate-float rounded-full bg-ember-200/35 blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <p className="eyebrow">Ready to sponsor a pool?</p>
              <h2 className="mt-2 max-w-2xl text-[28px] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[34px]">
                Start with the demo advertiser account, or create your own prepaid wallet.
              </h2>
              <p className="mt-2 max-w-xl text-[13px] leading-6 text-ink-muted">
                Every campaign card and homepage placement offers a “Watch ad” button. Qualified
                views immediately show their exact contribution and update your daily statement.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <ButtonLink
                to={isAdvertiser ? "/advertiser" : "/login?next=%2Fadvertiser"}
                variant="accent"
                size="lg"
              >
                {isAdvertiser ? "Advertiser overview" : "Advertiser sign in"}
              </ButtonLink>
              <ButtonLink to="/campaigns" variant="outline" size="lg">
                See placements
              </ButtonLink>
            </div>
          </div>
          <p className="relative mt-5 text-[10.5px] text-ink-muted">
            Demo only. <Link to="/transparency" className="font-semibold text-pine-700 underline decoration-ember-300 underline-offset-2 hover:text-ember-700">Check the public ledger</Link>{" "}
            for live sample ad funding totals.
          </p>
        </div>
      </section>
    </div>
  );
}
