import { cn } from "../../lib/utils";

export function BrandMark({
  className,
  showWordmark = true,
  inverted = false,
}: {
  className?: string;
  showWordmark?: boolean;
  inverted?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "relative flex h-9 w-9 items-center justify-center rounded-[12px] shadow-sm",
          inverted ? "bg-cream" : "bg-ink",
        )}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="h-[26px] w-[26px]">
          <g stroke={inverted ? "#CC4B1B" : "#F4804F"} strokeWidth="1.8" strokeLinecap="round">
            <path d="M16 4v3.2M16 24.8V28M4 16h3.2M24.8 16H28M7.5 7.5l2.3 2.3M22.2 22.2l2.3 2.3M24.5 7.5l-2.3 2.3M9.8 22.2l-2.3 2.3" />
          </g>
          <circle
            cx="16"
            cy="16"
            r="6.2"
            fill="none"
            stroke={inverted ? "#14213D" : "#FAF7F1"}
            strokeWidth="2"
          />
          <circle cx="16" cy="16" r="2.2" fill={inverted ? "#CC4B1B" : "#F4804F"} />
        </svg>
      </span>
      {showWordmark ? (
        <span
          className={cn(
            "font-display text-[21px] font-semibold tracking-[-0.025em]",
            inverted ? "text-cream" : "text-ink",
          )}
        >
          Warm<span className={inverted ? "text-ember-300" : "text-ember-600"}>Connect</span>
        </span>
      ) : null}
    </span>
  );
}
