import { cn } from "../../lib/utils";

export function Progress({
  value,
  tone = "ember",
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
    ember: "bg-ember-500",
    ice: "bg-ice-500",
    pine: "bg-pine-500",
    ink: "bg-ink",
  };
  return (
    <div
      className={cn(
        "w-full overflow-hidden rounded-sm border border-ink/25 bg-white",
        size === "sm" && "h-2",
        size === "md" && "h-3",
        className,
      )}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(safe)}
      aria-label={label ?? "Progress"}
    >
      <div
        className={cn("hatched h-full transition-[width] duration-500", tones[tone])}
        style={{ width: `${safe}%` }}
      />
    </div>
  );
}
