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
  success: "border-pine-200/80 bg-gradient-to-br from-white to-pine-50/70 text-ink",
  error: "border-[#F3CBC5] bg-gradient-to-br from-white to-[#FDF3F1] text-ink",
  info: "border-sky-200/80 bg-gradient-to-br from-white to-sky-50/70 text-ink",
};

const iconStyles: Record<ToastTone, string> = {
  success: "bg-gradient-to-br from-pine-100 to-pine-200/80 text-pine-700 ring-pine-200",
  error: "bg-gradient-to-br from-[#FBE1DD] to-[#F7CEC8] text-[#A32A1C] ring-[#F3CBC5]",
  info: "bg-gradient-to-br from-sky-100 to-sky-200/80 text-sky-700 ring-sky-200",
};

const accentStyles: Record<ToastTone, string> = {
  success: "bg-gradient-to-b from-pine-400 to-pine-700",
  error: "bg-gradient-to-b from-[#E45B4E] to-[#A32A1C]",
  info: "bg-gradient-to-b from-sky-300 to-sky-600",
};

const timerStyles: Record<ToastTone, string> = {
  success: "bg-pine-500/60",
  error: "bg-[#D14538]/60",
  info: "bg-sky-500/60",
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
                "pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-xl border p-4 pl-5 pr-3 shadow-lift animate-toast-in",
                toneStyles[item.tone],
              )}
              role={item.tone === "error" ? "alert" : "status"}
            >
              <span
                className={cn("absolute inset-y-0 left-0 w-1", accentStyles[item.tone])}
                aria-hidden="true"
              />
              <span
                className={cn(
                  "mt-0.5 flex h-8 w-8 shrink-0 animate-pop items-center justify-center rounded-lg shadow-sm ring-1",
                  iconStyles[item.tone],
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-5">{item.title}</p>
                {item.description ? (
                  <p className="mt-0.5 text-[13px] leading-5 text-ink-600">{item.description}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="group rounded-full border border-transparent p-1 text-ink-muted transition duration-200 hover:border-ink/10 hover:bg-white hover:text-ink active:scale-90"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" aria-hidden="true" />
              </button>
              <span
                className={cn(
                  "pointer-events-none absolute bottom-0 left-0 h-0.5 animate-toast-timer",
                  timerStyles[item.tone],
                )}
                aria-hidden="true"
              />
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
