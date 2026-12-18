export interface CheckoutDraft {
  donorName: string;
  donorEmail: string;
  amount: number;
  frequency: "one-time" | "monthly";
  destination: "campaign" | "direct";
  campaignId?: string;
  purpose: string;
}

const KEY = "warmconnect.checkout-draft.v1";

export function isCheckoutDraft(value: unknown): value is CheckoutDraft {
  if (!value || typeof value !== "object") return false;
  const draft = value as Record<string, unknown>;
  return (
    typeof draft.donorName === "string" &&
    draft.donorName.trim().length >= 2 &&
    typeof draft.donorEmail === "string" &&
    draft.donorEmail.includes("@") &&
    typeof draft.amount === "number" &&
    Number.isFinite(draft.amount) &&
    draft.amount >= 5 &&
    (draft.frequency === "one-time" || draft.frequency === "monthly") &&
    (draft.destination === "campaign" || draft.destination === "direct") &&
    (draft.destination === "direct" ||
      (typeof draft.campaignId === "string" && draft.campaignId.length > 0)) &&
    typeof draft.purpose === "string"
  );
}

export function saveCheckoutDraft(draft: CheckoutDraft): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // A blocked sessionStorage should not prevent the checkout from opening.
  }
}

export function loadCheckoutDraft(): CheckoutDraft | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isCheckoutDraft(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function clearCheckoutDraft(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Ignore blocked storage.
  }
}
