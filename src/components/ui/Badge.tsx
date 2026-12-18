import type { ReactNode } from "react";
import { cn } from "../../lib/utils";
import type { Tone } from "../../lib/constants";

export type BadgeTone = Tone;

const tones: Record<Tone, string> = {
  neutral: "border-sand bg-cream text-ink-700",
  info: "border-sky-200 bg-sky-50 text-sky-700",
  amber: "border-gold-200 bg-gold-50 text-gold-700",
  success: "border-pine-200 bg-pine-50 text-pine-700",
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
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold leading-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_1px_2px_rgba(20,32,27,0.05)] transition-[transform,box-shadow,background-color] duration-200 hover:-translate-y-px hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_3px_8px_-4px_rgba(20,32,27,0.25)]",
        tones[tone],
        className,
      )}
    >
      {dot ? (
        <span
          className="live-dot h-1.5 w-1.5 shrink-0 rounded-full bg-current shadow-[0_0_0_2px_rgba(255,255,255,0.55)]"
          aria-hidden="true"
        />
      ) : null}
      {children}
    </span>
  );
}

export function DemoBadge({ label = "Demo data", className }: { label?: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-sand bg-cream px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]",
        className,
      )}
    >
      {label}
    </span>
  );
}
