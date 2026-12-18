import type { ReactNode } from "react";
import { cn } from "../../lib/utils";
import type { Tone } from "../../lib/constants";

export type BadgeTone = Tone;

const tones: Record<Tone, string> = {
  neutral: "border-sand bg-cream text-ink-600",
  info: "border-ice-200 bg-ice-50 text-ice-600",
  amber: "border-[#EBD7B0] bg-[#FDF5EC] text-[#8A5A1E]",
  success: "border-[#CDE4D6] bg-[#E7F3EC] text-[#1F7A4D]",
  danger: "border-[#F3CBC5] bg-[#FBEDEA] text-[#A32A1C]",
  ember: "border-ember-200 bg-ember-50 text-ember-700",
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
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold leading-5",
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
        "inline-flex items-center gap-1.5 rounded-full border border-sand bg-cream px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted",
        className,
      )}
    >
      {label}
    </span>
  );
}
