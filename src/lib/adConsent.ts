/**
 * Consent gate for advertising. Google requires a certified consent management
 * platform (or equivalent) before serving ads to visitors in the EEA, the UK
 * and Switzerland.
 *
 * `VITE_ADS_CONSENT_DEFAULT=granted` suits AdSense *test* mode only; production
 * traffic should answer the on-page choice (or a CMP) first.
 */

export type AdConsent = "unknown" | "granted" | "denied";

const KEY = "warmconnect.ads-consent.v1";

export const CONSENT_EVENT = "warmconnect:ads-consent";

export function grantedByDefault(): boolean {
  return String(import.meta.env.VITE_ADS_CONSENT_DEFAULT ?? "").trim().toLowerCase() === "granted";
}

export function readAdConsent(): AdConsent {
  if (grantedByDefault()) return "granted";
  try {
    const value = window.localStorage.getItem(KEY);
    return value === "granted" || value === "denied" ? value : "unknown";
  } catch {
    return "unknown";
  }
}

export function writeAdConsent(value: Exclude<AdConsent, "unknown">): void {
  try {
    window.localStorage.setItem(KEY, value);
  } catch {
    // Blocked storage only means the choice is asked again next visit.
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

export function subscribeToConsent(listener: () => void): () => void {
  window.addEventListener(CONSENT_EVENT, listener);
  return () => window.removeEventListener(CONSENT_EVENT, listener);
}

export function openConsentRevocation(): boolean {
  const api = window.googlefc;
  if (!api?.showRevocationMessage) return false;
  try {
    api.showRevocationMessage();
    return true;
  } catch {
    return false;
  }
}

declare global {
  interface Window {
    googlefc?: {
      showRevocationMessage?: () => void;
    };
  }
}

