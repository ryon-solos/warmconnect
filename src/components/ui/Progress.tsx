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
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-sand", size === "sm" && "h-1", size === "md" && "h-2", className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(safe)}
      aria-label={label ?? "Progress"}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-700", tones[tone])}
        style={{ width: `${safe}%` }}
      />
    </div>
  );
}
