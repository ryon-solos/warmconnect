import { useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ClipboardCheck,
  Clock3,
  Copy,
  Flame,
  Footprints,
  Gift,
  HandHeart,
  HeartHandshake,
  Layers,
  LockKeyhole,
  MapPin,
  ShieldCheck,
  Shirt,
  Sparkles,
} from "lucide-react";
import type { AssistanceCategory, AssistanceRequest, Urgency } from "../types";
import { useStore } from "../context/StoreContext";
import { useToast } from "../context/ToastContext";
import {
  ASSISTANCE_CATEGORIES,
  URGENCY_META,
} from "../lib/constants";
import { cn, isEmail, isPhone } from "../lib/utils";
import {
  Button,
  ButtonLink,
  Checkbox,
  DemoBadge,
  FormSection,
  Input,
  Select,
  Textarea,
} from "../components/ui";
import { RequestProgress } from "../components/domain/RequestTimeline";
import { RequestStatusBadge } from "../components/domain/StatusBadges";

const icons: Record<AssistanceCategory, typeof Layers> = {
  blankets: Layers,
  warm_clothing: Shirt,
  winter_footwear: Footprints,
  heating: Flame,
  emergency_kits: Gift,
  other: HandHeart,
};

interface FormState {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  categories: AssistanceCategory[];
  peopleCount: string;
  description: string;
  urgency: Urgency | "";
  supportingInfo: string;
  consent: boolean;
}

const initialState: FormState = {
  fullName: "",
  email: "",
  phone: "",
  location: "",
  categories: [],
  peopleCount: "1",
  description: "",
  urgency: "",
  supportingInfo: "",
  consent: false,
};

const urgencyOrder: Urgency[] = ["low", "medium", "high", "critical"];

