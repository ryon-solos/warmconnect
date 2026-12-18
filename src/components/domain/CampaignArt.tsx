import { Flame, Footprints, Gift, Layers, Shirt, Snowflake } from "lucide-react";
import type { Campaign, CampaignCategory } from "../../types";
import { cn } from "../../lib/utils";

// Calm, modern cover colours.
const covers: Record<
  Campaign["cover"],
  { bg: string; stripe: string; ink: string; icon: typeof Layers }
> = {
  blanket: { bg: "#EDF2EC", stripe: "#D8E4D6", ink: "#3F5A48", icon: Layers },
  coat: { bg: "#F4EEE5", stripe: "#E6D8C4", ink: "#6B4E38", icon: Shirt },
  heating: { bg: "#F7EDE1", stripe: "#EBD5BB", ink: "#8A5A2E", icon: Flame },
  boots: { bg: "#EAF1EE", stripe: "#CFE0D8", ink: "#35604C", icon: Footprints },
  kits: { bg: "#F2F0EA", stripe: "#E0DCCF", ink: "#5C5643", icon: Gift },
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
      className={cn("relative overflow-hidden", compact ? "h-full w-full" : "h-40", className)}
      style={{ backgroundColor: cover.bg }}
      aria-hidden="true"
    >
      <div
        className="absolute -right-10 -top-12 h-44 w-44 rounded-full opacity-70"
        style={{ backgroundColor: cover.stripe }}
      />
      <div
        className="absolute -bottom-16 -left-10 h-40 w-40 rounded-full border opacity-40"
        style={{ borderColor: cover.ink }}
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <span
          className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/60 backdrop-blur-sm"
          style={{ color: cover.ink }}
        >
          <Icon className={compact ? "h-7 w-7" : "h-8 w-8"} strokeWidth={1.5} />
        </span>
      </div>
      <span
        className="absolute left-4 top-4 text-[9.5px] font-semibold uppercase tracking-[0.16em]"
        style={{ color: cover.ink, opacity: 0.65 }}
      >
        Warmth drive
      </span>
    </div>
  );
}
