import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { ShieldX } from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { ROLE_LABELS } from "../../lib/constants";
import { roleHomePath } from "../../lib/utils";
import type { Role } from "../../types";
import { ButtonLink, DemoBadge } from "../ui";

export function RequireAuth({ children }: { children: ReactNode }) {
  const { currentUser } = useStore();
  const location = useLocation();

  if (!currentUser) {
    return (
      <Navigate
        to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  }
  return <>{children}</>;
}

export function RequireRole({
  roles,
  children,
  workspaceLabel,
}: {
  roles: Role[];
  children: ReactNode;
  workspaceLabel?: string;
}) {
  const { currentUser } = useStore();
  const location = useLocation();

  if (!currentUser) {
    return (
      <Navigate
        to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  }

  if (!roles.includes(currentUser.role)) {
    const home = roleHomePath(currentUser.role);
    const label = workspaceLabel ?? "workspace";
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <div className="w-full max-w-md rounded-2xl border border-sand bg-white p-8 text-center shadow-soft">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-md bg-[#FDF0EE] text-[#B42318]">
            <ShieldX className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-2xl font-semibold text-ink">
            {label} access required
          </h1>
          <p className="mt-2 text-sm leading-6 text-ink-muted">
            Your account is signed in as {ROLE_LABELS[currentUser.role].toLowerCase()}. This
            workspace is protected by role-based access control and cannot be unlocked by changing
            the URL.
          </p>
          <div className="mt-4 flex justify-center">
            <DemoBadge label="Demo permission check" />
          </div>
          <div className="mt-6 flex flex-col gap-2">
            <ButtonLink to={home} size="md">
              Go to your workspace
            </ButtonLink>
            <ButtonLink to="/" variant="ghost" size="md">
              Return to the homepage
            </ButtonLink>
          </div>
          <p className="mt-5 text-[11px] leading-5 text-ink-muted">
            Need a different role? Sign out and use the demo credentials shown on the login page.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
