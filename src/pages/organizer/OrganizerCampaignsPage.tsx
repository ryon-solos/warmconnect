import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Clock3,
  Eye,
  MapPin,
  Pause,
  Pencil,
  Play,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";
import type { Campaign, CampaignCategory, CampaignStatus } from "../../types";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import {
  CAMPAIGN_CATEGORY_LABELS,
  CAMPAIGN_STATUS_META,
} from "../../lib/constants";
import { campaignPoolBalance } from "../../lib/economics";
import {
  campaignStats,
  organizerCampaigns,
  organizerVolunteerApplications,
} from "../../lib/selectors";
import {
  formatCurrency,
  formatDate,
  fromDateTimeLocal,
  localInputDaysFromNow,
  toDateTimeLocal,
} from "../../lib/utils";
import {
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
  Progress,
  Select,
  StatCard,
  Textarea,
} from "../../components/ui";
import { CampaignStatusBadge } from "../../components/domain/StatusBadges";

interface CampaignForm {
  title: string;
  tagline: string;
  description: string;
  location: string;
  category: CampaignCategory;
  targetAmount: string;
  closesAt: string;
  status: CampaignStatus;
  organizationName: string;
  essentials: string;
  story: string;
}

function blankForm(): CampaignForm {
  return {
    title: "",
    tagline: "",
    description: "",
    location: "",
    category: "mixed",
    targetAmount: "2500",
    closesAt: localInputDaysFromNow(45),
    status: "active",
    organizationName: "",
    essentials: "Thermal blanket, Insulated winter coat",
    story: "",
  };
}

