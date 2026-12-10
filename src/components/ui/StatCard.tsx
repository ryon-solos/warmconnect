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
    <div className={cn("rounded-lg border-[1.5px] border-ink/20 bg-paper p-5 shadow-paper", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="font-hand text-[19px] font-semibold leading-none text-ink-600">{label}</p>
        {Icon ? (
          <span className={cn("flex h-8 w-8 items-center justify-center rounded-md border border-ink/15", accents[accent])}>
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <p className="mt-3 font-mono text-[26px] font-semibold leading-none tracking-tight text-ink">
        {value}
      </p>
      {detail ? <div className="mt-2 text-[12px] leading-5 text-ink-muted">{detail}</div> : null}
    </div>
  );
}
