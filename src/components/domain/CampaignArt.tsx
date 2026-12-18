import { Flame, Footprints, Gift, Layers, Shirt, Snowflake } from "lucide-react";
import type { Campaign, CampaignCategory } from "../../types";
import { cn } from "../../lib/utils";

// Calm, modern cover colours.
const covers: Record<
  Campaign["cover"],
  { bg: string; stripe: string; ink: string; icon: typeof Layers }
> = {
  blanket: { bg: "#E2EFE6", stripe: "#BFDCC8", ink: "#1F5A3C", icon: Layers },
  coat: { bg: "#F7EBDD", stripe: "#EACFB0", ink: "#7A4420", icon: Shirt },
  heating: { bg: "#FCE7D4", stripe: "#F3C79C", ink: "#9A4A16", icon: Flame },
  boots: { bg: "#E1EFF5", stripe: "#B9DAE8", ink: "#1F637F", icon: Footprints },
  kits: { bg: "#F5EBD9", stripe: "#E7CCA6", ink: "#7A4B26", icon: Gift },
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
        className="absolute -right-10 -top-12 h-44 w-44 rounded-full opacity-75 transition-transform duration-700 ease-out group-hover:scale-110"
        style={{ backgroundColor: cover.stripe }}
      />
      <div
        className="absolute -bottom-16 -left-10 h-40 w-40 rounded-full border-2 opacity-35 transition-transform duration-700 ease-out group-hover:scale-110"
        style={{ borderColor: cover.ink }}
      />
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage: `radial-gradient(circle at 82% 18%, rgba(255,255,255,0.75), transparent 38%), radial-gradient(circle at 16% 88%, rgba(255,255,255,0.45), transparent 34%)`,
        }}
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <span
          className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/70 bg-white/70 shadow-soft backdrop-blur-sm transition-transform duration-500 ease-out group-hover:-rotate-3 group-hover:scale-110"
          style={{ color: cover.ink }}
        >
          <Icon className={compact ? "h-7 w-7" : "h-8 w-8"} strokeWidth={1.5} />
        </span>
      </div>
      <span
        className="absolute bottom-3.5 left-4 text-[9.5px] font-semibold uppercase tracking-[0.16em]"
        style={{ color: cover.ink, opacity: 0.78 }}
      >
        Warmth drive
      </span>
    </div>
  );
}
