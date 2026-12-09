/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;

  /** "live" switches the payment checkout to the configured provider. */
  readonly VITE_DEPLOYMENT_MODE?: "demo" | "live";

  /** Payment provider: stripe | paypal | adyen | razorpay. */
  readonly VITE_PAYMENT_PROVIDER?: string;
  /** Publishable key only — secrets stay on the checkout server. */
  readonly VITE_PAYMENT_PUBLIC_KEY?: string;
  /** Server endpoint that creates the provider checkout session. */
  readonly VITE_PAYMENT_ENDPOINT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
