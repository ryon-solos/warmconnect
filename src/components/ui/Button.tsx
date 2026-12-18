import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { cn } from "../../lib/utils";

export type ButtonVariant =
  | "primary"
  | "accent"
  | "outline"
  | "ghost"
  | "subtle"
  | "danger"
  | "inverse";
export type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  primary:
    "btn-shine border border-pine-800/70 bg-gradient-to-b from-pine-600 to-pine-800 text-white shadow-button hover:-translate-y-0.5 hover:from-pine-500 hover:to-pine-700 hover:shadow-button-hover",
  accent:
    "btn-shine border border-ember-800/60 bg-gradient-to-b from-ember-600 to-ember-800 text-white shadow-button-ember hover:-translate-y-0.5 hover:from-[#AE5F1D] hover:to-ember-700 hover:shadow-button-ember-hover",
  outline:
    "border border-ink/15 bg-gradient-to-b from-white to-cream/50 text-ink shadow-button-outline hover:-translate-y-0.5 hover:border-pine-600/40 hover:from-white hover:to-pine-50 hover:text-pine-700 hover:shadow-button-outline-hover",
  ghost:
    "border border-transparent text-ink-700 hover:bg-cream hover:text-pine-700 active:bg-sand/70",
  subtle:
    "border border-sand bg-gradient-to-b from-white to-cream text-ink shadow-paper hover:-translate-y-0.5 hover:border-ink/20 hover:to-cream/70 hover:shadow-soft",
  danger:
    "btn-shine border border-[#7A1A12]/50 bg-gradient-to-b from-[#B42318] to-[#8E1B13] text-white shadow-button-danger hover:-translate-y-0.5 hover:from-[#C22A1E] hover:to-[#99201A]",
  inverse:
    "btn-shine border border-white/70 bg-gradient-to-b from-white to-cream text-pine-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_0_rgba(8,31,23,0.45),0_10px_22px_-10px_rgba(0,0,0,0.45)] hover:-translate-y-0.5 hover:from-white hover:to-white hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_3px_0_rgba(8,31,23,0.4),0_16px_28px_-12px_rgba(0,0,0,0.45)]",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 rounded-lg px-4 text-[13px] gap-1.5",
  md: "h-11 rounded-xl px-5 text-sm gap-2",
  lg: "h-12 rounded-xl px-6 text-[15px] gap-2",
};

export function buttonStyles({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
} = {}) {
  return cn(
    "group/btn relative isolate inline-flex select-none items-center justify-center overflow-hidden whitespace-nowrap font-semibold tracking-[-0.005em] transition-[transform,box-shadow,background-color,border-color,color] duration-200 ease-out active:translate-y-[1px] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-700/40 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-45 disabled:saturate-50 disabled:shadow-none",
    variants[variant],
    sizes[size],
    fullWidth && "w-full",
    className,
  );
}

function ButtonIcon({
  children,
  position,
}: {
  children: ReactNode;
  position: "leading" | "trailing";
}) {
  return (
    <span
      className={cn(
        "relative z-[1] inline-flex shrink-0 items-center justify-center transition-transform duration-200 ease-out",
        position === "leading"
          ? "group-hover/btn:-rotate-6 group-hover/btn:scale-110 group-active/btn:scale-95"
          : "group-hover/btn:translate-x-0.5 group-active/btn:translate-x-0",
      )}
      aria-hidden="true"
    >
      {children}
    </span>
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  fullWidth,
  loading,
  leadingIcon,
  trailingIcon,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={buttonStyles({ variant, size, fullWidth, className })}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <Loader2 className="relative z-[1] h-4 w-4 animate-spin" aria-hidden="true" />
      ) : leadingIcon ? (
        <ButtonIcon position="leading">{leadingIcon}</ButtonIcon>
      ) : null}
      <span className="relative z-[1] inline-flex items-center">{children}</span>
      {!loading && trailingIcon ? (
        <ButtonIcon position="trailing">{trailingIcon}</ButtonIcon>
      ) : null}
    </button>
  );
}

interface ButtonLinkProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  children: ReactNode;
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  fullWidth,
  leadingIcon,
  trailingIcon,
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link className={buttonStyles({ variant, size, fullWidth, className })} {...props}>
      {leadingIcon ? <ButtonIcon position="leading">{leadingIcon}</ButtonIcon> : null}
      <span className="relative z-[1] inline-flex items-center">{children}</span>
      {trailingIcon ? <ButtonIcon position="trailing">{trailingIcon}</ButtonIcon> : null}
    </Link>
  );
}

interface ExternalButtonLinkProps {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
  className?: string;
}

export function ExternalButtonLink({
  href,
  variant = "primary",
  size = "md",
  children,
  className,
}: ExternalButtonLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={buttonStyles({ variant, size, className })}
    >
      <span className="relative z-[1] inline-flex items-center">{children}</span>
    </a>
  );
}
