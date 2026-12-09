import type { DonationItem } from "../types";

export type PaymentProviderId = "stripe" | "paypal" | "adyen" | "razorpay" | "demo";

export type PaymentMethodId =
  | "card"
  | "wallet"
  | "bank"
  | "paypal"
  | "alipay"
  | "wechat"
  | "demo";

export interface PaymentMethodMeta {
  id: PaymentMethodId;
  label: string;
  description: string;
  note: string;
  available: boolean;
}

export interface PaymentIntentInput {
  amount: number;
  frequency: "one-time" | "monthly";
  purpose: string;
  campaignId: string | "general";
  donorEmail: string;
  method: PaymentMethodId;
  items?: DonationItem[];
}

export type PaymentOutcomeStatus = "succeeded" | "pending" | "failed";

export interface PaymentOutcome {
  status: PaymentOutcomeStatus;
  provider: PaymentProviderId;
  transactionId?: string;
  error?: string;
}

export interface PaymentAdapter {
  provider: PaymentProviderId;
  mode: "demo" | "live";
  supports: PaymentMethodId[];
  charge: (input: PaymentIntentInput) => Promise<PaymentOutcome>;
}

export function readEnv(value: string | undefined): string {
  return (value ?? "").trim();
}

export function transactionId(prefix: string): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
  return `${prefix}-${suffix}`;
}
