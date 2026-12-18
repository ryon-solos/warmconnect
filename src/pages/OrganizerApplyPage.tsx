import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Mail,
  ShieldCheck,
  Sparkles,
  Video,
} from "lucide-react";
import type { OrganizerApplication } from "../types";
import { useStore } from "../context/StoreContext";
import { useToast } from "../context/ToastContext";
import { ORGANIZATION_TYPES } from "../lib/constants";
import { formatCurrency, isEmail } from "../lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  DemoBadge,
  FormSection,
  Input,
  Select,
  Textarea,
} from "../components/ui";

const initialForm = {
  applicantName: "",
  email: "",
  phone: "",
  organizationName: "",
  organizationType: ORGANIZATION_TYPES[0],
  location: "",
  website: "",
  mission: "",
  campaignIdea: "",
  targetAmount: "2500",
};

export function OrganizerApplyPage() {
  const { submitOrganizerApplication, currentUser, isOrganizer } = useStore();
  const { success, error } = useToast();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<OrganizerApplication | null>(null);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "", form: "" }));
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (form.applicantName.trim().length < 2) {
      next.applicantName = "Enter the lead applicant's full name.";
    }
    if (!isEmail(form.email)) next.email = "Enter a valid email address.";
    if (form.phone.trim().length < 7) next.phone = "Enter a contact phone number.";
    if (form.organizationName.trim().length < 2) {
      next.organizationName = "Enter the organization or group name.";
    }
    if (form.location.trim().length < 3) next.location = "Add the city or region you serve.";
    if (form.mission.trim().length < 20) {
      next.mission = "Describe your mission in at least 20 characters.";
    }
    if (form.campaignIdea.trim().length < 15) {
      next.campaignIdea = "Describe the campaign you want to run (at least 15 characters).";
    }
    const target = Number(form.targetAmount);
    if (!Number.isFinite(target) || target < 100) {
      next.targetAmount = "Set an expected campaign target of at least $100.";
    }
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
      const result = submitOrganizerApplication({
        applicantName: form.applicantName,
        email: form.email,
        phone: form.phone,
        organizationName: form.organizationName,
        organizationType: form.organizationType,
        location: form.location,
        website: form.website.trim() || undefined,
        mission: form.mission,
        campaignIdea: form.campaignIdea,
        targetAmount: Number(form.targetAmount),
      });
      setSubmitting(false);
      if (!result.ok) {
        setErrors({ form: result.error });
        error("Application not submitted", result.error);
        return;
      }
      setSubmitted(result.data);
      success("Application submitted", "The WarmConnect team can now review it in the admin workspace.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 400);
  }

  if (submitted) {
    return (
      <div className="container-page animate-fade-up py-10 sm:py-14">
        <div className="mx-auto max-w-2xl">
          <Card className="overflow-hidden shadow-soft">
            <div className="h-1 bg-gradient-to-r from-pine-600 via-ember-400 to-sky-400" aria-hidden="true" />
            <div className="relative overflow-hidden border-b border-sand bg-gradient-to-br from-cream/80 via-ember-50/50 to-pine-50/60 px-6 py-8 text-center sm:px-10">
              <div className="pointer-events-none absolute -left-10 -top-10 h-36 w-36 animate-float rounded-full bg-pine-200/30 blur-2xl" aria-hidden="true" />
              <span className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#E7F3EC] to-white text-[#1F7A4D] shadow-sm ring-1 ring-[#BFDDCB]">
                <span className="absolute inset-0 animate-pulse-ring rounded-full bg-pine-300/50" aria-hidden="true" />
                <CheckCircle2 className="relative h-7 w-7 animate-check-pop" aria-hidden="true" />
              </span>
              <h1 className="relative mt-4 text-3xl font-semibold tracking-[-0.025em] text-ink">
                Application received.
              </h1>
              <p className="relative mx-auto mt-2 max-w-md text-[13px] leading-6 text-ink-muted">
                {submitted.organizationName} is now in the WarmConnect review queue. Reference{" "}
                <span className="font-mono font-semibold text-ink">{submitted.reference}</span>.
              </p>
            </div>
            <div className="px-6 py-7 sm:px-10">
              <h2 className="text-[16px] font-semibold text-ink">What happens next</h2>
              <ol className="stagger-in mt-4 space-y-3">
                {[
                  {
                    icon: ClipboardCheck,
                    title: "WarmConnect reviews your application",
                    body: "The team reads your mission and campaign idea, and moves it into review.",
                  },
                  {
                    icon: CalendarClock,
                    title: "A video call or email follow-up",
                    body: "If it looks like a fit, the team schedules a video call or sends a follow-up email.",
                  },
                  {
                    icon: CheckCircle2,
                    title: "Approval activates an organizer account",
                    body: `On approval, an organizer account is created for ${submitted.email}. In this demo it uses the password demo1234.`,
                  },
                ].map((step) => {
                  const Icon = step.icon;
                  return (
                    <li key={step.title} className="interactive-tile flex items-start gap-3 rounded-xl border border-sand bg-gradient-to-r from-cream/60 to-white p-3.5 shadow-paper hover:border-pine-200">
                      <span className="icon-tile h-8 w-8 rounded-lg bg-white text-pine-700 ring-sand">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-[12.5px] font-semibold text-ink">{step.title}</p>
                        <p className="mt-0.5 text-[11.5px] leading-5 text-ink-muted">{step.body}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                <ButtonLink to="/" variant="outline">
                  Back to home
                </ButtonLink>
                <ButtonLink to="/transparency" variant="ghost">
                  See how published records work
                </ButtonLink>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setSubmitted(null);
                    setForm(initialForm);
                  }}
                >
                  Submit another
                </Button>
              </div>
              <p className="mt-4 text-[10.5px] leading-5 text-ink-muted">
                This is a local demo submission. To review it yourself, sign in as{" "}
                <span className="font-semibold text-ink">admin@warmconnect.demo</span> (password{" "}
                <span className="font-mono font-semibold text-ink">demo1234</span>) and open
                Organizer applications.
              </p>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-16">
      <section className="bg-hero-mesh border-b border-sand">
        <div className="container-page grid gap-8 py-12 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="animate-fade-up">
            <div className="flex flex-wrap items-center gap-2">
              <p className="eyebrow">Organizer portal</p>
              <DemoBadge label="Application demo" />
            </div>
            <h1 className="mt-4 text-[38px] font-semibold leading-[1.06] tracking-[-0.035em] text-ink sm:text-[48px]">
              Run a winter campaign <span className="text-gradient-warm">in your own community.</span>
            </h1>
            <p className="mt-3 max-w-xl text-[14px] leading-7 text-ink-600">
              Organizations, community groups and mutual aid collectives can apply to become
              WarmConnect campaign organizers. Approved organizers get a workspace to create
              campaigns, manage their own private pool, post updates and review campaign-scoped
              volunteer applications.
            </p>
            <ul className="stagger-in mt-6 space-y-2.5 text-[12.5px] leading-6 text-ink-600">
              {[
                "Every campaign has its own head organizer and its own private money pool.",
                "Campaign donations carry a 5% platform fee; 95% is credited to that campaign's pool.",
                "Volunteers apply to a specific campaign, and only that campaign's head organizer reviews them.",
                "The WarmConnect team reviews each organizer application, schedules a video call or sends an email, then approves or declines.",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-pine-600" aria-hidden="true" />
                  {line}
                </li>
              ))}
            </ul>
            {isOrganizer ? (
              <div className="mt-6 rounded-xl border border-pine-200 bg-gradient-to-br from-pine-50 to-white p-4 shadow-paper">
                <p className="text-[12px] font-semibold text-pine-700">
                  You're already signed in as an organizer, {currentUser?.name}.
                </p>
                <div className="mt-3">
                  <ButtonLink to="/organizer" size="sm" variant="primary" trailingIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                    Open organizer workspace
                  </ButtonLink>
                </div>
              </div>
            ) : null}
          </div>

          <Card className="surface-color relative animate-fade-up overflow-hidden p-6 shadow-soft [animation-delay:140ms] hover:shadow-lift sm:p-7">
            <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-pine-600 via-ember-400 to-sky-400" aria-hidden="true" />
            <p className="eyebrow">Review process</p>
            <ol className="mt-4 space-y-4">
              {[
                { icon: ClipboardCheck, title: "Submitted", body: "Your application enters the WarmConnect team admin queue." },
                { icon: Sparkles, title: "In review", body: "The team reads your mission, campaign idea and target." },
                { icon: Video, title: "Video call or email", body: "The team schedules a video call or sends a follow-up email." },
                { icon: CheckCircle2, title: "Approved", body: "An organizer account is activated for your email with the demo password demo1234." },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <li key={step.title} className="group flex items-start gap-3">
                    <span className="icon-tile h-8 w-8 rounded-lg bg-gradient-to-br from-pine-100 to-pine-200/70 text-pine-700 ring-pine-200">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-[12.5px] font-semibold text-ink">{step.title}</p>
                      <p className="mt-0.5 text-[11.5px] leading-5 text-ink-muted">{step.body}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
            <p className="mt-5 flex items-start gap-2 border-t border-sand pt-4 text-[10.5px] leading-5 text-ink-muted">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              This is a demonstration application. Nothing is sent outside your browser; the admin
              demo account can approve it locally.
            </p>
          </Card>
        </div>
      </section>

      <section className="container-page pt-10">
        <div className="mx-auto max-w-3xl">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2" data-reveal="up">
            <div>
              <p className="eyebrow">Application form</p>
              <h2 className="mt-1 text-[26px] font-semibold tracking-[-0.025em] text-ink">
                Tell us about your group.
              </h2>
            </div>
            <Link to="/login" className="text-[11.5px] font-semibold text-pine-700 underline decoration-ember-300 underline-offset-2 transition hover:text-ember-700 hover:decoration-ember-500">
              Already approved? Sign in
            </Link>
          </div>

          <form onSubmit={handleSubmit} noValidate className="surface-color rounded-2xl border border-ink/10 bg-white p-5 shadow-soft sm:p-7" data-reveal="up">
            {errors.form ? (
              <div role="alert" className="mb-4 animate-fade-up rounded-xl border border-[#F2CFC9] bg-gradient-to-br from-[#FDF5F3] to-white px-3.5 py-2.5 text-[12px] font-medium text-[#8C231A] shadow-paper">
                {errors.form}
              </div>
            ) : null}
            <FormSection step="1" title="Lead applicant" description="The person who will be the main contact and head organizer.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Full name"
                  required
                  value={form.applicantName}
                  onChange={(event) => update("applicantName", event.target.value)}
                  error={errors.applicantName}
                  placeholder="e.g. Tomasz Zielinski"
                />
                <Input
                  label="Email address"
                  type="email"
                  required
                  value={form.email}
                  onChange={(event) => update("email", event.target.value)}
                  error={errors.email}
                  placeholder="you@example.org"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Phone"
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(event) => update("phone", event.target.value)}
                  error={errors.phone}
                  placeholder="+1 (555) 000-0000"
                />
                <Input
                  label="Website"
                  optional
                  value={form.website}
                  onChange={(event) => update("website", event.target.value)}
                  placeholder="https://yourgroup.example"
                />
              </div>
            </FormSection>

            <FormSection step="2" title="Your organization or group" description="Who is organizing, and where do you serve?">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Organization or group name"
                  required
                  value={form.organizationName}
                  onChange={(event) => update("organizationName", event.target.value)}
                  error={errors.organizationName}
                  placeholder="e.g. Warm Steps Cleveland"
                />
                <Select
                  label="Organization type"
                  required
                  value={form.organizationType}
                  onChange={(event) => update("organizationType", event.target.value)}
                >
                  {ORGANIZATION_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </Select>
              </div>
              <Input
                label="City or region you serve"
                required
                value={form.location}
                onChange={(event) => update("location", event.target.value)}
                error={errors.location}
                placeholder="e.g. Southbank, Cleveland, OH"
              />
              <Textarea
                label="Your mission"
                required
                value={form.mission}
                onChange={(event) => update("mission", event.target.value)}
                error={errors.mission}
                placeholder="Who do you help, and how does your group work in the community? (at least 20 characters)"
              />
            </FormSection>

            <FormSection step="3" title="Your first campaign idea" description="A rough plan is fine — you can refine it after approval.">
              <Textarea
                label="What campaign would you like to run?"
                required
                value={form.campaignIdea}
                onChange={(event) => update("campaignIdea", event.target.value)}
                error={errors.campaignIdea}
                placeholder="What need does it cover, who does it help, and what would the money buy? (at least 15 characters)"
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Expected campaign target (USD)"
                  type="number"
                  min={100}
                  step={50}
                  required
                  value={form.targetAmount}
                  onChange={(event) => update("targetAmount", event.target.value)}
                  error={errors.targetAmount}
                  hint={`You entered ${formatCurrency(Number(form.targetAmount) || 0)}.`}
                />
                <div className="rounded-xl border border-pine-200/70 bg-gradient-to-br from-pine-50/70 to-white p-3.5 shadow-paper">
                  <p className="flex items-center gap-2 text-[11px] font-semibold text-pine-700">
                    <span className="icon-tile h-6 w-6 rounded-md bg-white ring-pine-200">
                      <Building2 className="h-3 w-3" aria-hidden="true" />
                    </span>
                    Approved organizers can
                  </p>
                  <p className="mt-1 text-[10.5px] leading-5 text-ink-muted">
                    Launch campaigns, record private pool expenses with receipts, post updates and
                    review their own campaigns' volunteer applications.
                  </p>
                </div>
              </div>
            </FormSection>

            <div className="flex flex-col items-start justify-between gap-3 border-t border-sand pt-4 sm:flex-row sm:items-center">
              <p className="flex items-start gap-1.5 text-[10.5px] leading-5 text-ink-muted">
                <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                We use your email only to review this application and set up your organizer account.
              </p>
              <Button
                type="submit"
                variant="accent"
                size="lg"
                loading={submitting}
                trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                className="shrink-0"
              >
                {submitting ? "Submitting" : "Submit application"}
              </Button>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Badge tone="info">Demo application</Badge>
              <span className="text-[10px] text-ink-muted">
                Stored in this browser only · reviewable from admin@warmconnect.demo
              </span>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
