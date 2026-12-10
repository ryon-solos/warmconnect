import { cn } from "../../lib/utils";

/**
 * Hand-drawn-feeling mark: a little house with a warm sun for a door,
 * stamped onto a slightly askew square. Deliberately not a perfect logo grid.
 */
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
          "flex h-9 w-9 -rotate-3 items-center justify-center rounded-[5px] border-2 shadow-hard-sm",
          inverted ? "border-cream bg-cream text-ink" : "border-ink bg-ember-500 text-paper",
        )}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="h-[24px] w-[24px]" fill="none">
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
            "font-display text-[22px] font-bold tracking-[-0.01em]",
            inverted ? "text-cream" : "text-ink",
          )}
        >
          Warm
          <span className={cn("italic", inverted ? "text-amber-200" : "text-ember-600")}>Connect</span>
        </span>
      ) : null}
    </span>
  );
}
