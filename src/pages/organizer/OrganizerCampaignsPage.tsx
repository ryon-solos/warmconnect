import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Megaphone,
  Pause,
  Play,
  Plus,
  Search,
  ShieldCheck,
  Target,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import {
  CAMPAIGN_CATEGORY_LABELS,
  CAMPAIGN_STATUS_META,
} from "../../lib/constants";
import type { Campaign, CampaignCategory, CampaignStatus } from "../../types";
import { campaignStats } from "../../lib/selectors";
import { formatCurrency, formatDate } from "../../lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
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
import { CampaignArt } from "../../components/domain/CampaignArt";

interface CampaignForm {
  title: string;
  tagline: string;
  description: string;
  location: string;
  category: CampaignCategory;
  targetAmount: string;
  closesAt: string;
  status: CampaignStatus;
  essentials: string;
  story: string;
}

const blankForm = (): CampaignForm => ({
  title: "",
  tagline: "",
  description: "",
  location: "",
  category: "mixed",
  targetAmount: "5000",
  closesAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 45).toISOString().slice(0, 10),
  status: "active",
  essentials: "",
  story: "",
});

export function OrganizerCampaignsPage() {
  const { db, createCampaign, updateCampaign, setCampaignStatus } = useStore();
  const { success, error } = useToast();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [statusFilter, setStatusFilter] = useState<"all" | CampaignStatus>("all");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [form, setForm] = useState<CampaignForm>(blankForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [closing, setClosing] = useState<Campaign | null>(null);

  useEffect(() => {
    const nextQuery = searchParams.get("q");
    if (nextQuery !== null) setQuery(nextQuery);
  }, [searchParams]);

  const campaigns = db.campaigns
    .filter((campaign) => {
      const haystack = [campaign.title, campaign.location, campaign.tagline, campaign.category]
        .join(" ")
        .toLowerCase();
      return (
        haystack.includes(query.trim().toLowerCase()) &&
        (statusFilter === "all" || campaign.status === statusFilter)
      );
    })
    .sort((a, b) => {
      const rank = { active: 0, paused: 1, completed: 2 } as const;
      return rank[a.status] - rank[b.status] || b.updatedAt.localeCompare(a.updatedAt);
    });
  const totalRaised = db.campaigns.reduce((sum, campaign) => sum + campaignStats(db, campaign).raised, 0);
  const activeCount = db.campaigns.filter((campaign) => campaign.status === "active").length;

  function openCreate() {
    setEditing(null);
    setForm(blankForm());
    setErrors({});
    setEditorOpen(true);
  }

  function openEdit(campaign: Campaign) {
    setEditing(campaign);
    setForm({
      title: campaign.title,
      tagline: campaign.tagline,
      description: campaign.description,
      location: campaign.location,
      category: campaign.category,
      targetAmount: String(campaign.targetAmount),
      closesAt: campaign.closesAt.slice(0, 10),
      status: campaign.status,
      essentials: campaign.essentials.join(", "),
      story: campaign.story.join("\n"),
    });
    setErrors({});
    setEditorOpen(true);
  }

  function setField<K extends keyof CampaignForm>(key: K, value: CampaignForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (form.title.trim().length < 4) next.title = "Add a campaign title.";
    if (!form.location.trim()) next.location = "Add a delivery location.";
    if (!form.description.trim()) next.description = "Describe the campaign.";
    if (!Number.isFinite(Number(form.targetAmount)) || Number(form.targetAmount) < 100) next.targetAmount = "Set a target of at least $100.";
    if (!form.closesAt) next.closesAt = "Choose a closing date.";
    const essentials = form.essentials.split(",").map((item) => item.trim()).filter(Boolean);
    if (essentials.length === 0) next.essentials = "List at least one essential item, separated by commas.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    window.setTimeout(() => {
      const input = {
        title: form.title,
        tagline: form.tagline,
        description: form.description,
        location: form.location,
        category: form.category,
        essentials,
        targetAmount: Number(form.targetAmount),
        closesAt: new Date(form.closesAt + "T23:59:59").toISOString(),
        status: form.status,
        story: parseStory(form.story),
      };
      const result = editing ? updateCampaign(editing.id, input) : createCampaign(input);
      setSaving(false);
      if (!result.ok) {
        error("Couldn't save campaign", result.error);
        return;
      }
      success(editing ? "Campaign updated" : "Campaign created", editing ? "Your changes are live in the demo workspace." : "The campaign is now visible to demo supporters.");
      setEditorOpen(false);
    }, 350);
  }

  function parseStory(text: string): string[] {
    return text
      .split(/\n+/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);
  }

  function changeStatus(campaign: Campaign, status: CampaignStatus) {
    const result = setCampaignStatus(campaign.id, status);
    if (result.ok) {
      success(
        status === "completed" ? "Campaign closed" : "Campaign " + status,
        campaign.title + " is now marked " + status + ".",
      );
    } else {
      error("Couldn't change status", result.error);
    }
  }

  function confirmClose() {
    if (!closing) return;
    const result = setCampaignStatus(closing.id, "completed");
    if (result.ok) {
      success("Campaign closed", closing.title + " has been moved to completed. Existing records remain in the ledger.");
      setClosing(null);
    } else {
      error("Couldn't close campaign", result.error);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Campaigns"
        title="Campaign operations"
        description="Create, edit and close relief campaigns. Targets and progress are always calculated from recorded contributions."
        action={<Button variant="accent" onClick={openCreate} leadingIcon={<Plus className="h-4 w-4" />}>New campaign</Button>}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <DemoBadge label="Demo campaign controls" />
        <ButtonLink to="/campaigns" variant="ghost" size="sm" trailingIcon={<ExternalLink className="h-3.5 w-3.5" />}>
          View public campaigns
        </ButtonLink>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="All campaigns" value={db.campaigns.length} detail={db.campaigns.filter((campaign) => campaign.published).length + " published"} icon={Megaphone} accent="sand" />
        <StatCard label="Active" value={activeCount} detail={db.campaigns.filter((campaign) => campaign.status === "paused").length + " paused"} icon={Play} accent="pine" />
        <StatCard label="Raised across campaigns" value={formatCurrency(totalRaised)} detail="Completed demo contributions" icon={TrendingUp} accent="ember" />
        <StatCard label="Total target" value={formatCurrency(db.campaigns.reduce((sum, campaign) => sum + campaign.targetAmount, 0))} detail="Across all campaigns" icon={Target} accent="ice" />
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search campaigns, locations or categories"
              aria-label="Search campaigns"
              className="h-11 w-full rounded-xl border border-sand bg-white pl-9 pr-3 text-sm text-ink outline-none transition placeholder:text-ink-muted/70 focus:border-pine-600 focus:ring-2 focus:ring-pine-700/10"
            />
          </div>
          <div className="sm:w-52">
            <Select label="Status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "all" | CampaignStatus)}>
              <option value="all">All statuses</option>
              {(Object.keys(CAMPAIGN_STATUS_META) as CampaignStatus[]).map((status) => (
                <option key={status} value={status}>{CAMPAIGN_STATUS_META[status].label}</option>
              ))}
            </Select>
          </div>
        </div>
        <p className="mt-2 text-[10px] text-ink-muted">Showing {campaigns.length} of {db.campaigns.length} campaigns</p>
      </Card>

      {campaigns.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No campaigns match"
          description="Adjust the filters or start a new relief campaign."
          action={<Button onClick={openCreate}>Create campaign</Button>}
        />
      ) : (
        <div className="space-y-3">
          {campaigns.map((campaign) => {
            const stats = campaignStats(db, campaign);
            return (
              <Card key={campaign.id} className="overflow-hidden">
                <div className="flex flex-col sm:flex-row">
                  <div className="h-36 w-full shrink-0 sm:h-auto sm:w-52">
                    <CampaignArt campaign={campaign} />
                  </div>
                  <div className="flex-1 p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone={CAMPAIGN_STATUS_META[campaign.status].tone}>{CAMPAIGN_STATUS_META[campaign.status].label}</Badge>
                          <Badge>{CAMPAIGN_CATEGORY_LABELS[campaign.category]}</Badge>
                          {!campaign.published ? <Badge tone="amber">Unpublished</Badge> : null}
                        </div>
                        <Link to={"/campaigns/" + campaign.id} className="mt-1.5 inline-flex items-start gap-1 text-[15px] font-semibold leading-6 text-ink hover:text-ember-600">
                          {campaign.title}
                          <ArrowUpRight className="mt-1 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </Link>
                        <p className="text-[10.5px] text-ink-muted">{campaign.location} · closes {formatDate(campaign.closesAt)}</p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => openEdit(campaign)} leadingIcon={<Edit3 className="h-3 w-3" />}>Edit</Button>
                        {campaign.status === "active" ? (
                          <Button size="sm" variant="ghost" onClick={() => changeStatus(campaign, "paused")} leadingIcon={<Pause className="h-3 w-3" />}>Pause</Button>
                        ) : campaign.status === "paused" ? (
                          <Button size="sm" variant="ghost" onClick={() => changeStatus(campaign, "active")} leadingIcon={<Play className="h-3 w-3" />}>Resume</Button>
                        ) : null}
                        {campaign.status !== "completed" ? (
                          <Button size="sm" variant="ghost" onClick={() => setClosing(campaign)} leadingIcon={<XCircle className="h-3 w-3" />}>Close</Button>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-3 grid gap-3 sm:grid-cols-[1.4fr_1fr_1fr_1fr]">
                      <div>
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-semibold text-ink">{formatCurrency(stats.raised)} raised</span>
                          <span className="text-ink-muted">{stats.progress}%</span>
                        </div>
                        <Progress value={stats.progress} className="mt-1.5" />
                        <p className="mt-1 text-[9px] text-ink-muted">Target {formatCurrency(campaign.targetAmount)}</p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase tracking-wide text-ink-muted">Supporters</p>
                        <p className="mt-0.5 text-[13px] font-semibold text-ink">{stats.supporterCount}</p>
                        <p className="text-[9px] text-ink-muted">{stats.donorCount} unique donors</p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase tracking-wide text-ink-muted">Published spend</p>
                        <p className="mt-0.5 text-[13px] font-semibold text-ink">{formatCurrency(stats.spent)}</p>
                        <p className="text-[9px] text-ink-muted">Balance {formatCurrency(stats.balance)}</p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase tracking-wide text-ink-muted">Items delivered</p>
                        <p className="mt-0.5 text-[13px] font-semibold text-ink">{stats.itemsDistributed.toLocaleString("en-US")}</p>
                        <p className="text-[9px] text-ink-muted">{stats.daysLeft > 0 ? stats.daysLeft + " days left" : "Closing date passed"}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editing ? "Edit campaign" : "Create a campaign"}
        description={editing ? "Changes are visible on the public campaign page immediately." : "Start with a clear need, target and delivery plan. It will be published immediately in this demo."}
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditorOpen(false)}>Cancel</Button>
            <Button size="sm" variant="accent" type="submit" form="campaign-form" loading={saving}>
              {editing ? "Save changes" : "Create campaign"}
            </Button>
          </div>
        }
      >
        <form id="campaign-form" onSubmit={submit} noValidate className="space-y-5">
          <FormSection title="The need">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Campaign title" required value={form.title} onChange={(event) => setField("title", event.target.value)} error={errors.title} placeholder="e.g. Northside Winter Bedding" />
              <Input label="Location" required value={form.location} onChange={(event) => setField("location", event.target.value)} error={errors.location} placeholder="e.g. Northside, Minneapolis, MN" />
            </div>
            <Input label="Short tagline" optional value={form.tagline} onChange={(event) => setField("tagline", event.target.value)} placeholder="A clear sentence shown under the campaign title" maxLength={140} />
            <Textarea label="Campaign description" required value={form.description} onChange={(event) => setField("description", event.target.value)} error={errors.description} placeholder="What will this campaign fund, and who will it reach?" maxLength={600} />
          </FormSection>

          <FormSection title="Target and timing">
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="Category" value={form.category} onChange={(event) => setField("category", event.target.value as CampaignCategory)}>
                {(Object.keys(CAMPAIGN_CATEGORY_LABELS) as CampaignCategory[]).map((category) => (
                  <option key={category} value={category}>{CAMPAIGN_CATEGORY_LABELS[category]}</option>
                ))}
              </Select>
              <Select label="Status" value={form.status} onChange={(event) => setField("status", event.target.value as CampaignStatus)}>
                {(Object.keys(CAMPAIGN_STATUS_META) as CampaignStatus[]).map((status) => (
                  <option key={status} value={status}>{CAMPAIGN_STATUS_META[status].label}</option>
                ))}
              </Select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Funding target (USD)" type="number" min="100" step="50" required value={form.targetAmount} onChange={(event) => setField("targetAmount", event.target.value)} error={errors.targetAmount} />
              <Input label="Closes on" type="date" required value={form.closesAt} onChange={(event) => setField("closesAt", event.target.value)} error={errors.closesAt} hint="Choose a realistic collection window." />
            </div>
            <Input label="Essential items" required value={form.essentials} onChange={(event) => setField("essentials", event.target.value)} error={errors.essentials} placeholder="Thermal blanket, Sleeping bag, Wool socks" hint="Separate items with commas." />
          </FormSection>

          <FormSection title="The story" description="One or more short paragraphs for the public campaign page. Each line break creates a new paragraph.">
            <Textarea label="Campaign story" optional value={form.story} onChange={(event) => setField("story", event.target.value)} placeholder="Why this campaign matters, how items will be purchased and how they will reach people." className="min-h-[120px]" maxLength={1400} />
          </FormSection>

          <div className="rounded-xl border border-ice-100 bg-ice-50/40 p-3">
            <p className="flex items-start gap-1.5 text-[10px] leading-4 text-ink-muted">
              <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
              New campaigns publish immediately. Closing a campaign keeps its contribution and spending history in the ledger.
            </p>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(closing)}
        onClose={() => setClosing(null)}
        title="Close this campaign?"
        description="The campaign will stop accepting new demo contributions."
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setClosing(null)}>Keep open</Button>
            <Button variant="danger" size="sm" onClick={confirmClose} leadingIcon={<XCircle className="h-3.5 w-3.5" />}>Close campaign</Button>
          </div>
        }
      >
        <div className="space-y-3 text-[12.5px] leading-6 text-ink-muted">
          <p>
            <span className="font-semibold text-ink">{closing?.title}</span> will be marked as completed.
            Contributions already recorded remain untouched and the public campaign page will show the
            final total.
          </p>
          <p className="flex items-center gap-1.5 rounded-xl bg-cream/60 p-3 text-[10.5px]">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-pine-600" aria-hidden="true" />
            Spending and distribution records stay available for audit.
          </p>
          <p className="flex items-center gap-1.5 text-[10px]">
            <CalendarDays className="h-3 w-3" aria-hidden="true" /> Closing date was {closing ? formatDate(closing.closesAt) : "not set"}.
          </p>
        </div>
      </Modal>
    </div>
  );
}
