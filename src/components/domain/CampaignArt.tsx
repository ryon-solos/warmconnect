import { Flame, Footprints, Gift, Layers, Shirt, Snowflake } from "lucide-react";
import type { Campaign, CampaignCategory } from "../../types";
import { cn } from "../../lib/utils";

const covers: Record<
  Campaign["cover"],
  { bg: string; glow: string; ink: string; icon: typeof Layers }
> = {
  blanket: { bg: "#E5EDF0", glow: "#F7DCC9", ink: "#2C4B5D", icon: Layers },
  coat: { bg: "#EFE6DD", glow: "#F3C8AE", ink: "#6B4635", icon: Shirt },
  heating: { bg: "#F1E5D9", glow: "#F6C28F", ink: "#7A4528", icon: Flame },
  boots: { bg: "#E4EAE5", glow: "#CFE0CF", ink: "#38584A", icon: Footprints },
  kits: { bg: "#E9E5EF", glow: "#D8CCE8", ink: "#4A3F64", icon: Gift },
};

const categoryIcons: Record<CampaignCategory, typeof Layers> = {
  blankets: Layers,
  clothing: Shirt,
  heating: Flame,
  footwear: Footprints,
  emergency_kits: Gift,
  mixed: Snowflake,
};

export function CampaignArt({
  campaign,
  className,
  compact = false,
}: {
  campaign: Campaign;
  className?: string;
  compact?: boolean;
}) {
  const cover = covers[campaign.cover];
  const Icon = compact ? cover.icon : categoryIcons[campaign.category];
  const accentId = `wc-campaign-${campaign.id.replace(/[^a-z0-9]/gi, "")}`;

  return (
    <div
      className={cn("relative overflow-hidden", compact ? "h-full w-full" : "h-40", className)}
      style={{ backgroundColor: cover.bg }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 400 180" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id={accentId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={cover.glow} stopOpacity="0.95" />
            <stop offset="100%" stopColor={cover.glow} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="320" cy="40" r="120" fill={`url(#${accentId})`} />
        <circle cx="320" cy="40" r="54" fill={cover.glow} opacity="0.55" />
        <path d="M0 150c56-32 118-30 170-4 60 30 134 24 230-18v52H0z" fill="#FFFDF8" opacity="0.45" />
        <g stroke={cover.ink} strokeOpacity="0.22" strokeWidth="1.2" fill="none">
          <path d="M-20 118c44-22 92-22 136 0s92 22 136 0 92-22 136 0" />
          <path d="M-20 132c44-22 92-22 136 0s92 22 136 0 92-22 136 0" />
          <path d="M-20 146c44-22 92-22 136 0s92 22 136 0 92-22 136 0" />
        </g>
        <g fill="#FFFFFF" fillOpacity="0.65">
          <circle cx="46" cy="42" r="2.4" />
          <circle cx="90" cy="72" r="1.8" />
          <circle cx="182" cy="30" r="2.2" />
          <circle cx="238" cy="76" r="1.6" />
          <circle cx="358" cy="104" r="2.4" />
        </g>
      </svg>

      <div className="absolute inset-0 flex items-center justify-center">
        <span
          className={cn(
            "flex items-center justify-center rounded-[22px] border border-white/70 bg-white/45 shadow-sm backdrop-blur-[2px]",
            compact ? "h-14 w-14" : "h-20 w-20",
          )}
          style={{ color: cover.ink }}
        >
          <Icon className={compact ? "h-7 w-7" : "h-9 w-9"} strokeWidth={1.4} />
        </span>
      </div>

      <div
        className="absolute bottom-3 left-4 text-[9px] font-bold uppercase tracking-[0.22em]"
        style={{ color: cover.ink, opacity: 0.55 }}
      >
        WarmConnect
      </div>
    </div>
  );
}
