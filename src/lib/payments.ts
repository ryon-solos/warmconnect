import { readEnv, type PaymentProviderId } from "./paymentTypes";

export const PAYMENT_PROVIDER_LABELS: Record<PaymentProviderId, string> = {
  stripe: "Stripe",
  paypal: "PayPal",
  adyen: "Adyen",
  razorpay: "Razorpay",
  demo: "Demo checkout (no provider connected)",
};

export function createPaymentConfig() {
  const provider = readEnv(import.meta.env.VITE_PAYMENT_PROVIDER).toLowerCase();
  const publicKey = readEnv(import.meta.env.VITE_PAYMENT_PUBLIC_KEY);
  const endpoint = readEnv(import.meta.env.VITE_PAYMENT_ENDPOINT);
  const available = provider !== "" && publicKey !== "" && endpoint !== "";
  return {
    provider,
    publicKey,
    endpoint,
    available,
  };
}

export const paymentConfig = createPaymentConfig();
