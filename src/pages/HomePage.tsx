import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  ClipboardCheck,
  Eye,
  HandHeart,
  HeartHandshake,
  Layers,
  Megaphone,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { useStore } from "../context/StoreContext";
import { findServeableAd } from "../lib/economics";
import {
  computeTotals,
  latestActivity,
  platformRevenue,
  publicLedger,
} from "../lib/selectors";
import { formatCurrency } from "../lib/utils";
import {
  Badge,
  ButtonLink,
  Card,
  DemoBadge,
  SectionHeading,
} from "../components/ui";
import { CampaignCard } from "../components/domain/CampaignCard";
import { WatchAdButton } from "../components/domain/WatchAdModal";
import { HeroIllustration } from "../components/illustrations/HeroIllustration";
import { DemoAdArt } from "../components/illustrations/DemoAdArt";

const flowSteps = [
  {
    title: "Donors back one specific campaign",
    body: "Choose a campaign and see its goal, story and spending. 95% of every contribution goes into that campaign's private pool; 5% supports the platform.",
  },
  {
    title: "Organizers run the response locally",
    body: "Each campaign has a head organizer who spends its private pool, posts updates and reviews volunteer applications for that campaign only.",
  },
  {
    title: "Advertisers pre-fund sponsor pools",
    body: "Advertisers top up a prepaid wallet, fund a pool against a campaign or the Direct Fund, and set a cost per qualified view.",
  },
  {
    title: "Watch an ad — see exactly where it went",
    body: "Every qualified view shows its cost and split on screen: 97% to the campaign or Direct Fund, 3% to WarmConnect. Pools can never be overspent.",
  },
];

