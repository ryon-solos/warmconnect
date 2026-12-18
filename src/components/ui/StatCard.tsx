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
    sand: {
      card: "from-white to-cream/60",
      icon: "bg-gradient-to-br from-cream to-sand/70 text-ink-700 ring-sand",
      bar: "from-sand via-gold-300 to-ember-300",
    },
    ember: {
      card: "from-white to-ember-50/80",
      icon: "bg-gradient-to-br from-ember-100 to-ember-200/80 text-ember-700 ring-ember-200",
      bar: "from-ember-300 via-ember-500 to-ember-700",
    },
    ice: {
      card: "from-white to-sky-50/90",
      icon: "bg-gradient-to-br from-sky-100 to-sky-200/80 text-sky-700 ring-sky-200",
      bar: "from-sky-300 via-sky-400 to-sky-600",
    },
    pine: {
      card: "from-white to-pine-50/90",
      icon: "bg-gradient-to-br from-pine-100 to-pine-200/80 text-pine-700 ring-pine-200",
      bar: "from-pine-300 via-pine-500 to-pine-700",
    },
  };
  const style = accents[accent];

  return (
    <div
      className={cn(
        "card-interactive group relative overflow-hidden rounded-xl2 border border-sand bg-gradient-to-br p-5 pt-6 shadow-paper",
        style.card,
        className,
      )}
    >
      <span
        className={cn("absolute inset-x-0 top-0 h-1 bg-gradient-to-r", style.bar)}
        aria-hidden="true"
      />
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">{label}</p>
        {Icon ? (
          <span
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-xl shadow-sm ring-1 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110",
              style.icon,
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <p className="mt-3 text-[28px] font-semibold leading-none tracking-[-0.03em] text-ink tabular-nums">
        {value}
      </p>
      {detail ? <div className="mt-2 text-[12px] leading-5 text-ink-muted">{detail}</div> : null}
    </div>
  );
}
