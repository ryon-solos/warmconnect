import type { AutomationSettings, DatabaseState } from "../types";
import { createDemoDatabase } from "./seed";

export const STORAGE_KEY = "warmconnect.demo.v1";
const DEMO_VERSION = 2;

const defaultAutomation = (): AutomationSettings => ({
  enabled: true,
  autoDispatch: true,
  autoRiskScreening: true,
  matchRadiusKm: 60,
  singlePaymentLimit: 250,
  highRiskScore: 50,
  updatedAt: new Date().toISOString(),
});

/**
 * Normalises older demo workspaces so new automation fields can be added
 * without throwing away a visitor's existing local demo data.
 */
export function normalizeDatabase(parsed: Partial<DatabaseState> | null | undefined): DatabaseState | null {
  if (
    !parsed ||
    (parsed.version !== 1 && parsed.version !== 2) ||
    !Array.isArray(parsed.users) ||
    !Array.isArray(parsed.requests) ||
    !Array.isArray(parsed.campaigns) ||
    !Array.isArray(parsed.donations) ||
    !Array.isArray(parsed.volunteers) ||
    !Array.isArray(parsed.distributions) ||
    !Array.isArray(parsed.expenditures)
  ) {
    return null;
  }
  const defaults = defaultAutomation();
  const automation: AutomationSettings = {
    ...defaults,
    ...(parsed.automation ?? {}),
    updatedAt: parsed.automation?.updatedAt ?? defaults.updatedAt,
  };
  const demo = createDemoDatabase();
  const legacyPayments = demo.fundPayments.filter(
    (payment) =>
      (payment.campaignId === "general" ||
        parsed.campaigns?.some((campaign) => campaign.id === payment.campaignId)) &&
      parsed.volunteers?.some((volunteer) => volunteer.id === payment.volunteerId),
  );
  return {
    ...(parsed as DatabaseState),
    version: DEMO_VERSION,
    activity: Array.isArray(parsed.activity) ? parsed.activity : [],
    organization: parsed.organization ?? demo.organization,
    automation,
    notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
    dispatches: Array.isArray(parsed.dispatches) ? parsed.dispatches : [],
    fundPayments: Array.isArray(parsed.fundPayments) ? parsed.fundPayments : legacyPayments,
  };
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
    // A full or blocked storage quota should never crash the application.
    console.warn("WarmConnect could not persist demo data.", error);
  }
}

export function clearDatabase(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}
