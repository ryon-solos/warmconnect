import { initials, cn } from "../../lib/utils";

const palettes = [
  "bg-gradient-to-br from-pine-100 to-pine-200 text-pine-700",
  "bg-gradient-to-br from-sky-100 to-sky-200 text-sky-700",
  "bg-gradient-to-br from-ember-100 to-ember-200 text-ember-700",
  "bg-gradient-to-br from-gold-100 to-gold-200 text-gold-700",
  "bg-gradient-to-br from-berry-100 to-berry-200 text-berry-700",
];

export function Avatar({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const index = name.charCodeAt(0) % palettes.length;
  const sizes = {
    sm: "h-8 w-8 text-[11px]",
    md: "h-10 w-10 text-xs",
    lg: "h-12 w-12 text-sm",
  };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-wide shadow-sm ring-2 ring-white",
        palettes[index],
        sizes[size],
        className,
      )}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