export function HomePage() {
  const { db } = useStore();
  const totals = useMemo(() => computeTotals(db), [db]);
  const platform = useMemo(() => platformRevenue(db), [db]);
  const ledger = useMemo(() => publicLedger(db), [db]);
  const activity = useMemo(() => latestActivity(db, 5, true), [db]);
  const featured = db.campaigns
    .filter((campaign) => campaign.published && campaign.status === "active")
    .slice(0, 3);
  const homepageOffer = useMemo(() => findServeableAd(db, "direct"), [db]);
  const directSummary = totals.directFund;
  const fundedShare =
    totals.totalContributions > 0
      ? Math.min(100, Math.round((totals.recipientAdFunding / totals.totalContributions) * 100))
      : 0;

  return (
    <>
      {/* Hero */}
      <section className="bg-hero-mesh relative overflow-hidden">
        <div
          className="scroll-drift pointer-events-none absolute -right-24 top-10 h-64 w-64 animate-float rounded-full bg-ember-200/30 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="scroll-drift pointer-events-none absolute -left-24 bottom-0 h-64 w-64 rounded-full bg-pine-200/30 blur-3xl"
          aria-hidden="true"
        />
        <div className="container-page relative grid items-center gap-12 pb-14 pt-12 sm:pt-16 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 lg:pb-20">
          <div className="animate-fade-up">
            <div className="flex flex-wrap items-center gap-2">
              <p className="eyebrow">Organizer-led winter relief</p>
              <DemoBadge label="Demo workspace" />
            </div>
            <h1 className="mt-5 text-[46px] font-semibold leading-[1.02] tracking-[-0.04em] text-ink sm:text-[60px]">
              Fund a campaign.{" "}
              <span className="text-gradient-warm">Watch every dollar land.</span>
            </h1>
            <p className="mt-6 max-w-xl text-[17px] leading-8 text-ink-600">
              Local organizers run campaigns for their own neighbours. Donors back a specific
              campaign or the WarmConnect Direct Fund. Advertisers pre-fund sponsor pools, and each
              watched ad adds real money to the recipient — written down in the open ledger.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <ButtonLink
                to="/campaigns"
                size="lg"
                trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              >
                Explore campaigns
              </ButtonLink>
              <ButtonLink
                to="/donate"
                size="lg"
                variant="outline"
                leadingIcon={<HandHeart className="h-4 w-4" aria-hidden="true" />}
              >
                Donate to a campaign
              </ButtonLink>
              <WatchAdButton
                target="direct"
                size="lg"
                variant="subtle"
                label="Watch ad · fund the Direct Fund"
              />
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2 text-[12.5px] font-semibold text-ink-700">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-pine-200/80 bg-pine-50/80 px-3 py-1.5 shadow-paper">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-pine-600 text-white">
                  <Check className="h-2.5 w-2.5" aria-hidden="true" />
                </span>
                95% of campaign gifts reach its private pool
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-ember-200/80 bg-ember-50/80 px-3 py-1.5 shadow-paper">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-ember-600 text-white">
                  <Check className="h-2.5 w-2.5" aria-hidden="true" />
                </span>
                97% of every ad view goes to the recipient
              </span>
            </div>
          </div>

          <div className="animate-fade-up [animation-delay:140ms]">
            <HeroIllustration />
          </div>
        </div>
      </section>

      {/* Stats band */}
      <section
        aria-label="Demo figures"
        className="relative overflow-hidden border-y border-sand bg-gradient-to-r from-cream via-ember-50/60 to-pine-50/70"
      >
        <div className="container-page py-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex max-w-[250px] flex-col gap-2" data-reveal="left">
              <DemoBadge label="Demo figures" className="w-fit" />
              <p className="text-[12px] leading-5 text-ink-muted">
                Counted up from the sample records stored in this browser. Not real donations.
              </p>
            </div>
            <dl className="stagger-in grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              {[
                { label: "Given by donors", value: formatCurrency(totals.totalContributions), accent: "from-ember-400 to-ember-600" },
                { label: "Active campaigns", value: String(totals.campaignsActive), accent: "from-pine-400 to-pine-600" },
                { label: "Qualified ad views", value: totals.adViews.toLocaleString("en-US"), accent: "from-sky-400 to-sky-600" },
                { label: "Ad money to recipients", value: formatCurrency(totals.recipientAdFunding), accent: "from-gold-400 to-ember-500" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="interactive-tile relative overflow-hidden rounded-xl border border-white/80 bg-white/75 px-4 py-3.5 shadow-paper backdrop-blur"
                >
                  <span
                    className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${stat.accent}`}
                    aria-hidden="true"
                  />
                  <dd className="text-[26px] font-semibold leading-none tracking-[-0.03em] text-ink tabular-nums">
                    {stat.value}
                  </dd>
                  <dt className="mt-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                    {stat.label}
                  </dt>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Homepage sponsor placement */}
      <section aria-label="Homepage sponsor placement" className="container-page pt-10">
        <div className="mx-auto max-w-4xl">
          <div className="surface-color group overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-soft transition-shadow duration-300 hover:shadow-lift" data-reveal="scale">
            <div className="h-1 bg-gradient-to-r from-pine-600 via-ember-400 to-sky-400" aria-hidden="true" />
            <div className="grid gap-0 sm:grid-cols-[240px_1fr]">
              <div className="h-40 overflow-hidden sm:h-full">
                <DemoAdArt className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
              </div>
              <div className="flex flex-col gap-3 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                    <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                    Sponsored · homepage placement
                  </span>
                  <DemoBadge label="Prepaid ad pool" />
                </div>
                <div>
                  <h2 className="text-[22px] font-semibold leading-snug tracking-[-0.02em] text-ink">
                    Watch a 15-second sponsor message. 97% of the view goes to the Direct Fund.
                  </h2>
                  <p className="mt-1.5 text-[13px] leading-6 text-ink-600">
                    Sponsor pools are prepaid by advertisers and hard-capped. Each qualified view
                    shows the exact amount billed, the 97% sent to vetted organizations and the 3%
                    platform share. You are never charged.
                  </p>
                </div>
                <div className="mt-auto flex flex-wrap items-center gap-2.5">
                  <WatchAdButton
                    target="direct"
                    size="md"
                    variant="primary"
                    label="Watch ad · 97% to Direct Fund"
                  />
                  <ButtonLink to="/direct-fund" variant="subtle" size="sm" trailingIcon={<ArrowUpRight className="h-3.5 w-3.5" />}>
                    How the Direct Fund works
                  </ButtonLink>
                </div>
                <p className="text-[10.5px] leading-4 text-ink-muted">
                  {homepageOffer
                    ? "A Direct Fund pool is active right now. Every qualified view is billed once and recorded in the advertiser's statement."
                    : "No Direct Fund pool is serving this placement right now. You can still donate directly to the fund."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured campaigns */}
      <section className="section-space">
        <div className="container-page">
          <SectionHeading
            reveal
            eyebrow="Campaigns open now"
            title="Neighbours are organizing these drives."
            description="Every campaign is run by a head organizer, has its own private pool and shows its published spending. Pick the one you want to back."
            action={
              <ButtonLink to="/campaigns" variant="outline" trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                See all campaigns
              </ButtonLink>
            }
          />
          <div className="stagger-in mt-9 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {featured.map((campaign) => (
              <CampaignCard key={campaign.id} campaign={campaign} />
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-sand bg-gradient-to-b from-cream/70 via-cream/45 to-cream/70">
        <div className="container-page section-space">
          <SectionHeading
            reveal
            eyebrow="How v3 works"
            title="Organizers lead. Donors choose. Sponsors fund. Everyone can check."
            description="No public help intake and no standalone volunteer programme — campaigns are led by organizers who know their own area, and every campaign has its own scoped volunteer applications and private money pool."
          />
          <ol className="stagger-in mt-9 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {flowSteps.map((step, index) => (
              <li key={step.title} className="card-interactive group relative overflow-hidden rounded-xl2 border border-sand bg-white p-5 shadow-paper">
                <span className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-ember-400/70 via-ember-300/40 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" aria-hidden="true" />
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-pine-800/40 bg-gradient-to-br from-pine-600 to-pine-800 font-mono text-[11px] font-semibold text-white shadow-button transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 text-[16px] font-semibold leading-snug tracking-[-0.01em] text-ink">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-[12.5px] leading-6 text-ink-muted">{step.body}</p>
              </li>
            ))}
          </ol>

          <div className="stagger-in mt-8 grid gap-3 sm:grid-cols-3">
            {[
              { label: "Campaign donation fee", value: "5%", detail: "95% to that campaign's private pool", tone: "from-pine-50/80" },
              { label: "Direct Fund donation fee", value: "15%", detail: "85% to vetted organizations", tone: "from-ember-50/80" },
              { label: "Ad view split", value: "97 / 3", detail: "97% recipient · 3% platform", tone: "from-sky-50/80" },
            ].map((item) => (
              <div key={item.label} className={`interactive-tile flex items-center justify-between gap-3 rounded-xl border border-sand bg-gradient-to-br ${item.tone} to-white px-4 py-3.5 shadow-paper`}>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">{item.label}</p>
                  <p className="mt-0.5 text-[11.5px] text-ink-600">{item.detail}</p>
                </div>
                <p className="font-mono text-[20px] font-semibold text-pine-700">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Three ways to take part */}
      <section className="section-space">
        <div className="container-page">
          <SectionHeading
            reveal
            eyebrow="Three ways to take part"
            title="Give, organize, or sponsor a view."
            description="Whichever fits today, the money is tracked from the moment it enters to the moment a campaign publishes what it paid for."
          />
          <div className="stagger-in mt-9 grid items-stretch gap-5 lg:grid-cols-3">
            <Link
              to="/donate"
              className="card-interactive group relative flex flex-col overflow-hidden rounded-2xl border border-pine-800/50 bg-pine-glow p-6 text-white shadow-soft sm:p-7"
            >
              <span
                className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-ember-400/20 blur-2xl transition-transform duration-500 group-hover:scale-125"
                aria-hidden="true"
              />
              <p className="relative flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ember-200">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                  <HandHeart className="h-4 w-4" aria-hidden="true" />
                </span>
                Donors
              </p>
              <h3 className="relative mt-4 text-[24px] font-semibold leading-tight tracking-[-0.02em]">
                Pick a campaign, or the Direct Fund.
              </h3>
              <p className="relative mt-2 text-[13.5px] leading-6 text-white/75">
                Campaign gifts send 95% straight into that campaign's private pool. Direct Fund
                gifts send 85% to vetted organizations and are allocated by the WarmConnect team.
              </p>
              <span className="relative mt-auto inline-flex items-center gap-1.5 pt-6 text-[13.5px] font-semibold text-ember-100">
                Open the donation page <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </Link>

            <Link
              to="/organizers/apply"
              className="card-interactive group flex flex-col rounded-2xl border border-sand bg-gradient-to-br from-white via-white to-ember-50/70 p-6 shadow-paper sm:p-7"
            >
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ember-700">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-ember-100 to-ember-200/80 text-ember-700 ring-1 ring-ember-200 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                  <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                Organizers
              </p>
              <h3 className="mt-4 text-[24px] font-semibold leading-tight tracking-[-0.02em] text-ink">
                Run a campaign in your own community.
              </h3>
              <p className="mt-2 text-[13.5px] leading-6 text-ink-600">
                Apply through the organizer portal. The WarmConnect team reviews every application,
                schedules a video call or sends an email, and activates your organizer account on
                approval.
              </p>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-[13.5px] font-semibold text-pine-700">
                Apply as an organizer <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </Link>

            <Link
              to="/advertise"
              className="card-interactive group flex flex-col rounded-2xl border border-sand bg-gradient-to-br from-cream via-cream/70 to-pine-50/80 p-6 shadow-paper sm:p-7"
            >
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-700">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-100 to-sky-200/80 text-sky-700 ring-1 ring-sky-200 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                    <Megaphone className="h-4 w-4" aria-hidden="true" />
                  </span>
                  Advertisers
                </p>
                <DemoBadge label="Prepaid CPV" />
              </div>
              <h3 className="mt-4 text-[24px] font-semibold leading-tight tracking-[-0.02em] text-ink">
                Sponsor views with a hard-capped pool.
              </h3>
              <p className="mt-2 text-[13.5px] leading-6 text-ink-600">
                Fund a prepaid wallet, create pools against campaigns or the Direct Fund, and set a
                cost per qualified view. Larger daily budgets reach more viewers and unlock longer
                creative runtimes.
              </p>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-[13.5px] font-semibold text-sky-700">
                Advertiser portal & pacing <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Ledger preview */}
      <section className="bg-pine-glow relative overflow-hidden text-white">
        <div
          className="scroll-drift pointer-events-none absolute -right-24 top-10 h-72 w-72 animate-float rounded-full bg-ember-400/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="scroll-drift pointer-events-none absolute -left-20 bottom-0 h-64 w-64 rounded-full bg-sky-400/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="container-page section-space relative">
          <div className="grid gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16">
            <div data-reveal="left">
              <p className="eyebrow !text-ember-300">The ledger — open to anyone</p>
              <h2 className="mt-3 max-w-md text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[40px]">
                Money in, money out, and the split in between.
              </h2>
              <p className="mt-4 max-w-md text-[14.5px] leading-7 text-white/65">
                Contributions show their platform fee and net amount. Ad funding is grouped by pool
                and day. Published campaign expenses and Direct Fund grants name the organizer or
                organization they went to.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink to="/transparency" size="md" variant="inverse">
                  Read the public ledger
                </ButtonLink>
                <ButtonLink
                  to="/direct-fund"
                  variant="outline"
                  size="md"
                  className="border-white/35 bg-none bg-transparent text-white shadow-none hover:border-white hover:bg-white/10 hover:text-white hover:shadow-none"
                >
                  Explore the Direct Fund
                </ButtonLink>
              </div>
              <div className="mt-7 flex items-start gap-2.5 border-t border-white/10 pt-5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ember-300" aria-hidden="true" />
                <p className="max-w-md text-[11px] leading-5 text-white/60">
                  Demo records only. Every entry is stored in this browser and clearly labelled as
                  sample data — no real payments, ads or grants occur here.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/[0.07] p-5 shadow-[0_28px_60px_-30px_rgba(0,0,0,0.65)] backdrop-blur-sm sm:p-6" data-reveal="right">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <p className="text-[15px] font-semibold text-white">So far in the demo book</p>
                <DemoBadge label="Demo records" className="border-white/15 bg-white/5 text-white/65" />
              </div>
              <dl className="grid grid-cols-2 gap-4 border-b border-white/10 py-4 sm:grid-cols-4">
                <div>
                  <dt className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-white/55">Campaign gifts</dt>
                  <dd className="mt-1 font-mono text-[17px] font-semibold text-white">{formatCurrency(totals.campaignGross)}</dd>
                </div>
                <div>
                  <dt className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-white/55">Direct Fund gifts</dt>
                  <dd className="mt-1 font-mono text-[17px] font-semibold text-white">{formatCurrency(totals.directGross)}</dd>
                </div>
                <div>
                  <dt className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-white/55">Ad funding sent</dt>
                  <dd className="mt-1 font-mono text-[17px] font-semibold text-ember-300">{formatCurrency(totals.recipientAdFunding)}</dd>
                </div>
                <div>
                  <dt className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-white/55">Platform fees</dt>
                  <dd className="mt-1 font-mono text-[17px] font-semibold text-white">{formatCurrency(platform.total)}</dd>
                </div>
              </dl>
              <div className="mt-4">
                <div className="flex items-center justify-between text-[11px] font-semibold text-white/75">
                  <span>Ad funding as a share of total incoming money</span>
                  <span className="font-mono text-white">{fundedShare}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10 shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)]">
                  <div
                    className="progress-shimmer relative h-full rounded-full bg-gradient-to-r from-ember-300 via-ember-400 to-gold-300 transition-[width] duration-700 ease-out"
                    style={{ width: `${fundedShare}%` }}
                  />
                </div>
              </div>
              <div className="mt-5 space-y-2">
                {ledger.slice(0, 4).map((row) => (
                  <div key={`${row.type}-${row.reference}-${row.date}`} className="flex items-start justify-between gap-3 rounded-xl border border-transparent bg-white/[0.06] px-3.5 py-3 transition duration-200 hover:border-white/15 hover:bg-white/[0.1]">
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-semibold text-white">
                        {row.recipient}
                      </p>
                      <p className="mt-0.5 truncate text-[10px] text-white/55">
                        {row.type} · {row.reference}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[12px] font-semibold text-white/90">
                      {row.amount >= 0 ? "+" : "−"}{formatCurrency(Math.abs(row.amount))}
                    </span>
                  </div>
                ))}
              </div>
              <Link
                to="/transparency"
                className="group mt-4 flex items-center justify-between rounded-xl border border-white/70 bg-gradient-to-b from-white to-cream px-4 py-3 text-[13px] font-semibold text-pine-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_0_rgba(8,31,23,0.45),0_10px_22px_-10px_rgba(0,0,0,0.45)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_3px_0_rgba(8,31,23,0.4),0_16px_28px_-12px_rgba(0,0,0,0.45)] active:translate-y-px"
              >
                Open the full transparency page
                <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Organizer application + Direct Fund snapshot */}
      <section className="section-space">
        <div className="container-page grid gap-6 lg:grid-cols-2">
          <Card className="surface-color p-6 shadow-soft hover:shadow-lift sm:p-8" data-reveal="left">
            <div className="flex items-center justify-between gap-3">
              <p className="eyebrow">WarmConnect Direct Fund</p>
              <Badge tone="success" dot>Vetted organizations</Badge>
            </div>
            <h2 className="mt-3 text-[26px] font-semibold leading-tight tracking-[-0.03em] text-ink">
              Give where local vetted groups know the need best.
            </h2>
            <p className="mt-2 text-[13.5px] leading-6 text-ink-600">
              Direct Fund donations carry a 15% platform fee (85% to the fund). Advertiser views on
              homepage placements add 97% of the view cost to the same fund. The WarmConnect team
              allocates grants to vetted organizations and publishes every grant.
            </p>
            <div className="stagger-in mt-5 grid gap-3 sm:grid-cols-3">
              <div className="interactive-tile rounded-xl border border-pine-200/70 bg-gradient-to-br from-pine-50/90 to-white p-4 shadow-paper">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-pine-700">Available now</p>
                <p className="mt-1 text-[20px] font-semibold tracking-tight text-ink">{formatCurrency(directSummary.available)}</p>
              </div>
              <div className="interactive-tile rounded-xl border border-ember-200/70 bg-gradient-to-br from-ember-50/90 to-white p-4 shadow-paper">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ember-700">Ad revenue (97%)</p>
                <p className="mt-1 text-[20px] font-semibold tracking-tight text-ink">{formatCurrency(directSummary.adRevenue)}</p>
              </div>
              <div className="interactive-tile rounded-xl border border-sky-200/70 bg-gradient-to-br from-sky-50/90 to-white p-4 shadow-paper">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-sky-700">Grants made</p>
                <p className="mt-1 text-[20px] font-semibold tracking-tight text-ink">{formatCurrency(directSummary.grantsTotal)}</p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <ButtonLink to="/donate?destination=direct" variant="accent" leadingIcon={<HeartHandshake className="h-4 w-4" />}>
                Donate to the Direct Fund
              </ButtonLink>
              <ButtonLink to="/direct-fund" variant="outline">
                See vetted organizations
              </ButtonLink>
              <WatchAdButton target="direct" size="md" variant="subtle" label="Watch ad · fund the Direct Fund" />
            </div>
          </Card>

          <Card className="surface-color flex flex-col p-6 shadow-soft hover:shadow-lift sm:p-8" data-reveal="right">
            <div className="flex items-center justify-between gap-3">
              <p className="eyebrow">Latest activity</p>
              <DemoBadge label="Sample events" />
            </div>
            <h2 className="mt-3 text-[26px] font-semibold leading-tight tracking-[-0.03em] text-ink">
              A quiet record of what moved.
            </h2>
            <div className="stagger-in mt-5 flex-1 space-y-2.5">
              {activity.map((item) => (
                <div key={item.id} className="interactive-tile rounded-xl border border-sand bg-gradient-to-r from-cream/50 to-white px-4 py-3 shadow-paper hover:border-ember-200">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ember-700">{item.action}</p>
                    <span className="text-[10px] text-ink-muted">{item.actor}</span>
                  </div>
                  <p className="mt-1 text-[12px] leading-5 text-ink-600">{item.detail}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <ButtonLink to="/organizers/apply" leadingIcon={<Layers className="h-4 w-4" />}>
                Apply as an organizer
              </ButtonLink>
              <ButtonLink to="/advertise" variant="outline" leadingIcon={<BarChart3 className="h-4 w-4" />}>
                Advertise with purpose
              </ButtonLink>
              <ButtonLink to="/companion" variant="subtle" leadingIcon={<Sparkles className="h-4 w-4" />}>
                Field companion
              </ButtonLink>
            </div>
          </Card>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="container-page pb-16 pt-2 sm:pb-20">
        <div className="relative overflow-hidden rounded-2xl border border-sand bg-gradient-to-br from-cream via-ember-50/70 to-pine-50/80 px-6 py-12 text-center shadow-soft sm:px-10 sm:py-14" data-reveal="scale">
          <div
            className="scroll-drift pointer-events-none absolute -right-16 -top-16 h-48 w-48 animate-float rounded-full bg-ember-200/40 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="scroll-drift pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-pine-200/40 blur-3xl"
            aria-hidden="true"
          />
          <p className="eyebrow relative justify-center">Pick a campaign</p>
          <h2 className="relative mx-auto mt-3 max-w-2xl text-[32px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:text-[42px]">
            A blanket, a coat, a warm room — one drive at a time.
          </h2>
          <p className="relative mx-auto mt-3 max-w-lg text-[15px] leading-7 text-ink-600">
            Back the campaign that means something to you, or watch a sponsor message to add 97% of
            its cost to a campaign pool or the Direct Fund.
          </p>
          <div className="relative mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink to="/campaigns" size="lg" trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
              Find a campaign
            </ButtonLink>
            <ButtonLink to="/donate" variant="outline" size="lg" leadingIcon={<Wallet className="h-4 w-4" aria-hidden="true" />}>
              Make a contribution
            </ButtonLink>
            <ButtonLink to="/advertise" variant="subtle" size="lg" leadingIcon={<Eye className="h-4 w-4" aria-hidden="true" />}>
              Sponsor a pool
            </ButtonLink>
          </div>
          <p className="relative mt-5 text-[12px] text-ink-muted">
            Demo workspace only — no real money, ads or assistance move through this site.
          </p>
        </div>
      </section>
    </>
  );
}
