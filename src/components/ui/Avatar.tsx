import { initials, cn } from "../../lib/utils";

const palettes = [
  "bg-[#EEF1EC] text-[#3F5A48]",
  "bg-[#E9EFF3] text-[#3B5B6E]",
  "bg-[#F5EDE4] text-[#7A5738]",
  "bg-[#E7F1EA] text-[#2F6349]",
  "bg-[#EEEAF3] text-[#5A4C6E]",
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
