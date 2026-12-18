import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarClock,
  HeartHandshake,
  MapPin,
  Phone,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import {
  campaignName,
  userVolunteerApplications,
} from "../../lib/selectors";
import { formatDate, formatDateTime } from "../../lib/utils";
import {
  Badge,
  ButtonLink,
  Card,
  CardBody,
  CardHeader,
  DemoBadge,
  EmptyState,
  PageHeader,
  StatCard,
} from "../../components/ui";
import { VolunteerApplicationStatusBadge } from "../../components/domain/StatusBadges";

export function DashboardVolunteerPage() {
  const { db, currentUser } = useStore();

  const applications = useMemo(
    () => userVolunteerApplications(db, currentUser?.id, currentUser?.email),
    [db, currentUser?.id, currentUser?.email],
  );

  if (!currentUser) return null;

  const pending = applications.filter((app) => app.status === "pending").length;
  const approved = applications.filter((app) => app.status === "approved").length;
  const declined = applications.filter((app) => app.status === "declined").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Volunteering"
        title="Your volunteer applications"
        description="Each application belongs to one campaign and goes directly to that campaign's head organizer for approval."
        action={
          <ButtonLink to="/campaigns" variant="accent">
            Find a campaign
          </ButtonLink>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Campaign-scoped applications" />
        <p className="flex items-center gap-1.5 text-[10.5px] text-ink-muted">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          No global volunteer directory or dispatch system
        </p>
      </div>

      <div className="stagger-in grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Applications sent"
          value={applications.length}
          detail="Across campaigns in this demo"
          icon={Users}
          accent="pine"
        />
        <StatCard
          label="Waiting for review"
          value={pending}
          detail="With the campaign's head organizer"
          icon={CalendarClock}
          accent="ember"
        />
        <StatCard
          label="Approved"
          value={approved}
          detail="The organizer will contact you directly"
          icon={HeartHandshake}
          accent="ice"
        />
        <StatCard
          label="Not selected"
          value={declined}
          detail="You can apply to another campaign"
          icon={Users}
          accent="sand"
        />
      </div>

      <Card className="border-ice-200 bg-ice-50/60">
        <div className="flex items-start gap-3 p-4 sm:p-5">
          <HeartHandshake className="mt-0.5 h-4 w-4 shrink-0 text-pine-700" aria-hidden="true" />
          <p className="text-[12px] leading-6 text-ink-600">
            WarmConnect no longer runs a standalone volunteer programme. If you want to help a
            campaign with time or skills, open that campaign and submit <strong>Apply as volunteer</strong>.
            Only that campaign's head organizer can approve or decline your application.
          </p>
        </div>
      </Card>

      {applications.length ? (
        <div className="space-y-4">
          {applications.map((app) => {
            const campaign = db.campaigns.find((item) => item.id === app.campaignId);
            const campaignLabel = campaignName(db, app.campaignId);
            return (
              <Card key={app.id} className="overflow-hidden">
                <CardHeader
                  title={
                    <span className="flex flex-wrap items-center gap-2">
                      {campaignLabel}
                      <VolunteerApplicationStatusBadge status={app.status} />
                    </span>
                  }
                  description={`Application ${app.id} · submitted ${formatDate(app.createdAt)} · updated ${formatDate(app.updatedAt)}`}
                  action={
                    campaign ? (
                      <ButtonLink to={`/campaigns/${campaign.id}#volunteer`} size="sm" variant="outline">
                        View campaign
                      </ButtonLink>
                    ) : null
                  }
                />
                <CardBody className="pt-4">
                  <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
                      <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                        Availability
                      </dt>
                      <dd className="mt-1 text-[12px] font-medium text-ink">{app.availability}</dd>
                    </div>
                    <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
                      <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                        Location
                      </dt>
                      <dd className="mt-1 flex items-center gap-1 text-[12px] font-medium text-ink">
                        <MapPin className="h-3 w-3 text-ink-muted" aria-hidden="true" />
                        {app.location}
                      </dd>
                    </div>
                    <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
                      <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                        Contact
                      </dt>
                      <dd className="mt-1 flex items-center gap-1 text-[12px] font-medium text-ink">
                        <Phone className="h-3 w-3 text-ink-muted" aria-hidden="true" />
                        {app.phone}
                      </dd>
                    </div>
                    <div className="rounded-xl border border-sand bg-gradient-to-br from-cream/70 to-white shadow-paper p-3">
                      <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                        Campaign status
                      </dt>
                      <dd className="mt-1 text-[12px] font-medium text-ink">
                        {campaign?.status ?? "Unknown"}
                      </dd>
                    </div>
                  </dl>

                  {app.skills ? (
                    <div className="mt-4">
                      <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                        Skills & experience offered
                      </p>
                      <p className="mt-1 text-[12.5px] leading-6 text-ink-600">{app.skills}</p>
                    </div>
                  ) : null}

                  <div className="mt-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                      Your message to the head organizer
                    </p>
                    <p className="mt-1 text-[12.5px] leading-6 text-ink-600">{app.motivation}</p>
                  </div>

                  <div className="mt-4 rounded-xl border border-sand p-3.5">
                    {app.status === "pending" ? (
                      <p className="text-[12px] leading-5 text-ink-muted">
                        Waiting for the head organizer of {campaignLabel} to review this application.
                        You will be notified in the dashboard when they respond.
                      </p>
                    ) : (
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={app.status === "approved" ? "success" : "neutral"} dot>
                            {app.status === "approved" ? "Approved" : "Not selected"}
                          </Badge>
                          {app.reviewedBy ? (
                            <span className="text-[11px] text-ink-muted">
                              Reviewed by {app.reviewedBy}
                            </span>
                          ) : null}
                        </div>
                        <p className="text-[12px] leading-5 text-ink-600">
                          {app.status === "approved"
                            ? app.reviewNote ||
                              "The head organizer approved your application and will contact you directly with next steps."
                            : app.reviewNote ||
                              "The head organizer did not select this application. You can apply to another campaign."}
                        </p>
                      </div>
                    )}
                  </div>

                  {campaign?.updates?.length ? (
                    <p className="mt-3 text-[10.5px] text-ink-muted">
                      Latest campaign update: {campaign.updates[0].title} ·{" "}
                      {formatDateTime(campaign.updates[0].at)}
                    </p>
                  ) : null}
                </CardBody>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardBody>
            <EmptyState
              icon={Users}
              title="No volunteer applications yet"
              description="Every campaign has an Apply as volunteer button. Choose a campaign near you and tell its head organizer how you would like to help."
              action={
                <ButtonLink to="/campaigns" leadingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                  Browse campaigns
                </ButtonLink>
              }
            />
          </CardBody>
        </Card>
      )}

      <p className="text-center text-[11px] text-ink-muted">
        Have another campaign in mind?{" "}
        <Link to="/campaigns" className="font-semibold text-pine-700 hover:text-pine-600">
          Browse all campaigns
        </Link>
        .
      </p>
    </div>
  );
}
