import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Banknote,
  CheckCircle2,
  ClipboardList,
  Flame,
  Footprints,
  Gift,
  HandHeart,
  HeartHandshake,
  Layers,
  Megaphone,
  PackageCheck,
  ReceiptText,
  ShieldCheck,
  Shirt,
  Sparkles,
  Users,
} from "lucide-react";
import type { AssistanceCategory } from "../types";
import { useStore } from "../context/StoreContext";
import { ASSISTANCE_CATEGORIES } from "../lib/constants";
import { computeTotals } from "../lib/selectors";
import { formatCurrency } from "../lib/utils";
import { Button, ButtonLink, DemoBadge, Modal, SectionHeading } from "../components/ui";
import { AdSlot } from "../components/domain/AdSlot";
import { CampaignCard } from "../components/domain/CampaignCard";
import { HeroIllustration } from "../components/illustrations/HeroIllustration";

const needsIcons: Record<AssistanceCategory, typeof Layers> = {
  blankets: Layers,
  warm_clothing: Shirt,
  winter_footwear: Footprints,
  heating: Flame,
  emergency_kits: Gift,
  other: HandHeart,
};

const needTones: Record<AssistanceCategory, string> = {
  blankets: "bg-ice-50 text-ice-600",
  warm_clothing: "bg-[#F4E9DF] text-[#8A5334]",
  winter_footwear: "bg-[#E8EFE9] text-pine-600",
  heating: "bg-ember-50 text-ember-600",
  emergency_kits: "bg-[#F0EAF5] text-[#5A4A73]",
  other: "bg-cream text-ink-600",
};

const steps = [
  {
    n: "01",
    icon: ClipboardList,
    title: "Ask for exactly what you need",
    body: "Share your situation privately. Choose the essentials you need, your urgency and how we can reach you.",
  },
  {
    n: "02",
    icon: HandHeart,
    title: "A neighbour steps in",
    body: "Organizers review the request and match it with donated funds, supplies and a nearby volunteer.",
  },
  {
    n: "03",
    icon: PackageCheck,
    title: "Track it to your door",
    body: "Follow each status change with your request ID — from review to assistance assigned and fulfilled.",
  },
  {
    n: "04",
    icon: ReceiptText,
    title: "See where every dollar goes",
    body: "Contributions, purchases and deliveries are recorded in a public, plain-language transparency ledger.",
  },
];

