import { Link } from "react-router-dom";
import { ResetDemo } from "./ResetDemo";

export function DemoBanner() {
  return (
    <div className="border-b border-sand bg-cream">
      <div className="container-page flex min-h-9 flex-wrap items-center justify-center gap-x-3 gap-y-1 py-1.5 text-center text-[12px] leading-4 sm:justify-between sm:text-left">
        <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
          <span className="font-semibold text-ink">Demo workspace</span>
          <span className="text-ink-muted">
            — the people, campaigns and money here are made up, and they only live in your browser.
          </span>
          <Link
            to="/transparency#verification"
            className="font-semibold text-pine-700 underline underline-offset-2 transition hover:text-pine-600"
          >
            How we label things
          </Link>
        </p>
        <ResetDemo className="font-semibold text-ink-muted transition hover:text-ink" />
      </div>
    </div>
  );
}
