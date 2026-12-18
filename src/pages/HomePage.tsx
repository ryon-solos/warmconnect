import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Check,
  ClipboardList,
  Flame,
  Footprints,
  Gift,
  HandHeart,
  Layers,
  Megaphone,
  PackageCheck,
  ReceiptText,
  ShieldCheck,
  Shirt,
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

const steps = [
  {
    title: "Ask for what you actually need",
    body: "Tell us who it's for, where you are and how urgent it is. It takes a couple of minutes, and nobody else sees your details.",
  },
  {
    title: "Someone nearby picks it up",
    body: "An organizer reads it, checks what's in stock or what's been donated, and matches it with a volunteer who can get it to you.",
  },
  {
    title: "You can follow along",
    body: "Keep your request number. You'll see it move from “received” to “delivered” — no need to chase anyone by phone.",
  },
  {
    title: "It's all written down",
    body: "Money in, stuff bought, things handed over. It's on the public ledger, in plain language, so you don't have to take our word for it.",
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
      <section className="relative">
        <div className="container-page grid items-center gap-12 pb-14 pt-12 sm:pt-16 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 lg:pb-20">
          <div className="animate-fade-up">
            <p className="eyebrow">Neighbours helping neighbours</p>

            <h1 className="mt-5 text-[46px] font-semibold leading-[1.02] tracking-[-0.04em] text-ink sm:text-[60px]">
              No one should have to face winter alone.
            </h1>

            <p className="mt-6 max-w-xl text-[17px] leading-8 text-ink-600">
              WarmConnect is a simple way for people who need blankets, warm clothes or heating
              help to ask for it — and for neighbours to chip in. Everything that comes in and goes
              out is written down where everyone can check it.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <ButtonLink
                to="/request-help"
                size="lg"
                trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              >
                Get help
              </ButtonLink>
              <ButtonLink
                to="/donate"
                size="lg"
                variant="outline"
                leadingIcon={<Banknote className="h-4 w-4" aria-hidden="true" />}
              >
                Give a bit
              </ButtonLink>
              <ButtonLink
                to="/ad-support"
                size="lg"
                variant="ghost"
                leadingIcon={<Megaphone className="h-4 w-4" aria-hidden="true" />}
              >
                Support via a sponsor
              </ButtonLink>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] font-medium text-ink-600">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-pine-600" aria-hidden="true" />
                Your details stay private
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-pine-600" aria-hidden="true" />
                Every dollar on the public ledger
              </span>
              <DemoBadge label="Demo workspace" />
            </div>
          </div>

          <div className="animate-fade-up">
            <HeroIllustration />
          </div>
        </div>
      </section>

      {/* Stats band */}
      <section aria-label="Demo figures" className="border-y border-sand bg-cream/60">
        <div className="container-page py-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex max-w-[260px] flex-col gap-2">
              <DemoBadge label="Demo figures" className="w-fit" />
              <p className="text-[12px] leading-5 text-ink-muted">
                Counted up from the sample records stored in this browser. Not real donations.
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-4 lg:gap-x-14">
              {[
                { label: "Put in", value: formatCurrency(totals.contributions) },
                { label: "Active drives", value: String(totals.activeCampaigns) },
                { label: "Requests sorted", value: String(totals.requestsFulfilled) },
                { label: "Items handed out", value: totals.itemsDistributed.toLocaleString("en-US") },
              ].map((stat) => (
                <div key={stat.label}>
                  <dd className="text-[28px] font-semibold leading-none tracking-[-0.03em] text-ink">
                    {stat.value}
                  </dd>
                  <dt className="mt-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                    {stat.label}
                  </dt>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Sample sponsor */}
      <section aria-label="Sample sponsor placement" className="container-page pt-8">
        <div className="mx-auto max-w-4xl">
          <AdSlot format="banner" onInfo={() => setAdsInfoOpen(true)} />
        </div>
      </section>

      {/* How it works */}
      <section className="section-space">
        <div className="container-page grid gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:gap-16">
          <div>
            <SectionHeading
              eyebrow="How it works"
              title="Four steps. No forms in triplicate."
              description="Ask, get matched, follow it home, check the books. That's the whole thing."
            />
            <ol className="mt-9">
              {steps.map((step, i) => (
                <li key={step.title} className="flex gap-5 border-t border-sand py-6">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cream font-mono text-[12px] font-semibold text-pine-700">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="text-[17px] font-semibold leading-snug tracking-[-0.01em] text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 max-w-md text-[14px] leading-6 text-ink-600">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <aside className="h-fit lg:sticky lg:top-28">
            <div className="rounded-2xl border border-sand bg-cream/60 p-6">
              <p className="text-[16px] font-semibold tracking-[-0.01em] text-ink">
                Not sure where to start?
              </p>
              <p className="mt-2 text-[13.5px] leading-6 text-ink-600">
                If you've already made a request, your number is all you need. If you haven't,
                asking takes about two minutes and you can say no to anything that doesn't fit.
              </p>
              <div className="mt-5 grid gap-2.5">
                <ButtonLink
                  to="/track"
                  size="sm"
                  variant="primary"
                  leadingIcon={<ReceiptText className="h-4 w-4" aria-hidden="true" />}
                >
                  I have a request number
                </ButtonLink>
                <ButtonLink
                  to="/request-help"
                  size="sm"
                  variant="outline"
                  leadingIcon={<ClipboardList className="h-4 w-4" aria-hidden="true" />}
                >
                  Ask for something
                </ButtonLink>
              </div>
              <p className="mt-5 flex items-start gap-2 border-t border-sand pt-4 text-[12px] leading-5 text-ink-muted">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-600" aria-hidden="true" />
                We never share your name or number with anyone else. Full stop.
              </p>
            </div>
          </aside>
        </div>
      </section>

      {/* What people ask for */}
      <section className="border-y border-sand bg-cream/50">
        <div className="container-page section-space">
          <SectionHeading
            eyebrow="What people ask for"
            title="The basics, mostly."
            description="Pick one or a few. If it's not on this list, choose “other” and just say it plainly — that's fine too."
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
          <ul className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ASSISTANCE_CATEGORIES.map((category) => {
              const Icon = needsIcons[category.value];
              return (
                <li key={category.value}>
                  <Link
                    to={`/request-help?category=${category.value}`}
                    className="group flex h-full items-start gap-4 rounded-xl2 border border-sand bg-white p-5 transition hover:border-pine-600/30 hover:shadow-soft"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-cream text-pine-700">
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold leading-snug text-ink">
                        {category.label}
                      </span>
                      <span className="mt-1 block text-[12.5px] leading-5 text-ink-muted">
                        {category.description}
                      </span>
                    </span>
                    <ArrowRight
                      className="mt-1 h-4 w-4 shrink-0 text-ink-muted transition group-hover:translate-x-0.5 group-hover:text-pine-700"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Drives near you */}
      <section className="section-space">
        <div className="container-page">
          <SectionHeading
            eyebrow="Drives near you"
            title="Neighbours are organising these."
            description="Schools, shelters and a church hall or two, mostly. In this demo they're sample drives — the real ones will look much the same."
            action={
              <ButtonLink to="/campaigns" variant="outline" trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                See them all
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

      {/* Three ways to help */}
      <section className="pb-16">
        <div className="container-page">
          <SectionHeading
            eyebrow="Three ways to help"
            title="Give what you can spare."
            description="Money, an hour of your time, or just letting a sponsor carry the cost. Pick whichever is easiest today."
          />
          <div className="mt-9 grid items-stretch gap-5 lg:grid-cols-3">
            <Link
              to="/donate"
              className="group relative flex flex-col rounded-2xl bg-pine-700 p-6 text-white transition hover:bg-pine-600 sm:p-7"
            >
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ember-300">
                <Banknote className="h-4 w-4" aria-hidden="true" /> Money
              </p>
              <h3 className="mt-4 text-[24px] font-semibold leading-tight tracking-[-0.02em]">
                Even a tenner buys real warmth.
              </h3>
              <p className="mt-2 text-[13.5px] leading-6 text-white/65">
                Blankets, boots, heating credit. Choose a drive or the general pot, and you'll see
                exactly where it lands in the ledger. (Demo checkout — no card is charged.)
              </p>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-[13.5px] font-semibold">
                Open the donation page <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>

            <Link
              to="/volunteer"
              className="group flex flex-col rounded-2xl border border-sand bg-white p-6 transition hover:border-pine-600/30 hover:shadow-soft sm:p-7"
            >
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ember-600">
                <Users className="h-4 w-4" aria-hidden="true" /> Your time
              </p>
              <h3 className="mt-4 text-[24px] font-semibold leading-tight tracking-[-0.02em] text-ink">
                A few hours, now and then.
              </h3>
              <p className="mt-2 text-[13.5px] leading-6 text-ink-600">
                Sorting donations, driving a route, keeping a hall organised. Tell us when you're
                free and we'll only ring when there's something worth ringing about.
              </p>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-[13.5px] font-semibold text-pine-700">
                See what's involved <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>

            <Link
              to="/ad-support"
              className="group flex flex-col rounded-2xl border border-sand bg-cream/60 p-6 transition hover:border-pine-600/30 hover:bg-cream sm:p-7"
            >
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ember-600">
                  <Megaphone className="h-4 w-4" aria-hidden="true" /> A sponsor
                </p>
                <DemoBadge label="Sample ad" />
              </div>
              <h3 className="mt-4 text-[24px] font-semibold leading-tight tracking-[-0.02em] text-ink">
                Can't give? A sponsor can do it for you.
              </h3>
              <p className="mt-2 text-[13.5px] leading-6 text-ink-600">
                There are labelled sponsored spots on this site. Right now it's a sample ad for a
                made-up coffee company — click it and see how it works. No rewards, no tricks.
              </p>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-[13.5px] font-semibold text-pine-700">
                How the sponsor thing works <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* The ledger */}
      <section className="bg-pine-700 text-white">
        <div className="container-page section-space">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <div>
              <p className="eyebrow !text-ember-300">The ledger — open to anyone</p>
              <h2 className="mt-3 max-w-md text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[40px]">
                If we say it was bought, the line is in the book.
              </h2>
              <p className="mt-4 max-w-md text-[14.5px] leading-7 text-white/65">
                Money in, things bought, things handed over — tied together so you can follow a
                blanket from donation to doorstep. Demo records are labelled as demo records.
                Nothing is rounded up to look better.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink to="/transparency" size="md" className="bg-white text-pine-700 hover:bg-cream">
                  Read the ledger
                </ButtonLink>
                <ButtonLink
                  to="/transparency#verification"
                  variant="outline"
                  size="md"
                  className="border-white/30 bg-transparent text-white hover:border-white hover:bg-white/10"
                >
                  Who's in charge, anyway?
                </ButtonLink>
              </div>
              <p className="mt-6 flex items-center gap-2 text-[12.5px] text-white/50">
                <ShieldCheck className="h-4 w-4 shrink-0 text-ember-300" aria-hidden="true" />
                Demo organizer. Not verified — and we say so, right on the page it belongs on.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <p className="text-[15px] font-semibold text-white">So far, in the demo book</p>
                <DemoBadge label="Demo records" className="border-white/15 bg-white/5 text-white/60" />
              </div>
              <dl className="divide-y divide-white/10">
                {[
                  { label: "Put in", value: formatCurrency(totals.contributions), tone: "text-white" },
                  { label: "Spent (published)", value: `− ${formatCurrency(totals.expenditure)}`, tone: "text-white/70" },
                  { label: "Still in the pot", value: formatCurrency(totals.remaining), tone: "text-ember-300" },
                  { label: "Items handed out", value: totals.itemsDistributed.toLocaleString("en-US"), tone: "text-white/70" },
                ].map((row) => (
                  <div key={row.label} className="flex items-baseline justify-between gap-4 py-3.5">
                    <dt className="text-[13px] text-white/55">{row.label}</dt>
                    <dd className={`font-mono text-[16px] font-semibold ${row.tone}`}>{row.value}</dd>
                  </div>
                ))}
              </dl>
              <div className="border-t border-white/10 pt-4">
                <div className="flex items-center justify-between text-[11.5px] font-semibold">
                  <span className="text-white/60">Share of money already turned into supplies</span>
                  <span className="font-mono text-white">{allocation}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-ember-400" style={{ width: `${allocation}%` }} />
                </div>
                <p className="mt-2 text-[10.5px] leading-4 text-white/40">
                  Worked out from {db.expenditures.filter((record) => record.published).length}{" "}
                  published spending records. Sample data only.
                </p>
              </div>
              <Link
                to="/transparency"
                className="mt-4 flex items-center justify-between rounded-lg bg-white px-4 py-3 text-[13px] font-semibold text-pine-700 transition hover:bg-cream"
              >
                Open the full transparency page
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Volunteers */}
      <section className="section-space">
        <div className="container-page">
          <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
            <div>
              <p className="eyebrow">The noticeboard</p>
              <h2 className="mt-3 text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[40px]">
                It's mostly people, in the end.
              </h2>
              <p className="mt-4 max-w-lg text-[15px] leading-7 text-ink-600">
                The website is the easy bit. The bit that matters is somebody showing up with a box
                of blankets and knowing which door to knock on. Here's the sort of thing volunteers
                actually do — no experience needed, just turn up and be useful.
              </p>
              <ul className="mt-7 space-y-4">
                {[
                  { icon: PackageCheck, title: "Deliveries", body: "Take a kit to an address, knock, done. The satisfying bit." },
                  { icon: ClipboardList, title: "Running a hub", body: "Keep the lists straight and the kettle on at a collection point." },
                  { icon: HandHeart, title: "Sorting", body: "Count jumpers, pair gloves, label bags. Ordinary, oddly comforting work." },
                  { icon: Megaphone, title: "Spreading the word", body: "Put a poster up, tell the group chat, that sort of thing." },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.title} className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cream text-pine-700">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <p className="text-[14px] leading-6 text-ink-600">
                        <span className="font-semibold text-ink">{item.title}.</span> {item.body}
                      </p>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink to="/volunteer" trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                  Put your name down
                </ButtonLink>
                <ButtonLink to="/campaigns" variant="ghost">
                  or just browse the drives
                </ButtonLink>
              </div>
            </div>

            <div className="rounded-2xl border border-sand bg-cream/50 p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <p className="text-[15px] font-semibold text-ink">Latest from the board</p>
                <DemoBadge label="Demo notes" />
              </div>
              <div className="mt-4 space-y-3">
                {db.activity
                  .filter((item) => item.published)
                  .slice(0, 4)
                  .map((item) => (
                    <div key={item.id} className="rounded-xl border border-sand bg-white p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-ember-600">
                          {item.action}
                        </p>
                        <DemoBadge label="Demo" className="py-0 text-[8.5px]" />
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-5 text-ink-600">{item.detail}</p>
                    </div>
                  ))}
              </div>
              <figure className="mt-4 rounded-xl border border-sand bg-white p-4">
                <blockquote className="text-[14.5px] leading-7 text-ink">
                  “I only signed up to drive, but the ledger is what kept me coming back. You can
                  literally see the blanket you paid for arrive.”
                </blockquote>
                <figcaption className="mt-3 flex items-center gap-2 text-[11px] font-semibold text-ink-muted">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-pine-100 text-[9px] font-bold text-pine-700">
                    SV
                  </span>
                  A sample volunteer, in this demo. The real quotes will be messier.
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* Last word */}
      <section className="container-page pb-16 pt-4 sm:pb-20">
        <div className="rounded-2xl border border-sand bg-cream/60 px-6 py-12 text-center sm:px-10 sm:py-14">
          <p className="eyebrow justify-center">Cold tonight?</p>
          <h2 className="mx-auto mt-3 max-w-xl text-[32px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:text-[42px]">
            Ask now. Sort the rest tomorrow.
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-[15px] leading-7 text-ink-600">
            If you need help, ask — that's what it's for. If you can give a little, give a little.
            Either way, you'll be able to see what happened to it.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink to="/request-help" size="lg" trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
              Request assistance
            </ButtonLink>
            <ButtonLink to="/donate" variant="outline" size="lg">
              Support a drive
            </ButtonLink>
          </div>
          <p className="mt-5 text-[12px] text-ink-muted">
            Still a demo, by the way — no real help or money moves through this site yet.
          </p>
        </div>
      </section>

      <Modal
        open={adsInfoOpen}
        onClose={() => setAdsInfoOpen(false)}
        title="About that sample ad"
        description="It's a picture, basically. Here's the honest version of how it works."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setAdsInfoOpen(false)}>
              Close
            </Button>
            <ButtonLink to="/ad-support" size="sm" onClick={() => setAdsInfoOpen(false)}>
              Read more
            </ButtonLink>
          </div>
        }
      >
        <div className="space-y-3 text-[13.5px] leading-6 text-ink-600">
          <p>
            The banner is a <strong>sample ad</strong>: a simple drawing for a fictional coffee
            company, Northline. Click it and you'll land on a sample advertiser page, just to show
            the whole flow. Nothing is tracked, nothing is sold, and no money changes hands.
          </p>
          <p>
            Nobody gets paid, entered into a draw, or asked to click anything in exchange for
            support. We never guess at ad earnings, and campaign totals only ever count recorded
            contributions.
          </p>
          <p className="rounded-lg border border-sand bg-cream p-3 text-[12px] leading-5">
            Sponsored stuff always sits on its own, says “Sponsored” on the tin, and never affects
            who gets help.
          </p>
        </div>
      </Modal>
    </>
  );
}