export function HomePage() {
  const { db } = useStore();
  const [adsInfoOpen, setAdsInfoOpen] = useState(false);
  const totals = computeTotals(db, true);
  const featured = db.campaigns
    .filter((campaign) => campaign.published && campaign.status === "active")
    .slice(0, 3);
  const allocation = totals.contributions
    ? Math.min(100, Math.round((totals.expenditure / totals.contributions) * 100))
    : 0;

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-[520px] bg-[radial-gradient(60%_60%_at_70%_20%,rgba(244,128,79,0.08),transparent_70%)]" />
        <div className="container-page relative grid items-center gap-12 pb-16 pt-12 sm:pt-16 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 lg:pb-24 lg:pt-20">
          <div className="animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-sand bg-white/80 py-1.5 pl-2 pr-3.5 shadow-soft">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ember-50 text-ember-600">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="text-[11px] font-semibold tracking-[0.04em] text-ink-600">
                Community-powered winter relief
              </span>
            </div>

            <h1 className="mt-6 text-balance font-display text-[46px] font-semibold leading-[1.02] tracking-[-0.035em] text-ink sm:text-[58px] lg:text-[68px]">
              No One Should Face <span className="text-ember-600">Winter</span> Alone.
            </h1>

            <p className="mt-6 max-w-xl text-[16px] leading-7 text-ink-600 sm:text-[17px] sm:leading-8">
              WarmConnect connects neighbours who need winter essentials with the donors, volunteers
              and organizers ready to help — with a clear, public record of every contribution.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink
                to="/request-help"
                size="lg"
                variant="accent"
                trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              >
                Get help
              </ButtonLink>
              <ButtonLink
                to="/donate"
                size="lg"
                variant="outline"
                leadingIcon={<HeartHandshake className="h-4 w-4" aria-hidden="true" />}
              >
                Make a difference
              </ButtonLink>
              <ButtonLink
                to="/ad-support"
                size="lg"
                variant="subtle"
                leadingIcon={<Megaphone className="h-4 w-4" aria-hidden="true" />}
              >
                Support via a sponsor
              </ButtonLink>
            </div>
            <p className="mt-3 max-w-md text-[11px] leading-5 text-ink-muted">
              Can't give today?{" "}
              <Link
                to="/ad-support"
                className="font-semibold text-ink underline decoration-sand underline-offset-2 transition hover:decoration-ink"
              >
                Let a labelled sponsor fund relief instead
              </Link>{" "}
              — free for you, no clicks or rewards involved.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] font-medium text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-pine-500" aria-hidden="true" />
                Private request details
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-pine-500" aria-hidden="true" />
                Published ledger
              </span>
              <span className="inline-flex items-center gap-1.5 text-ice-600">
                <span className="h-1.5 w-1.5 rounded-full bg-ice-400" aria-hidden="true" />
                Demo workspace
              </span>
            </div>
          </div>

          <div className="animate-fade-up animation-delay-100">
            <HeroIllustration />
          </div>
        </div>
      </section>

      {/* Live sample snapshot */}
      <section aria-label="Demo impact snapshot" className="border-y border-sand/80 bg-white/55">
        <div className="container-page py-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <DemoBadge label="Demo impact" />
              <p className="max-w-xs text-[11.5px] leading-5 text-ink-muted">
                Figures are generated from the sample ledger in this browser — not real donations.
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4 lg:gap-x-12">
              {[
                { label: "Contributions recorded", value: formatCurrency(totals.contributions) },
                { label: "Active campaigns", value: String(totals.activeCampaigns) },
                { label: "Requests fulfilled", value: String(totals.requestsFulfilled) },
                { label: "Essential items distributed", value: totals.itemsDistributed.toLocaleString("en-US") },
              ].map((stat) => (
                <div key={stat.label}>
                  <dd className="font-display text-[22px] font-semibold leading-none tracking-tight text-ink">
                    {stat.value}
                  </dd>
                  <dt className="mt-1 text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink-muted">
                    {stat.label}
                  </dt>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Labelled sample sponsor placement */}
      <section aria-label="Sponsored placement" className="container-page pt-6">
        <div className="mx-auto max-w-4xl">
          <AdSlot format="banner" onInfo={() => setAdsInfoOpen(true)} />
        </div>
      </section>

      {/* How it works */}
      <section className="section-space">
        <div className="container-page">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <SectionHeading
              eyebrow="How it works"
              title={
                <>
                  Practical help, without the <span className="italic">runaround.</span>
                </>
              }
              description="WarmConnect keeps the whole journey in one place: a private request, a human review, a coordinated delivery and a record anyone can check."
            />
            <div className="grid gap-3 sm:grid-cols-2">
              {steps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.n}
                    className="group relative rounded-3xl border border-sand/80 bg-white p-5 shadow-soft transition duration-300 hover:-translate-y-0.5 hover:border-sand"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cream text-ink">
                        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                      </span>
                      <span className="font-display text-[13px] font-semibold tracking-[0.14em] text-ink-muted/55">
                        {step.n}
                      </span>
                    </div>
                    <h3 className="mt-4 text-[14.5px] font-semibold leading-5 text-ink">{step.title}</h3>
                    <p className="mt-1.5 text-[12.5px] leading-[1.7] text-ink-muted">{step.body}</p>
                    {index < steps.length - 1 ? (
                      <span className="absolute -right-2 top-1/2 hidden h-px w-4 bg-sand sm:block" aria-hidden="true" />
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Essential needs */}
      <section className="border-y border-sand/80 bg-cream/55">
        <div className="container-page section-space">
          <SectionHeading
            eyebrow="Essential winter needs"
            title="The basics that change a cold week."
            description="Request one need or several. Every category is supplied through a verified review process and tracked in the ledger."
            action={
              <ButtonLink
                to="/request-help"
                variant="outline"
                trailingIcon={<ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
              >
                Start a request
              </ButtonLink>
            }
          />
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ASSISTANCE_CATEGORIES.map((category) => {
              const Icon = needsIcons[category.value];
              return (
                <Link
                  key={category.value}
                  to={`/request-help?category=${category.value}`}
                  className="group flex items-start gap-4 rounded-3xl border border-sand/80 bg-white p-5 shadow-soft transition duration-300 hover:-translate-y-0.5 hover:border-ember-200 hover:shadow-lift"
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${needTones[category.value]}`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-[14px] font-semibold text-ink">
                      {category.label}
                      <ArrowUpRight
                        className="h-3.5 w-3.5 text-ink-muted opacity-0 transition group-hover:opacity-100"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="mt-1 block text-[12.5px] leading-6 text-ink-muted">
                      {category.description}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured campaigns */}
      <section className="section-space">
        <div className="container-page">
          <SectionHeading
            eyebrow="Featured community campaigns"
            title="Warmth with a face and a place."
            description="Local drives coordinated with schools, shelters and community hubs. Each one is sample content in this demo workspace."
            action={
              <ButtonLink to="/campaigns" variant="outline" trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                Explore all campaigns
              </ButtonLink>
            }
          />
          <div className="mt-9 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {featured.map((campaign) => (
              <CampaignCard key={campaign.id} campaign={campaign} />
            ))}
          </div>
        </div>
      </section>

      {/* Ways to contribute */}
      <section className="pb-16 sm:pb-20 lg:pb-24">
        <div className="container-page">
          <SectionHeading
            eyebrow="Ways to contribute"
            title="Give what you can. There are three ways in."
            description="Money, time or attention — every route below is real, functional and contributing to the same ledger."
          />
          <div className="mt-9 grid gap-4 lg:grid-cols-3">
            <Link
              to="/donate"
              className="group relative overflow-hidden rounded-3xl bg-ink p-6 text-cream shadow-lift transition duration-300 hover:-translate-y-0.5 sm:p-7"
            >
              <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full border border-white/10" aria-hidden="true" />
              <div className="pointer-events-none absolute -bottom-16 -right-6 h-44 w-44 rounded-full bg-ember-500/10 blur-2xl" aria-hidden="true" />
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-ember-300">
                  <Banknote className="h-5 w-5" aria-hidden="true" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-white/40 transition group-hover:text-white" aria-hidden="true" />
              </div>
              <p className="mt-8 text-[11px] font-bold uppercase tracking-[0.15em] text-ember-300">
                01 · Donate
              </p>
              <h3 className="mt-2 font-display text-2xl font-semibold leading-tight">
                Fund the essentials directly.
              </h3>
              <p className="mt-2 text-[13px] leading-6 text-white/60">
                Choose a campaign or the general fund. Suggested amounts, item pledges and a clearly
                labelled demo checkout.
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-white">
                Open the donation flow <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>

            <Link
              to="/volunteer"
              className="group relative overflow-hidden rounded-3xl border border-sand/80 bg-[#F7EDE2] p-6 shadow-soft transition duration-300 hover:-translate-y-0.5 hover:shadow-lift sm:p-7"
            >
              <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-ember-200/50" aria-hidden="true" />
              <div className="relative flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-ember-600">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-ink-muted transition group-hover:text-ink" aria-hidden="true" />
              </div>
              <p className="relative mt-8 text-[11px] font-bold uppercase tracking-[0.15em] text-ember-700">
                02 · Volunteer
              </p>
              <h3 className="relative mt-2 font-display text-2xl font-semibold leading-tight text-ink">
                Lend a few hours of warmth.
              </h3>
              <p className="relative mt-2 text-[13px] leading-6 text-ink-600">
                Sort supplies, drive a route, coordinate a hub or help a campaign reach the right
                neighbours.
              </p>
              <span className="relative mt-5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
                See volunteer roles <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>

            <Link
              to="/ad-support"
              className="group relative overflow-hidden rounded-3xl border border-sand/80 bg-white p-6 shadow-soft transition duration-300 hover:-translate-y-0.5 hover:shadow-lift sm:p-7"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-ice-50 text-ice-600">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </span>
                <DemoBadge label="Demo placement" />
              </div>
              <p className="mt-8 text-[11px] font-bold uppercase tracking-[0.15em] text-ice-600">
                03 · Ad-to-support
              </p>
              <h3 className="mt-2 font-display text-2xl font-semibold leading-tight text-ink">
                Can't donate? Your attention can still help.
              </h3>
              <p className="mt-2 text-[13px] leading-6 text-ink-muted">
                Sponsored placements — when legitimately enabled — can fund relief. No rewards for
                clicks and no accidental engagement.
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
                How ad-to-support works <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Transparency preview */}
      <section className="container-page">
        <div className="relative overflow-hidden rounded-[32px] bg-ink px-6 py-10 text-cream shadow-lift sm:px-10 lg:px-12 lg:py-12">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/10" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-32 right-20 h-64 w-64 rounded-full border border-white/[0.06]" aria-hidden="true" />
          <div className="relative grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
            <div>
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-ember-300">
                <span className="h-px w-5 bg-ember-400" aria-hidden="true" />
                Transparency, first
              </p>
              <h2 className="mt-4 max-w-md text-balance font-display text-3xl font-semibold leading-[1.12] tracking-[-0.02em] sm:text-[40px]">
                Every winter dollar, out in the open.
              </h2>
              <p className="mt-4 max-w-md text-[14px] leading-7 text-white/60">
                Contributions, purchases and deliveries are tied together in a public ledger. No
                invented earnings, no hidden line items — and a clear label whenever a record is
                demonstration data.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink to="/transparency" variant="accent" size="md">
                  Explore the ledger
                </ButtonLink>
                <ButtonLink
                  to="/transparency#verification"
                  variant="outline"
                  size="md"
                  className="border-white/20 bg-transparent text-cream hover:border-white/40 hover:bg-white/5"
                >
                  Verification status
                </ButtonLink>
              </div>
              <div className="mt-8 flex items-center gap-3 border-t border-white/10 pt-5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-ice-200">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold text-white/80">Demo organizer profile</p>
                  <p className="text-[10.5px] text-white/40">
                    Not verified. Figures are sample data — see the full disclosure.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.055] p-4 sm:p-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <p className="text-[12px] font-semibold text-cream">Public ledger snapshot</p>
                <DemoBadge label="Demo records" className="border-white/15 bg-white/5 text-white/55" />
              </div>
              <dl className="divide-y divide-white/10">
                {[
                  {
                    label: "Contributions recorded",
                    value: formatCurrency(totals.contributions),
                    tone: "text-cream",
                  },
                  {
                    label: "Published expenditure",
                    value: `− ${formatCurrency(totals.expenditure)}`,
                    tone: "text-white/70",
                  },
                  {
                    label: "Remaining funds",
                    value: formatCurrency(totals.remaining),
                    tone: "text-ember-300",
                  },
                  {
                    label: "Items distributed",
                    value: totals.itemsDistributed.toLocaleString("en-US"),
                    tone: "text-white/70",
                  },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-[11.5px] text-white/50">{row.label}</dt>
                    <dd className={`font-display text-[17px] font-semibold ${row.tone}`}>{row.value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-2 rounded-2xl bg-white/[0.06] p-3.5">
                <div className="flex items-center justify-between text-[10.5px] font-semibold">
                  <span className="text-white/60">Contributions allocated to supplies</span>
                  <span className="text-cream">{allocation}%</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-ember-400" style={{ width: `${allocation}%` }} />
                </div>
                <p className="mt-2 text-[9.5px] leading-4 text-white/35">
                  Calculated from {db.expenditures.filter((record) => record.published).length} published
                  expenditure records. Demonstration data only.
                </p>
              </div>
              <Link
                to="/transparency"
                className="mt-4 flex items-center justify-between rounded-2xl bg-cream px-4 py-3 text-[12px] font-semibold text-ink transition hover:bg-white"
              >
                Open the full transparency dashboard
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Volunteer invitation */}
      <section className="section-space">
        <div className="container-page">
          <div className="grid items-center gap-10 overflow-hidden rounded-[32px] border border-sand/80 bg-white shadow-soft lg:grid-cols-[1.05fr_0.95fr]">
            <div className="p-7 sm:p-10 lg:p-12">
              <p className="eyebrow">The warmest thing you can give is time</p>
              <h2 className="mt-3 font-display text-3xl font-semibold leading-[1.12] tracking-[-0.02em] text-ink sm:text-[38px]">
                A few hours from you can mean a warmer week for someone else.
              </h2>
              <p className="mt-4 max-w-lg text-[14px] leading-7 text-ink-muted">
                Volunteers are the hands behind every delivery. Choose how you can help, tell us when
                you're free, and an organizer will match you with a local need.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {[
                  { icon: PackageCheck, title: "Distribution", body: "Deliver and hand over essential kits." },
                  { icon: ClipboardList, title: "Coordination", body: "Keep local hubs and partners in sync." },
                  { icon: HandHeart, title: "Supply sorting", body: "Prepare, count and label donations." },
                  { icon: Sparkles, title: "Campaign support", body: "Share accurate campaigns with care." },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-cream text-ink">
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-[12.5px] font-semibold text-ink">{item.title}</p>
                        <p className="text-[11px] leading-5 text-ink-muted">{item.body}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink to="/volunteer" trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                  Become a volunteer
                </ButtonLink>
                <ButtonLink to="/campaigns" variant="ghost">
                  See active campaigns
                </ButtonLink>
              </div>
            </div>

            <div className="relative h-full min-h-[300px] overflow-hidden bg-ice-50 p-7 sm:p-10">
              <div className="absolute inset-0 bg-dots-soft opacity-60" aria-hidden="true" />
              <div className="relative">
                <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-ice-600">
                  Community pulse · sample
                </p>
                <div className="mt-4 space-y-2.5">
                  {db.activity
                    .filter((item) => item.published)
                    .slice(0, 4)
                    .map((item) => (
                      <div key={item.id} className="rounded-2xl border border-white/80 bg-white/85 p-3.5 shadow-sm backdrop-blur-[1px]">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ice-600">
                            {item.action}
                          </p>
                          <DemoBadge label="Demo" className="border-ice-200/70 py-0.5 text-[8.5px]" />
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11.5px] leading-5 text-ink-600">{item.detail}</p>
                      </div>
                    ))}
                </div>
                <div className="mt-4 rounded-2xl bg-ink p-4 text-cream">
                  <p className="text-[11px] leading-5 text-white/60">
                    “The ledger is what convinced me to get involved. I could see the blanket I funded
                    reach a shelter.”
                  </p>
                  <p className="mt-2 text-[10px] font-semibold text-ember-300">
                    Sample volunteer quote · demonstration content
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Closing call to action */}
      <section className="container-page pb-20">
        <div className="relative overflow-hidden rounded-[32px] border border-ember-100 bg-ember-50 px-6 py-10 text-center sm:px-10 sm:py-12">
          <div className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full border border-ember-200/70" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-16 -right-8 h-52 w-52 rounded-full border border-ember-200/60" aria-hidden="true" />
          <div className="relative mx-auto max-w-2xl">
            <p className="eyebrow">Together, we make winters warmer</p>
            <h2 className="mt-3 font-display text-3xl font-semibold leading-[1.12] tracking-[-0.02em] text-ink sm:text-[40px]">
              Warmth is something we build together.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-[14px] leading-7 text-ink-600">
              Ask for help without shame. Give what you can without guesswork. Follow every step
              without asking for permission.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <ButtonLink to="/request-help" variant="primary" size="lg">
                Request assistance
              </ButtonLink>
              <ButtonLink to="/donate" variant="accent" size="lg">
                Support a campaign
              </ButtonLink>
            </div>
            <p className="mt-5 text-[10.5px] text-ink-muted">
              WarmConnect is a demonstration product. No real assistance or payments are processed.
            </p>
          </div>
        </div>
      </section>

      <Modal
        open={adsInfoOpen}
        onClose={() => setAdsInfoOpen(false)}
        title="About the sample ad"
        description="A working demo of how a sponsored placement looks and behaves."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setAdsInfoOpen(false)}>
              Close
            </Button>
            <ButtonLink to="/ad-support" size="sm" onClick={() => setAdsInfoOpen(false)}>
              Learn more
            </ButtonLink>
          </div>
        }
      >
        <div className="space-y-3 text-[12.5px] leading-6 text-ink-600">
          <p>
            The banner above is a <strong>sample ad</strong>: a simple illustrated image for a
            fictional partner. Clicking it opens a sample advertiser page so you can see the whole
            flow. No ad network is connected, nothing is tracked and no money changes hands.
          </p>
          <p>
            You are never paid, entered into a draw or asked to click in exchange for support. Ad
            revenue is never estimated here; campaign totals include only recorded contributions.
          </p>
          <p className="rounded-xl bg-cream/70 p-3 text-[11px] leading-5">
            Sponsored content always sits outside campaign content, carries a Sponsored label and
            cannot affect who receives assistance.
          </p>
        </div>
      </Modal>
    </>
  );
}
