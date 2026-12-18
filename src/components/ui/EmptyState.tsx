import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div
      className={
        compact
          ? "flex flex-col items-center px-4 py-8 text-center"
          : "flex flex-col items-center rounded-xl2 border border-sand bg-gradient-to-b from-cream/70 to-white px-6 py-12 text-center shadow-paper"
      }
    >
      <span className="group flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-white to-cream text-ink-muted shadow-soft ring-1 ring-sand transition-transform duration-300 hover:-rotate-6 hover:scale-105">
        <Icon className="h-5 w-5 transition-colors group-hover:text-pine-700" aria-hidden="true" />
      </span>
      <h3 className="mt-4 text-[15px] font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] leading-6 text-ink-muted">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
