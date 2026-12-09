import type {
  PaymentAdapter,
  PaymentIntentInput,
  PaymentMethodId,
  PaymentMethodMeta,
  PaymentOutcome,
  PaymentProviderId,
} from "./paymentTypes";
import { transactionId } from "./paymentTypes";
import { paymentConfig } from "./payments";
import { isLive } from "./deployment";

/**
 * Payment adapters implement the same `PaymentAdapter` contract.
 *
 * - `demoAdapter` simulates a provider result locally so the prototype can be
 *   explored without a merchant account. It never touches a real payment network.
 * - `hostedAdapter` forwards the checkout to a server endpoint that creates the
 *   payment with the configured provider (Stripe, PayPal, Adyen or Razorpay).
 *
 * Secrets belong on that server; this browser bundle only ever receives the
 * public key and the create-checkout endpoint from the environment.
 */

function settlesImmediately(input: PaymentIntentInput): boolean {
  return input.method === "card" || input.method === "wallet" || input.method === "demo";
}

export const demoAdapter: PaymentAdapter = {
  provider: "demo",
  mode: "demo",
  supports: ["card", "wallet", "bank", "paypal", "alipay", "wechat", "demo"],
  async charge(input) {
    await new Promise((resolve) => setTimeout(resolve, 1400));
    return {
      status: settlesImmediately(input) ? "succeeded" : "pending",
      provider: "demo",
      transactionId: transactionId(input.method === "demo" ? "DEMO" : input.method.toUpperCase()),
    };
  },
};

export const hostedAdapter: PaymentAdapter = {
  provider: (paymentConfig.provider || "stripe") as PaymentProviderId,
  mode: "live",
  supports: ["card", "wallet", "bank", "paypal", "alipay", "wechat"],
  async charge(input): Promise<PaymentOutcome> {
    try {
      const response = await fetch(paymentConfig.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${paymentConfig.publicKey}`,
        },
        body: JSON.stringify(input),
      });
      if (!response.ok) {
        return {
          status: "failed",
          provider: this.provider,
          error: `The payment provider responded with ${response.status}.`,
        };
      }
      const body = (await response.json()) as { status?: string; id?: string; error?: string };
      const status =
        body.status === "succeeded" || body.status === "pending" || body.status === "failed"
          ? body.status
          : "pending";
      return { status, provider: this.provider, transactionId: body.id, error: body.error };
    } catch {
      return {
        status: "failed",
        provider: this.provider,
        error: "We could not reach the payment service. Check your connection and try again.",
      };
    }
  },
};

export function activeAdapter(): PaymentAdapter {
  return isLive && paymentConfig.available ? hostedAdapter : demoAdapter;
}

export function methodOptions(): PaymentMethodMeta[] {
  const wallet = isLive
    ? "Apple Pay / Google Pay appears inside the hosted checkout where the provider supports it."
    : "Simulated wallet approval — no Apple Pay or Google Pay sheet opens.";
  const options: PaymentMethodMeta[] = [
    {
      id: "card",
      label: "Credit or debit card",
      description: "Visa, Mastercard, American Express and Discover.",
      note: isLive ? "Processed by the payment provider." : "Demo form — use any test number.",
      available: true,
    },
    {
      id: "wallet",
      label: "Digital wallet",
      description: "Apple Pay or Google Pay on a supported device.",
      note: wallet,
      available: true,
    },
    {
      id: "bank",
      label: "Bank transfer",
      description: "Pay by direct bank debit with a reference we can match.",
      note: isLive ? "Settles once the bank confirms." : "Recorded as pending until settled.",
      available: true,
    },
    {
      id: "paypal",
      label: "PayPal",
      description: "Sign in to PayPal and approve the contribution.",
      note: isLive ? "Redirects to PayPal." : "Simulated approval.",
      available: true,
    },
  ];
  if (isLive && paymentConfig.available) {
    options.push(
      {
        id: "alipay",
        label: "Alipay",
        description: "Scan a QR code in the Alipay app.",
        note: "Settles once approved in Alipay.",
        available: true,
      },
      {
        id: "wechat",
        label: "WeChat Pay",
        description: "Complete the payment inside WeChat.",
        note: "Settles once approved in WeChat.",
        available: true,
      },
    );
  }
  if (!isLive) {
    options.push({
      id: "demo",
      label: "Demo test mode",
      description: "Skip the form and record a completed sample contribution.",
      note: "Completes instantly.",
      available: true,
    });
  }
  return options;
}

export function isMethodAvailable(method: PaymentMethodId): boolean {
  return methodOptions().some((option) => option.id === method && option.available);
}
