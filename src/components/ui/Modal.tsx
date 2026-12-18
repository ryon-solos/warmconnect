import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "../../lib/utils";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}

const widths = {
  sm: "max-w-md",
  md: "max-w-xl",
  lg: "max-w-3xl",
  xl: "max-w-5xl",
};

export function Modal({ open, onClose, title, description, children, footer, size = "md" }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const previousFocus = document.activeElement as HTMLElement | null;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
      if (event.key !== "Tab") return;
      const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    window.setTimeout(() => {
      const focusTarget = panelRef.current?.querySelector<HTMLElement>(
        "input, select, textarea, button",
      );
      focusTarget?.focus();
    }, 60);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex animate-fade-in items-end justify-center overflow-y-auto bg-ink/50 p-0 backdrop-blur-sm sm:items-start sm:p-6 sm:pt-[8vh]">
      <button
        type="button"
        className="absolute inset-0 h-full w-full cursor-default"
        onClick={onClose}
        aria-label="Close dialog"
        tabIndex={-1}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className={cn(
          "relative z-10 max-h-[92vh] w-full animate-scale-in overflow-y-auto rounded-t-2xl border border-ink/10 bg-white shadow-lift sm:rounded-2xl",
          widths[size],
        )}
      >
        <div className="h-1 bg-gradient-to-r from-pine-600 via-ember-400 to-sky-400" aria-hidden="true" />
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-sand bg-gradient-to-r from-white via-white to-ember-50/50 px-5 py-4 sm:px-6">
          <div>
            <h2 id={titleId} className="text-[20px] font-semibold tracking-[-0.02em] text-ink">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="mt-1 text-[13px] leading-5 text-ink-muted">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="group rounded-full border border-sand bg-white p-1.5 text-ink-muted shadow-paper transition hover:border-ink/20 hover:bg-cream hover:text-ink"
            aria-label="Close"
          >
            <X
              className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90"
              aria-hidden="true"
            />
          </button>
        </div>
        <div className="px-5 py-5 sm:px-6">{children}</div>
        {footer ? (
          <div className="sticky bottom-0 border-t border-sand bg-gradient-to-t from-cream/60 to-white px-5 py-4 sm:px-6">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
