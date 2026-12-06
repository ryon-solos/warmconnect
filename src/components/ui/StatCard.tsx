import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

export function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  accent = "sand",
  className,
}: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  icon?: LucideIcon;
  accent?: "sand" | "ember" | "ice" | "pine";
  className?: string;
}) {
  const accents = {
    sand: "bg-cream text-ink",
    ember: "bg-ember-50 text-ember-600",
    ice: "bg-ice-50 text-ice-600",
    pine: "bg-pine-100 text-pine-600",
  };
  return (
    <div className={cn("rounded-3xl border border-sand/80 bg-white p-5 shadow-soft", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-muted">{label}</p>
        {Icon ? (
          <span className={cn("flex h-8 w-8 items-center justify-center rounded-full", accents[accent])}>
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <p className="mt-3 font-display text-[28px] font-semibold leading-none tracking-tight text-ink">
        {value}
      </p>
      {detail ? <div className="mt-2 text-[12px] leading-5 text-ink-muted">{detail}</div> : null}
    </div>
  );
}
