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
import { adsense } from "../lib/ads";
import { campaignStats } from "../lib/selectors";
import { formatCurrency } from "../lib/utils";
import { Badge, ButtonLink, DemoBadge, Progress, SectionHeading } from "../components/ui";
import { AdSlot, adsAreLive } from "../components/domain/AdSlot";
import { CampaignArt } from "../components/domain/CampaignArt";

const EXPLAINER_HASH = "#how-it-works";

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
    title: "A privacy choice comes first",
    body: "Advertising is loaded only after the visitor answers the on-page privacy choice. Declining shows a non-personalised or empty space instead.",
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
              {adsAreLive ? (
                <Badge tone="success">Google AdSense live</Badge>
              ) : (
                <DemoBadge label="Illustrative placement" />
              )}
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
              <a
                href={EXPLAINER_HASH}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ember-500 px-6 text-[15px] font-semibold text-white shadow-sm transition hover:bg-ember-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ember-500/30"
              >
                How ad-to-support works
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <ButtonLink
                to="/campaigns"
                variant="outline"
                size="lg"
                leadingIcon={<HandHeart className="h-4 w-4" aria-hidden="true" />}
              >
                Support a campaign directly
              </ButtonLink>
            </div>
            <p id="ad-support-explainer" className="mt-4 max-w-xl text-[11.5px] leading-5 text-ink-muted">
              {adsAreLive
                ? "Sponsored placements on this site are served by Google AdSense. Revenue shares are settled by Google on its own schedule, so this workspace does not display an estimated earnings figure."
                : "No ad network is connected to this build. The placement below is an illustration of where a labelled sponsor unit would sit so the layout can be reviewed safely."}
            </p>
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
                Sponsorship placement
              </p>
              {adsAreLive ? <Badge tone="success">AdSense</Badge> : <DemoBadge label="Illustration" />}
            </div>
            <AdSlot format="card" className="mt-3 border-0 bg-transparent p-0 shadow-none" />
            <dl className="mt-3 grid grid-cols-3 gap-2">
              {[
                ["Network", adsAreLive ? "Google AdSense" : "Not connected"],
                ["Revenue shown here", "$0"],
                [
                  "Demo ad support",
                  adTotal > 0 ? formatCurrency(adTotal) : "None yet",
                ],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-cream/70 px-2.5 py-2 text-center">
                  <dd className="font-display text-[12.5px] font-semibold leading-5 text-ink">{value}</dd>
                  <dt className="mt-0.5 text-[8.5px] font-medium leading-3 text-ink-muted">{label}</dt>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-center text-[9px] leading-4 text-ink-muted">
              {adsAreLive
                ? "AdSense settles payouts on its own schedule, so this workspace never estimates earnings. Only recorded contributions appear in the ledger."
                : "No ad network is connected, so no revenue exists to show. Figures in this workspace come only from recorded demo contributions."}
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
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p className="text-[11.5px] leading-5 text-ink-600">
            <span className="font-semibold text-ink">Important:</span>{" "}
            {adsAreLive
              ? "ads are served by Google AdSense inside labelled sponsor areas. Nothing on this page pays you to view or click an ad, and campaign totals only include recorded contributions."
              : "this is a demonstration model. No sponsors are active, no ads are served and no revenue has been earned."}
          </p>
        </div>
      </section>

      <section className="border-y border-sand/80 bg-cream/60">
        <div className="container-page section-space">
          <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:gap-14">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="eyebrow">What is actually live</p>
                {adsAreLive ? (
                  <Badge tone="success">Google AdSense connected</Badge>
                ) : (
                  <Badge tone="neutral">No ad network</Badge>
                )}
              </div>
              <h2 className="mt-3 max-w-lg font-display text-3xl font-semibold leading-[1.1] tracking-[-0.02em] text-ink sm:text-[38px]">
                {adsAreLive ? "Live placements, stated plainly." : "Illustrations, not earnings."}
              </h2>
              <p className="mt-3 max-w-lg text-[13.5px] leading-7 text-ink-muted">
                {adsAreLive
                  ? "A Google AdSense unit renders in the sponsored area of this page and in the homepage hero once a visitor accepts the privacy choice. Revenue is reported by Google, not invented here, so no estimate is shown."
                  : "This build has no publisher id, so no ad is requested and no revenue exists. The placement above shows where a labelled unit would sit. When AdSense is configured, this section reports the connection instead of an estimate."}
              </p>
              <dl className="mt-7 divide-y divide-sand rounded-3xl border border-sand bg-white px-5 py-2 shadow-soft">
                {[
                  ["Ad network", adsAreLive ? "Google AdSense" : "Not connected"],
                  ["Publisher id", adsense.configured ? adsense.client : "Set VITE_ADSENSE_CLIENT"],
                  ["Privacy choice", adsAreLive ? "Asked before ads load" : "Not required until ads load"],
                  ["Revenue in this workspace", "$0 recorded"],
                  ["Rewards for clicks or views", "None"],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-start justify-between gap-4 py-3">
                    <dt className="text-[11.5px] text-ink-muted">{label}</dt>
                    <dd className="max-w-[60%] break-words text-right text-[11.5px] font-semibold text-ink">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                <p className="text-[11.5px] leading-5 text-ink-600">
                  <span className="font-semibold text-ink">No estimate is shown on purpose.</span>{" "}
                  Ad revenue depends on what Google reports, so the ledger records only money that
                  actually arrived — never a forecast.
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-center">
              <div className="relative overflow-hidden rounded-[28px] bg-ink p-6 text-cream shadow-lift sm:p-8">
                <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full border border-white/10" aria-hidden="true" />
                <div className="relative flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ember-300">
                    Where sponsorship stands
                  </p>
                  <span className="rounded-full border border-white/15 bg-white/5 px-2 py-1 text-[8.5px] font-bold uppercase tracking-wide text-white/50">
                    {adsAreLive ? "Configured" : "Not configured"}
                  </span>
                </div>
                <p className="relative mt-4 font-display text-[34px] font-semibold leading-tight tracking-tight">
                  {adsAreLive ? "Ads can serve" : "Ads stay off"}
                </p>
                <p className="relative mt-2 text-[11px] leading-5 text-white/45">
                  {adsAreLive
                    ? "Units render only after the privacy choice and only inside labelled sponsor areas."
                    : "Without a publisher id and slot id, nothing is requested from Google and the layout shows a labelled placeholder."}
                </p>
                <div className="relative mt-6 space-y-2.5 border-t border-white/10 pt-4">
                  {[
                    ["Publisher", adsAreLive || adsense.configured ? "Google AdSense" : "—"],
                    ["Ad unit", adsense.configured ? "Configured" : "—"],
                    [
                      "Demo ad support recorded",
                      adTotal > 0 ? formatCurrency(adTotal) : "None yet",
                    ],
                    ["Contributions to direct instead", "Open donate"],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-center justify-between gap-3 text-[11px]">
                      <span className="text-white/45">{label}</span>
                      <span className="font-medium text-white/80">{value}</span>
                    </div>
                  ))}
                </div>
                <div className="relative mt-5 flex flex-col gap-2 sm:flex-row">
                  <ButtonLink
                    to="/donate"
                    variant="accent"
                    className="w-full"
                    leadingIcon={<HandHeart className="h-4 w-4" aria-hidden="true" />}
                  >
                    Give directly
                  </ButtonLink>
                  <a
                    href="#ad-policy"
                    className="inline-flex h-11 w-full items-center justify-center rounded-full border border-white/20 px-4 text-[13px] font-semibold text-cream transition hover:bg-white/10"
                  >
                    Read the policy
                  </a>
                </div>
              </div>

              {campaign && campaignProgress ? (
                <div className="mt-4 rounded-2xl border border-sand bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                      Meanwhile, real demo progress
                    </p>
                    <Link
                      to={"/campaigns/" + campaign.id}
                      className="text-[10.5px] font-semibold text-ember-600 hover:underline"
                    >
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
                    <p className="shrink-0 text-[10px] font-semibold text-ink">
                      {campaignProgress.progress}%
                    </p>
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
          description={
            adsAreLive
              ? "These principles govern the Google AdSense placements on this site."
              : "These principles govern any ad-to-support programme. This build serves no advertising."
          }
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
    </div>
  );
}

