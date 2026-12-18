import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  action,
  eyebrow,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sand pb-5">
      <div className="max-w-2xl">
        {eyebrow ? <p className="eyebrow mb-2">{eyebrow}</p> : null}
        <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink">
          {title}
        </h1>
        <span
          className="mt-3 block h-1 w-14 rounded-full bg-gradient-to-r from-ember-500 via-ember-400 to-pine-600"
          aria-hidden="true"
        />
        {description ? <p className="mt-3 text-[15px] leading-6 text-ink-600">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
