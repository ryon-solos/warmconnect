import { Link } from "react-router-dom";
import { ResetDemo } from "./ResetDemo";

export function DemoBanner() {
  return (
    <div className="border-b-2 border-dashed border-ink/40 bg-amber-100 text-ink">
      <div className="container-page flex min-h-9 flex-wrap items-center justify-center gap-x-3 gap-y-1 py-1.5 text-center text-[12px] leading-4 sm:justify-between sm:text-left">
        <p className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5">
          <span className="-rotate-1 font-hand text-[18px] font-bold leading-none text-ember-700">
            this is a demo —
          </span>
          <span className="text-ink-600">
            the people, campaigns and money here are made up, and they only live in your browser.
          </span>
          <Link
            to="/transparency#verification"
            className="font-semibold text-ink underline decoration-ember-500 decoration-2 underline-offset-2 transition hover:text-ember-700"
          >
            how we label things
          </Link>
        </p>
        <ResetDemo className="font-semibold text-ink-600 underline decoration-dotted underline-offset-2 transition hover:text-ink" />
      </div>
    </div>
  );
}
