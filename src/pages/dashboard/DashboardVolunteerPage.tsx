import { useState, type FormEvent } from "react";
import {
  CalendarClock,
  Check,
  Clock,
  HandCoins,
  HeartHandshake,
  MapPin,
  Phone,
  Smartphone,
  Wallet,
  Save,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { AVAILABILITY_OPTIONS, VOLUNTEER_ACTIVITIES, VOLUNTEER_STATUS_META } from "../../lib/constants";
import type { VolunteerActivity } from "../../types";
import { formatDate, formatCurrency, isPhone, timeAgo } from "../../lib/utils";
import { FundPayoutForm } from "../../components/domain/FundPayoutForm";
import { UpiPayModal } from "../../components/domain/UpiPayModal";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  DemoBadge,
  EmptyState,
  FormSection,
  Input,
  PageHeader,
  Select,
  Textarea,
} from "../../components/ui";
import { VolunteerStatusBadge } from "../../components/domain/StatusBadges";

export function DashboardVolunteerPage() {
  const { db, currentUser, updateVolunteer } = useStore();
  const { success, error } = useToast();

  const record = db.volunteers.find(
    (volunteer) =>
      Boolean(currentUser) &&
      (volunteer.userId === currentUser?.id ||
        volunteer.email.toLowerCase() === currentUser?.email.toLowerCase()),
  );

  const [form, setForm] = useState({
    phone: record?.phone ?? "",
    location: record?.location ?? "",
    availability: record?.availability ?? "",
    skills: record?.skills ?? "",
    activity: (record?.activity ?? "") as VolunteerActivity | "",
  });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [payingPaymentId, setPayingPaymentId] = useState<string | null>(null);

  if (!currentUser) return null;

  const myPayments = record
    ? db.fundPayments
        .filter((payment) => payment.volunteerId === record.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];
  const approvedPayments = myPayments.filter((payment) => payment.status === "approved");
  const myDispatches = record
    ? db.dispatches.filter(
        (dispatch) => dispatch.volunteerId === record.id && dispatch.status === "notified",
      )
    : [];
  const payingPayment = payingPaymentId
    ? db.fundPayments.find((payment) => payment.id === payingPaymentId) ?? null
    : null;

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!record) return;
    const next: Record<string, string> = {};
    if (!isPhone(form.phone)) next.phone = "Add a valid phone number a coordinator can use.";
    if (form.location.trim().length < 3) next.location = "Add your city or neighbourhood.";
    if (!form.availability) next.availability = "Choose your availability.";
    if (!form.activity) next.activity = "Choose an activity.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    window.setTimeout(() => {
      const result = updateVolunteer(record.id, {
        phone: form.phone,
        location: form.location,
        availability: form.availability,
        skills: form.skills,
        activity: form.activity as VolunteerActivity,
      });
      setSaving(false);
      if (result.ok) success("Volunteer profile updated", "Your changes were saved to the demo workspace.");
      else error("Couldn't save your profile", result.error);
    }, 350);
  }

  const activityLabel = record
    ? VOLUNTEER_ACTIVITIES.find((activity) => activity.value === record.activity)?.label
    : "";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Volunteering"
        title="Your volunteer profile"
        description="Keep your availability and interests current so a coordinator can match you with the right support."
        action={<ButtonLink to="/volunteer" variant="outline" size="md">Volunteer overview</ButtonLink>}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Demo volunteer record" />
        <p className="flex items-center gap-1 text-[10px] text-ink-muted">
          <ShieldCheck className="h-3 w-3" aria-hidden="true" /> Organizer approval required before matching
        </p>
      </div>

      {!record ? (
        <Card className="p-6 sm:p-8">
          <EmptyState
            icon={HeartHandshake}
            title="You haven't applied to volunteer yet"
            description="Offer a morning, a car journey or an hour of coordination. Applications are reviewed by the demo organizer team."
            action={<ButtonLink to="/volunteer" variant="accent">Start an application</ButtonLink>}
          />
          <div className="mt-6 grid gap-3 border-t border-sand pt-5 sm:grid-cols-3">
            {[
              { icon: CalendarClock, title: "Flexible by design", body: "Choose weekdays, weekends or one-off events." },
              { icon: Users, title: "Local first", body: "Support neighbours in the communities you know." },
              { icon: Sparkles, title: "No pressure", body: "You can update or step back at any time." },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-xl bg-cream/50 p-4">
                  <Icon className="h-4 w-4 text-ember-500" aria-hidden="true" />
                  <p className="mt-2 text-[11.5px] font-semibold text-ink">{item.title}</p>
                  <p className="mt-0.5 text-[10px] leading-5 text-ink-muted">{item.body}</p>
                </div>
              );
            })}
          </div>
        </Card>
      ) : (
        <>
          {record.status === "approved" || record.status === "active" ? (
            <Card className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pine-700 text-white">
                    <HandCoins className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Campaign funds via UPI</p>
                    <h2 className="mt-0.5 text-xl font-semibold tracking-tight text-ink">Spend approved funds safely</h2>
                    <p className="mt-1 text-[11px] leading-5 text-ink-muted">
                      Request a restricted payout, pay the vendor via UPI when an organizer approves it, and keep every receipt visible to the organizer dashboard.
                    </p>
                  </div>
                </div>
                <ButtonLink to="/companion" variant="outline" size="sm" leadingIcon={<Smartphone className="h-3.5 w-3.5" />}>
                  Field companion
                </ButtonLink>
              </div>

              {myDispatches.length > 0 ? (
                <div className="mt-4 rounded-xl border border-ember-200 bg-ember-50 p-3.5">
                  <p className="text-[11px] font-semibold text-ember-700">
                    {myDispatches.length} nearby dispatch invite{myDispatches.length === 1 ? "" : "s"} waiting for your response
                  </p>
                  <p className="mt-0.5 text-[10px] leading-4 text-ember-700/80">
                    Open the field companion or your notification bell to accept or decline.
                  </p>
                </div>
              ) : null}

              {approvedPayments.length > 0 ? (
                <div className="mt-4 space-y-2">
                  <p className="text-[11px] font-semibold text-ink">Approved payouts ready to send ({approvedPayments.length})</p>
                  {approvedPayments.map((payment) => (
                    <div key={payment.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-pine-200 bg-pine-50 p-3.5">
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold text-ink">
                          {formatCurrency(payment.amount)} → {payment.payeeName}
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] text-ink-muted">{payment.upiId}</p>
                        <p className="mt-1 text-[10px] leading-4 text-ink-600">{payment.purpose}</p>
                      </div>
                      <Button size="sm" variant="primary" onClick={() => setPayingPaymentId(payment.id)} leadingIcon={<Wallet className="h-3.5 w-3.5" />}>
                        Pay via UPI
                      </Button>
                    </div>
                  ))}
                </div>
              ) : null}

              {myPayments.length > 0 ? (
                <div className="mt-4">
                  <p className="text-[11px] font-semibold text-ink">Your payout records</p>
                  <div className="mt-2 divide-y divide-sand/70 rounded-xl border border-sand">
                    {myPayments.slice(0, 4).map((payment) => (
                      <div key={payment.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-medium text-ink">
                            {formatCurrency(payment.amount)} · {payment.payeeName}
                          </p>
                          <p className="mt-0.5 text-[9.5px] text-ink-muted">
                            {payment.reference} · {timeAgo(payment.createdAt)} · risk {payment.riskScore}/100
                          </p>
                          {payment.upiReference ? (
                            <p className="mt-0.5 text-[9.5px] font-medium text-pine-700">
                              UPI ref {payment.upiReference}
                            </p>
                          ) : null}
                        </div>
                        <Badge tone={payment.status === "paid" ? "success" : payment.status === "flagged" ? "danger" : payment.status === "rejected" ? "neutral" : payment.status === "approved" ? "info" : "amber"}>
                          {payment.status === "pending_approval" ? "Awaiting approval" : payment.status === "flagged" ? "Held by risk check" : payment.status === "approved" ? "Approved" : payment.status === "paid" ? "Paid via UPI" : "Rejected"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="mt-5 border-t border-sand pt-5">
                <p className="text-[12px] font-semibold text-ink">Request a UPI payout</p>
                <p className="mb-4 mt-0.5 text-[10px] text-ink-muted">
                  Restricted to campaign essentials — automated risk checks run before organizer approval.
                </p>
                <FundPayoutForm volunteer={record} />
              </div>
            </Card>
          ) : null}

          <div className="grid gap-4 lg:grid-cols-[0.75fr_1.25fr]">
            <Card className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Application status</p>
                  <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">{record.name}</h2>
                </div>
                <VolunteerStatusBadge status={record.status} />
              </div>
              <p className="mt-3 text-[11.5px] leading-6 text-ink-muted">{VOLUNTEER_STATUS_META[record.status].label} · {activityLabel}</p>

              <div className="mt-4 space-y-2 border-t border-sand pt-4 text-[11px]">
                <p className="flex items-center gap-2 text-ink-600">
                  <MapPin className="h-3.5 w-3.5 text-ember-500" aria-hidden="true" /> {record.location}
                </p>
                <p className="flex items-center gap-2 text-ink-600">
                  <Phone className="h-3.5 w-3.5 text-ember-500" aria-hidden="true" /> {record.phone}
                </p>
                <p className="flex items-center gap-2 text-ink-600">
                  <CalendarClock className="h-3.5 w-3.5 text-ember-500" aria-hidden="true" /> {record.availability}
                </p>
              </div>

              <div className="mt-4 rounded-xl bg-cream/60 p-3">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-muted">Next step</p>
                <p className="mt-1 text-[10.5px] leading-5 text-ink-600">
                  {record.status === "pending"
                    ? "The organizer team reviews your application. In a live service, a coordinator would contact you before any shift."
                    : record.status === "approved"
                      ? "You're approved. A coordinator can now match you to a suitable volunteer task."
                      : record.status === "active"
                        ? "You're an active volunteer in this demo. Thank you for offering your time."
                        : "Your volunteer profile is inactive. Update your availability below if you'd like to return."}
                </p>
              </div>

              <p className="mt-3 text-[9.5px] text-ink-muted">Applied {formatDate(record.createdAt)} · Updated {formatDate(record.updatedAt)}</p>
            </Card>

            <Card className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Contact preferences</p>
                  <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">Keep your details fresh</h2>
                </div>
                <Badge tone="info">Editable</Badge>
              </div>
              <form onSubmit={save} className="mt-4" noValidate>
                <div className="space-y-5">
                  <FormSection title="Where and when" description="This helps organizers match you with nearby tasks.">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input
                        label="Phone"
                        type="tel"
                        required
                        value={form.phone}
                        onChange={(event) => {
                          setForm({ ...form, phone: event.target.value });
                          setErrors({ ...errors, phone: "" });
                        }}
                        error={errors.phone}
                      />
                      <Input
                        label="City or neighbourhood"
                        required
                        value={form.location}
                        onChange={(event) => {
                          setForm({ ...form, location: event.target.value });
                          setErrors({ ...errors, location: "" });
                        }}
                        error={errors.location}
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Select
                        label="Availability"
                        required
                        value={form.availability}
                        onChange={(event) => {
                          setForm({ ...form, availability: event.target.value });
                          setErrors({ ...errors, availability: "" });
                        }}
                        error={errors.availability}
                      >
                        <option value="">Select availability</option>
                        {AVAILABILITY_OPTIONS.map((option) => (
                          <option key={option} value={option}>{option}</option>
                        ))}
                      </Select>
                      <Select
                        label="Preferred activity"
                        required
                        value={form.activity}
                        onChange={(event) => {
                          setForm({ ...form, activity: event.target.value as VolunteerActivity });
                          setErrors({ ...errors, activity: "" });
                        }}
                        error={errors.activity}
                      >
                        <option value="">Select activity</option>
                        {VOLUNTEER_ACTIVITIES.map((activity) => (
                          <option key={activity.value} value={activity.value}>{activity.label}</option>
                        ))}
                      </Select>
                    </div>
                  </FormSection>

                  <Textarea
                    label="Skills or useful context"
                    optional
                    value={form.skills}
                    onChange={(event) => setForm({ ...form, skills: event.target.value })}
                    placeholder="Driving, languages, sorting experience, accessibility needs…"
                    hint="Please don't include medical or identity information."
                    maxLength={500}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand pt-4">
                    <p className="text-[10px] leading-4 text-ink-muted">
                      Changes are saved locally in this demo.
                    </p>
                    <Button type="submit" variant="accent" loading={saving} leadingIcon={<Save className="h-4 w-4" />}>
                      Save changes
                    </Button>
                  </div>
                </div>
              </form>
            </Card>
          </div>

          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Review journey</p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">What happens after applying</h2>
              </div>
              <Badge tone={record.status === "pending" ? "amber" : "success"}>
                {record.status === "pending" ? "Awaiting review" : "Reviewed"}
              </Badge>
            </div>
            <ol className="mt-5 grid gap-4 sm:grid-cols-3">
              {[
                { icon: Check, title: "Application received", body: "Your details and preferences are logged for the organizer team.", done: true },
                { icon: Clock, title: "Organizer review", body: "Availability and suitability are checked against current needs.", done: record.status !== "pending" },
                { icon: HeartHandshake, title: "Matched to support", body: "In a live service, a coordinator would confirm a task with you first.", done: record.status === "active" },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <li key={step.title} className="rounded-xl border border-sand p-4">
                    <span className={
                      step.done
                        ? "flex h-8 w-8 items-center justify-center rounded-lg bg-pine-100 text-pine-600"
                        : "flex h-8 w-8 items-center justify-center rounded-lg bg-cream text-ink-muted"
                    }>
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <p className="mt-2.5 text-[11.5px] font-semibold text-ink">{step.title}</p>
                    <p className="mt-0.5 text-[10px] leading-5 text-ink-muted">{step.body}</p>
                  </li>
                );
              })}
            </ol>
          </Card>
        </>
      )}
      <UpiPayModal payment={payingPayment} onClose={() => setPayingPaymentId(null)} />
    </div>
  );
}
