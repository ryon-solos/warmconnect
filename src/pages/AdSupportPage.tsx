import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Ban,
  BarChart3,
  CheckCircle2,
  Eye,
  HandHeart,
  Info,
  Leaf,
  LockKeyhole,
  Megaphone,
  MousePointerClick,
  ShieldCheck,
} from "lucide-react";
import { useStore } from "../context/StoreContext";
import { campaignStats } from "../lib/selectors";
import { formatCurrency } from "../lib/utils";
import { Button, ButtonLink, DemoBadge, Modal, Progress, SectionHeading } from "../components/ui";
import { CampaignArt } from "../components/domain/CampaignArt";

const policyItems = [
  {
    icon: BadgeCheck,
    title: "Only clearly labelled sponsors",
    body: "Every sponsored placement is marked as sponsored, names the partner and is visually separate from campaign content.",
  },
  {
    icon: Ban,
    title: "No click rewards, ever",
    body: "We do not pay visitors to click, offer sweepstakes, or imply that clicking a sponsor is a donation.",
  },
  {
    icon: MousePointerClick,
    title: "No accidental engagement",
    body: "Ad units never disguise buttons, auto-expand, redirect unexpectedly or use misleading interactive elements.",
  },
  {
    icon: LockKeyhole,
    title: "No sale of personal data",
    body: "This demo does not run analytics or ad tracking. A live model would use aggregate, privacy-respecting measurement only.",
  },
  {
    icon: ShieldCheck,
    title: "Sponsor independence",
    body: "Sponsors never decide who receives assistance, which requests are approved, or how relief funds are allocated.",
  },
  {
    icon: Leaf,
    title: "Small, relevant placements",
    body: "We keep sponsor content limited and relevant to the winter-relief audience — never intrusive overlays or pop-ups.",
  },
];

