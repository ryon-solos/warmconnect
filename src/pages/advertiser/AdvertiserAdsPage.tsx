import { useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  Clock3,
  ExternalLink,
  Layers,
  Megaphone,
  Plus,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { AD_TARGET_LABELS } from "../../lib/constants";
import {
  adForPool,
  advertiserForUser,
  campaignName,
  poolStats,
} from "../../lib/selectors";
import { formatCurrency, formatDate, formatDateTime } from "../../lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  CardBody,
  DemoBadge,
  EmptyState,
  FormSection,
  Input,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Textarea,
} from "../../components/ui";
import {
  AdPoolStatusBadge,
  AdStatusBadge,
} from "../../components/domain/StatusBadges";

interface AdForm {
  poolId: string;
  headline: string;
  body: string;
  cta: string;
  destinationUrl: string;
}

const blankForm = (poolId = ""): AdForm => ({
  poolId,
  headline: "",
  body: "",
  cta: "",
  destinationUrl: "https://",
});

export function AdvertiserAdsPage() {
  const { db, currentUser, createAd } = useStore();
  const { success, error: toastError } = useToast();
  const [searchParams] = useSearchParams();
  const advertiser = useMemo(() => advertiserForUser(db, currentUser), [db, currentUser]);
  const pools = useMemo(
    () =>
      advertiser
        ? db.adPools
            .filter((pool) => pool.advertiserId === advertiser.id)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [db, advertiser],
  );

  const paramPoolId = searchParams.get("poolId");
  const [modalPoolId, setModalPoolId] = useState<string | null>(() =>
    paramPoolId && pools.some((pool) => pool.id === paramPoolId) ? paramPoolId : null,
  );
  const [form, setForm] = useState<AdForm>(() => blankForm(paramPoolId ?? ""));
  const [formError, setFormError] = useState("");

  if (!currentUser) return null;

  if (!advertiser) {
    return (
      <Card className="p-6">
        <EmptyState
          icon={Megaphone}
          title="No advertiser profile linked"
          description="Sign in with the advertiser demo account to submit and manage creatives for your prepaid ad pools."
          action={
            <ButtonLink to="/advertise" size="sm" variant="outline">
              Advertiser guide
            </ButtonLink>
          }
        />
      </Card>
    );
  }

  const ads = db.ads
    .filter((ad) => ad.advertiserId === advertiser.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const eligiblePools = pools.filter((pool) => !adForPool(db, pool.id));
  const inReview = ads.filter((ad) => ad.status === "in_review").length;
  const active = ads.filter((ad) => ad.status === "active").length;
  const needsChanges = ads.filter((ad) => ad.status === "rejected").length;
  const modalPool = modalPoolId ? pools.find((pool) => pool.id === modalPoolId) ?? null : null;
  const modalExistingAd = modalPool ? adForPool(db, modalPool.id) : undefined;
  const modalOpen = Boolean(modalPool) && !modalExistingAd;

  function openCreate(poolId = "") {
    const preferred =
      poolId || eligiblePools[0]?.id || pools[0]?.id || "";
    setForm(blankForm(preferred));
    setFormError("");
    setModalPoolId(preferred || "none");
  }

  function closeModal() {
    setModalPoolId(null);
    setFormError("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (!form.poolId) {
      setFormError("Choose one of your ad pools for this creative.");
      return;
    }
    const result = createAd({
      poolId: form.poolId,
      headline: form.headline,
      body: form.body,
      cta: form.cta,
      destinationUrl: form.destinationUrl,
    });
    if (!result.ok) {
      setFormError(result.error);
      toastError("Couldn't submit creative", result.error);
      return;
    }
    success(
      "Creative submitted for review",
      "The WarmConnect team reviews each creative before it can serve. You will be notified when a decision is made.",
    );
    closeModal();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Ad creatives"
        title="Your sponsored creatives"
        description="Each prepaid pool carries one creative. Submit it here for WarmConnect policy review; once approved, it serves on its eligible placements until the pool reaches its hard cap."
        action={
          <Button
            type="button"
            variant="accent"
            disabled={eligiblePools.length === 0}
            onClick={() => openCreate()}
            leadingIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            New creative
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="WarmConnect review required" />
        <p className="flex items-center gap-1.5 text-[10.5px] text-ink-muted">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          One creative per pool · fictional sponsor copy only
        </p>
      </div>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="In review"
          value={inReview}
          detail="Waiting for WarmConnect review"
          icon={Clock3}
          accent="ember"
        />
        <StatCard
          label="Active creatives"
          value={active}
          detail="Approved and eligible to serve"
          icon={CheckCircle2}
          accent="pine"
        />
        <StatCard
          label="Needs changes"
          value={needsChanges}
          detail="Review note attached to the creative"
          icon={RefreshCw}
          accent="sand"
        />
        <StatCard
          label="Pools without a creative"
          value={eligiblePools.length}
          detail={`${pools.length} funded pool${pools.length === 1 ? "" : "s"} total`}
          icon={Layers}
          accent="ice"
        />
      </div>

      {pools.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon={Layers}
              title="No ad pools yet"
              description="Fund a prepaid ad pool first. Each pool can carry one creative, which WarmConnect reviews before it serves."
              action={
                <ButtonLink to="/advertiser/pools" size="sm">
                  Create an ad pool
                </ButtonLink>
              }
            />
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-5">
          {pools.map((pool) => {
            const ad = adForPool(db, pool.id);
            const stats = poolStats(db, pool);
            const recipientLabel =
              pool.target === "campaign"
                ? campaignName(db, pool.campaignId)
                : "WarmConnect Direct Fund";
            return (
              <Card key={pool.id} className="p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-ink">
                        {pool.name}
                      </h2>
                      <AdPoolStatusBadge status={pool.status} />
                      {ad ? <AdStatusBadge status={ad.status} /> : <Badge tone="amber">Creative needed</Badge>}
                    </div>
                    <p className="mt-1 text-[11.5px] leading-5 text-ink-muted">
                      {AD_TARGET_LABELS[pool.target]} · {recipientLabel}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-ink-muted">
                      {formatCurrency(pool.cpv)} CPV · {formatCurrency(pool.budget - pool.spent)} left of{" "}
                      {formatCurrency(pool.budget)} · {stats.views} qualified view
                      {stats.views === 1 ? "" : "s"} · ends {formatDate(pool.endsAt)}
                    </p>
                  </div>
                  {!ad ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => openCreate(pool.id)}
                      leadingIcon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      Submit creative
                    </Button>
                  ) : null}
                </div>

                {ad ? (
                  <div className="mt-4 grid gap-4 rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-4 lg:grid-cols-[1.1fr_0.9fr]">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                        Creative
                      </p>
                      <p className="mt-1.5 text-[15px] font-semibold leading-snug tracking-[-0.01em] text-ink">
                        {ad.headline}
                      </p>
                      <p className="mt-1.5 text-[12px] leading-6 text-ink-600">{ad.body}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="inline-flex h-8 items-center rounded-full bg-pine-700 px-3.5 text-[11px] font-semibold text-white">
                          {ad.cta}
                        </span>
                        <a
                          href={ad.destinationUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex items-center gap-1 text-[10.5px] font-medium text-pine-700 hover:underline"
                        >
                          {ad.destinationUrl}
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                    <div className="rounded-xl border border-sand bg-white p-3.5 text-[11px] leading-5">
                      <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                        Review status
                      </p>
                      <div className="mt-1.5">
                        <AdStatusBadge status={ad.status} />
                      </div>
                      <p className="mt-2 text-ink-600">
                        {ad.status === "in_review"
                          ? "Waiting for a WarmConnect reviewer to approve or reject this creative. It cannot serve until approved."
                          : ad.status === "active"
                            ? "Approved by WarmConnect. It serves while this pool is active and has budget remaining."
                            : ad.status === "rejected"
                              ? ad.reviewNote
                                ? `Not approved: ${ad.reviewNote}`
                                : "Not approved in review. Create a new pool to submit a different creative."
                              : "This creative is paused."}
                      </p>
                      {ad.status !== "rejected" && ad.reviewNote ? (
                        <p className="mt-1.5 text-ink-muted">Reviewer note: {ad.reviewNote}</p>
                      ) : null}
                      <p className="mt-2 text-[10px] text-ink-muted">
                        Submitted {formatDate(ad.createdAt)}
                        {ad.reviewedAt ? ` · reviewed ${formatDateTime(ad.reviewedAt)}` : ""}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 rounded-xl border border-dashed border-sand bg-cream/30 px-4 py-3 text-[11.5px] leading-5 text-ink-muted">
                    This pool has no creative yet. Submit one for review — it will not serve any ads
                    until WarmConnect approves it. Each qualified view bills {formatCurrency(pool.cpv)};
                    97% goes to {recipientLabel}, 3% to WarmConnect.
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title="Submit a creative for review"
        description={
          modalPool
            ? `For ${modalPool.name}. The WarmConnect team reviews every creative before it can serve.`
            : "Choose one of your pools and describe the creative. Each pool can carry one creative."
        }
        size="lg"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" form="ad-creative-form" variant="accent">
              Submit for review
            </Button>
          </div>
        }
      >
        <form id="ad-creative-form" onSubmit={submit} className="space-y-5" noValidate>
          {formError ? (
            <p
              role="alert"
              className="rounded-xl border border-[#F2CFC9] bg-[#FDF5F3] px-3.5 py-2.5 text-[12px] font-medium text-[#8C231A]"
            >
              {formError}
            </p>
          ) : null}
          <FormSection title="Placement pool">
            {eligiblePools.length > 0 ? (
              <Select
                label="Ad pool"
                required
                value={form.poolId}
                onChange={(event) => setForm({ ...form, poolId: event.target.value })}
                hint="Each pool can carry only one creative."
              >
                {eligiblePools.map((pool) => (
                  <option key={pool.id} value={pool.id}>
                    {pool.name} · {formatCurrency(pool.cpv)} CPV ·{" "}
                    {AD_TARGET_LABELS[pool.target]}
                  </option>
                ))}
              </Select>
            ) : (
              <div className="rounded-xl border border-[#EBD7B0] bg-[#FDF5EC] px-3.5 py-3 text-[11.5px] leading-5 text-[#8A5A1E]">
                Every pool you have funded already carries a creative. Create and fund another pool
                to submit a new creative.
              </div>
            )}
          </FormSection>

          <FormSection title="Creative copy">
            <Input
              label="Headline"
              required
              value={form.headline}
              onChange={(event) => setForm({ ...form, headline: event.target.value })}
              placeholder="e.g. Warm homes start with a smarter thermostat"
              hint="At least 6 characters. Keep it clear and honest."
            />
            <Textarea
              label="Body copy"
              required
              value={form.body}
              onChange={(event) => setForm({ ...form, body: event.target.value })}
              placeholder="Describe the fictional sponsor offer in a sentence or two."
              hint="At least 12 characters. Fictional sponsor copy only in this demo."
              rows={3}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Call to action"
                required
                value={form.cta}
                onChange={(event) => setForm({ ...form, cta: event.target.value })}
                placeholder="e.g. See the winter checklist"
              />
              <Input
                label="Destination URL"
                type="url"
                required
                value={form.destinationUrl}
                onChange={(event) => setForm({ ...form, destinationUrl: event.target.value })}
                placeholder="https://example.com/offer"
                hint="Must start with http:// or https://."
              />
            </div>
          </FormSection>

          <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper px-4 py-3 text-[11px] leading-5 text-ink-600">
            Once approved, each qualified view (10 watched seconds simulated at 4× speed) deducts
            the pool's CPV once. 97% of that cost goes to the campaign's private pool or the
            WarmConnect Direct Fund; 3% supports WarmConnect. The pool's prepaid budget is a hard
            cap and stops serving when spent.
          </div>
        </form>
      </Modal>
    </div>
  );
}
