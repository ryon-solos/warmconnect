import type { ReactNode } from "react";
import { cn } from "../../lib/utils";
import type { Tone } from "../../lib/constants";

const tones: Record<Tone, string> = {
  neutral: "bg-cream text-ink-600 ring-ink/10",
  info: "bg-ice-50 text-ice-600 ring-ice-200",
  amber: "bg-[#FFF4E5] text-[#9A5B08] ring-[#F2D3A4]",
  success: "bg-[#EDF5EF] text-pine-600 ring-[#CBE0D2]",
  danger: "bg-[#FDF0EE] text-[#A72A20] ring-[#F2CFC9]",
  ember: "bg-ember-50 text-ember-700 ring-ember-100",
};

interface BadgeProps {
  tone?: Tone;
  children: ReactNode;
  className?: string;
  dot?: boolean;
}

export function Badge({ tone = "neutral", children, className, dot }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold leading-4 ring-1 ring-inset",
        tones[tone],
        className,
      )}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

export function DemoBadge({ label = "Demo data", className }: { label?: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-ice-200 bg-white/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ice-600",
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-ice-400" aria-hidden="true" />
      {label}
    </span>
  );
}
