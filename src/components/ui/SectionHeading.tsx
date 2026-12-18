import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = "left",
  reveal,
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  align?: "left" | "center";
  reveal?: boolean | "up" | "down" | "left" | "right" | "scale" | "fade" | "blur";
  className?: string;
}) {
  return (
    <div
      data-reveal={reveal === true ? "" : reveal || undefined}
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        align === "center" && "sm:flex-col sm:items-center sm:text-center",
        className,
      )}
    >
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow ? <p className="eyebrow mb-2.5">{eyebrow}</p> : null}
        <h2 className="text-balance text-[30px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:text-[38px]">
          {title}
        </h2>
        <span
          className={cn(
            "mt-4 block h-1 w-14 rounded-full bg-gradient-to-r from-ember-500 via-ember-400 to-pine-600",
            align === "center" && "mx-auto",
          )}
          aria-hidden="true"
        />
        {description ? (
          <p className="mt-3 max-w-xl text-[15px] leading-7 text-ink-600">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
