import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "../lib/utils";

type ToastTone = "success" | "error" | "info";

interface Toast {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface ToastContextValue {
  toast: (title: string, options?: { description?: string; tone?: ToastTone }) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const toneStyles: Record<ToastTone, string> = {
  success: "border-ink bg-paper text-ink",
  error: "border-ink bg-[#FDF3EC] text-ink",
  info: "border-ink bg-amber-50 text-ink",
};

const iconStyles: Record<ToastTone, string> = {
  success: "bg-pine-100 text-pine-600",
  error: "bg-[#FBE9E7] text-[#B42318]",
  info: "bg-ice-100 text-ice-600",
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const counter = useRef(0);
  const timers = useRef<number[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (title: string, options?: { description?: string; tone?: ToastTone }) => {
      counter.current += 1;
      const id = counter.current;
      const next: Toast = {
        id,
        title,
        description: options?.description,
        tone: options?.tone ?? "success",
      };
      setToasts((current) => [...current.slice(-2), next]);
      const timer = window.setTimeout(() => dismiss(id), 5200);
      timers.current.push(timer);
    },
    [dismiss],
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      toast,
      success: (title, description) => toast(title, { description, tone: "success" }),
      error: (title, description) => toast(title, { description, tone: "error" }),
      info: (title, description) => toast(title, { description, tone: "info" }),
    }),
    [toast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[90] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-end sm:pr-6"
        aria-live="polite"
        aria-atomic="false"
      >
        {toasts.map((item) => {
          const Icon =
            item.tone === "success" ? CheckCircle2 : item.tone === "error" ? XCircle : Info;
          return (
            <div
              key={item.id}
              className={cn(
                "pointer-events-auto flex w-full max-w-sm -rotate-[0.4deg] items-start gap-3 rounded-lg border-2 p-4 pr-3 shadow-lift animate-fade-up",
                toneStyles[item.tone],
              )}
              role={item.tone === "error" ? "alert" : "status"}
            >
              <span className={cn("mt-0.5 rounded-md border border-ink/20 p-1.5", iconStyles[item.tone])}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-5">{item.title}</p>
                {item.description ? (
                  <p className="mt-0.5 text-[13px] leading-5 text-ink-muted">{item.description}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="rounded-md p-1 text-ink-muted transition hover:bg-cream hover:text-ink"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context;
}
