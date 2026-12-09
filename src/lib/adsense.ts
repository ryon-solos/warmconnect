import { adsense } from "./ads";

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

const SCRIPT_ID = "warmconnect-adsense";

function injectScript(client: string) {
  if (typeof document === "undefined") return;
  if (document.getElementById(SCRIPT_ID)) return;
  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.async = true;
  script.src =
    "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" +
    encodeURIComponent(client);
  document.head.appendChild(script);
}

export function loadAdSense(): boolean {
  if (!adsense.enabled || typeof window === "undefined") return false;
  injectScript(adsense.client);
  return true;
}

export function requestAdSlot() {
  window.adsbygoogle = window.adsbygoogle || [];
  window.adsbygoogle.push({});
}