import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { AlertCircle, ChevronDown } from "lucide-react";
import { cn } from "../../lib/utils";

interface FieldShellProps {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}

function FieldShell({
  id,
  label,
  required,
  error,
  hint,
  optional,
  children,
  className,
}: FieldShellProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="flex items-baseline justify-between gap-2 text-[13px] font-semibold text-ink">
        <span>
          {label}
          {required ? <span className="ml-0.5 text-ember-600" aria-hidden="true">*</span> : null}
        </span>
        {optional ? <span className="text-[11px] font-normal text-ink-muted">Optional</span> : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="flex items-start gap-1.5 text-[12px] font-medium text-[#B42318]">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[12px] leading-snug text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const controlClass =
  "w-full rounded-xl border bg-white px-3.5 text-[15px] text-ink shadow-[inset_0_1px_2px_rgba(20,32,27,0.04)] outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-ink-muted/60 hover:border-ink/25 focus:border-pine-600 focus:bg-white focus:shadow-none focus:ring-4 focus:ring-pine-700/10 disabled:cursor-not-allowed disabled:bg-cream disabled:opacity-70";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
}

export function Input({
  label,
  error,
  hint,
  optional,
  id: providedId,
  className,
  required,
  ...props
}: InputProps) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  return (
    <FieldShell id={id} label={label} required={required} optional={optional} error={error} hint={hint}>
      <input
        id={id}
        className={cn(
          controlClass,
          "h-11",
          error ? "border-[#B42318]" : "border-ink/15",
          className,
        )}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        required={required}
        {...props}
      />
    </FieldShell>
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
}

export function Textarea({
  label,
  error,
  hint,
  optional,
  id: providedId,
  className,
  required,
  ...props
}: TextareaProps) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  return (
    <FieldShell id={id} label={label} required={required} optional={optional} error={error} hint={hint}>
      <textarea
        id={id}
        className={cn(
          controlClass,
          "min-h-[116px] resize-y py-3 leading-6",
          error ? "border-[#B42318]" : "border-ink/15",
          className,
        )}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        required={required}
        {...props}
      />
    </FieldShell>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  children: ReactNode;
}

export function Select({
  label,
  error,
  hint,
  optional,
  id: providedId,
  className,
  children,
  required,
  ...props
}: SelectProps) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  return (
    <FieldShell id={id} label={label} required={required} optional={optional} error={error} hint={hint}>
      <div className="group relative">
        <select
          id={id}
          className={cn(
            controlClass,
            "h-11 appearance-none pr-10",
            error ? "border-[#B42318]" : "border-ink/15",
            className,
          )}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          required={required}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted transition-transform duration-200 group-focus-within:scale-110 group-focus-within:text-pine-700"
          aria-hidden="true"
        />
      </div>
    </FieldShell>
  );
}

export function Checkbox({
  id: providedId,
  label,
  description,
  error,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: ReactNode;
  description?: string;
  error?: string;
}) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  return (
    <div>
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          id={id}
          className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded-[4px] border-ink/30 accent-pine-700 shadow-sm focus:ring-2 focus:ring-pine-700/30"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          {...props}
        />
        <div className="min-w-0">
          <label htmlFor={id} className="cursor-pointer text-[13px] leading-5 text-ink-700">
            {label}
          </label>
          {description ? <p className="mt-0.5 text-[12px] leading-5 text-ink-muted">{description}</p> : null}
        </div>
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1 flex items-center gap-1.5 text-[12px] font-medium text-[#B42318]">
          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function FormSection({
  title,
  description,
  children,
  step,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  step?: string;
}) {
  return (
    <section className="border-t border-sand py-6 first:border-t-0 first:pt-0">
      <div className="mb-4 flex items-start gap-3">
        {step ? (
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-pine-800/50 bg-gradient-to-br from-pine-600 to-pine-800 font-mono text-[11px] font-semibold leading-none text-white shadow-button">
            {step.padStart(2, "0")}
          </span>
        ) : null}
        <div>
          <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-ink">{title}</h2>
          {description ? <p className="mt-1 text-[13px] leading-5 text-ink-muted">{description}</p> : null}
        </div>
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}
