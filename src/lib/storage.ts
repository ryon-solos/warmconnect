import type { DatabaseState } from "../types";
import { createDemoDatabase } from "./seed";

export const STORAGE_KEY = "warmconnect.demo.v1";
export const DEMO_VERSION = 3;

function isV3Database(value: unknown): value is DatabaseState {
  if (!value || typeof value !== "object") return false;
  const db = value as Partial<DatabaseState>;
  return (
    db.version === DEMO_VERSION &&
    Array.isArray(db.users) &&
    Array.isArray(db.campaigns) &&
    Array.isArray(db.donations) &&
    Array.isArray(db.volunteerApplications) &&
    Array.isArray(db.poolEntries) &&
    Array.isArray(db.advertisers) &&
    Array.isArray(db.walletEntries) &&
    Array.isArray(db.adPools) &&
    Array.isArray(db.ads) &&
    Array.isArray(db.adViews) &&
    Array.isArray(db.organizerApplications) &&
    Array.isArray(db.vettedOrganizations) &&
    Array.isArray(db.directGrants) &&
    Array.isArray(db.activity) &&
    Array.isArray(db.notifications)
  );
}

/**
 * v3 replaces removed v1/v2 entities (assistance requests, a standalone
 * volunteer directory, dispatches and payouts). Older demo workspaces are
 * therefore replaced with a fresh v3 seed rather than partially migrated.
 */
export function normalizeDatabase(parsed: Partial<DatabaseState> | null | undefined): DatabaseState | null {
  if (!isV3Database(parsed)) return null;
  return parsed;
}

export function loadDatabase(): DatabaseState {
  if (typeof window === "undefined") return createDemoDatabase();

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDemoDatabase();
    const parsed = JSON.parse(raw) as Partial<DatabaseState>;
    return normalizeDatabase(parsed) ?? createDemoDatabase();
  } catch {
    return createDemoDatabase();
  }
}

export function saveDatabase(db: DatabaseState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (error) {
    console.warn("WarmConnect could not persist demo data.", error);
  }
}

export function clearDatabase(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}
