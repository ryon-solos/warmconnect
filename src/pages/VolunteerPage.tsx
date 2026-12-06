import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  CalendarClock,
  Check,
  ClipboardList,
  HandHeart,
  HeartHandshake,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Users,
  Megaphone,
  ArrowRight,
} from "lucide-react";
import type { Volunteer, VolunteerActivity } from "../types";
import { useStore } from "../context/StoreContext";
import { useToast } from "../context/ToastContext";
import { AVAILABILITY_OPTIONS, VOLUNTEER_ACTIVITIES } from "../lib/constants";
import { formatDate, isEmail, isPhone } from "../lib/utils";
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
import { VolunteerStatusBadge } from "../components/domain/StatusBadges";
import { CampaignArt } from "../components/domain/CampaignArt";

const activityIcons: Record<VolunteerActivity, typeof HandHeart> = {
  community_coordination: Users,
  supply_collection: PackageCheck,
  distribution: ClipboardList,
  promotion: Megaphone,
  other: HeartHandshake,
};

const tones = [
  "bg-ice-50 text-ice-600",
  "bg-[#F7EDE2] text-[#8A5334]",
  "bg-ember-50 text-ember-600",
  "bg-[#E8EFE9] text-pine-600",
  "bg-[#F0EAF5] text-[#5A4A73]",
];

interface FormState {
  name: string;
  email: string;
  phone: string;
  location: string;
  availability: string;
  skills: string;
  activity: VolunteerActivity | "";
  consent: boolean;
}

