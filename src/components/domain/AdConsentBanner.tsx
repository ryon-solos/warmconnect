import { useEffect, useState } from "react";
import { Cookie } from "lucide-react";
import { readAdConsent, subscribeToConsent, writeAdConsent } from "../../lib/adConsent";
import { Button } from "../ui";

/**
 * Minimal privacy choice shown in front of any advertising placement.
 * Visitors can accept or decline personalised ads and change their mind later.
 */
export function AdConsentBanner() {
  const [choice, setChoice] = useState(() => readAdConsent());

  useEffect(() => subscribeToConsent(() => setChoice(readAdConsent())), []);

  if (choice !== "unknown") return null;

  function decide(value: "granted" | "denied") {
    writeAdConsent(value);
  }

  return (
    <div className="border-t border-sand bg-cream/95">
      <div className="container-page flex flex-col gap-3 py-3.5 pb-4 sm:flex-row sm:items-center sm:justify-between sm:pb-3.5">
        <div className="flex items-start gap-2.5">
          <Cookie className="mt-0.5 h-4 w-4 shrink-0 text-ember-600" aria-hidden="true" />
          <p className="max-w-2xl text-[11px] leading-5 text-ink-600">
            <span className="font-semibold text-ink">Your privacy choice.</span> Sponsored
            placements on this site are served by Google AdSense when configured. Accepting allows personalised ads to support the relief fund; declining shows non-personalised or no ads.
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button size="sm" variant="outline" onClick={() => decide("denied")}>
            Decline
          </Button>
          <Button size="sm" variant="primary" onClick={() => decide("granted")}>
            Accept
          </Button>
        </div>
      </div>
    </div>
  );
}