export function AdSupportPage() {
  const { db } = useStore();
  const [views, setViews] = useState(40_000);
  const [placements, setPlacements] = useState(1);
  const [partnerOpen, setPartnerOpen] = useState(false);
  const [explainerOpen, setExplainerOpen] = useState(false);
  const illustrativeCpm = 4.5;
  const simulated = (views / 1000) * illustrativeCpm * placements;
  const activeCampaigns = db.campaigns.filter(
    (campaign) => campaign.published && campaign.status === "active",
  );
  const campaign = activeCampaigns[0];
  const campaignProgress = campaign ? campaignStats(db, campaign) : null;
  const adContributions = db.donations.filter(
    (donation) => donation.method === "demo" && donation.purpose.toLowerCase().includes("sponsor"),
  );
  const adTotal = adContributions
    .filter((donation) => donation.type === "monetary" && donation.status === "completed")
    .reduce((sum, donation) => sum + donation.amount, 0);

  return (
    <div className="pb-16">
      <section className="relative overflow-hidden border-b border-sand/70">
        <div className="pointer-events-none absolute right-0 top-0 h-[420px] w-[420px] rounded-full bg-ice-50/80 blur-3xl" aria-hidden="true" />
        <div className="container-page relative grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.06fr_0.94fr] lg:gap-14">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="eyebrow">Ad-to-support</p>
              <DemoBadge label="Illustrative model · no live ads" />
            </div>
            <h1 className="mt-4 max-w-2xl font-display text-[40px] font-semibold leading-[1.04] tracking-[-0.03em] text-ink sm:text-[50px]">
              Can't Donate? <span className="text-ember-600">You Can Still Help.</span>
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-7 text-ink-600">
              Your attention can help support winter relief. A small, clearly labelled sponsored
              placement can generate funding — without costing you anything and without any reward for
              clicking.
            </p>
            <div className="mt-7 flex flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                variant="accent"
                size="lg"
                onClick={() => setExplainerOpen(true)}
                trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              >
                How ad-to-support works
              </Button>
              <ButtonLink
                to="/campaigns"
                variant="outline"
                size="lg"
                leadingIcon={<HandHeart className="h-4 w-4" aria-hidden="true" />}
              >
                Support a campaign directly
              </ButtonLink>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-pine-500" aria-hidden="true" />
                No cost to you
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-pine-500" aria-hidden="true" />
                No click incentives
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-pine-500" aria-hidden="true" />
                Clearly labelled sponsors
              </span>
            </div>
          </div>

          <div className="rounded-[28px] border border-sand bg-white p-4 shadow-lift sm:p-5">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                Sponsored placement area
              </p>
              <DemoBadge label="Demo" />
            </div>
            <div className="mt-3 overflow-hidden rounded-2xl border border-[#DDE5E2] bg-[#F3F7F3]">
              <div className="flex items-center justify-between border-b border-[#DDE5E2] px-4 py-2">
                <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#4C6B5A]">
                  Sponsored · fictional partner
                </span>
                <span className="text-[9px] text-[#70857A]">No live placement</span>
              </div>
              <div className="p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#204A37] text-[#DDE9DF]">
                    <Leaf className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#70857A]">
                      Northline Coffee Roasters
                    </p>
                    <p className="mt-0.5 font-display text-[19px] font-semibold leading-tight text-[#173B2B]">
                      A warm cup for a colder city.
                    </p>
                    <p className="mt-1.5 text-[11px] leading-5 text-[#557061]">
                      A fictional neighbourhood roastery used to demonstrate how a tasteful sponsored
                      placement would appear alongside relief content.
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#DDE5E2] pt-3">
                  <p className="text-[9px] leading-4 text-[#70857A]">
                    This is not a real business or offer. No revenue is generated.
                  </p>
                  <button
                    type="button"
                    onClick={() => setPartnerOpen(true)}
                    className="shrink-0 rounded-full border border-[#C5D7CB] bg-white px-3 py-1.5 text-[10px] font-semibold text-[#2F5A43] transition hover:bg-[#F7FBF8]"
                  >
                    Placement details
                  </button>
                </div>
              </div>
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-2">
              {[
                ["Live sponsors", "0"],
                ["Ad revenue recorded", "$0"],
                ["Demo ad contributions", formatCurrency(adTotal)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-cream/70 px-2.5 py-2 text-center">
                  <dd className="font-display text-[15px] font-semibold text-ink">{value}</dd>
                  <dt className="mt-0.5 text-[8.5px] font-medium leading-3 text-ink-muted">{label}</dt>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-center text-[9px] leading-4 text-ink-muted">
              Real figures in this workspace are derived only from recorded demo contributions. There
              are currently no sponsored placements.
            </p>
          </div>
        </div>
      </section>

      <section className="container-page section-space" id="how-it-works">
        <SectionHeading
          eyebrow="A transparent model"
          title="Attention, turned into modest support."
          description="Ad-to-support is a supplementary funding route — never a replacement for direct giving, and never a transaction that costs the visitor."
        />
        <div className="mt-9 grid gap-3 md:grid-cols-3">
          {[
            {
              icon: Eye,
              step: "01",
              title: "A visitor reads a page",
              body: "A clearly labelled sponsor placement sits in a dedicated space. It never pretends to be a campaign or a donation button.",
            },
            {
              icon: Megaphone,
              step: "02",
              title: "A sponsor pays for the placement",
              body: "In a live model, vetted sponsors would pay a fixed placement fee or illustrative CPM. Their support is not tied to clicks or purchases.",
            },
            {
              icon: BarChart3,
              step: "03",
              title: "The net support is published",
              body: "Net proceeds would be recorded in the public ledger with the sponsor disclosed, alongside direct contributions and every expense.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="rounded-3xl border border-sand bg-white p-5 shadow-soft sm:p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ice-50 text-ice-600">
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <span className="font-display text-[12px] font-semibold tracking-[0.12em] text-ink-muted/60">{item.step}</span>
                </div>
                <h3 className="mt-4 text-[14px] font-semibold text-ink">{item.title}</h3>
                <p className="mt-1.5 text-[12px] leading-6 text-ink-muted">{item.body}</p>
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <p className="text-[11.5px] leading-5 text-ink-600">
            <span className="font-semibold text-ink">Important:</span> this is a demonstration model.
            No sponsors are active, no ads are served, and no revenue has been earned. The numbers below
            are simulated illustrations, not forecasts or real earnings.
          </p>
        </div>
      </section>

      <section className="border-y border-sand/80 bg-cream/60">
        <div className="container-page section-space">
          <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:gap-14">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="eyebrow">Simulated estimate</p>
                <DemoBadge label="Not real revenue" />
              </div>
              <h2 className="mt-3 max-w-lg font-display text-3xl font-semibold leading-[1.1] tracking-[-0.02em] text-ink sm:text-[38px]">
                See how small placements could add up.
              </h2>
              <p className="mt-3 max-w-lg text-[13.5px] leading-7 text-ink-muted">
                Move the sliders to explore an illustrative formula. This is an educational
                calculation only: it does not represent earnings, a promise, or an active sponsorship
                agreement.
              </p>

              <div className="mt-7 space-y-5 rounded-3xl border border-sand bg-white p-5 shadow-soft">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <label htmlFor="views" className="text-[12px] font-semibold text-ink">
                      Illustrative monthly page views
                    </label>
                    <span className="font-mono text-[12px] font-semibold text-ink">
                      {views.toLocaleString("en-US")}
                    </span>
                  </div>
                  <input
                    id="views"
                    type="range"
                    min={5_000}
                    max={250_000}
                    step={5_000}
                    value={views}
                    onChange={(event) => setViews(Number(event.target.value))}
                    className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-sand accent-ember-500"
                  />
                  <div className="mt-1 flex justify-between text-[9px] text-ink-muted">
                    <span>5k</span>
                    <span>250k</span>
                  </div>
                </div>
                <div>
                  <p className="text-[12px] font-semibold text-ink">Placements per page</p>
                  <div className="mt-2 flex gap-1.5" role="group" aria-label="Placements per page">
                    {[1, 2, 3].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setPlacements(value)}
                        aria-pressed={placements === value}
                        className="flex-1 rounded-xl border px-3 py-2 text-[11.5px] font-semibold transition"
                        style={{
                          borderColor: placements === value ? "#14213D" : undefined,
                          background: placements === value ? "#14213D" : undefined,
                          color: placements === value ? "#FAF7F1" : undefined,
                        }}
                      >
                        {value} placement{value === 1 ? "" : "s"}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="flex items-start gap-1.5 border-t border-sand pt-3 text-[9.5px] leading-4 text-ink-muted">
                  <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                  Formula: views ÷ 1,000 × $4.50 illustrative CPM × placements. No sponsor has agreed
                  to this rate; it is a made-up figure for the demo.
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-center">
              <div className="relative overflow-hidden rounded-[28px] bg-ink p-6 text-cream shadow-lift sm:p-8">
                <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full border border-white/10" aria-hidden="true" />
                <div className="relative flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ember-300">
                    Simulated gross estimate
                  </p>
                  <span className="rounded-full border border-white/15 bg-white/5 px-2 py-1 text-[8.5px] font-bold uppercase tracking-wide text-white/50">
                    Not earned
                  </span>
                </div>
                <p className="relative mt-4 font-display text-[46px] font-semibold leading-none tracking-tight">
                  {formatCurrency(simulated)}
                </p>
                <p className="relative mt-2 text-[11px] leading-5 text-white/45">
                  illustrative gross support per month · before platform, validation and processing
                  costs · no live sponsor
                </p>
                <div className="relative mt-6 space-y-2.5 border-t border-white/10 pt-4">
                  {[
                    ["Page views", views.toLocaleString("en-US")],
                    ["Placements", String(placements)],
                    ["Illustrative CPM", "$4.50"],
                    ["Actual demo revenue recorded", "$0"],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-center justify-between gap-3 text-[11px]">
                      <span className="text-white/45">{label}</span>
                      <span className={label.startsWith("Actual") ? "font-semibold text-ember-300" : "font-medium text-white/80"}>
                        {value}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="relative mt-5 rounded-xl bg-white/[0.06] p-3 text-[9.5px] leading-4 text-white/40">
                  This tracker is intentionally disconnected from the ledger and has no effect on
                  campaign totals or organizer records.
                </p>
              </div>

              {campaign && campaignProgress ? (
                <div className="mt-4 rounded-2xl border border-sand bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                      Meanwhile, real demo progress
                    </p>
                    <Link to={"/campaigns/" + campaign.id} className="text-[10.5px] font-semibold text-ember-600 hover:underline">
                      View campaign
                    </Link>
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg">
                      <CampaignArt campaign={campaign} compact />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11.5px] font-semibold text-ink">{campaign.title}</p>
                      <Progress value={campaignProgress.progress} className="mt-1.5" />
                    </div>
                    <p className="shrink-0 text-[10px] font-semibold text-ink">{campaignProgress.progress}%</p>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="container-page section-space" id="ad-policy">
        <SectionHeading
          eyebrow="Our advertising policy"
          title="Attention is valuable. It should be treated that way."
          description="These principles would govern any live ad-to-support programme. In this demo, no advertising is served."
        />
        <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {policyItems.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-2xl border border-sand bg-white p-5 shadow-soft">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cream text-ink">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3 className="mt-3 text-[12.5px] font-semibold text-ink">{item.title}</h3>
                <p className="mt-1 text-[11px] leading-5 text-ink-muted">{item.body}</p>
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-2xl border border-sand bg-cream/60 p-4 sm:flex-row sm:items-center">
          <p className="flex items-start gap-2 text-[10.5px] leading-5 text-ink-muted">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Any live sponsored placement would be disclosed in the public ledger alongside its net
            contribution. Organizers cannot use sponsor relationships to influence assistance decisions.
          </p>
          <Link to="/transparency#verification" className="shrink-0 text-[10.5px] font-semibold text-ember-600 hover:underline">
            Read verification policy
          </Link>
        </div>
      </section>

      <section className="container-page pb-6">
        <div className="flex flex-col items-start justify-between gap-5 rounded-[28px] border border-ember-100 bg-ember-50 p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <p className="eyebrow">The most direct way to help</p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.01em] text-ink sm:text-3xl">
              Giving money or supplies always goes further than an ad impression.
            </h2>
            <p className="mt-1.5 max-w-2xl text-[12px] leading-6 text-ink-600">
              If you're able, support an active campaign directly. If you're not, sharing a campaign
              with someone who can help is free.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <ButtonLink to="/donate" variant="accent">
              Donate
            </ButtonLink>
            <ButtonLink to="/volunteer" variant="outline">
              Volunteer
            </ButtonLink>
          </div>
        </div>
      </section>

      <Modal
        open={partnerOpen}
        onClose={() => setPartnerOpen(false)}
        title="Fictional sponsor placement"
        description="Northline Coffee Roasters is not a real business or partner."
        footer={
          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={() => setPartnerOpen(false)}>
              Close
            </Button>
          </div>
        }
      >
        <div className="space-y-3 text-[12.5px] leading-6 text-ink-600">
          <p>
            This example shows where a clearly labelled sponsor card could appear. It has no link, no
            tracking pixel and no promotional offer.
          </p>
          <p>
            In a live ad-to-support programme, sponsors would be screened for alignment with
            WarmConnect's values. Revenue would be recorded in the public ledger and independently
            attributed — never mixed silently into donation totals.
          </p>
          <p className="rounded-xl bg-cream/70 p-3 text-[11px] leading-5">
            No revenue has been generated by this card and no action is required from you.
          </p>
        </div>
      </Modal>

      <Modal
        open={explainerOpen}
        onClose={() => setExplainerOpen(false)}
        title="How ad-to-support would work"
        description="A supplementary funding route, demonstrated with labelled sample content."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setExplainerOpen(false)}>
              Got it
            </Button>
            <ButtonLink to="/transparency" size="sm">
              View the ledger
            </ButtonLink>
          </div>
        }
      >
        <div className="space-y-3 text-[12.5px] leading-6 text-ink-600">
          <p>
            A vetted sponsor pays WarmConnect for a clearly marked placement. That payment is recorded
            as sponsorship income and published in the transparency ledger. Visitors are never asked
            to click, buy or share anything to unlock support.
          </p>
          <p>
            No personal data is sold, and no sponsor sees individual requests. Sponsors have no role
            in deciding who receives assistance.
          </p>
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] leading-5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
            <span>
              In this demo, there are no live sponsors, no ads served, and the tracker above is a
              simulation. Actual ad revenue recorded in this workspace is <strong>$0.00</strong>.
            </span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
