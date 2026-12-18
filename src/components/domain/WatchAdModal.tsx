import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Eye,
  Info,
  Megaphone,
  Play,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { Ad, AdPool, AdView } from "../../types";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import {
  DEMO_PLAYBACK_SPEED,
  MIN_QUALIFIED_SECONDS,
  findServeableAd,
  poolPacing,
} from "../../lib/economics";
import { campaignName } from "../../lib/selectors";
import { formatCurrency } from "../../lib/utils";
import { Button, DemoBadge, Modal, Progress } from "../ui";
import { DemoAdArt } from "../illustrations/DemoAdArt";

type Phase = "intro" | "watching" | "finishing" | "done" | "error";

interface ViewResult {
  view: AdView;
  ad: Ad;
  pool: AdPool;
}

function placementFor(target: "campaign" | "direct"): "campaign" | "homepage" {
  return target === "direct" ? "homepage" : "campaign";
}

export function WatchAdButton({
  target,
  campaignId,
  size = "md",
  variant = "outline",
  fullWidth,
  className,
  label,
}: {
  target: "campaign" | "direct";
  campaignId?: string;
  size?: "sm" | "md" | "lg";
  variant?: "primary" | "accent" | "outline" | "ghost" | "subtle";
  fullWidth?: boolean;
  className?: string;
  label?: string;
}) {
  const { db } = useStore();
  const [open, setOpen] = useState(false);
  const offer = useMemo(() => findServeableAd(db, target, campaignId), [db, target, campaignId]);
  const resolvedLabel =
    label ?? (target === "campaign" ? "Watch ad · 97% to campaign" : "Watch ad · fund the Direct Fund");

  return (
    <>
      <Button
        type="button"
        size={size}
        variant={variant}
        fullWidth={fullWidth}
        className={className}
        onClick={() => setOpen(true)}
        leadingIcon={<Eye className="h-4 w-4" aria-hidden="true" />}
      >
        {resolvedLabel}
      </Button>
      {!offer ? (
        <span className="sr-only">No active sponsor pool is available for this placement right now.</span>
      ) : null}
      <AdWatchModal
        open={open}
        onClose={() => setOpen(false)}
        target={target}
        campaignId={campaignId}
      />
    </>
  );
}

