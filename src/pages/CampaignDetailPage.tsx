import { useMemo, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Eye,
  HeartHandshake,
  Info,
  Link2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useStore } from "../context/StoreContext";
import { useToast } from "../context/ToastContext";
import {
  AVAILABILITY_OPTIONS,
  CAMPAIGN_CATEGORY_LABELS,
  CAMPAIGN_STATUS_META,
} from "../lib/constants";
import { campaignStats } from "../lib/selectors";
import { formatCurrency, formatDate } from "../lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  DemoBadge,
  FormSection,
  Input,
  Progress,
  SectionHeading,
  Select,
  Textarea,
} from "../components/ui";
import { CampaignArt } from "../components/domain/CampaignArt";
import { CampaignCard } from "../components/domain/CampaignCard";
import { CampaignStatusBadge } from "../components/domain/StatusBadges";
import { WatchAdButton } from "../components/domain/WatchAdModal";
import { DONATION_FEE_HINTS } from "../lib/copy";

export function CampaignDetailPage() {
  const { campaignId } = useParams();
  const { db, currentUser, applyAsVolunteer } = useStore();
  const { success, error: toastError } = useToast();
  const [copied, setCopied] = useState(false);
  const [volunteerForm, setVolunteerForm] = useState({
    name: currentUser?.name ?? "",
    email: currentUser?.email ?? "",
    phone: currentUser?.phone ?? "",
    location: currentUser?.location ?? "",
    availability: "",
    skills: "",
    motivation: "",
  });
  const [volunteerErrors, setVolunteerErrors] = useState<Record<string, string>>({});
  const [applying, setApplying] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const campaign = db.campaigns.find((item) => item.id === campaignId && item.published);

  const publishedExpenses = useMemo(
    () =>
      campaign
        ? db.poolEntries
            .filter(
              (entry) =>
                entry.campaignId === campaign.id &&
                entry.kind === "expense" &&
                entry.published,
            )
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [db.poolEntries, campaign],
  );

  if (!campaign) {
    return (
      <div className="container-page py-20 text-center">
        <p className="eyebrow">Campaign not found</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-[-0.03em] text-ink">
          This campaign isn't available.
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[14px] leading-7 text-ink-muted">
          It may have been unpublished, removed, or the link may be incorrect. Demo data can be reset
          from the top banner at any time.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <ButtonLink to="/campaigns">Back to campaigns</ButtonLink>
          <ButtonLink to="/direct-fund" variant="outline">
            WarmConnect Direct Fund
          </ButtonLink>
        </div>
      </div>
    );
  }

  const stats = campaignStats(db, campaign);
  const status = CAMPAIGN_STATUS_META[campaign.status];
  const active = campaign.status === "active";
  const closed = campaign.status === "completed";
  const publishedSpend = publishedExpenses.reduce((sum, entry) => sum + entry.amount, 0);
  const related = db.campaigns
    .filter((item) => item.published && item.id !== campaign.id && item.status === "active")
    .slice(0, 3);
  const organizer = db.users.find((user) => user.id === campaign.organizerId);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      success("Campaign link copied", "Share it with someone who might want to back it.");
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      toastError("Unable to copy the link", "You can copy the URL from your browser's address bar.");
    }
  }

  function updateVolunteer<K extends keyof typeof volunteerForm>(
    key: K,
    value: (typeof volunteerForm)[K],
  ) {
    setVolunteerForm((current) => ({ ...current, [key]: value }));
    setVolunteerErrors((current) => ({ ...current, [key]: "" }));
  }

  function handleVolunteerSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!campaign) return;
    const next: Record<string, string> = {};
    if (volunteerForm.name.trim().length < 2) next.name = "Enter your full name.";
    if (!volunteerForm.email.includes("@")) next.email = "Enter a valid email address.";
    if (volunteerForm.phone.trim().length < 7) next.phone = "Add a contact phone number.";
    if (volunteerForm.location.trim().length < 3) next.location = "Add your city or neighbourhood.";
    if (!volunteerForm.availability) next.availability = "Choose when you are available.";
    if (volunteerForm.motivation.trim().length < 10) {
      next.motivation = "Tell the head organizer how you would like to help (at least 10 characters).";
    }
    setVolunteerErrors(next);
    if (Object.keys(next).length > 0) return;

    setApplying(true);
    const result = applyAsVolunteer(campaign.id, {
      name: volunteerForm.name,
      email: volunteerForm.email,
      phone: volunteerForm.phone,
      location: volunteerForm.location,
      availability: volunteerForm.availability,
      skills: volunteerForm.skills,
      motivation: volunteerForm.motivation,
    });
    setApplying(false);
    if (!result.ok) {
      setVolunteerErrors({ form: result.error });
      toastError("Application not submitted", result.error);
      return;
    }
    setSubmittedId(result.data.id);
    success(
      "Application sent to the head organizer",
      `Only ${organizer?.name ?? "the campaign's head organizer"} can review applications for ${campaign.title}.`,
    );
    setVolunteerForm((current) => ({
      ...current,
      availability: "",
      skills: "",
      motivation: "",
    }));
  }

  return (
    <div className="pb-16">
      <div className="border-b border-sand bg-white">
        <div className="container-page flex items-center justify-between gap-3 py-4">
          <Link
            to="/campaigns"
            className="group inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12px] font-semibold text-ink-600 transition duration-200 hover:bg-cream hover:text-pine-700"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true" />
            All campaigns
          </Link>
          <div className="flex items-center gap-2">
            <DemoBadge label="Sample campaign" />
            <Button variant="subtle" size="sm" onClick={copyLink} leadingIcon={<Link2 className="h-3.5 w-3.5" />}>
              {copied ? "Copied" : "Share"}
            </Button>
          </div>
        </div>
      </div>

      <div className="container-page animate-fade-up pt-6 sm:pt-8">
        <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:gap-12">
          <div>
            <div className="group overflow-hidden rounded-2xl border border-ink/10 shadow-soft">
              <CampaignArt campaign={campaign} className="h-56 transition-transform duration-700 ease-out group-hover:scale-[1.02] sm:h-72" />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <CampaignStatusBadge status={campaign.status} />
              <Badge>{CAMPAIGN_CATEGORY_LABELS[campaign.category]}</Badge>
              <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
                <MapPin className="h-3 w-3" aria-hidden="true" />
                {campaign.location}
              </span>
            </div>
            <h1 className="mt-3 text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:text-[42px]">
              {campaign.title}
            </h1>
            <span className="mt-3 block h-1 w-14 rounded-full bg-gradient-to-r from-ember-500 via-ember-400 to-pine-600" aria-hidden="true" />
            <p className="mt-2 text-[15px] leading-7 text-ink-600">{campaign.tagline}</p>
            <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-ink-muted">
              <span>
                Led by <span className="font-semibold text-ink-600">{campaign.organizationName}</span>
                {organizer ? ` · Head organizer ${organizer.name}` : ""}
              </span>
              <span aria-hidden="true">·</span>
              <span>{stats.daysLeft > 0 ? `${stats.daysLeft} days left` : "Closing date passed"}</span>
            </p>

            <hr className="my-6 border-sand" />

            <div className="prose-warm">
              {campaign.story.map((paragraph) => (
                <p key={paragraph.slice(0, 40)}>{paragraph}</p>
              ))}
            </div>

            <div className="surface-color mt-8 rounded-2xl border border-ink/10 bg-white p-5 shadow-paper" data-reveal="up">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[13px] font-semibold text-ink">What this campaign provides</h2>
                <DemoBadge label="Sample essentials" />
              </div>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {campaign.essentials.map((essential) => (
                  <li key={essential} className="flex items-start gap-2 text-[12.5px] leading-5 text-ink-600">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-500" aria-hidden="true" />
                    {essential}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8" data-reveal="up">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-2xl font-semibold tracking-[-0.01em] text-ink">
                  Campaign updates
                </h2>
                <DemoBadge label="Demo updates" />
              </div>
              {campaign.updates.length ? (
                <ol className="mt-4 space-y-3">
                  {[...campaign.updates].reverse().map((update) => (
                    <li key={update.id} className="card-interactive group rounded-xl2 border border-sand bg-gradient-to-br from-white to-cream/30 p-4 shadow-paper sm:p-5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-[13.5px] font-semibold text-ink">{update.title}</h3>
                        <time className="text-[10.5px] text-ink-muted" dateTime={update.at}>
                          {formatDate(update.at)}
                        </time>
                      </div>
                      <p className="mt-1.5 text-[12.5px] leading-6 text-ink-muted">{update.body}</p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-3 rounded-xl2 border border-sand bg-cream/60 p-4 text-[12px] text-ink-muted">
                  No updates have been shared for this campaign yet.
                </p>
              )}
            </div>

            {/* Volunteer application scoped to this campaign */}
            <section id="volunteer" className="surface-color mt-8 scroll-mt-28 rounded-2xl border border-ink/10 bg-white p-5 shadow-soft sm:p-6" data-reveal="up">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="eyebrow">Campaign volunteers</p>
                  <h2 className="mt-2 text-[24px] font-semibold tracking-[-0.02em] text-ink">
                    Apply as a volunteer for this campaign
                  </h2>
                  <p className="mt-1.5 max-w-xl text-[12.5px] leading-6 text-ink-muted">
                    This application goes only to the head organizer of {campaign.title}
                    {organizer ? ` (${organizer.name})` : ""}. There is no general volunteer pool —
                    each campaign reviews its own helpers.
                  </p>
                </div>
                <Badge tone="info">Campaign-scoped</Badge>
              </div>

              {submittedId ? (
                <div className="mt-5 animate-scale-in rounded-xl border border-[#BFDDCB] bg-gradient-to-br from-[#F3FAF6] to-white p-4 shadow-paper">
                  <p className="flex items-center gap-2 text-[13px] font-semibold text-pine-700">
                    <CheckCircle2 className="h-4 w-4 animate-check-pop text-pine-600" aria-hidden="true" />
                    Application sent to the head organizer
                  </p>
                  <p className="mt-1.5 text-[12px] leading-5 text-ink-600">
                    Reference <span className="font-mono font-semibold">{submittedId}</span>. You
                    can follow its status from your donor dashboard under Volunteer applications.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={() => setSubmittedId(null)}>
                      Submit another application
                    </Button>
                    {currentUser ? (
                      <ButtonLink to="/dashboard/volunteer" size="sm" variant="ghost">
                        View my applications
                      </ButtonLink>
                    ) : (
                      <ButtonLink to={`/login?next=${encodeURIComponent(`/campaigns/${campaign.id}#volunteer`)}`} size="sm" variant="ghost">
                        Sign in to track it
                      </ButtonLink>
                    )}
                  </div>
                </div>
              ) : !active ? (
                <p className="mt-5 rounded-xl border border-sand bg-cream/60 p-4 text-[12.5px] leading-6 text-ink-muted">
                  This campaign is {status.label.toLowerCase()} and is not accepting new volunteer
                  applications right now.
                </p>
              ) : (
                <form onSubmit={handleVolunteerSubmit} noValidate className="mt-5">
                  {volunteerErrors.form ? (
                    <div
                      role="alert"
                      className="mb-4 rounded-xl border border-[#F2CFC9] bg-[#FDF5F3] px-3.5 py-2.5 text-[12px] font-medium text-[#8C231A]"
                    >
                      {volunteerErrors.form}
                    </div>
                  ) : null}
                  <FormSection title="About you" description="Shared only with this campaign's head organizer.">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input
                        label="Full name"
                        required
                        value={volunteerForm.name}
                        onChange={(event) => updateVolunteer("name", event.target.value)}
                        error={volunteerErrors.name}
                        placeholder="e.g. Maya Thompson"
                      />
                      <Input
                        label="Email address"
                        type="email"
                        required
                        value={volunteerForm.email}
                        onChange={(event) => updateVolunteer("email", event.target.value)}
                        error={volunteerErrors.email}
                        placeholder="you@example.com"
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input
                        label="Phone"
                        type="tel"
                        required
                        value={volunteerForm.phone}
                        onChange={(event) => updateVolunteer("phone", event.target.value)}
                        error={volunteerErrors.phone}
                        placeholder="+1 (555) 000-0000"
                      />
                      <Input
                        label="City or neighbourhood"
                        required
                        value={volunteerForm.location}
                        onChange={(event) => updateVolunteer("location", event.target.value)}
                        error={volunteerErrors.location}
                        placeholder="e.g. Riverside, Portland, OR"
                      />
                    </div>
                  </FormSection>
                  <FormSection title="How you can help">
                    <Select
                      label="Availability"
                      required
                      value={volunteerForm.availability}
                      onChange={(event) => updateVolunteer("availability", event.target.value)}
                      error={volunteerErrors.availability}
                    >
                      <option value="">Choose your availability</option>
                      {AVAILABILITY_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </Select>
                    <Input
                      label="Skills or experience"
                      optional
                      value={volunteerForm.skills}
                      onChange={(event) => updateVolunteer("skills", event.target.value)}
                      placeholder="e.g. Van driver, sorting, first aid, languages"
                    />
                    <Textarea
                      label="How would you like to help?"
                      required
                      value={volunteerForm.motivation}
                      onChange={(event) => updateVolunteer("motivation", event.target.value)}
                      error={volunteerErrors.motivation}
                      placeholder="Tell this campaign's head organizer what you can do and when."
                    />
                  </FormSection>
                  <div className="flex flex-col gap-2 border-t border-sand pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="flex items-start gap-1.5 text-[10.5px] leading-4 text-ink-muted">
                      <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                      Nothing is shared publicly. Approval is decided by the head organizer alone.
                    </p>
                    <Button
                      type="submit"
                      variant="accent"
                      loading={applying}
                      leadingIcon={<HeartHandshake className="h-4 w-4" aria-hidden="true" />}
                    >
                      {applying ? "Sending application" : "Send volunteer application"}
                    </Button>
                  </div>
                </form>
              )}
            </section>

            <div className="mt-8 rounded-2xl border border-sand bg-gradient-to-br from-cream/70 via-white to-pine-50/50 p-5 shadow-paper">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-semibold text-ink">Published campaign spending</h2>
                <DemoBadge label="Public records only" />
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Raised</dt>
                  <dd className="mt-0.5 text-xl font-semibold text-ink">{formatCurrency(stats.grossRaised)}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Published spend</dt>
                  <dd className="mt-0.5 text-xl font-semibold text-ink">{formatCurrency(publishedSpend)}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Ad views</dt>
                  <dd className="mt-0.5 text-xl font-semibold text-pine-700">{stats.views}</dd>
                </div>
              </dl>

              {publishedExpenses.length ? (
                <ul className="mt-4 divide-y divide-sand rounded-xl border border-sand bg-white">
                  {publishedExpenses.slice(0, 5).map((entry) => (
                    <li key={entry.id} className="flex flex-wrap items-start justify-between gap-2 px-4 py-3">
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-semibold text-ink">{entry.description}</p>
                        <p className="mt-0.5 text-[10.5px] text-ink-muted">
                          {entry.vendor} · receipt {entry.receiptRef} · {formatDate(entry.createdAt)}
                        </p>
                      </div>
                      <span className="font-mono text-[12px] font-semibold text-ink">
                        {formatCurrency(entry.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 rounded-xl border border-sand bg-white p-4 text-[12px] text-ink-muted">
                  No spending has been published for this campaign yet.
                </p>
              )}

              <p className="mt-4 flex items-start gap-2 border-t border-sand pt-3 text-[10.5px] leading-5 text-ink-muted">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                The campaign's full private pool balance is visible only to its head organizer.
                Published receipts appear in the public ledger.
                <Link to="/transparency" className="ml-1 shrink-0 font-semibold text-pine-700 hover:underline">
                  Full ledger
                </Link>
              </p>
            </div>
          </div>

          <aside className="lg:sticky lg:top-28 lg:self-start" data-reveal="right">
            <div className="surface-color relative overflow-hidden rounded-2xl border border-ink/10 bg-white p-5 shadow-soft sm:p-6">
              <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-pine-600 via-ember-400 to-sky-400" aria-hidden="true" />
              <div className="flex items-end justify-between gap-2">
                <div>
                  <p className="text-[30px] font-semibold leading-none tracking-tight text-ink">
                    {formatCurrency(stats.grossRaised)}
                  </p>
                  <p className="mt-1 text-[11.5px] text-ink-muted">
                    raised of <span className="font-semibold text-ink-600">{formatCurrency(campaign.targetAmount)}</span> goal
                  </p>
                </div>
                <Badge tone={stats.progress >= 100 ? "success" : "ember"}>{stats.progress}%</Badge>
              </div>
              <Progress value={stats.progress} className="mt-4" label="Campaign funding progress" />
              <div className="mt-4 grid grid-cols-3 divide-x divide-sand rounded-xl border border-sand/80 bg-gradient-to-b from-cream/80 to-white py-2.5 text-center shadow-paper">
                <div>
                  <p className="text-[13px] font-semibold text-ember-700">{stats.donorCount}</p>
                  <p className="text-[9px] uppercase tracking-[0.06em] text-ink-muted">Donors</p>
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-sky-700">{stats.views}</p>
                  <p className="text-[9px] uppercase tracking-[0.06em] text-ink-muted">Ad views</p>
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-pine-700">
                    {closed ? "Closed" : stats.daysLeft > 0 ? stats.daysLeft : 0}
                  </p>
                  <p className="text-[9px] uppercase tracking-[0.06em] text-ink-muted">
                    {closed ? "Status" : "Days left"}
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-2">
                {closed ? (
                  <div className="rounded-xl bg-cream px-3 py-2.5 text-center text-[11.5px] font-medium text-ink-600">
                    This campaign is closed. You can still back another campaign or the Direct Fund.
                  </div>
                ) : active ? (
                  <>
                    <ButtonLink
                      to={`/donate?campaign=${campaign.id}`}
                      variant="accent"
                      size="lg"
                      fullWidth
                      leadingIcon={<HeartHandshake className="h-4 w-4" aria-hidden="true" />}
                      trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                    >
                      Donate to this campaign
                    </ButtonLink>
                    <WatchAdButton
                      target="campaign"
                      campaignId={campaign.id}
                      size="lg"
                      fullWidth
                      label="Watch ad · 97% to this campaign"
                    />
                  </>
                ) : (
                  <div className="rounded-xl bg-cream px-3 py-2.5 text-center text-[11.5px] font-medium text-ink-600">
                    This campaign is paused by its organizer.
                  </div>
                )}
                <ButtonLink
                  to={`/campaigns/${campaign.id}#volunteer`}
                  variant="subtle"
                  size="md"
                  fullWidth
                  leadingIcon={<Users className="h-4 w-4" aria-hidden="true" />}
                >
                  Apply as volunteer
                </ButtonLink>
              </div>

              <div className="mt-5 space-y-2.5 border-t border-sand pt-4">
                <p className="flex items-center gap-2 text-[11px] text-ink-muted">
                  <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {closed ? "Closed" : "Closes"} {formatDate(campaign.closesAt)}
                </p>
                <p className="flex items-center gap-2 text-[11px] text-ink-muted">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {campaign.location}
                </p>
                <p className="flex items-center gap-2 text-[11px] text-ink-muted">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Led by {campaign.organizationName}
                </p>
              </div>

              <div className="mt-4 rounded-xl border border-sky-200 bg-gradient-to-br from-sky-50 to-white p-3.5 shadow-paper">
                <p className="flex items-center gap-1.5 text-[10.5px] font-semibold text-sky-700">
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                  {DONATION_FEE_HINTS.campaign}
                </p>
                <p className="mt-1 text-[10.5px] leading-5 text-ink-600">
                  Donations carry a 5% platform fee — 95% is credited to this campaign's private
                  pool for its head organizer to spend. Campaign ad views send 97% of the prepaid
                  view cost to the same pool.
                </p>
              </div>
              <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-sand bg-cream/70 p-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-pine-700 ring-1 ring-sand">
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[10.5px] font-semibold text-ink">{campaign.organizationName}</p>
                  <p className="mt-0.5 text-[9.5px] leading-4 text-ink-muted">
                    Head organizer: {organizer?.name ?? "Demo organizer"} · Demonstration campaign
                    with sample data stored in this browser.
                  </p>
                </div>
              </div>
              <p className="mt-3 text-center text-[9.5px] leading-4 text-ink-muted/80">
                Demo checkout. No payment is processed and no goods are dispatched.
              </p>
            </div>
          </aside>
        </div>

        {related.length ? (
          <div className="mt-16 border-t border-sand pt-10">
            <SectionHeading
              reveal
              eyebrow="Keep the warmth going"
              title="Other active campaigns"
              action={<ButtonLink to="/campaigns" variant="outline" size="sm">View all</ButtonLink>}
            />
            <div className="stagger-in mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {related.map((item) => (
                <CampaignCard key={item.id} campaign={item} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
