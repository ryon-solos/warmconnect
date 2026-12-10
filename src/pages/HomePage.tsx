import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Banknote,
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

const noteTilt = ["-rotate-1", "rotate-[0.7deg]", "-rotate-[0.6deg]", "rotate-1"];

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
      {/* Hero — a notice pinned up, not a billboard */}
      <section className="relative">
        <div className="container-page grid items-center gap-10 pb-10 pt-10 sm:pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:pb-14">
          <div className="animate-fade-up">
            <p className="-rotate-2 font-hand text-[25px] font-semibold leading-none text-ember-600">
              cold outside? start here —
            </p>

            <h1 className="mt-4 font-display text-[44px] font-semibold leading-[1.04] tracking-[-0.015em] text-ink sm:text-[58px]">
              No one should have to face winter{" "}
              <span className="relative inline-block whitespace-nowrap">
                alone.
                <svg
                  className="absolute -bottom-2 left-0 w-full text-ember-500"
                  viewBox="0 0 120 12"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M2 8C22 3 42 10 62 6c18-3 38 2 56-2"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-[16.5px] leading-8 text-ink-600">
              WarmConnect is a simple way for people who need blankets, warm clothes or heating
              help to ask for it — and for neighbours to chip in. Everything that comes in and goes
              out is written down where everyone can check it.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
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
                variant="primary"
                leadingIcon={<Banknote className="h-4 w-4" aria-hidden="true" />}
              >
                Give a bit
              </ButtonLink>
              <ButtonLink
                to="/ad-support"
                size="lg"
                variant="outline"
                leadingIcon={<Megaphone className="h-4 w-4" aria-hidden="true" />}
              >
                Support via a sponsor
              </ButtonLink>
            </div>
            <p className="mt-3 max-w-md font-hand text-[19px] leading-tight text-ink-muted">
              Can't give money today?{" "}
              <Link
                to="/ad-support"
                className="font-semibold text-ink underline decoration-ember-400 decoration-2 underline-offset-4 transition hover:text-ember-700"
              >
                a labelled sponsor can help instead
              </Link>{" "}
              — costs you nothing, and there's no reward for clicking anything.
            </p>

            <p className="mt-7 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] font-medium text-ink-600">
              <span>Your details stay private</span>
              <span className="text-ember-500" aria-hidden="true">•</span>
              <span>Every dollar is on the public ledger</span>
              <span className="text-ember-500" aria-hidden="true">•</span>
              <span className="-rotate-1 font-hand text-[18px] leading-none text-ink-muted">
                (and yes, this is a demo — nothing here is real yet)
              </span>
            </p>
          </div>

          <div className="animate-fade-up">
            <HeroIllustration />
          </div>
        </div>
      </section>

      {/* The numbers so far — written like a ledger, because that's what they are */}
      <section aria-label="Demo figures" className="border-y-2 border-ink bg-paper">
        <div className="container-page py-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <DemoBadge label="Demo figures" />
              <p className="max-w-[240px] text-[12px] leading-5 text-ink-muted">
                Counted up from the sample records stored in this browser. Not real donations.
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4 lg:gap-x-0">
              {[
                { label: "put in", value: formatCurrency(totals.contributions) },
                { label: "active drives", value: String(totals.activeCampaigns) },
                { label: "requests sorted", value: String(totals.requestsFulfilled) },
                { label: "items handed out", value: totals.itemsDistributed.toLocaleString("en-US") },
              ].map((stat, i) => (
                <div
                  key={stat.label}
                  className={
                    "lg:px-7 " +
                    (i > 0 ? "lg:border-l lg:border-dashed lg:border-ink/25" : "lg:pl-0")
                  }
                >
                  <dd className="font-mono text-[21px] font-semibold leading-none tracking-tight text-ink">
                    {stat.value}
                  </dd>
                  <dt className="mt-1.5 font-hand text-[17px] leading-none text-ink-muted">
                    {stat.label}
                  </dt>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Sample sponsor — clearly marked, sitting outside the campaign stuff */}
      <section aria-label="Sample sponsor placement" className="container-page pt-7">
        <p className="mb-2 -rotate-1 font-hand text-[19px] leading-none text-ink-muted">
          ↓ a sample sponsor. click it if you like — nothing is being sold.
        </p>
        <div className="mx-auto max-w-4xl">
          <AdSlot format="banner" onInfo={() => setAdsInfoOpen(true)} />
        </div>
      </section>

      {/* How it works — a numbered list, the way you'd explain it at the door */}
      <section className="section-space">
        <div className="container-page grid gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:gap-14">
          <div>
            <SectionHeading
              eyebrow="how it actually works"
              title="Four steps. No forms in triplicate."
              description="Ask, get matched, follow it home, check the books. That's the whole thing."
            />
            <ol className="mt-8">
              {steps.map((step, i) => (
                <li
                  key={step.title}
                  className={
                    "flex gap-4 border-t border-dashed border-ink/25 py-5 sm:gap-6 " +
                    (i === steps.length - 1 ? "border-b" : "") +
                    (i % 2 === 1 ? " sm:ml-8" : " sm:mr-8")
                  }
                >
                  <span
                    className={
                      "shrink-0 font-hand text-[34px] font-bold leading-none text-ember-600 " +
                      (i % 2 === 0 ? "-rotate-3" : "rotate-2 pt-1")
                    }
                    aria-hidden="true"
                  >
                    {i + 1}.
                  </span>
                  <div>
                    <h3 className="font-display text-[19px] font-semibold leading-snug text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-1 max-w-md text-[14px] leading-6 text-ink-600">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <aside className="h-fit lg:sticky lg:top-28">
            <div className="rotate-1 border-[1.5px] border-ink/25 bg-amber-50 p-5 shadow-hard">
              <p className="font-hand text-[23px] font-semibold leading-none text-ink">
                not sure where to start?
              </p>
              <p className="mt-3 text-[13.5px] leading-6 text-ink-600">
                If you've already made a request, your number is all you need. If you haven't,
                asking takes about two minutes and you can say no to anything that doesn't fit.
              </p>
              <div className="mt-4 grid gap-2.5">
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
              <p className="mt-4 border-t border-dashed border-ink/25 pt-3 font-hand text-[17px] leading-tight text-ink-muted">
                (we never share your name or number with anyone else. full stop.)
              </p>
            </div>
          </aside>
        </div>
      </section>

      {/* What people ask for — an index, not a card gallery */}
      <section className="border-y-2 border-ink/70 bg-cream/60">
        <div className="container-page section-space">
          <SectionHeading
            eyebrow="what people ask for"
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
          <ul className="mt-9 grid gap-x-12 sm:grid-cols-2">
            {ASSISTANCE_CATEGORIES.map((category) => {
              const Icon = needsIcons[category.value];
              return (
                <li key={category.value} className="border-b border-dashed border-ink/25">
                  <Link
                    to={`/request-help?category=${category.value}`}
                    className="group flex items-center gap-3.5 py-3.5"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-[1.5px] border-ink/25 bg-paper text-ink shadow-paper transition group-hover:-rotate-3 group-hover:bg-amber-100">
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold leading-snug text-ink group-hover:underline group-hover:decoration-ember-400 group-hover:decoration-2 group-hover:underline-offset-4">
                        {category.label}
                      </span>
                      <span className="mt-0.5 block truncate text-[12.5px] leading-5 text-ink-muted">
                        {category.description}
                      </span>
                    </span>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-ink-muted transition group-hover:translate-x-0.5 group-hover:text-ember-600"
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
            eyebrow="drives near you"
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

      {/* Three ways to help — deliberately uneven */}
      <section className="pb-4">
        <div className="container-page">
          <SectionHeading
            eyebrow="three ways to help"
            title="Give what you can spare."
            description="Money, an hour of your time, or just letting a sponsor carry the cost. Pick whichever is easiest today."
          />
          <div className="mt-9 grid items-start gap-5 lg:grid-cols-3">
            <Link
              to="/donate"
              className="group relative block rotate-[-0.4deg] border-2 border-ink bg-pine-700 p-6 text-cream shadow-hard transition hover:-translate-y-0.5 hover:rotate-0 sm:p-7"
            >
              <span className="tape -top-3 left-1/2 w-28 -translate-x-1/2 -rotate-2" aria-hidden="true" />
              <p className="flex items-center gap-2 font-hand text-[21px] font-semibold leading-none text-amber-200">
                <Banknote className="h-5 w-5" aria-hidden="true" /> money
              </p>
              <h3 className="mt-3 font-display text-[26px] font-semibold leading-tight">
                Even a tenner buys real warmth.
              </h3>
              <p className="mt-2 text-[13.5px] leading-6 text-white/65">
                Blankets, boots, heating credit. Choose a drive or the general pot, and you'll see
                exactly where it lands in the ledger. (Demo checkout — no card is charged.)
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-[13.5px] font-semibold underline decoration-amber-200 decoration-2 underline-offset-4">
                Open the donation page <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>

            <Link
              to="/volunteer"
              className="group relative block border-[1.5px] border-ink/25 bg-amber-50 p-6 shadow-paper transition hover:-translate-y-0.5 hover:rotate-[0.4deg] sm:p-7 lg:mt-8"
            >
              <p className="flex items-center gap-2 font-hand text-[21px] font-semibold leading-none text-ember-700">
                <Users className="h-5 w-5" aria-hidden="true" /> your time
              </p>
              <h3 className="mt-3 font-display text-[24px] font-semibold leading-tight text-ink">
                A few hours, now and then.
              </h3>
              <p className="mt-2 text-[13.5px] leading-6 text-ink-600">
                Sorting donations, driving a route, keeping a hall organised. Tell us when you're
                free and we'll only ring when there's something worth ringing about.
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink underline decoration-ember-400 decoration-2 underline-offset-4">
                See what's involved <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>

            <Link
              to="/ad-support"
              className="group relative block rotate-[0.5deg] border-[1.5px] border-ink/25 bg-paper p-6 shadow-paper transition hover:-translate-y-0.5 hover:rotate-0 sm:p-7 lg:mt-4"
            >
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-2 font-hand text-[21px] font-semibold leading-none text-ice-600">
                  <Megaphone className="h-5 w-5" aria-hidden="true" /> a sponsor
                </p>
                <DemoBadge label="Sample ad" />
              </div>
              <h3 className="mt-3 font-display text-[24px] font-semibold leading-tight text-ink">
                Can't give? A sponsor can do it for you.
              </h3>
              <p className="mt-2 text-[13.5px] leading-6 text-ink-muted">
                There are labelled sponsored spots on this site. Right now it's a sample ad for a
                made-up coffee company — click it and see how it works. No rewards, no tricks.
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink underline decoration-ember-400 decoration-2 underline-offset-4">
                How the sponsor thing works <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* The ledger — a chalkboard, because people actually read those */}
      <section className="section-space">
        <div className="container-page">
          <div className="relative rotate-[-0.3deg] border-2 border-ink bg-[#26362C] px-6 py-9 text-cream shadow-hard sm:px-10 lg:px-12 lg:py-11">
            <span className="tape -top-3 left-10 -rotate-6" aria-hidden="true" />
            <span className="tape -top-3 right-10 rotate-3" aria-hidden="true" />
            <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
              <div>
                <p className="font-hand text-[24px] font-semibold leading-none text-amber-200">
                  the ledger — open to anyone
                </p>
                <h2 className="mt-3 max-w-md font-display text-[32px] font-semibold leading-[1.12] tracking-[-0.01em] sm:text-[38px]">
                  If we say it was bought, the line is in the book.
                </h2>
                <p className="mt-4 max-w-md text-[14.5px] leading-7 text-white/65">
                  Money in, things bought, things handed over — tied together so you can follow a
                  blanket from donation to doorstep. Demo records are labelled as demo records.
                  Nothing is rounded up to look better.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <ButtonLink to="/transparency" variant="accent" size="md" className="shadow-none">
                    Read the ledger
                  </ButtonLink>
                  <ButtonLink
                    to="/transparency#verification"
                    variant="outline"
                    size="md"
                    className="border-cream/50 bg-transparent text-cream shadow-none hover:bg-white/10"
                  >
                    Who's in charge, anyway?
                  </ButtonLink>
                </div>
                <p className="mt-6 flex items-center gap-2 text-[12.5px] text-white/50">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
                  Demo organizer. Not verified — and we say so, right on the page it belongs on.
                </p>
              </div>

              <div className="border border-dashed border-white/30 bg-white/[0.04] p-4 sm:p-5">
                <div className="flex items-center justify-between border-b border-dashed border-white/25 pb-3">
                  <p className="font-hand text-[20px] font-semibold leading-none text-cream">
                    so far, in the demo book
                  </p>
                  <DemoBadge label="Demo records" className="border-white/30 bg-transparent text-white/60" />
                </div>
                <dl className="divide-y divide-dashed divide-white/20">
                  {[
                    { label: "put in", value: formatCurrency(totals.contributions), tone: "text-cream" },
                    { label: "spent (published)", value: `− ${formatCurrency(totals.expenditure)}`, tone: "text-white/70" },
                    { label: "still in the pot", value: formatCurrency(totals.remaining), tone: "text-amber-200" },
                    { label: "items handed out", value: totals.itemsDistributed.toLocaleString("en-US"), tone: "text-white/70" },
                  ].map((row) => (
                    <div key={row.label} className="flex items-baseline justify-between gap-4 py-3">
                      <dt className="text-[13px] text-white/55">{row.label}</dt>
                      <dd className={`font-mono text-[17px] font-semibold ${row.tone}`}>{row.value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-1 border-t border-dashed border-white/25 pt-3.5">
                  <div className="flex items-center justify-between text-[11.5px] font-semibold">
                    <span className="text-white/60">share of money already turned into supplies</span>
                    <span className="font-mono text-cream">{allocation}%</span>
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-sm border border-white/30 bg-transparent">
                    <div className="hatched h-full bg-ember-400" style={{ width: `${allocation}%` }} />
                  </div>
                  <p className="mt-2 text-[10.5px] leading-4 text-white/40">
                    Worked out from {db.expenditures.filter((record) => record.published).length}{" "}
                    published spending records. Sample data only.
                  </p>
                </div>
                <Link
                  to="/transparency"
                  className="mt-4 flex items-center justify-between border border-cream/40 bg-cream px-4 py-3 text-[13px] font-semibold text-ink transition hover:bg-paper"
                >
                  Open the full transparency page
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Volunteers — pinned notes on a real noticeboard */}
      <section className="pb-4">
        <div className="container-page">
          <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14">
            <div>
              <p className="eyebrow">the noticeboard</p>
              <h2 className="mt-2 font-display text-[32px] font-semibold leading-[1.1] tracking-[-0.01em] text-ink sm:text-[38px]">
                It's mostly people, in the end.
              </h2>
              <p className="mt-4 max-w-lg text-[15px] leading-7 text-ink-600">
                The website is the easy bit. The bit that matters is somebody showing up with a box
                of blankets and knowing which door to knock on. Here's the sort of thing volunteers
                actually do — no experience needed, just turn up and be useful.
              </p>
              <ul className="mt-6 space-y-3.5">
                {[
                  { icon: PackageCheck, title: "Deliveries", body: "Take a kit to an address, knock, done. The satisfying bit." },
                  { icon: ClipboardList, title: "Running a hub", body: "Keep the lists straight and the kettle on at a collection point." },
                  { icon: HandHeart, title: "Sorting", body: "Count jumpers, pair gloves, label bags. Ordinary, oddly comforting work." },
                  { icon: Megaphone, title: "Spreading the word", body: "Put a poster up, tell the group chat, that sort of thing." },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.title} className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 -rotate-2 items-center justify-center rounded-md border-[1.5px] border-ink/25 bg-paper text-ember-700 shadow-paper">
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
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

            <div className="relative border-[1.5px] border-ink/25 bg-cream/70 p-5 shadow-paper sm:p-6">
              <span className="tape -top-3 left-1/2 w-32 -translate-x-1/2 -rotate-1" aria-hidden="true" />
              <p className="font-hand text-[22px] font-semibold leading-none text-ink-600">
                latest from the board <span className="text-[16px] text-ink-muted">(demo notes)</span>
              </p>
              <div className="mt-4 space-y-3">
                {db.activity
                  .filter((item) => item.published)
                  .slice(0, 4)
                  .map((item, i) => (
                    <div
                      key={item.id}
                      className={"border border-ink/20 bg-paper p-3.5 shadow-paper " + noteTilt[i % noteTilt.length]}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] text-ember-700">
                          {item.action}
                        </p>
                        <DemoBadge label="Demo" className="py-0 text-[8.5px]" />
                      </div>
                      <p className="mt-1 line-clamp-2 text-[12.5px] leading-5 text-ink-600">{item.detail}</p>
                    </div>
                  ))}
              </div>
              <figure className="mt-4 rotate-[0.6deg] border border-ink/20 bg-amber-50 p-4 shadow-paper">
                <blockquote className="font-hand text-[20px] leading-snug text-ink">
                  “I only signed up to drive, but the ledger is what kept me coming back. You can
                  literally see the blanket you paid for arrive.”
                </blockquote>
                <figcaption className="mt-2 text-[11px] font-semibold text-ink-muted">
                  — a sample volunteer, in this demo. The real quotes will be messier.
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* Last word */}
      <section className="container-page pb-16 pt-10 sm:pb-20">
        <div className="border-t-2 border-dashed border-ink/30 pt-10 text-center">
          <p className="font-hand text-[24px] font-semibold leading-none text-ember-600">
            cold tonight?
          </p>
          <h2 className="mx-auto mt-2 max-w-xl font-display text-[32px] font-semibold leading-[1.12] tracking-[-0.01em] text-ink sm:text-[40px]">
            Ask now. Sort the rest tomorrow.
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-[15px] leading-7 text-ink-600">
            If you need help, ask — that's what it's for. If you can give a little, give a little.
            Either way, you'll be able to see what happened to it.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink to="/request-help" variant="accent" size="lg">
              Request assistance
            </ButtonLink>
            <ButtonLink to="/donate" variant="primary" size="lg">
              Support a drive
            </ButtonLink>
          </div>
          <p className="mt-5 font-hand text-[18px] text-ink-muted">
            (still a demo, by the way — no real help or money moves through this site yet)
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
          <p className="border border-dashed border-ink/30 bg-amber-50 p-3 text-[12px] leading-5">
            Sponsored stuff always sits on its own, says “Sponsored” on the tin, and never affects
            who gets help.
          </p>
        </div>
      </Modal>
    </>
  );
}
