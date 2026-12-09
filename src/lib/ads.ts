import { readEnv, readFlag } from "./deployment";

const client = readEnv(import.meta.env.VITE_ADSENSE_CLIENT);
const slot = readEnv(import.meta.env.VITE_ADSENSE_SLOT);

/**
 * Google AdSense is enabled only when a publisher client id, an ad slot and the
 * explicit `VITE_ADS_ENABLED=true` switch are present. An invalid or empty client
 * id falls back to the illustrative placement so the page still works.
 */
export const adsense = {
  client,
  slot,
  configured: /^ca-pub-\d{16}$/.test(client) && slot.length > 0,
  enabled: readFlag(import.meta.env.VITE_ADS_ENABLED) && /^ca-pub-\d{16}$/.test(client) && slot.length > 0,
} as const;

export type AdSlotMode = "adsense" | "illustrative";

export const adSlotMode: AdSlotMode = adsense.enabled ? "adsense" : "illustrative";
