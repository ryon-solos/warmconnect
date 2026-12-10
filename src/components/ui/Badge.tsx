import type { ReactNode } from "react";
import { cn } from "../../lib/utils";
import type { Tone } from "../../lib/constants";

const tones: Record<Tone, string> = {
  neutral: "border-ink/25 bg-cream text-ink-600",
  info: "border-ice-500/40 bg-ice-50 text-ice-600",
  amber: "border-[#C9A227]/60 bg-amber-50 text-amber-700",
  success: "border-pine-600/40 bg-[#EDF2E4] text-pine-600",
  danger: "border-[#B23A26]/50 bg-[#FBEDE8] text-[#9C2B1B]",
  ember: "border-ember-600/40 bg-ember-50 text-ember-700",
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
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase leading-4 tracking-[0.06em]",
        tones[tone],
        className,
      )}
    >
      {dot ? <span className="h-1.5 w-1.5 bg-current" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

/** Rubber-stamp style marker — slightly wonky on purpose. */
export function DemoBadge({ label = "Demo data", className }: { label?: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex -rotate-2 items-center gap-1.5 rounded-sm border border-dashed border-ice-600/60 bg-paper/90 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] text-ice-600",
        className,
      )}
    >
      {label}
    </span>
  );
}
