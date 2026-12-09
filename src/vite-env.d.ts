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

  /** Google AdSense publisher id, e.g. ca-pub-1234567890123456. */
  readonly VITE_ADSENSE_CLIENT?: string;
  /** AdSense ad unit (slot) id. */
  readonly VITE_ADSENSE_SLOT?: string;
  /** Must be "true" before any ad unit is requested. */
  readonly VITE_ADS_ENABLED?: string;
  /** "granted" skips the on-page privacy choice (AdSense test mode only). */
  readonly VITE_ADS_CONSENT_DEFAULT?: "granted" | "denied";
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
