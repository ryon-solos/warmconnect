export function isValidUpiId(value: string): boolean {
  return /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z][a-zA-Z0-9.]{1,32}$/.test(value.trim());
}

export function buildUpiUri({
  upiId,
  payeeName,
  amount,
  note,
}: {
  upiId: string;
  payeeName: string;
  amount: number;
  note: string;
}): string {
  const params = new URLSearchParams({
    pa: upiId.trim(),
    pn: payeeName.trim().slice(0, 60),
    am: amount.toFixed(2),
    cu: "INR",
    tn: note.trim().slice(0, 60),
  });
  return `upi://pay?${params.toString()}`;
}

declare global {
  interface Window {
    AndroidField?: {
      notify?: (title: string, body: string) => void;
      openUpi?: (uri: string) => void;
    };
  }
}

/** True when the native Android wrapper handled the UPI intent. */
export function openNativeUpi(uri: string): boolean {
  const bridge = typeof window !== "undefined" ? window.AndroidField : undefined;
  if (bridge?.openUpi) {
    bridge.openUpi(uri);
    return true;
  }
  return false;
}

export function sendNativeNotification(title: string, body: string): boolean {
  const bridge = typeof window !== "undefined" ? window.AndroidField : undefined;
  if (bridge?.notify) {
    bridge.notify(title, body);
    return true;
  }
  return false;
}
