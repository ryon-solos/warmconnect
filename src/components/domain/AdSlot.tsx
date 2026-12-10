/**
 * A working demo ad: a simple illustrated image banner plus a card, both
 * clearly labelled as a sample. No ad network is loaded, nothing is tracked
 * and no money is involved — it exists so the placement and the click-through
 * flow can be reviewed end to end.
 *
 * Ads are never rewarded: nothing here counts views or clicks, and no
 * contribution is gated behind an ad.
 */
import { useState } from "react";
import { ArrowRight, Info, Megaphone } from "lucide-react";
import { cn } from "../../lib/utils";
import { DemoBadge } from "../ui";
import { DemoAdArt } from "../illustrations/DemoAdArt";
import { DemoPartnerPage } from "./DemoPartnerPage";

type AdFormat = "banner" | "card";

export function AdSlot({
  format = "card",
  className,
  onInfo,
}: {
  format?: AdFormat;
  className?: string;
  onInfo?: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <section
      aria-label="Sample sponsored placement"
      className={cn("overflow-hidden rounded-lg border-[1.5px] border-ink/25 bg-paper shadow-paper", className)}
    >
      <div className="flex items-center justify-between gap-2 border-b border-dashed border-ink/25 bg-cream/70 px-3 py-1.5">
        <span className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.12em] text-ink-muted">
          <Megaphone className="h-3 w-3" aria-hidden="true" />
          Sponsored
        </span>
        <div className="flex items-center gap-2.5">
          <DemoBadge label="Sample ad" />
          {onInfo ? (
            <button
              type="button"
              onClick={onInfo}
              className="inline-flex items-center gap-1 rounded text-[9.5px] font-semibold text-ink-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember-500/40"
            >
              <Info className="h-3 w-3" aria-hidden="true" />
              Why ads?
            </button>
          ) : null}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ember-500/50"
      >
        {format === "banner" ? <BannerCreative /> : <CardCreative />}
      </button>

      <DemoPartnerPage open={open} onClose={() => setOpen(false)} />
    </section>
  );
}

function BannerCreative() {
  return (
    <div className="flex flex-col gap-3 bg-[#F3F7F3] p-3 sm:flex-row sm:items-center sm:gap-4">
      <div className="h-24 w-full shrink-0 overflow-hidden rounded-xl sm:h-[86px] sm:w-[156px]">
        <DemoAdArt className="h-full w-full transition duration-300 group-hover:scale-[1.03]" />
      </div>
      <div className="min-w-0 sm:flex-1">
        <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#70857A]">
          Northline Coffee Roasters
        </p>
        <p className="mt-0.5 font-display text-[15px] font-semibold leading-snug text-[#173B2B]">
          A warm cup for a colder city.
        </p>
        <p className="mt-0.5 text-[10.5px] leading-4 text-[#557061]">
          Fictional partner. Opens a sample advertiser page — nothing is sold and nothing is charged.
        </p>
      </div>
      <span className="inline-flex w-fit shrink-0 items-center gap-1 rounded-md border-[1.5px] border-ink bg-pine-700 px-3 py-1.5 text-[10px] font-semibold text-[#E7EFE6] shadow-hard-sm transition group-hover:bg-[#173B2B]">
        View sample ad
        <ArrowRight className="h-3 w-3" aria-hidden="true" />
      </span>
    </div>
  );
}

function CardCreative() {
  return (
    <div className="bg-[#F3F7F3]">
      <div className="aspect-[16/7] w-full overflow-hidden">
        <DemoAdArt className="h-full w-full transition duration-300 group-hover:scale-[1.03]" />
      </div>
      <div className="p-3.5">
        <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#70857A]">
          Northline Coffee Roasters
        </p>
        <p className="mt-0.5 font-display text-[16px] font-semibold leading-tight text-[#173B2B]">
          A warm cup for a colder city.
        </p>
        <p className="mt-1 text-[11px] leading-5 text-[#557061]">
          A fictional partner used to preview how a labelled ad looks and behaves.
        </p>
        <span className="mt-2 inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#2F5A43]">
          View sample ad
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </span>
      </div>
    </div>
  );
}
