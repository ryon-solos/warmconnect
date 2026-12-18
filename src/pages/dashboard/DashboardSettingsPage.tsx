import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  Download,
  KeyRound,
  Mail,
  Save,
  ShieldAlert,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { ROLE_LABELS } from "../../lib/constants";
import {
  supportedCampaigns,
  userDonations,
  userVolunteerApplications,
} from "../../lib/selectors";
import { downloadFile, formatDate, isEmail } from "../../lib/utils";
import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Card,
  DemoBadge,
  FormSection,
  Input,
  PageHeader,
} from "../../components/ui";
import { ResetDemo } from "../../components/layout/ResetDemo";

export function DashboardSettingsPage() {
  const { db, currentUser, updateProfile, isOrganizer } = useStore();
  const { success, error } = useToast();
  const [form, setForm] = useState({
    name: currentUser?.name ?? "",
    email: currentUser?.email ?? "",
    phone: currentUser?.phone ?? "",
    location: currentUser?.location ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  if (!currentUser) return null;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = "Enter your full name.";
    if (!isEmail(form.email)) next.email = "Enter a valid email address.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    const result = updateProfile({
      name: form.name,
      email: form.email,
      phone: form.phone,
      location: form.location,
    });
    setSaving(false);
    if (result.ok) {
      success("Profile saved", "Your demo account details have been updated.");
    } else {
      error("Couldn't update profile", result.error);
      setErrors({ email: result.error });
    }
  }

  function downloadMyData() {
    if (!currentUser) return;
    const myDonations = userDonations(db, currentUser.id, currentUser.email);
    const campaigns = supportedCampaigns(db, currentUser.id, currentUser.email);
    const applications = userVolunteerApplications(db, currentUser.id, currentUser.email);
    const exportData = {
      notice: "WarmConnect v3 demo data export. All records are fictional and stored locally.",
      exportedAt: new Date().toISOString(),
      profile: {
        name: currentUser.name,
        email: currentUser.email,
        phone: currentUser.phone,
        location: currentUser.location,
        role: currentUser.role,
        createdAt: currentUser.createdAt,
      },
      donations: myDonations,
      supportedCampaigns: campaigns.map((campaign) => ({
        id: campaign.id,
        title: campaign.title,
        location: campaign.location,
        status: campaign.status,
        targetAmount: campaign.targetAmount,
      })),
      volunteerApplications: applications,
    };
    downloadFile(
      "warmconnect-demo-my-data.json",
      JSON.stringify(exportData, null, 2),
      "application/json;charset=utf-8",
    );
    success("Data downloaded", "Your local demo data has been exported as JSON.");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Your account details, security information and a copy of everything stored in this demo workspace."
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Local demo account" />
        <Link
          to="/transparency#verification"
          className="text-[10px] font-semibold text-pine-700 hover:underline"
        >
          How demo data is handled
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Profile</p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">Personal details</h2>
            </div>
            <Avatar name={currentUser.name} size="md" />
          </div>

          <form onSubmit={submit} className="mt-5" noValidate>
            <FormSection
              title="About you"
              description="These details are used on contribution records and notifications in this browser."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Full name"
                  required
                  autoComplete="name"
                  value={form.name}
                  onChange={(event) => {
                    setForm({ ...form, name: event.target.value });
                    setErrors({ ...errors, name: "" });
                  }}
                  error={errors.name}
                />
                <Input
                  label="Email"
                  type="email"
                  required
                  autoComplete="email"
                  value={form.email}
                  onChange={(event) => {
                    setForm({ ...form, email: event.target.value });
                    setErrors({ ...errors, email: "" });
                  }}
                  error={errors.email}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Phone"
                  type="tel"
                  optional
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(event) => setForm({ ...form, phone: event.target.value })}
                  placeholder="+1 (555) 000-0000"
                />
                <Input
                  label="City or neighbourhood"
                  optional
                  autoComplete="address-level2"
                  value={form.location}
                  onChange={(event) => setForm({ ...form, location: event.target.value })}
                  placeholder="e.g. Northside, Portland, OR"
                />
              </div>
            </FormSection>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand pt-4">
              <p className="text-[10px] text-ink-muted">Changes apply immediately to this browser session.</p>
              <Button
                type="submit"
                variant="accent"
                loading={saving}
                leadingIcon={<Save className="h-4 w-4" aria-hidden="true" />}
              >
                Save profile
              </Button>
            </div>
          </form>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Account</p>
            <div className="mt-3 flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cream text-ink">
                <UserRound className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-semibold text-ink">{currentUser.name}</p>
                <p className="flex items-center gap-1 truncate text-[10.5px] text-ink-muted">
                  <Mail className="h-3 w-3" aria-hidden="true" /> {currentUser.email}
                </p>
              </div>
            </div>
            <div className="mt-3 space-y-2 border-t border-sand pt-3 text-[10.5px] text-ink-muted">
              <p className="flex justify-between gap-2">
                <span>Role</span>
                <Badge tone={isOrganizer ? "ember" : "info"}>{ROLE_LABELS[currentUser.role]}</Badge>
              </p>
              <p className="flex justify-between gap-2">
                <span>Member since</span>
                <span className="font-medium text-ink">{formatDate(currentUser.createdAt)}</span>
              </p>
              <p className="flex justify-between gap-2">
                <span>Data mode</span>
                <span className="font-medium text-ink">Local demo</span>
              </p>
            </div>
            <ButtonLink to="/campaigns" variant="outline" size="sm" fullWidth className="mt-3">
              Explore campaigns
            </ButtonLink>
          </Card>

          <Card className="p-5">
            <div className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <div>
                <p className="text-[12px] font-semibold text-ink">Security in this demo</p>
                <p className="mt-1 text-[10.5px] leading-5 text-ink-muted">
                  Passwords are hashed locally with SHA-256 before storage. This is demonstration
                  security only — do not reuse a real password.
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-[10px] font-medium text-ink-muted">
                  <KeyRound className="h-3 w-3" aria-hidden="true" /> Password changes are disabled in demo mode
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <p className="text-[12px] font-semibold text-ink">Your data</p>
            <p className="mt-1 text-[10.5px] leading-5 text-ink-muted">
              Download a copy of your profile, contributions, supported campaigns and volunteer
              applications. Nothing leaves your browser.
            </p>
            <Button
              variant="outline"
              size="sm"
              fullWidth
              className="mt-3"
              onClick={downloadMyData}
              leadingIcon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Download my demo data
            </Button>
          </Card>
        </div>
      </div>

      <Card className="p-5 sm:p-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Demo workspace</p>
        <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="max-w-xl">
            <h2 className="text-[14px] font-semibold text-ink">Restore the original sample data</h2>
            <p className="mt-1 text-[11px] leading-5 text-ink-muted">
              Resetting removes anything created in this browser and signs you out. Use the demo
              accounts to sign back in afterwards.
            </p>
          </div>
          <ResetDemo className="shrink-0 rounded-full border border-sand bg-white px-4 py-2.5 text-[11.5px] font-semibold text-ink shadow-soft transition hover:border-ink/20" />
        </div>
      </Card>

      <p className="flex items-center gap-1.5 text-[9.5px] text-ink-muted">
        <ShieldCheck className="h-3 w-3" aria-hidden="true" /> All data is stored only in this browser under
        <code className="rounded bg-cream px-1.5 py-0.5 font-mono text-[9px]">warmconnect.demo.v1</code>.
      </p>
    </div>
  );
}
