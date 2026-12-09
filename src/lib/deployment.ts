/**
 * Shared deployment mode. `demo` runs entirely in the browser with seeded data and
 * simulated checkouts. `live` is switched on only when a real backend and payment
 * provider are configured through environment variables.
 */
export const deploymentMode: "demo" | "live" =
  import.meta.env.VITE_DEPLOYMENT_MODE === "live" ? "live" : "demo";

export const isLive = deploymentMode === "live";

export function readEnv(value: string | undefined): string {
  return (value ?? "").trim();
}

export function readFlag(value: string | undefined): boolean {
  return readEnv(value).toLowerCase() === "true";
}
export function isDemoMode(): boolean {
  return deploymentMode === "demo";
}