export function OrganizerCampaignsPage() {
  const { db, currentUser, createCampaign, updateCampaign, setCampaignStatus } = useStore();
  const { success, error: toastError } = useToast();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CampaignForm>(() => blankForm());
  const [formError, setFormError] = useState("");

  const campaigns = useMemo(() => organizerCampaigns(db, currentUser?.id), [db, currentUser?.id]);
  const apps = useMemo(
    () => organizerVolunteerApplications(db, currentUser?.id),
    [db, currentUser?.id],
  );

  if (!currentUser) return null;

  const active = campaigns.filter((campaign) => campaign.status === "active");
  const totalPool = campaigns.reduce((sum, campaign) => sum + campaignPoolBalance(db, campaign.id), 0);
  const totalTarget = campaigns.reduce((sum, campaign) => sum + campaign.targetAmount, 0);
  const pendingApps = apps.filter((app) => app.status === "pending").length;

  function openCreate() {
    setEditingId(null);
    setForm(blankForm());
    setFormError("");
    setOpen(true);
  }

  function openEdit(campaign: Campaign) {
    setEditingId(campaign.id);
    setForm({
      title: campaign.title,
      tagline: campaign.tagline,
      description: campaign.description,
      location: campaign.location,
      category: campaign.category,
      targetAmount: String(campaign.targetAmount),
      closesAt: toDateTimeLocal(campaign.closesAt),
      status: campaign.status,
      organizationName: campaign.organizationName,
      essentials: campaign.essentials.join(", "),
      story: campaign.story.join("\n"),
    });
    setFormError("");
    setOpen(true);
  }

  function closeModal() {
    setOpen(false);
    setEditingId(null);
    setFormError("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const target = Number(form.targetAmount);
    const closesAt = fromDateTimeLocal(form.closesAt);
    if (!closesAt) {
      setFormError("Choose a valid closing date and time for the campaign.");
      return;
    }
    if (!Number.isFinite(target)) {
      setFormError("Enter a numeric funding target.");
      return;
    }
    const essentials = form.essentials
      .split(/[,\n]/)
      .map((item) => item.trim())
      .filter(Boolean);
    const story = form.story
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);
    const input = {
      title: form.title,
      tagline: form.tagline,
      description: form.description,
      location: form.location,
      category: form.category,
      targetAmount: target,
      closesAt,
      status: form.status,
      organizationName: form.organizationName,
      essentials,
      story,
    };
    const result = editingId
      ? updateCampaign(editingId, input)
      : createCampaign(input);
    if (!result.ok) {
      setFormError(result.error);
      toastError("Couldn't save campaign", result.error);
      return;
    }
    success(
      editingId ? "Campaign updated" : "Campaign created",
      editingId
        ? "Your campaign details are live on the public campaign page."
        : `“${result.data.title}” is now published and accepting support.`,
    );
    closeModal();
  }

  function changeStatus(campaign: Campaign, status: CampaignStatus) {
    const result = setCampaignStatus(campaign.id, status);
    if (!result.ok) {
      toastError("Couldn't update status", result.error);
      return;
    }
    success("Campaign status updated", `${campaign.title} is now ${CAMPAIGN_STATUS_META[status].label.toLowerCase()}.`);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Campaigns"
        title="Your campaigns"
        description="Create campaigns, keep their details current, pause or complete them, and open each campaign's workspace for updates and its private pool."
        action={
          <Button
            type="button"
            variant="accent"
            onClick={openCreate}
            leadingIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            New campaign
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Organizer campaigns" />
        <p className="text-[10.5px] text-ink-muted">
          Only you, as head organizer, can edit these campaigns.
        </p>
      </div>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active campaigns"
          value={`${active.length}/${campaigns.length}`}
          detail="Paused or completed campaigns stop new gifts"
          icon={Sparkles}
          accent="pine"
        />
        <StatCard
          label="Combined target"
          value={formatCurrency(totalTarget)}
          detail="Across all your campaigns"
          icon={CheckCircle2}
          accent="sand"
        />
        <StatCard
          label="Private pools total"
          value={formatCurrency(totalPool)}
          detail="Each campaign keeps its own separate pool"
          icon={CheckCircle2}
          accent="ice"
        />
        <StatCard
          label="Pending volunteers"
          value={pendingApps}
          detail="Applications awaiting your review"
          icon={Users}
          accent="ember"
        />
      </div>

      {campaigns.length ? (
        <div className="grid gap-5 lg:grid-cols-2">
          {campaigns.map((campaign) => {
            const stats = campaignStats(db, campaign);
            const campaignApps = apps.filter((app) => app.campaignId === campaign.id);
            return (
              <Card key={campaign.id} className="flex flex-col p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[17px] font-semibold leading-snug tracking-[-0.015em] text-ink">
                        {campaign.title}
                      </h2>
                      <CampaignStatusBadge status={campaign.status} />
                    </div>
                    <p className="mt-1 text-[12px] leading-5 text-ink-muted">{campaign.tagline}</p>
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-muted">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {campaign.location}
                      </span>
                      <span>·</span>
                      <span>{CAMPAIGN_CATEGORY_LABELS[campaign.category]}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="h-3 w-3" aria-hidden="true" />
                        Closes {formatDate(campaign.closesAt)}
                      </span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[12px] font-semibold text-pine-700">{stats.progress}%</p>
                    <p className="text-[10px] text-ink-muted">of {formatCurrency(campaign.targetAmount)}</p>
                  </div>
                </div>

                <Progress
                  value={stats.progress}
                  className="mt-4"
                  label={`${campaign.title} funding progress`}
                />

                <dl className="mt-4 grid grid-cols-2 gap-3 text-[11px] sm:grid-cols-4">
                  <div className="rounded-lg bg-cream/50 px-3 py-2">
                    <dt className="text-ink-muted">Gross raised</dt>
                    <dd className="mt-0.5 font-semibold text-ink">{formatCurrency(stats.grossRaised)}</dd>
                  </div>
                  <div className="rounded-lg bg-cream/50 px-3 py-2">
                    <dt className="text-ink-muted">Private pool</dt>
                    <dd className="mt-0.5 font-semibold text-pine-700">{formatCurrency(stats.poolBalance)}</dd>
                  </div>
                  <div className="rounded-lg bg-cream/50 px-3 py-2">
                    <dt className="text-ink-muted">Ad views</dt>
                    <dd className="mt-0.5 flex items-center gap-1 font-semibold text-ink">
                      <Eye className="h-3 w-3 text-ink-muted" aria-hidden="true" />
                      {stats.views}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-cream/50 px-3 py-2">
                    <dt className="text-ink-muted">Volunteers</dt>
                    <dd className="mt-0.5 font-semibold text-ink">
                      {stats.pendingVolunteerApplications} pending / {campaignApps.length}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex flex-wrap gap-2">
                  <ButtonLink to={`/organizer/campaigns/${campaign.id}`} size="sm">
                    Open workspace
                  </ButtonLink>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => openEdit(campaign)}
                    leadingIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Edit
                  </Button>
                  {campaign.status === "active" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => changeStatus(campaign, "paused")}
                      leadingIcon={<Pause className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      Pause
                    </Button>
                  ) : null}
                  {campaign.status === "paused" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => changeStatus(campaign, "active")}
                      leadingIcon={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      Resume
                    </Button>
                  ) : null}
                  {campaign.status !== "completed" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => changeStatus(campaign, "completed")}
                      leadingIcon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      Mark completed
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => changeStatus(campaign, "active")}
                      leadingIcon={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      Reopen
                    </Button>
                  )}
                  <Link
                    to={`/campaigns/${campaign.id}`}
                    className="inline-flex h-9 items-center px-2 text-[12px] font-semibold text-pine-700 hover:text-pine-600"
                  >
                    View public page
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardBody>
            <EmptyState
              icon={Sparkles}
              title="No campaigns yet"
              description="Create your first campaign with a funding target, closing date and essentials list. It will appear publicly right away."
              action={
                <Button type="button" onClick={openCreate} leadingIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>
                  Create a campaign
                </Button>
              }
            />
          </CardBody>
        </Card>
      )}

      <Modal
        open={open}
        onClose={closeModal}
        title={editingId ? "Edit campaign" : "Create a campaign"}
        description={
          editingId
            ? "Update the public story, goal, closing date or status for this campaign."
            : "Your campaign goes live on the public site immediately and accepts contributions and volunteer applications while active."
        }
        size="lg"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" form="campaign-form" variant="accent">
              {editingId ? "Save changes" : "Publish campaign"}
            </Button>
          </div>
        }
      >
        <form id="campaign-form" onSubmit={submit} className="space-y-5" noValidate>
          {formError ? (
            <p
              role="alert"
              className="rounded-xl border border-[#F2CFC9] bg-[#FDF5F3] px-3.5 py-2.5 text-[12px] font-medium text-[#8C231A]"
            >
              {formError}
            </p>
          ) : null}
          <FormSection title="Campaign basics" description="What supporters see first on the campaign card and detail page.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Campaign title"
                required
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="e.g. Northside Winter Coat Drive"
                error={!form.title.trim() && formError ? "Add a campaign title." : undefined}
              />
              <Input
                label="Organization name"
                optional
                value={form.organizationName}
                onChange={(event) => setForm({ ...form, organizationName: event.target.value })}
                placeholder="Shown as the campaign lead"
              />
            </div>
            <Input
              label="Tagline"
              optional
              value={form.tagline}
              onChange={(event) => setForm({ ...form, tagline: event.target.value })}
              placeholder="One line on what this campaign will do"
            />
            <Textarea
              label="Description"
              optional
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="Describe the local need and how the campaign will respond."
              rows={3}
            />
          </FormSection>

          <FormSection title="Goal, location and timing">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Location"
                required
                value={form.location}
                onChange={(event) => setForm({ ...form, location: event.target.value })}
                placeholder="Neighbourhood, city"
              />
              <Input
                label="Funding target (USD)"
                type="number"
                min={100}
                step={50}
                required
                value={form.targetAmount}
                onChange={(event) => setForm({ ...form, targetAmount: event.target.value })}
              />
              <Select
                label="Category"
                value={form.category}
                onChange={(event) =>
                  setForm({ ...form, category: event.target.value as CampaignCategory })
                }
              >
                {Object.entries(CAMPAIGN_CATEGORY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
              <Select
                label="Status"
                value={form.status}
                onChange={(event) => setForm({ ...form, status: event.target.value as CampaignStatus })}
              >
                {(Object.keys(CAMPAIGN_STATUS_META) as CampaignStatus[]).map((value) => (
                  <option key={value} value={value}>
                    {CAMPAIGN_STATUS_META[value].label}
                  </option>
                ))}
              </Select>
              <Input
                label="Closes at"
                type="datetime-local"
                required
                value={form.closesAt}
                onChange={(event) => setForm({ ...form, closesAt: event.target.value })}
              />
            </div>
          </FormSection>

          <FormSection title="Essentials and story">
            <Input
              label="Essentials"
              required
              value={form.essentials}
              onChange={(event) => setForm({ ...form, essentials: event.target.value })}
              hint="Separate each item with a comma, e.g. Thermal blanket, Insulated gloves, Wool socks."
            />
            <Textarea
              label="Story paragraphs"
              optional
              value={form.story}
              onChange={(event) => setForm({ ...form, story: event.target.value })}
              hint="One paragraph per line. Shown on the public campaign page."
              rows={4}
            />
          </FormSection>
        </form>
      </Modal>
    </div>
  );
}
