import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Eye,
  MapPin,
  Megaphone,
  Pause,
  Play,
  Send,
  Users,
  Wallet,
} from "lucide-react";
import type { CampaignStatus } from "../../types";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import {
  CAMPAIGN_CATEGORY_LABELS,
  POOL_ENTRY_KIND_LABELS,
} from "../../lib/constants";
import {
  campaignPoolLedger,
  campaignStats,
  campaignVolunteerApplications,
} from "../../lib/selectors";
import { formatCurrency, formatDate, formatDateTime } from "../../lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  CardBody,
  CardHeader,
  DemoBadge,
  EmptyState,
  Input,
  PageHeader,
  Progress,
  StatCard,
  Textarea,
} from "../../components/ui";
import {
  CampaignStatusBadge,
  VolunteerApplicationStatusBadge,
} from "../../components/domain/StatusBadges";

export function OrganizerCampaignDetailPage() {
  const { campaignId } = useParams();
  const { db, currentUser, setCampaignStatus, addCampaignUpdate } = useStore();
  const { success, error: toastError } = useToast();
  const [updateTitle, setUpdateTitle] = useState("");
  const [updateBody, setUpdateBody] = useState("");
  const [updateError, setUpdateError] = useState("");

  if (!currentUser) return null;
  const campaign = db.campaigns.find((item) => item.id === campaignId);

  if (!campaign) {
    return (
      <Card className="p-6">
        <EmptyState
          icon={Clock3}
          title="Campaign not found"
          description="This campaign may have been reset from the demo workspace."
          action={
            <ButtonLink to="/organizer/campaigns" size="sm">
              Back to campaigns
            </ButtonLink>
          }
        />
      </Card>
    );
  }

  if (campaign.organizerId !== currentUser.id) {
    return (
      <Card className="p-6">
        <EmptyState
          icon={Users}
          title="Only this campaign's head organizer can open this workspace"
          description="You can still view the public campaign page, but its pool ledger, volunteer applications and updates belong to its head organizer."
          action={
            <ButtonLink to="/organizer/campaigns" size="sm">
              Back to your campaigns
            </ButtonLink>
          }
        />
      </Card>
    );
  }

  const stats = campaignStats(db, campaign);
  const ledger = campaignPoolLedger(db, campaign.id);
  const apps = campaignVolunteerApplications(db, campaign.id);
  const pendingApps = apps.filter((app) => app.status === "pending").length;
  const donations = db.donations
    .filter(
      (donation) =>
        donation.status === "completed" &&
        donation.destination === "campaign" &&
        donation.campaignId === campaign.id,
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const updates = [...campaign.updates].sort((a, b) => b.at.localeCompare(a.at));

  function changeStatus(status: CampaignStatus) {
    const result = setCampaignStatus(campaign!.id, status);
    if (!result.ok) {
      toastError("Couldn't update status", result.error);
      return;
    }
    success("Campaign status updated", `${campaign!.title} is now ${status}.`);
  }

  function submitUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUpdateError("");
    const result = addCampaignUpdate(campaign!.id, { title: updateTitle, body: updateBody });
    if (!result.ok) {
      setUpdateError(result.error);
      toastError("Couldn't publish update", result.error);
      return;
    }
    success("Update published", "The update is now visible on the public campaign page.");
    setUpdateTitle("");
    setUpdateBody("");
  }

  return (
    <div className="space-y-6">
      <Link
        to="/organizer/campaigns"
        className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-pine-700 hover:text-pine-600"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        All campaigns
      </Link>

      <PageHeader
        eyebrow="Campaign workspace"
        title={campaign.title}
        description={campaign.tagline}
        action={
          <ButtonLink to={`/campaigns/${campaign.id}`} variant="outline">
            View public page
          </ButtonLink>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <CampaignStatusBadge status={campaign.status} />
        <DemoBadge label="Demo campaign" />
        <Badge tone="neutral">{CAMPAIGN_CATEGORY_LABELS[campaign.category]}</Badge>
        <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
          <MapPin className="h-3 w-3" aria-hidden="true" />
          {campaign.location}
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
          <Clock3 className="h-3 w-3" aria-hidden="true" />
          Closes {formatDate(campaign.closesAt)}
        </span>
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[12.5px] font-semibold text-ink">
                {formatCurrency(stats.grossRaised)}{" "}
                <span className="font-normal text-ink-muted">
                  of {formatCurrency(campaign.targetAmount)} goal
                </span>
              </p>
              <span className="text-[12px] font-semibold text-pine-700">{stats.progress}%</span>
            </div>
            <Progress value={stats.progress} className="mt-2.5" label={`${campaign.title} progress`} />
          </div>
          <div className="flex flex-wrap gap-2">
            {campaign.status === "active" ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => changeStatus("paused")}
                leadingIcon={<Pause className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Pause campaign
              </Button>
            ) : null}
            {campaign.status === "paused" ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => changeStatus("active")}
                leadingIcon={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Resume campaign
              </Button>
            ) : null}
            {campaign.status !== "completed" ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => changeStatus("completed")}
                leadingIcon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Mark completed
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => changeStatus("active")}
                leadingIcon={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Reopen campaign
              </Button>
            )}
          </div>
        </div>
      </Card>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Net to private pool"
          value={formatCurrency(stats.netDonations)}
          detail={`${stats.donorCount} donor${stats.donorCount === 1 ? "" : "s"} · 95% of campaign gifts`}
          icon={Wallet}
          accent="pine"
        />
        <StatCard
          label="Private pool balance"
          value={formatCurrency(stats.poolBalance)}
          detail={`${formatCurrency(stats.spent)} spent on published or internal expenses`}
          icon={Wallet}
          accent="ice"
        />
        <StatCard
          label="Ad funding (97%)"
          value={formatCurrency(stats.adRevenue)}
          detail={`${stats.views} qualified view${stats.views === 1 ? "" : "s"} · runtime ~${stats.adRuntimeSeconds}s`}
          icon={Eye}
          accent="ember"
        />
        <StatCard
          label="Volunteer applications"
          value={stats.totalVolunteerApplications}
          detail={`${pendingApps} awaiting your review`}
          icon={Users}
          accent="sand"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Campaign details"
              description="Public information supporters see on this campaign."
            />
            <CardBody className="space-y-4 pt-4">
              <div className="grid gap-3 text-[12px] sm:grid-cols-2">
                <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">Led by</p>
                  <p className="mt-1 font-medium text-ink">{campaign.organizationName}</p>
                </div>
                <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">Closing date</p>
                  <p className="mt-1 font-medium text-ink">{formatDate(campaign.closesAt)}</p>
                </div>
                <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">Target</p>
                  <p className="mt-1 font-medium text-ink">{formatCurrency(campaign.targetAmount)}</p>
                </div>
                <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">Last updated</p>
                  <p className="mt-1 font-medium text-ink">{formatDateTime(campaign.updatedAt)}</p>
                </div>
              </div>
              {campaign.description ? (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">Description</p>
                  <p className="mt-1 text-[12.5px] leading-6 text-ink-600">{campaign.description}</p>
                </div>
              ) : null}
              {campaign.essentials.length ? (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">Essentials</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {campaign.essentials.map((item) => (
                      <Badge key={item} tone="neutral">
                        {item}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}
              {campaign.story.length ? (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">Story</p>
                  <div className="mt-1 space-y-2">
                    {campaign.story.map((paragraph) => (
                      <p key={paragraph} className="text-[12.5px] leading-6 text-ink-600">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </div>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Post an update"
              description="Updates appear on the campaign's public page and notify supporters who follow your work."
            />
            <CardBody className="pt-4">
              <form onSubmit={submitUpdate} className="space-y-4" noValidate>
                {updateError ? (
                  <p
                    role="alert"
                    className="rounded-xl border border-[#F2CFC9] bg-[#FDF5F3] px-3.5 py-2.5 text-[12px] font-medium text-[#8C231A]"
                  >
                    {updateError}
                  </p>
                ) : null}
                <Input
                  label="Update title"
                  required
                  value={updateTitle}
                  onChange={(event) => setUpdateTitle(event.target.value)}
                  placeholder="e.g. First blankets delivered"
                />
                <Textarea
                  label="Update body"
                  required
                  value={updateBody}
                  onChange={(event) => setUpdateBody(event.target.value)}
                  placeholder="Share what has been purchased, delivered or planned."
                  rows={4}
                />
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    variant="accent"
                    leadingIcon={<Send className="h-4 w-4" aria-hidden="true" />}
                  >
                    Publish update
                  </Button>
                </div>
              </form>

              <div className="mt-5 border-t border-sand pt-4">
                <p className="text-[11px] font-semibold text-ink">
                  Published updates ({updates.length})
                </p>
                {updates.length ? (
                  <ul className="mt-3 space-y-3">
                    {updates.map((update) => (
                      <li key={update.id} className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <p className="text-[12.5px] font-semibold text-ink">{update.title}</p>
                          <span className="text-[10.5px] text-ink-muted">{formatDateTime(update.at)}</span>
                        </div>
                        <p className="mt-1.5 text-[12px] leading-6 text-ink-600">{update.body}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-[11.5px] text-ink-muted">
                    No updates yet. Post one to tell supporters what is happening.
                  </p>
                )}
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Private pool"
              description="95% of campaign donations and 97% of campaign ad revenue land here."
              action={
                <ButtonLink to={`/organizer/pool?campaignId=${campaign.id}`} size="sm" variant="outline">
                  Manage pool
                </ButtonLink>
              }
            />
            <CardBody className="pt-4">
              <div className="rounded-xl bg-pine-700 p-4 text-white">
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-white/60">
                  Available balance
                </p>
                <p className="mt-1 text-[30px] font-semibold leading-none tracking-[-0.03em]">
                  {formatCurrency(stats.poolBalance)}
                </p>
                <p className="mt-2 text-[10.5px] leading-4 text-white/70">
                  Only you can spend this campaign's pool. Record expenses with a receipt reference
                  to publish them to the public ledger.
                </p>
              </div>
              {ledger.length ? (
                <ul className="mt-4 space-y-2">
                  {ledger.slice(0, 5).map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-sand px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-[11.5px] font-medium text-ink">{entry.description}</p>
                        <p className="mt-0.5 text-[10px] text-ink-muted">
                          {POOL_ENTRY_KIND_LABELS[entry.kind]} · {formatDate(entry.createdAt)} ·{" "}
                          {entry.published ? "Published" : "Private"}
                        </p>
                      </div>
                      <span
                        className={
                          entry.direction === "credit"
                            ? "shrink-0 text-[12px] font-semibold text-pine-700"
                            : "shrink-0 text-[12px] font-semibold text-ember-700"
                        }
                      >
                        {entry.direction === "credit" ? "+" : "−"}
                        {formatCurrency(entry.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-[11.5px] text-ink-muted">
                  No pool entries yet. Contributions and ad funding will appear here.
                </p>
              )}
              <Link
                to={`/organizer/pool?campaignId=${campaign.id}`}
                className="mt-4 inline-flex items-center gap-1 text-[11.5px] font-semibold text-pine-700 hover:text-pine-600"
              >
                Open full pool ledger
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Volunteer applications"
              description="Campaign-scoped applicants waiting for your decision."
              action={
                <Link
                  to="/organizer/volunteer-applications"
                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-pine-700 hover:text-pine-600"
                >
                  Review all
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              }
            />
            <CardBody className="pt-4">
              {apps.length ? (
                <ul className="space-y-3">
                  {apps.slice(0, 5).map((app) => (
                    <li key={app.id} className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-semibold text-ink">{app.name}</p>
                          <p className="mt-0.5 text-[10.5px] text-ink-muted">
                            {app.availability} · applied {formatDate(app.createdAt)}
                          </p>
                        </div>
                        <VolunteerApplicationStatusBadge status={app.status} />
                      </div>
                      <ButtonLink
                        to={`/organizer/volunteer-applications?focus=${app.id}`}
                        size="sm"
                        variant="outline"
                        className="mt-2.5"
                      >
                        Open application
                      </ButtonLink>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={Users}
                  compact
                  title="No volunteer applications"
                  description="When someone applies to volunteer on this campaign, it appears here for only you to review."
                />
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Recent contributions"
              description="5% platform fee, 95% credited to this private pool."
            />
            <CardBody className="pt-4">
              {donations.length ? (
                <ul className="divide-y divide-sand">
                  {donations.slice(0, 5).map((donation) => (
                    <li key={donation.id} className="py-2.5 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[12px] font-semibold text-ink">{donation.donorName}</p>
                          <p className="mt-0.5 text-[10px] text-ink-muted">
                            {formatDate(donation.createdAt)} · {donation.reference}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[12px] font-semibold text-ink">
                            {formatCurrency(donation.amount)}
                          </p>
                          <p className="text-[10px] text-pine-700">
                            +{formatCurrency(donation.netAmount)} net
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[11.5px] text-ink-muted">No contributions to this campaign yet.</p>
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      <Card className="border-ice-200 bg-ice-50/60 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-pine-700" aria-hidden="true" />
          <p className="text-[12px] leading-6 text-ink-600">
            Sponsored ads targeted at this campaign credit 97% of each qualified view's prepaid
            cost to this private pool and 3% to WarmConnect. Advertisers cannot spend beyond their
            prepaid pool budget, so ad funding is always fully backed.
          </p>
        </div>
      </Card>
    </div>
  );
}
