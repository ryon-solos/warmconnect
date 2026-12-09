import { CheckCircle2, Info } from "lucide-react";
import { Button, ButtonLink, DemoBadge, Modal } from "../ui";
import { DemoAdArt } from "../illustrations/DemoAdArt";

/**
 * Where the demo ad click leads: a self-contained sample advertiser page.
 * Nothing is sold, no payment is taken and no data leaves the browser, but
 * the click-through flow behaves like a real sponsored placement end to end.
 */
export function DemoPartnerPage({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Northline Coffee Roasters"
      description="Sample advertiser page — fictional partner, nothing for sale."
      footer={
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <ButtonLink to="/donate" variant="accent" size="sm" onClick={onClose}>
            Support a campaign instead
          </ButtonLink>
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <DemoBadge label="Sample ad" />
          <span className="text-[11px] text-ink-muted">Fictional partner · no purchase possible</span>
        </div>

        <div className="overflow-hidden rounded-2xl">
          <DemoAdArt className="h-44 w-full" />
        </div>

        <p className="text-[13px] leading-6 text-ink-600">
          Northline Coffee Roasters is a made-up neighbourhood roastery used to demonstrate how a
          sponsored placement behaves: it is labelled wherever it appears, it opens its own page
          instead of hijacking yours, and nothing about it affects the help people receive.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { title: "Labelled everywhere", body: "Every placement carries a Sponsored label and a sample marker." },
            { title: "No tracking", body: "No cookies, pixels or analytics are loaded by this placement." },
            { title: "No money moves", body: "There is no purchase, no subscription and no payment form here." },
            { title: "No reward for clicking", body: "Clicking changes nothing about your help or your donations." },
          ].map((item) => (
            <div key={item.title} className="rounded-xl border border-sand bg-cream/50 p-3">
              <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ink">
                <CheckCircle2 className="h-3.5 w-3.5 text-pine-500" aria-hidden="true" />
                {item.title}
              </p>
              <p className="mt-1 text-[11px] leading-5 text-ink-muted">{item.body}</p>
            </div>
          ))}
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p className="text-[11px] leading-5 text-ink-600">
            <span className="font-semibold text-ink">Demonstration only.</span> WarmConnect is not
            connected to any advertising network, and this page generates no revenue.
          </p>
        </div>
      </div>
    </Modal>
  );
}
