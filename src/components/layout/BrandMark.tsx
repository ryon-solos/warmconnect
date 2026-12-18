import { cn } from "../../lib/utils";

/** Flat, modern mark: rounded forest tile with a simple house glyph. */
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
          "flex h-9 w-9 items-center justify-center rounded-lg",
          inverted ? "bg-white text-pine-700" : "bg-pine-700 text-white",
        )}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="h-[21px] w-[21px]" fill="none">
          <path
            d="M7 15.5 16 7l9 8.5"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M9.5 14v10h13V14"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="19.5" r="2.6" stroke="currentColor" strokeWidth="2" />
        </svg>
      </span>
      {showWordmark ? (
        <span
          className={cn(
            "text-[21px] font-bold tracking-[-0.035em]",
            inverted ? "text-white" : "text-ink",
          )}
        >
          Warm
          <span className={inverted ? "text-white/80" : "text-pine-700"}>Connect</span>
        </span>
      ) : null}
    </span>
  );
}
