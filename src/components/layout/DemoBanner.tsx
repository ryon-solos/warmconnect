import { FlaskConical } from "lucide-react";
import { Link } from "react-router-dom";
import { ResetDemo } from "./ResetDemo";

export function DemoBanner() {
  return (
    <div className="border-b border-white/10 bg-ink text-[#F5EFE5]">
      <div className="mx-auto flex min-h-9 max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-1.5 text-center text-[10.5px] leading-4 sm:justify-between sm:text-left">
        <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
          <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.14em] text-ember-300">
            <FlaskConical className="h-3 w-3" aria-hidden="true" />
            Demo workspace
          </span>
          <span className="text-white/65">
            All people, campaigns and financial records are fictional sample data stored in your browser.
          </span>
          <Link
            to="/transparency#verification"
            className="font-semibold text-white/85 underline decoration-white/30 underline-offset-2 transition hover:text-white hover:decoration-white"
          >
            Learn more
          </Link>
        </p>
        <ResetDemo
          className="text-[10.5px] font-semibold text-white/70 underline decoration-white/25 underline-offset-2 transition hover:text-white hover:decoration-white"
        />
      </div>
    </div>
  );
}