export function AdWatchModal({
  open,
  onClose,
  target,
  campaignId,
}: {
  open: boolean;
  onClose: () => void;
  target: "campaign" | "direct";
  campaignId?: string;
}) {
  const { db, recordAdView, currentUser } = useStore();
  const { success, error: toastError } = useToast();
  const offer = useMemo(() => findServeableAd(db, target, campaignId), [db, target, campaignId]);
  const [adId, setAdId] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("intro");
  const [watched, setWatched] = useState(0);
  const [result, setResult] = useState<ViewResult | null>(null);
  const [error, setError] = useState("");
  const recordedRef = useRef(false);

  const activeAd = db.ads.find((ad) => ad.id === (adId ?? offer?.adId));
  const activePool = db.adPools.find((pool) => pool.id === activeAd?.poolId);
  const runtime = activePool ? poolPacing(activePool).runtimeSeconds : 0;

  useEffect(() => {
    if (!open) return;
    setPhase("intro");
    setWatched(0);
    setResult(null);
    setError("");
    setAdId(offer?.adId ?? null);
    recordedRef.current = false;
    // Only reset when the modal is opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (phase !== "watching") return;
    const interval = window.setInterval(() => {
      setWatched((value) => Math.min(runtime, value + 0.2 * DEMO_PLAYBACK_SPEED));
    }, 200);
    return () => window.clearInterval(interval);
  }, [phase, runtime]);

  useEffect(() => {
    if (phase !== "watching" || runtime <= 0 || watched < runtime) return;
    if (recordedRef.current) return;
    if (!activeAd || !activePool) {
      setPhase("error");
      setError("This sponsor placement is no longer available.");
      return;
    }
    recordedRef.current = true;
    setPhase("finishing");
    const response = recordAdView({
      adId: activeAd.id,
      placement: placementFor(target),
      campaignId: target === "campaign" ? campaignId : undefined,
      secondsWatched: runtime,
    });
    if (!response.ok) {
      setError(response.error);
      setPhase("error");
      toastError("The view could not be recorded", response.error);
      return;
    }
    setResult(response.data);
    setPhase("done");
    const recipientLabel =
      response.data.view.target === "campaign"
        ? campaignName(db, response.data.view.campaignId)
        : "the WarmConnect Direct Fund";
    success(
      "View recorded",
      `${formatCurrency(response.data.view.cost)} billed once · ${formatCurrency(response.data.view.recipientShare)} (97%) to ${recipientLabel}.`,
    );
  }, [phase, runtime, watched, activeAd, activePool, target, campaignId, recordAdView, db, toastError, success]);

  function startWatching() {
    if (!offer) {
      setPhase("error");
      setError("No active sponsor pool is available for this placement right now.");
      return;
    }
    setAdId(offer.adId);
    setWatched(0);
    setResult(null);
    setError("");
    recordedRef.current = false;
    setPhase("watching");
  }

  function watchAnother() {
    setPhase("intro");
    setWatched(0);
    setResult(null);
    setError("");
    setAdId(offer?.adId ?? null);
    recordedRef.current = false;
  }

  const recipientLabel =
    target === "campaign" ? campaignName(db, campaignId) : "WarmConnect Direct Fund";
  const sponsorName =
    db.advertisers.find((item) => item.id === activePool?.advertiserId)?.companyName ??
    "Fictional sponsor";
  const remaining = activePool ? Math.max(0, activePool.budget - activePool.spent) : 0;
  const simulatedElapsed = Math.min(runtime, watched);
  const realSecondsLeft =
    phase === "watching" ? Math.max(0, Math.ceil((runtime - watched) / DEMO_PLAYBACK_SPEED)) : 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={phase === "done" ? "View complete — here is exactly where it went" : "A clearly labelled sponsor message"}
      description={
        phase === "done"
          ? "The prepaid pool was billed once for this qualified view."
          : "Watch the sponsor message to add 97% of the view cost to the recipient. Nothing is charged to you."
      }
      size="md"
    >
      {!activeAd || !activePool ? (
        <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white p-5 text-center shadow-paper">
          <span className="icon-tile mx-auto h-11 w-11 rounded-full bg-white text-ink-muted ring-sand">
            <Megaphone className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-[14px] font-semibold text-ink">No active sponsor pool right now</p>
          <p className="mx-auto mt-1 max-w-sm text-[12px] leading-5 text-ink-muted">
            Sponsored pools are prepaid by advertisers and capped, so a placement can pause when its
            pool is spent or awaiting review. You can still donate directly or check back soon.
          </p>
          <Button type="button" variant="outline" size="sm" className="mt-4" onClick={onClose}>
            Close
          </Button>
        </div>
      ) : phase === "done" && result ? (
        <ViewDone result={result} target={target} campaignId={campaignId} offer={offer} onWatchAnother={watchAnother} onClose={onClose} />
      ) : phase === "error" ? (
        <div className="animate-fade-up">
          <p className="flex items-start gap-2 rounded-xl border border-[#F2CFC9] bg-gradient-to-br from-[#FDF5F3] to-white px-4 py-3 text-[12.5px] font-medium text-[#8C231A] shadow-paper">
            {error || "This view could not be recorded."}
          </p>
          <div className="mt-4 flex gap-2">
            <Button type="button" variant="outline" onClick={watchAnother}>
              Try another placement
            </Button>
            <Button type="button" variant="ghost" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      ) : (
        <div key={phase} className="animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ember-700">
              <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
              Sponsored · {target === "campaign" ? "campaign placement" : "homepage placement"}
            </span>
            <DemoBadge label="Simulated ad" />
          </div>

          <div className="group mt-3 overflow-hidden rounded-xl2 border border-ink/10 bg-white shadow-soft">
            <div className="aspect-[16/7] w-full overflow-hidden">
              <DemoAdArt className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.035]" />
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ember-700">
                {sponsorName} · fictional sponsor
              </p>
              <h3 className="mt-1.5 text-[19px] font-semibold leading-snug tracking-[-0.02em] text-ink">
                {activeAd.headline}
              </h3>
              <p className="mt-1.5 text-[12.5px] leading-5 text-ink-600">{activeAd.body}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-ink-muted">
                  Destination: <span className="font-medium text-ink-600">example.com (demo link)</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-pine-700 transition-transform duration-200 group-hover:translate-x-0.5">{activeAd.cta} →</span>
              </div>
            </div>
          </div>

          {phase === "intro" ? (
            <div className="mt-4 space-y-3">
              <dl className="stagger-in grid gap-2 sm:grid-cols-3">
                <div className="interactive-tile rounded-xl border border-ink/10 bg-gradient-to-br from-cream/80 to-white px-3 py-2.5 shadow-paper">
                  <dt className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                    View cost (CPV)
                  </dt>
                  <dd className="mt-0.5 text-[15px] font-semibold text-ink">
                    {formatCurrency(activePool.cpv)}
                  </dd>
                </div>
                <div className="interactive-tile rounded-xl border border-pine-200/80 bg-gradient-to-br from-pine-50 to-white px-3 py-2.5 shadow-paper">
                  <dt className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-pine-600">
                    To {target === "campaign" ? "campaign" : "Direct Fund"}
                  </dt>
                  <dd className="mt-0.5 text-[15px] font-semibold text-pine-700">
                    {formatCurrency(activePool.cpv * 0.97)}
                    <span className="ml-1 text-[10px] font-medium text-ink-muted">97%</span>
                  </dd>
                </div>
                <div className="interactive-tile rounded-xl border border-sky-200/80 bg-gradient-to-br from-sky-50 to-white px-3 py-2.5 shadow-paper">
                  <dt className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-sky-700">
                    Platform share
                  </dt>
                  <dd className="mt-0.5 text-[15px] font-semibold text-ink">
                    {formatCurrency(activePool.cpv * 0.03)}
                    <span className="ml-1 text-[10px] font-medium text-ink-muted">3%</span>
                  </dd>
                </div>
              </dl>
              <ul className="space-y-1.5 text-[12px] leading-5 text-ink-600">
                <li className="flex items-start gap-2">
                  <Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-600" aria-hidden="true" />
                  <span>
                    This creative runs for about{" "}
                    <span className="font-semibold text-ink">{runtime} simulated seconds</span>. The
                    demo player runs at {DEMO_PLAYBACK_SPEED}× speed so you do not have to wait.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-600" aria-hidden="true" />
                  A view qualifies after {MIN_QUALIFIED_SECONDS} watched seconds. Only then is the pool
                  billed {formatCurrency(activePool.cpv)} once.
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-600" aria-hidden="true" />
                  {currentUser
                    ? "This view will be recorded in your demo account."
                    : "You are viewing as a guest; the view is still recorded in this browser demo."}
                </li>
              </ul>
              <Button
                type="button"
                size="lg"
                fullWidth
                onClick={startWatching}
                leadingIcon={<Play className="h-4 w-4" aria-hidden="true" />}
                trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              >
                Watch {runtime}s sponsor message
              </Button>
              <p className="flex items-start gap-1.5 text-[10.5px] leading-4 text-ink-muted">
                <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                Pool remaining: {formatCurrency(remaining)} of {formatCurrency(activePool.budget)} ·
                pacing target ≈ {poolPacing(activePool).dailyViewTarget} views/day. Recipient: {recipientLabel}.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between gap-2 text-[12px] font-semibold text-ink">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className={phase === "finishing" ? "h-3.5 w-3.5 animate-spin text-ember-500" : "h-3.5 w-3.5 animate-pulse-soft text-ember-500"} aria-hidden="true" />
                  {phase === "finishing"
                    ? "Recording qualified view…"
                    : `Watching · ${simulatedElapsed.toFixed(0)}s / ${runtime}s simulated`}
                </span>
                <span className="text-ink-muted">
                  {phase === "watching" ? `≈ ${realSecondsLeft}s real time` : "Billing once"}
                </span>
              </div>
              <Progress
                value={runtime > 0 ? (simulatedElapsed / runtime) * 100 : 0}
                tone="pine"
                label="Ad watch progress"
              />
              <p className="text-[11px] leading-5 text-ink-muted">
                Keep this window open. Closing it cancels the view; no charge is made.
              </p>
              <Button type="button" variant="ghost" size="sm" onClick={onClose}>
                Cancel without billing
              </Button>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

function ViewDone({
  result,
  target,
  campaignId,
  offer,
  onWatchAnother,
  onClose,
}: {
  result: ViewResult;
  target: "campaign" | "direct";
  campaignId?: string;
  offer: { adId: string; poolId: string } | null;
  onWatchAnother: () => void;
  onClose: () => void;
}) {
  const { db } = useStore();
  const { view, ad, pool } = result;
  const recipientLabel =
    view.target === "campaign" ? campaignName(db, view.campaignId) : "WarmConnect Direct Fund";
  const remaining = Math.max(0, pool.budget - pool.spent);

  return (
    <div className="animate-fade-up">
      <div className="relative overflow-hidden rounded-xl2 border border-[#BFDDCB] bg-gradient-to-br from-[#F3FAF6] via-white to-ember-50/60 p-4 shadow-soft sm:p-5">
        <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-pine-200/30 blur-2xl" aria-hidden="true" />
        <div className="relative flex items-start gap-3">
          <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-white to-pine-50 text-[#1F7A4D] shadow-sm ring-1 ring-[#BFDDCB]">
            <span className="absolute inset-0 animate-pulse-ring rounded-full bg-pine-300/50" aria-hidden="true" />
            <CheckCircle2 className="relative h-5 w-5 animate-check-pop" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-ink">
              {formatCurrency(view.recipientShare)} added to {recipientLabel}
            </p>
            <p className="mt-1 text-[12px] leading-5 text-ink-600">
              Exactly 97% of the {formatCurrency(view.cost)} view cost.
              WarmConnect retained {formatCurrency(view.platformShare)} (3%).
            </p>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2 text-[11.5px] sm:grid-cols-4">
          <div className="rounded-lg bg-white/80 px-3 py-2">
            <dt className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-ink-muted">Billed</dt>
            <dd className="mt-0.5 font-semibold text-ink">{formatCurrency(view.cost)}</dd>
          </div>
          <div className="rounded-lg bg-white/80 px-3 py-2">
            <dt className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-ink-muted">Recipient</dt>
            <dd className="mt-0.5 font-semibold text-pine-700">+{formatCurrency(view.recipientShare)}</dd>
          </div>
          <div className="rounded-lg bg-white/80 px-3 py-2">
            <dt className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-ink-muted">Platform</dt>
            <dd className="mt-0.5 font-semibold text-ink">+{formatCurrency(view.platformShare)}</dd>
          </div>
          <div className="rounded-lg bg-white/80 px-3 py-2">
            <dt className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-ink-muted">Pool left</dt>
            <dd className="mt-0.5 font-semibold text-ink">{formatCurrency(remaining)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-[10.5px] leading-4 text-ink-muted">
          View ID {view.id} · watched {view.secondsWatched}s · {target === "campaign" ? "campaign" : "homepage"} placement
          {campaignId ? ` · ${campaignName(db, campaignId)}` : ""} · day {view.dayKey}.{" "}
          {pool.status === "completed"
            ? "This pool has now spent its prepaid budget and stopped serving."
            : "This amount is reflected in the advertiser's daily statement."}
        </p>
      </div>
      <p className="mt-3 text-[11.5px] leading-5 text-ink-600">
        Sponsor creative: <span className="font-semibold text-ink">{ad.headline}</span>. No click is
        required and no purchase is implied.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        {offer ? (
          <Button type="button" variant="primary" onClick={onWatchAnother} leadingIcon={<Eye className="h-4 w-4" aria-hidden="true" />}>
            Watch another available ad
          </Button>
        ) : null}
        <Button type="button" variant="outline" onClick={onClose} fullWidth={!offer}>
          Done
        </Button>
      </div>
    </div>
  );
}