export function RequestHelpPage() {
  const { createRequest, currentUser } = useStore();
  const { success, error } = useToast();
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get("category") as AssistanceCategory | null;

  const [form, setForm] = useState<FormState>(() => ({
    ...initialState,
    fullName: currentUser?.name ?? "",
    email: currentUser?.email ?? "",
    phone: currentUser?.phone ?? "",
    location: currentUser?.location ?? "",
    categories:
      initialCategory && ASSISTANCE_CATEGORIES.some((item) => item.value === initialCategory)
        ? [initialCategory]
        : [],
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<AssistanceRequest | null>(null);
  const [copied, setCopied] = useState(false);

  const selectedLabels = useMemo(
    () =>
      form.categories
        .map((category) => ASSISTANCE_CATEGORIES.find((item) => item.value === category)?.short)
        .filter(Boolean)
        .join(", "),
    [form.categories],
  );

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  }

  function toggleCategory(value: AssistanceCategory) {
    setForm((current) => ({
      ...current,
      categories: current.categories.includes(value)
        ? current.categories.filter((item) => item !== value)
        : [...current.categories, value],
    }));
    setErrors((current) => ({ ...current, categories: "" }));
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (form.fullName.trim().length < 2) next.fullName = "Please enter your full name.";
    if (!isEmail(form.email)) next.email = "Enter a valid email address we can contact you on.";
    if (!isPhone(form.phone)) next.phone = "Enter a contact phone number.";
    if (form.location.trim().length < 3) next.location = "Add your city, town or neighbourhood.";
    if (form.categories.length === 0) next.categories = "Choose at least one type of assistance.";
    const people = Number(form.peopleCount);
    if (!Number.isInteger(people) || people < 1 || people > 20) {
      next.peopleCount = "Enter a whole number between 1 and 20.";
    }
    if (form.description.trim().length < 30) {
      next.description = "Share a little more detail (at least 30 characters) so we can review your request.";
    }
    if (!form.urgency) next.urgency = "Choose an urgency level.";
    if (!form.consent) next.consent = "Please confirm you consent to a team member contacting you.";
    setErrors(next);
    if (Object.keys(next).length > 0) {
      const first = document.querySelector<HTMLElement>('[aria-invalid="true"]');
      first?.focus();
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    return true;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    window.setTimeout(() => {
      const result = createRequest({
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        location: form.location,
        categories: form.categories,
        peopleCount: Number(form.peopleCount),
        description: form.description,
        urgency: form.urgency as Urgency,
        supportingInfo: form.supportingInfo || undefined,
      });
      setSubmitting(false);
      if (!result.ok) {
        error("We couldn't submit that request", result.error);
        return;
      }
      setSubmitted(result.data);
      setCopied(false);
      success("Request received", `Your request ID is ${result.data.id}. Keep it to track your status.`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 500);
  }

  async function copyId() {
    if (!submitted) return;
    try {
      await navigator.clipboard.writeText(submitted.id);
      setCopied(true);
      success("Request ID copied");
    } catch {
      error("Could not copy", `Your request ID is ${submitted.id}`);
    }
  }

  if (submitted) {
    return (
      <div className="container-page py-10 sm:py-14">
        <div className="mx-auto max-w-3xl">
          <div className="overflow-hidden rounded-[32px] border border-sand bg-white shadow-soft">
            <div className="border-b border-sand bg-[#F7F5EF] px-6 py-8 text-center sm:px-10">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-pine-100 text-pine-600">
                <Check className="h-7 w-7" aria-hidden="true" />
              </span>
              <h1 className="mt-4 font-display text-3xl font-semibold tracking-[-0.02em] text-ink">
                Your request is in.
              </h1>
              <p className="mx-auto mt-2 max-w-md text-[13.5px] leading-6 text-ink-muted">
                A relief organizer will review it privately. Keep your request ID safe — it is how
                you track progress without sharing personal details publicly.
              </p>
              <div className="mx-auto mt-5 flex max-w-sm items-center gap-2 rounded-2xl border border-sand bg-white p-2 pl-4 shadow-soft">
                <div className="min-w-0 flex-1 text-left">
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-ink-muted">Request ID</p>
                  <p className="truncate font-mono text-[16px] font-semibold tracking-wider text-ink">
                    {submitted.id}
                  </p>
                </div>
                <Button variant="subtle" size="sm" onClick={copyId} leadingIcon={copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}>
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
              <div className="mt-4 flex justify-center">
                <DemoBadge label="Demo submission · stored locally" />
              </div>
            </div>

            <div className="px-6 py-6 sm:px-10 sm:py-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Current status</p>
                  <div className="mt-1.5">
                    <RequestStatusBadge status={submitted.status} />
                  </div>
                </div>
                <p className="text-[11px] text-ink-muted">Submitted just now · Demonstration workspace</p>
              </div>
              <div className="mt-5">
                <RequestProgress request={submitted} />
              </div>

              <dl className="mt-7 grid gap-4 rounded-2xl bg-cream/60 p-4 sm:grid-cols-3">
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Location</dt>
                  <dd className="mt-0.5 flex items-start gap-1 text-[12.5px] font-medium text-ink">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ember-500" aria-hidden="true" />
                    {submitted.location}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Assistance</dt>
                  <dd className="mt-0.5 text-[12.5px] font-medium text-ink">{selectedLabels}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">People supported</dt>
                  <dd className="mt-0.5 text-[12.5px] font-medium text-ink">{submitted.peopleCount}</dd>
                </div>
              </dl>

              <div className="mt-5 rounded-2xl border border-ice-200 bg-ice-50/70 p-4">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ice-600">
                  <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
                  What happens next
                </p>
                <p className="mt-1 text-[11.5px] leading-5 text-ink-600">
                  In a live deployment an organizer would contact you using the details you provided
                  and update the request as it moves through review, approval and delivery. In this
                  demo, no messages or deliveries are sent.
                </p>
              </div>

              <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                <ButtonLink
                  to={`/track/${submitted.id}`}
                  variant="primary"
                  trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                >
                  Track this request
                </ButtonLink>
                {currentUser ? (
                  <ButtonLink to="/dashboard/requests" variant="outline">
                    Open your dashboard
                  </ButtonLink>
                ) : (
                  <ButtonLink to="/register" variant="outline">
                    Create an account
                  </ButtonLink>
                )}
                <Button
                  variant="ghost"
                  onClick={() => {
                    setSubmitted(null);
                    setForm({ ...initialState, fullName: currentUser?.name ?? "", email: currentUser?.email ?? "" });
                  }}
                >
                  Submit another request
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <p className="eyebrow">Request essential support</p>
          <h1 className="mt-3 text-balance font-display text-[38px] font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-[46px]">
            Ask for warmth. It's a sensible first step.
          </h1>
          <p className="mt-4 max-w-md text-[14.5px] leading-7 text-ink-600">
            Whether you're struggling with an unexpected repair or just need a decent coat before the
            next cold snap — tell us what would make this winter safer. Requests are reviewed by a
            person, not an algorithm.
          </p>

          <div className="mt-7 space-y-4">
            {[
              {
                icon: Clock3,
                title: "Most requests reviewed within 2 working days",
                body: "Urgent safety concerns are flagged to the relief team first.",
              },
              {
                icon: ShieldCheck,
                title: "Your contact details stay private",
                body: "Public tracking shows status and city only. Never your email, phone, address or situation.",
              },
              {
                icon: HeartHandshake,
                title: "No judgment, no perfect paperwork",
                body: "Tell us what you can. A coordinator will follow up if more verification is needed.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sand bg-white text-ink shadow-soft">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold leading-5 text-ink">{item.title}</p>
                    <p className="mt-0.5 text-[11.5px] leading-5 text-ink-muted">{item.body}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-7 rounded-2xl border border-sand bg-cream/70 p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-ink-muted">
              <Sparkles className="h-3.5 w-3.5 text-ember-500" aria-hidden="true" />
              Already submitted?
            </p>
            <p className="mt-1.5 text-[12px] leading-5 text-ink-600">
              Track progress privately with your request ID.
            </p>
            <ButtonLink to="/track" variant="outline" size="sm" className="mt-3">
              Track a request
            </ButtonLink>
          </div>

          <p className="mt-5 flex items-start gap-2 text-[10.5px] leading-5 text-ink-muted">
            <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Demo submission data is stored only in this browser. Nothing is transmitted to a real
            relief organization.
          </p>
        </aside>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-[28px] border border-sand bg-white p-5 shadow-soft sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand/80 pb-4">
            <div>
              <h2 className="font-display text-[22px] font-semibold tracking-[-0.01em] text-ink">
                Assistance request
              </h2>
              <p className="mt-0.5 text-[12px] text-ink-muted">Fields marked * are required.</p>
            </div>
            <DemoBadge label="Demo form" />
          </div>

          <div className="mt-5 space-y-6">
            <FormSection step="1" title="Who we're helping" description="We only use these details to contact you about this request.">
              <Input
                label="Full name"
                required
                autoComplete="name"
                value={form.fullName}
                onChange={(event) => update("fullName", event.target.value)}
                error={errors.fullName}
                placeholder="e.g. Maya Thompson"
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <Input
                  label="Email address"
                  type="email"
                  required
                  autoComplete="email"
                  value={form.email}
                  onChange={(event) => update("email", event.target.value)}
                  error={errors.email}
                  placeholder="you@example.com"
                  hint="We'll use this only to update you on this request."
                />
                <Input
                  label="Contact phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(event) => update("phone", event.target.value)}
                  error={errors.phone}
                  placeholder="+1 (555) 000-0000"
                />
              </div>
              <Input
                label="Location"
                required
                autoComplete="address-level2"
                value={form.location}
                onChange={(event) => update("location", event.target.value)}
                error={errors.location}
                placeholder="City / town / neighbourhood"
                hint="Only your city is shown if the request is shared with volunteers."
              />
            </FormSection>

            <FormSection step="2" title="What would help most?" description="Choose every essential that applies. This helps us match supplies.">
              <fieldset>
                <legend className="sr-only">Type of assistance required</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {ASSISTANCE_CATEGORIES.map((category) => {
                    const Icon = icons[category.value];
                    const checked = form.categories.includes(category.value);
                    return (
                      <label
                        key={category.value}
                        className={cn(
                          "flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3 transition",
                          checked
                            ? "border-ember-300 bg-ember-50/70 ring-1 ring-ember-200"
                            : "border-sand bg-white hover:border-ink/20 hover:bg-cream/40",
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCategory(category.value)}
                          className="sr-only"
                        />
                        <span
                          className={cn(
                            "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl",
                            checked ? "bg-ember-500 text-white" : "bg-cream text-ink-600",
                          )}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[12.5px] font-semibold text-ink">{category.label}</span>
                          <span className="mt-0.5 block text-[10.5px] leading-4 text-ink-muted">
                            {category.description}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
                {errors.categories ? (
                  <p className="mt-1.5 text-[12px] font-medium text-[#B42318]" role="alert">
                    {errors.categories}
                  </p>
                ) : null}
              </fieldset>

              <div className="grid gap-5 sm:grid-cols-2">
                <Select
                  label="Number of people needing assistance"
                  required
                  value={form.peopleCount}
                  onChange={(event) => update("peopleCount", event.target.value)}
                  error={errors.peopleCount}
                >
                  {Array.from({ length: 20 }, (_, index) => index + 1).map((count) => (
                    <option key={count} value={count}>
                      {count} {count === 1 ? "person" : "people"}
                    </option>
                  ))}
                </Select>
                <div>
                  <p className="text-[13px] font-semibold text-ink">
                    Urgency level <span className="text-ember-500">*</span>
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {urgencyOrder.map((urgency) => {
                      const meta = URGENCY_META[urgency];
                      const active = form.urgency === urgency;
                      return (
                        <label
                          key={urgency}
                          className={cn(
                            "cursor-pointer rounded-xl border px-3 py-2 text-center transition",
                            active
                              ? "border-ink bg-ink text-cream"
                              : "border-sand bg-white text-ink-600 hover:border-ink/25",
                          )}
                        >
                          <input
                            type="radio"
                            name="urgency"
                            value={urgency}
                            checked={active}
                            onChange={() => update("urgency", urgency)}
                            className="sr-only"
                          />
                          <span className="block text-[11.5px] font-semibold">{meta.label}</span>
                          <span className={cn("block text-[9px] leading-3", active ? "text-white/60" : "text-ink-muted")}>
                            {urgency === "critical" ? "Immediate" : urgency === "high" ? "Within days" : urgency === "medium" ? "Two weeks" : "Routine"}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  {errors.urgency ? (
                    <p className="mt-1.5 text-[12px] font-medium text-[#B42318]" role="alert">
                      {errors.urgency}
                    </p>
                  ) : null}
                </div>
              </div>
            </FormSection>

            <FormSection step="3" title="Your situation" description="A short, honest description is enough. Avoid including government IDs or financial account numbers.">
              <Textarea
                label="Description of the situation"
                required
                value={form.description}
                onChange={(event) => update("description", event.target.value)}
                error={errors.description}
                placeholder="What has changed, what do you need most, and is there any immediate safety or health concern?"
                hint={`${form.description.trim().length}/30 characters minimum. Kept private.`}
                maxLength={1200}
              />
              <Textarea
                label="Supporting information"
                optional
                value={form.supportingInfo}
                onChange={(event) => update("supportingInfo", event.target.value)}
                placeholder="Optional: a caseworker reference, access notes, or anything that helps a review team."
                hint="Do not include passwords, ID numbers or payment details."
                maxLength={500}
              />
              <Checkbox
                label={
                  <>
                    I confirm this request is for a genuine need and consent to being contacted by a
                    relief organizer about it. <span className="text-ember-500">*</span>
                  </>
                }
                description="In this demo, consent is recorded only in your browser. You can reset all data at any time."
                checked={form.consent}
                onChange={(event) => update("consent", event.target.checked)}
                error={errors.consent}
              />
            </FormSection>

            <div className="flex flex-col gap-3 border-t border-sand/80 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-1.5 text-[10.5px] leading-4 text-ink-muted sm:max-w-xs">
                <ClipboardCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                You'll receive a unique request ID to track progress.
              </p>
              <Button
                type="submit"
                variant="accent"
                size="lg"
                loading={submitting}
                trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              >
                {submitting ? "Submitting request" : "Submit request"}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
