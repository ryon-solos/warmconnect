/**
 * Renders a Google AdSense unit when a publisher id, slot id and the
 * `VITE_ADS_ENABLED` switch are configured. Otherwise it shows a clearly
 * labelled illustrative placement so the layout can be reviewed safely.
 *
 * Ads are never rewarded: nothing here counts views or clicks, and the
 * support page never gates a contribution behind watching an ad.
 */
import { useEffect, useRef, useState } from "react";
import { Coffee, Info, Leaf, Megaphone, ShieldCheck } from "lucide-react";
import { adsense } from "../../lib/ads";
import { loadAdSense, requestAdSlot } from "../../lib/adsense";
import { readAdConsent } from "../../lib/adConsent";
import { cn } from "../../lib/utils";
import { Badge } from "../ui";

export const adsAreLive = adsense.enabled;

function GoogleAdUnit({ format, onUnfilled }: { format: "banner" | "card"; onUnfilled: () => void }) {
  const container = useRef<HTMLDivElement>(null);
  const [requested, setRequested] = useState(false);

  useEffect(() => {
    if (requested) return;
    if (!loadAdSense()) {
      onUnfilled();
      return;
    }
    setRequested(true);
    requestAdSlot();
    const timer = window.setTimeout(() => {
      if (!container.current?.querySelector("iframe")) onUnfilled();
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [requested, onUnfilled]);

  return (
    <div ref={container} className="w-full">
      <ins
        className="adsbygoogle block w-full"
        style={{ display: "block", minHeight: format === "banner" ? 90 : 250 }}
        data-ad-client={adsense.client}
        data-ad-slot={adsense.slot}
        data-ad-format={format === "banner" ? "horizontal" : "rectangle"}
        data-full-width-responsive="true"
      />
    </div>
  );
}

function IllustrativePlacement({ format }: { format: "banner" | "card" }) {
  if (format === "banner") {
    return (
      <div className="flex flex-col gap-3 rounded-2xl border border-[#DDE5E2] bg-[#F3F7F3] px-4 py-3 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
        <div className="flex items-start gap-3 sm:flex-1">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#204A37] text-[#DDE9DF]">
            <Coffee className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#70857A]">
              Sponsored · sample partner
            </p>
            <p className="font-display text-[15px] font-semibold leading-snug text-[#173B2B]">
              Northline Coffee — a warm cup for a colder city.
            </p>
            <p className="mt-0.5 text-[10.5px] leading-4 text-[#557061]">
              Fictional partner. Shows where a labelled ad would sit.
            </p>
          </div>
        </div>
        <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-[#C5D7CB] bg-white px-3 py-1.5 text-[10px] font-semibold text-[#2F5A43]">
          Placement preview
        </span>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#DDE5E2] bg-[#F3F7F3] p-4">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#204A37] text-[#DDE9DF]">
          <Leaf className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#70857A]">
            Sponsored · sample partner
          </p>
          <p className="mt-0.5 font-display text-[17px] font-semibold leading-tight text-[#173B2B]">
            A warm cup for a colder city.
          </p>
          <p className="mt-1 text-[11px] leading-5 text-[#557061]">
            Northline Coffee Roasters is a fictional partner used to preview a labelled placement.
          </p>
        </div>
      </div>
    </div>
  );
}

export function AdSlot({
  format = "card",
  className,
  onInfo,
}: {
  format?: "banner" | "card";
  className?: string;
  onInfo?: () => void;
}) {
  const [unfilled, setUnfilled] = useState(false);
  const [consent] = useState(() => readAdConsent());
  const showGoogle = adsense.enabled && consent === "granted" && !unfilled;

  return (
    <section
      aria-label="Sponsored placement"
      className={cn("rounded-2xl border border-sand bg-white/90 p-2 shadow-soft", className)}
    >
      <div className="flex items-center justify-between gap-2 px-1.5 pb-1.5">
        <span className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.12em] text-ink-muted">
          <Megaphone className="h-3 w-3" aria-hidden="true" />
          Sponsored
        </span>
        {onInfo ? (
          <button
            type="button"
            onClick={onInfo}
            className="inline-flex items-center gap-1 rounded text-[9.5px] font-semibold text-ink-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember-500/40"
          >
            <Info className="h-3 w-3" aria-hidden="true" />
            Why ads?
          </button>
        ) : (
          <ShieldCheck className="h-3 w-3 text-ink-muted" aria-hidden="true" />
        )}
      </div>
      {showGoogle ? (
        <GoogleAdUnit format={format} onUnfilled={() => setUnfilled(true)} />
      ) : null}
      {showGoogle ? null : <IllustrativePlacement format={format} />}
      {adsense.enabled && consent !== "granted" ? (
        <p className="px-1.5 pb-1 text-[9px] leading-4 text-ink-muted">
          Personalised ads are paused until a privacy choice is made. This placeholder keeps the
          page layout intact.
        </p>
      ) : null}
    </section>
  );
}

export function AdStatusBadge() {
  return adsense.enabled ? (
    <Badge tone="success">Google AdSense live</Badge>
  ) : (
    <Badge tone="neutral">Illustrative placement</Badge>
  );
}
