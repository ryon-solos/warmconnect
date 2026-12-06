import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = "left",
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        align === "center" && "sm:flex-col sm:items-center sm:text-center",
        className,
      )}
    >
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow ? (
          <p className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-ember-600">
            <span className="h-px w-5 bg-ember-400" aria-hidden="true" />
            {eyebrow}
          </p>
        ) : null}
        <h2 className="text-balance font-display text-3xl font-semibold leading-[1.1] tracking-[-0.02em] text-ink sm:text-[38px]">
          {title}
        </h2>
        {description ? (
          <p className="mt-3 max-w-xl text-[15px] leading-7 text-ink-muted">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
