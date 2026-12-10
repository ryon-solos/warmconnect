import { Flame, Footprints, Gift, Layers, Shirt, Snowflake } from "lucide-react";
import type { Campaign, CampaignCategory } from "../../types";
import { cn } from "../../lib/utils";

// Muted, print-like cover colours (no glows, no glass tiles).
const covers: Record<
  Campaign["cover"],
  { bg: string; stripe: string; ink: string; icon: typeof Layers }
> = {
  blanket: { bg: "#E3E7DC", stripe: "#C9D2B8", ink: "#3C4A3A", icon: Layers },
  coat: { bg: "#EFE3D3", stripe: "#DEC7A8", ink: "#6B4635", icon: Shirt },
  heating: { bg: "#F3E2CF", stripe: "#E8C49C", ink: "#7A4528", icon: Flame },
  boots: { bg: "#E0E7DD", stripe: "#BFD0B6", ink: "#38584A", icon: Footprints },
  kits: { bg: "#EAE4DA", stripe: "#D5C6AC", ink: "#5A4A32", icon: Gift },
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

  return (
    <div
      className={cn("relative overflow-hidden border-b-[1.5px] border-ink/20", compact ? "h-full w-full border-b-0" : "h-36", className)}
      style={{ backgroundColor: cover.bg }}
      aria-hidden="true"
    >
      {/* Diagonal print stripes along the top, like an old handbill. */}
      <div
        className="absolute inset-x-0 top-0 h-3.5 opacity-70"
        style={{
          backgroundImage: `repeating-linear-gradient(-45deg, ${cover.stripe} 0 8px, transparent 8px 16px)`,
        }}
      />
      {/* A big sketchy icon, printed off-centre. */}
      <Icon
        className={cn(
          "absolute bottom-4 right-6 -rotate-3 opacity-60",
          compact ? "h-16 w-16" : "h-24 w-24",
        )}
        style={{ color: cover.ink }}
        strokeWidth={1.1}
      />
      <svg viewBox="0 0 400 180" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
        <g stroke={cover.ink} strokeOpacity="0.35" strokeWidth="1.6" fill="none" strokeLinecap="round">
          <path d="M-10 158c50-26 104-24 152 0s100 24 148 2 84-18 120-8" strokeDasharray="1 7" />
        </g>
        <g fill="#FFFFFF" fillOpacity="0.75">
          <circle cx="46" cy="52" r="2.4" />
          <circle cx="96" cy="80" r="1.8" />
          <circle cx="182" cy="44" r="2.2" />
          <circle cx="238" cy="84" r="1.6" />
        </g>
      </svg>
      <span
        className="absolute bottom-2.5 left-3.5 font-mono text-[9px] font-semibold uppercase tracking-[0.18em]"
        style={{ color: cover.ink, opacity: 0.65 }}
      >
        winter appeal · demo flyer
      </span>
    </div>
  );
}
