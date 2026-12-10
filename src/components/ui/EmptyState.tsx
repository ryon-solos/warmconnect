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
          : "flex flex-col items-center rounded-lg border-2 border-dashed border-ink/30 bg-paper px-6 py-12 text-center"
      }
    >
      <span className="flex h-12 w-12 -rotate-3 items-center justify-center rounded-md border-[1.5px] border-ink/25 bg-amber-50 text-ink-muted shadow-paper">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <h3 className="mt-4 text-[15px] font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] leading-6 text-ink-muted">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
