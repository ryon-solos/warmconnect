import { Compass, HeartHandshake, Home } from "lucide-react";
import { Link } from "react-router-dom";
import { BrandMark } from "../components/layout/BrandMark";
import { ButtonLink, DemoBadge } from "../components/ui";

export function NotFoundPage() {
  return (
    <div className="bg-hero-mesh flex min-h-screen flex-col">
      <header className="container-page flex h-20 items-center justify-between">
        <Link to="/" aria-label="WarmConnect home">
          <BrandMark />
        </Link>
        <DemoBadge label="Demo workspace" />
      </header>
      <main className="container-page flex flex-1 items-center justify-center py-16">
        <div className="w-full max-w-lg text-center">
          <div className="relative mx-auto flex h-40 w-40 items-center justify-center rounded-full bg-gradient-to-br from-cream via-white to-ember-50 shadow-soft ring-1 ring-sand">
            <div className="absolute inset-0 animate-pulse-ring rounded-full bg-ember-200/40" aria-hidden="true" />
            <div className="absolute inset-3 rounded-full border border-sand" aria-hidden="true" />
            <div className="relative text-center">
              <p className="text-[52px] font-semibold leading-none tracking-[-0.04em] text-ink">404</p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-ember-600">Cold trail</p>
            </div>
          </div>
          <h1 className="mt-6 text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
            This page has <span className="text-gradient-warm">wandered off.</span>
          </h1>
          <p className="mx-auto mt-3 max-w-md text-[13.5px] leading-7 text-ink-muted">
            The page you're looking for doesn't exist in this demo workspace. Let's get you back
            somewhere warm.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
            <ButtonLink to="/" leadingIcon={<Home className="h-4 w-4" aria-hidden="true" />}>
              Return home
            </ButtonLink>
            <ButtonLink to="/campaigns" variant="outline" leadingIcon={<Compass className="h-4 w-4" aria-hidden="true" />}>
              Explore campaigns
            </ButtonLink>
          </div>
          <Link
            to="/organizers/apply"
            className="group mt-6 inline-flex items-center gap-1.5 rounded-full border border-transparent px-3 py-1.5 text-[12px] font-semibold text-ink-muted transition duration-200 hover:border-sand hover:bg-white hover:text-pine-700 hover:shadow-paper"
          >
            <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
            Run a winter drive? Apply as an organizer.
          </Link>
        </div>
      </main>
      <footer className="pb-6 text-center text-[10.5px] text-ink-muted">
        WarmConnect demo · all data is fictional and stored in your browser.
      </footer>
    </div>
  );
}
