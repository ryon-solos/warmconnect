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
    <span className={cn("group inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-lg shadow-sm transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105",
          inverted
            ? "bg-white text-pine-700 shadow-[0_2px_0_rgba(8,31,23,0.35)]"
            : "bg-gradient-to-br from-pine-600 to-pine-800 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_0_#081F17]",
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
            "text-[21px] font-bold tracking-[-0.035em] transition-colors duration-200",
            inverted ? "text-white" : "text-ink group-hover:text-pine-700",
          )}
        >
          Warm
          <span className={inverted ? "text-ember-200" : "text-pine-700"}>Connect</span>
        </span>
      ) : null}
    </span>
  );
}
