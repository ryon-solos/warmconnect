import { initials, cn } from "../../lib/utils";

const palettes = [
  "bg-[#E8DED0] text-[#6B5132]",
  "bg-[#DDE8EF] text-[#335C72]",
  "bg-[#F3DDD3] text-[#8C4A2E]",
  "bg-[#DCE8DF] text-[#35604A]",
  "bg-[#E6DFEE] text-[#594872]",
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
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-wide",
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
