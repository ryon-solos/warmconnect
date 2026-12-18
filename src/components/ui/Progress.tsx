import { cn } from "../../lib/utils";

export function Progress({
  value,
  tone = "pine",
  size = "md",
  label,
  className,
}: {
  value: number;
  tone?: "ember" | "ice" | "pine" | "ink";
  size?: "sm" | "md";
  label?: string;
  className?: string;
}) {
  const safe = Math.min(100, Math.max(0, value));
  const tones = {
    ember: "bg-gradient-to-r from-ember-400 via-ember-500 to-ember-600",
    ice: "bg-gradient-to-r from-sky-300 via-sky-400 to-sky-600",
    pine: "bg-gradient-to-r from-pine-400 via-pine-500 to-pine-700",
    ink: "bg-gradient-to-r from-ink-600 to-ink",
  };
  return (
    <div
      className={cn(
        "w-full overflow-hidden rounded-full bg-sand/70 shadow-[inset_0_1px_2px_rgba(20,32,27,0.12)] ring-1 ring-inset ring-ink/5",
        size === "sm" && "h-1.5",
        size === "md" && "h-2",
        className,
      )}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(safe)}
      aria-label={label ?? "Progress"}
    >
      <div
        className={cn(
          "progress-shimmer relative h-full overflow-hidden rounded-full transition-[width] duration-700 ease-out",
          tones[tone],
        )}
        style={{ width: `${safe}%` }}
      />
    </div>
  );
}
