import { Link } from "react-router-dom";
import { ResetDemo } from "./ResetDemo";

export function DemoBanner() {
  return (
    <div className="border-b border-sand bg-gradient-to-r from-cream via-ember-50/60 to-pine-50/60">
      <div className="container-page flex min-h-9 flex-wrap items-center justify-center gap-x-3 gap-y-1 py-1.5 text-center text-[12px] leading-4 sm:justify-between sm:text-left">
        <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-ember-500" aria-hidden="true" />
            Demo workspace
          </span>
          <span className="text-ink-muted">
            — the people, campaigns and money here are made up, and they only live in your browser.
          </span>
          <Link
            to="/transparency#verification"
            className="font-semibold text-pine-700 underline decoration-ember-300 underline-offset-2 transition hover:text-ember-700"
          >
            How we label things
          </Link>
        </p>
        <ResetDemo className="font-semibold text-ink-muted transition hover:text-ink" />
      </div>
    </div>
  );
}