export function VolunteerPage() {
  const { db, currentUser, registerVolunteer } = useStore();
  const { success, error } = useToast();
  const existing = currentUser
    ? db.volunteers.find(
        (volunteer) =>
          volunteer.userId === currentUser.id ||
          volunteer.email.toLowerCase() === currentUser.email.toLowerCase(),
      )
    : undefined;
  const [form, setForm] = useState<FormState>({
    name: currentUser?.name ?? "",
    email: currentUser?.email ?? "",
    phone: currentUser?.phone ?? "",
    location: currentUser?.location ?? "",
    availability: "",
    skills: "",
    activity: "",
    consent: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<Volunteer | null>(null);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = "Please enter your full name.";
    if (!isEmail(form.email)) next.email = "Enter a valid email address.";
    if (!isPhone(form.phone)) next.phone = "Enter a phone number so a coordinator can reach you.";
    if (form.location.trim().length < 3) next.location = "Add your city or neighbourhood.";
    if (!form.availability) next.availability = "Choose when you're usually available.";
    if (!form.activity) next.activity = "Choose the kind of support you're interested in.";
    if (!form.consent) next.consent = "Please confirm you understand this is a demo application.";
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
      const result = registerVolunteer({
        name: form.name,
        email: form.email,
        phone: form.phone,
        location: form.location,
        availability: form.availability,
        skills: form.skills,
        activity: form.activity as VolunteerActivity,
      });
      setSubmitting(false);
      if (!result.ok) {
        error("We couldn't submit that application", result.error);
        return;
      }
      setSubmitted(result.data);
      success("Application received", "Your volunteer application is now pending organizer review.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 500);
  }

  const existingOrSubmitted = submitted ?? existing;
  const activeCampaign = db.campaigns.find((campaign) => campaign.status === "active" && campaign.published);

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="grid items-center gap-10 lg:grid-cols-[1.08fr_0.92fr]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="eyebrow">Volunteer with WarmConnect</p>
            <DemoBadge label="Demo opportunities" />
          </div>
          <h1 className="mt-3 max-w-2xl font-display text-[40px] font-semibold leading-[1.04] tracking-[-0.03em] text-ink sm:text-[50px]">
            The warmest thing you can give is time.
          </h1>
          <p className="mt-4 max-w-xl text-[14.5px] leading-7 text-ink-600">
            Every campaign is powered by people who can spare a morning, a car journey or an hour of
            careful coordination. Tell us how you'd like to help and we'll match you with a local
            need.
          </p>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[12px] text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-ember-500" aria-hidden="true" />
              {db.volunteers.filter((v) => v.status === "approved" || v.status === "active").length} approved
              volunteers in this demo
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarClock className="h-3.5 w-3.5 text-ember-500" aria-hidden="true" />
              Flexible, one-off or recurring
            </span>
          </div>
        </div>

        <div className="relative">
          <div className="overflow-hidden rounded-[28px] border border-sand shadow-soft">
            {activeCampaign ? (
              <div className="relative">
                <CampaignArt campaign={activeCampaign} className="h-52 sm:h-60" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 to-transparent p-4 pt-12">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ember-300">
                    Active in this demo
                  </p>
                  <p className="mt-1 text-[14px] font-semibold text-cream">{activeCampaign.title}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-white/60">
                    <MapPin className="h-3 w-3" aria-hidden="true" />
                    {activeCampaign.location}
                  </p>
                </div>
              </div>
            ) : null}
          </div>
          <div className="absolute -bottom-4 -left-3 hidden rounded-2xl border border-sand bg-white p-3 shadow-lift sm:block">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-pine-100 text-pine-600">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[10.5px] font-semibold text-ink">Screened & supported</p>
                <p className="text-[9px] text-ink-muted">Coordinator contact · demo policy</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {VOLUNTEER_ACTIVITIES.map((activity, index) => {
          const Icon = activityIcons[activity.value];
          return (
            <div key={activity.value} className="rounded-2xl border border-sand/80 bg-white p-4 shadow-soft">
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tones[index % tones.length]}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="mt-3 text-[12px] font-semibold leading-5 text-ink">{activity.label}</p>
              <p className="mt-1 text-[10.5px] leading-5 text-ink-muted">{activity.description}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-[0.72fr_1.28fr]">
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-3xl border border-sand bg-cream/60 p-5 sm:p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">What happens next</p>
            <ol className="mt-4 space-y-4">
              {[
                {
                  title: "We review your application",
                  body: "An organizer checks your availability and the kinds of support you've offered.",
                },
                {
                  title: "A coordinator gets in touch",
                  body: "If there's a match, a real organizer would contact you to confirm details and any screening.",
                },
                {
                  title: "You choose what works",
                  body: "Volunteering is flexible. You can decline a task or pause at any time.",
                },
              ].map((step, index) => (
                <li key={step.title} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-ink shadow-sm">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-[12px] font-semibold text-ink">{step.title}</p>
                    <p className="mt-0.5 text-[10.5px] leading-5 text-ink-muted">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-3 rounded-3xl border border-sand bg-white p-5">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ink">
              <HeartHandshake className="h-3.5 w-3.5 text-ember-500" aria-hidden="true" />
              Not sure where you fit?
            </p>
            <p className="mt-1 text-[10.5px] leading-5 text-ink-muted">
              Choose “Other support” and describe your skills. Coordination, translation, driving and
              listening are all valuable in a cold snap.
            </p>
            <Link to="/campaigns" className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-ember-600 hover:text-ember-700">
              See what's active <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
          <p className="mt-4 text-[10px] leading-5 text-ink-muted">
            Demo applications are stored only in this browser. No background checks, messages or
            commitments are made.
          </p>
        </aside>

        <div>
          {existingOrSubmitted ? (
            <div className="overflow-hidden rounded-[28px] border border-sand bg-white shadow-soft">
              <div className="border-b border-sand bg-[#F7F5EF] p-6 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-pine-100 text-pine-600">
                  <Check className="h-6 w-6" aria-hidden="true" />
                </span>
                <h2 className="mt-3 font-display text-2xl font-semibold tracking-[-0.01em] text-ink">
                  {submitted ? "Thank you for raising your hand." : "You already have an application."}
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-[12.5px] leading-6 text-ink-muted">
                  {submitted
                    ? "Your application is in the organizer queue. In this demo, no messages will be sent and no volunteer shift will be arranged."
                    : "This demo workspace already has an application linked to your account. You can review or update it from your dashboard."}
                </p>
                <div className="mt-4 flex justify-center">
                  <VolunteerStatusBadge status={existingOrSubmitted.status} />
                </div>
              </div>
              <div className="p-5 sm:p-7">
                <dl className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Name</dt>
                    <dd className="mt-0.5 text-[12.5px] font-medium text-ink">{existingOrSubmitted.name}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Location</dt>
                    <dd className="mt-0.5 flex items-center gap-1 text-[12.5px] font-medium text-ink">
                      <MapPin className="h-3.5 w-3.5 text-ember-500" aria-hidden="true" />
                      {existingOrSubmitted.location}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Availability</dt>
                    <dd className="mt-0.5 text-[12.5px] font-medium text-ink">{existingOrSubmitted.availability}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Interest</dt>
                    <dd className="mt-0.5 text-[12.5px] font-medium text-ink">
                      {VOLUNTEER_ACTIVITIES.find((item) => item.value === existingOrSubmitted.activity)?.label}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Submitted</dt>
                    <dd className="mt-0.5 text-[12.5px] font-medium text-ink">{formatDate(existingOrSubmitted.createdAt)}</dd>
                  </div>
                </dl>
                <div className="mt-5 flex flex-col gap-2 border-t border-sand pt-4 sm:flex-row">
                  {currentUser ? (
                    <ButtonLink to="/dashboard/volunteer" variant="primary" size="md">
                      Manage my volunteering
                    </ButtonLink>
                  ) : (
                    <ButtonLink to="/login?next=%2Fdashboard%2Fvolunteer" variant="primary" size="md">
                      Sign in to manage this
                    </ButtonLink>
                  )}
                  <ButtonLink to="/campaigns" variant="outline" size="md">
                    Explore campaigns
                  </ButtonLink>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="rounded-[28px] border border-sand bg-white p-5 shadow-soft sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand/80 pb-4">
                <div>
                  <h2 className="font-display text-[22px] font-semibold tracking-[-0.01em] text-ink">
                    Volunteer application
                  </h2>
                  <p className="mt-0.5 text-[12px] text-ink-muted">No commitment yet — just tell us what suits you.</p>
                </div>
                <DemoBadge label="Demo form" />
              </div>

              <div className="mt-5 space-y-6">
                <FormSection step="1" title="About you">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Input
                      label="Full name"
                      required
                      autoComplete="name"
                      value={form.name}
                      onChange={(event) => update("name", event.target.value)}
                      error={errors.name}
                      placeholder="Your name"
                    />
                    <Input
                      label="Email address"
                      type="email"
                      required
                      autoComplete="email"
                      value={form.email}
                      onChange={(event) => update("email", event.target.value)}
                      error={errors.email}
                      placeholder="you@example.com"
                    />
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Input
                      label="Phone"
                      type="tel"
                      required
                      autoComplete="tel"
                      value={form.phone}
                      onChange={(event) => update("phone", event.target.value)}
                      error={errors.phone}
                      placeholder="+1 (555) 000-0000"
                    />
                    <Input
                      label="City or neighbourhood"
                      required
                      autoComplete="address-level2"
                      value={form.location}
                      onChange={(event) => update("location", event.target.value)}
                      error={errors.location}
                      placeholder="e.g. Northside"
                    />
                  </div>
                </FormSection>

                <FormSection step="2" title="How you'd like to help">
                  <div>
                    <p className="text-[13px] font-semibold text-ink">
                      Preferred activity <span className="text-ember-500">*</span>
                    </p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {VOLUNTEER_ACTIVITIES.map((activity) => {
                        const Icon = activityIcons[activity.value];
                        const selected = form.activity === activity.value;
                        return (
                          <label
                            key={activity.value}
                            className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3 transition ${
                              selected
                                ? "border-ember-300 bg-ember-50/60 ring-1 ring-ember-200"
                                : "border-sand hover:border-ink/20"
                            }`}
                          >
                            <input
                              type="radio"
                              name="activity"
                              value={activity.value}
                              checked={selected}
                              onChange={() => update("activity", activity.value)}
                              className="sr-only"
                            />
                            <span
                              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                                selected ? "bg-ember-500 text-white" : "bg-cream text-ink-600"
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                            <span>
                              <span className="block text-[11.5px] font-semibold text-ink">{activity.label}</span>
                              <span className="mt-0.5 block text-[10px] leading-4 text-ink-muted">{activity.description}</span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    {errors.activity ? (
                      <p className="mt-1.5 text-[12px] font-medium text-[#B42318]" role="alert">
                        {errors.activity}
                      </p>
                    ) : null}
                  </div>

                  <Select
                    label="General availability"
                    required
                    value={form.availability}
                    onChange={(event) => update("availability", event.target.value)}
                    error={errors.availability}
                  >
                    <option value="">Select your availability</option>
                    {AVAILABILITY_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </Select>

                  <Textarea
                    label="Skills, access or anything useful to know"
                    optional
                    value={form.skills}
                    onChange={(event) => update("skills", event.target.value)}
                    placeholder="e.g. I have a car and can do weekend deliveries; I speak Spanish; I can help with spreadsheets."
                    hint="No need to share medical or identity information."
                    maxLength={500}
                  />

                  <Checkbox
                    label={
                      <>
                        I understand this is a demonstration application, not a real volunteering
                        commitment. <span className="text-ember-500">*</span>
                      </>
                    }
                    description="In this demo your details stay in your browser and no coordinator will contact you."
                    checked={form.consent}
                    onChange={(event) => update("consent", event.target.checked)}
                    error={errors.consent}
                  />
                </FormSection>

                <div className="flex flex-col gap-3 border-t border-sand/80 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="flex items-start gap-1.5 text-[10px] leading-4 text-ink-muted sm:max-w-xs">
                    <Sparkles className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                    Applications are reviewed by an organizer role in this demo.
                  </p>
                  <Button
                    type="submit"
                    variant="accent"
                    size="lg"
                    loading={submitting}
                    trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  >
                    {submitting ? "Submitting" : "Submit application"}
                  </Button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
