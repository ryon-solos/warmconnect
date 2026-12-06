import { Check, Clock, X } from "lucide-react";
import type { AssistanceRequest } from "../../types";
import { REQUEST_STATUS_META, REQUEST_STATUS_ORDER } from "../../lib/constants";
import { cn, formatDate, formatDateTime } from "../../lib/utils";

export function RequestProgress({ request }: { request: AssistanceRequest }) {
  if (request.status === "declined") {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-[#F2CFC9] bg-[#FDF5F3] px-4 py-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FBE9E7] text-[#B42318]">
          <X className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <p className="text-[12.5px] font-semibold text-[#8C231A]">Request declined</p>
          <p className="text-[11px] leading-5 text-[#A65A51]">{REQUEST_STATUS_META.declined.description}</p>
        </div>
      </div>
    );
  }

  const currentIndex = REQUEST_STATUS_ORDER.indexOf(request.status);

  return (
    <ol className="grid grid-cols-5 gap-1.5" aria-label="Request progress">
      {REQUEST_STATUS_ORDER.map((status, index) => {
        const complete = index < currentIndex;
        const current = index === currentIndex;
        return (
          <li key={status} className="min-w-0">
            <div
              className={cn(
                "h-1.5 rounded-full transition-colors",
                complete ? "bg-pine-500" : current ? "bg-ember-500" : "bg-sand",
              )}
              aria-hidden="true"
            />
            <div className="mt-2 flex items-start gap-1">
              {complete ? (
                <Check className="mt-0.5 h-3 w-3 shrink-0 text-pine-600" aria-hidden="true" />
              ) : current ? (
                <Clock className="mt-0.5 h-3 w-3 shrink-0 text-ember-500" aria-hidden="true" />
              ) : null}
              <span
                className={cn(
                  "text-[9.5px] font-semibold leading-[1.35] sm:text-[10.5px]",
                  complete ? "text-pine-600" : current ? "text-ink" : "text-ink-muted/70",
                )}
              >
                {REQUEST_STATUS_META[status].label}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function RequestTimeline({
  request,
  publicView = false,
}: {
  request: AssistanceRequest;
  publicView?: boolean;
}) {
  const events = request.timeline
    .filter((entry) => entry.status !== "note")
    .map((entry, index, list) => {
      const meta = entry.status === "note" ? null : REQUEST_STATUS_META[entry.status];
      const isLast = index === list.length - 1;
      return (
        <li key={`${entry.status}-${entry.at}-${index}`} className="relative flex gap-3 pb-4 last:pb-0">
          {!isLast ? (
            <span className="absolute bottom-0 left-[7px] top-4 w-px bg-sand" aria-hidden="true" />
          ) : null}
          <span
            className={cn(
              "relative z-10 mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full ring-4 ring-white",
              entry.status === "fulfilled"
                ? "bg-pine-500"
                : entry.status === "declined"
                  ? "bg-[#B42318]"
                  : isLast
                    ? "bg-ember-500"
                    : "bg-ink/25",
            )}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <p className="text-[12.5px] font-semibold text-ink">{meta?.label ?? "Update"}</p>
              <time className="text-[10.5px] text-ink-muted" dateTime={entry.at}>
                {formatDate(entry.at)}
              </time>
            </div>
            <p className="mt-0.5 text-[11.5px] leading-5 text-ink-muted">
              {publicView ? meta?.description : entry.note}
            </p>
            {!publicView && entry.by ? (
              <p className="mt-0.5 text-[10px] text-ink-muted/70">Updated by {entry.by}</p>
            ) : null}
          </div>
        </li>
      );
    });

  return <ol className="relative">{events}</ol>;
}

export function RequestMetaItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">{label}</dt>
      <dd className="mt-0.5 text-[12.5px] font-medium text-ink">{value}</dd>
    </div>
  );
}

export function LastUpdated({ iso }: { iso: string }) {
  return (
    <p className="text-[10.5px] text-ink-muted">
      Last updated <time dateTime={iso}>{formatDateTime(iso)}</time>
    </p>
  );
}
