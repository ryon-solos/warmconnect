import type { DatabaseState } from "../types";
import { createDemoDatabase } from "./seed";

export const STORAGE_KEY = "warmconnect.demo.v1";
const DEMO_VERSION = 1;

export function loadDatabase(): DatabaseState {
  if (typeof window === "undefined") return createDemoDatabase();

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDemoDatabase();
    const parsed = JSON.parse(raw) as DatabaseState;
    if (
      !parsed ||
      parsed.version !== DEMO_VERSION ||
      !Array.isArray(parsed.users) ||
      !Array.isArray(parsed.requests) ||
      !Array.isArray(parsed.campaigns) ||
      !Array.isArray(parsed.donations) ||
      !Array.isArray(parsed.volunteers) ||
      !Array.isArray(parsed.distributions) ||
      !Array.isArray(parsed.expenditures)
    ) {
      return createDemoDatabase();
    }
    return {
      ...parsed,
      activity: Array.isArray(parsed.activity) ? parsed.activity : [],
      organization: parsed.organization ?? createDemoDatabase().organization,
    };
  } catch {
    return createDemoDatabase();
  }
}

export function saveDatabase(db: DatabaseState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (error) {
    // A full or blocked storage quota should never crash the application.
    console.warn("WarmConnect could not persist demo data.", error);
  }
}

export function clearDatabase(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}
