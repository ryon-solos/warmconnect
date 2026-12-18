declare global {
  interface Window {
    AndroidField?: {
      notify?: (title: string, body: string) => void;
    };
  }
}

/** Ask the optional Android field wrapper to post a native notification. */
export function sendNativeNotification(title: string, body: string): boolean {
  const bridge = typeof window !== "undefined" ? window.AndroidField : undefined;
  if (bridge?.notify) {
    bridge.notify(title, body);
    return true;
  }
  return false;
}
