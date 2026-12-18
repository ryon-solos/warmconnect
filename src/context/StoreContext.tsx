import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type {
  ActivityEvent,
  Ad,
  AdInput,
  AdPool,
  AdPoolInput,
  AdView,
  AdViewInput,
  Advertiser,
  AppNotification,
  Campaign,
  CampaignInput,
  CampaignPoolEntry,
  CampaignVolunteerApplication,
  DatabaseState,
  DirectGrant,
  DirectGrantInput,
  Donation,
  DonationInput,
  OrganizerApplication,
  OrganizerApplicationInput,
  PoolExpenseInput,
  Role,
  User,
  VolunteerApplicationInput,
  WalletEntry,
} from "../types";
import { DEMO_PASSWORD_HASH, hashPassword } from "../lib/hash";
import { createDemoDatabase } from "../lib/seed";
import { clearDatabase, loadDatabase, saveDatabase } from "../lib/storage";
import { clearCheckoutDraft } from "../lib/checkoutDraft";
import {
  MIN_QUALIFIED_SECONDS,
  campaignPoolBalance,
  roundMoney,
  roundShare,
  splitAdView,
  splitDonation,
  utcDayKey,
} from "../lib/economics";
import { directFundSummary } from "../lib/selectors";
import { generateId, generateReference, isEmail, normalizeEmail } from "../lib/utils";

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

interface AdvertiserRegisterInput extends RegisterInput {
  companyName: string;
  website?: string;
}

interface ProfileInput {
  name: string;
  email: string;
  phone?: string;
  location?: string;
}

interface StoreValue {
  db: DatabaseState;
  currentUser: User | null;
  isOrganizer: boolean;
  isAdvertiser: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<Result<User>>;
  register: (input: RegisterInput) => Promise<Result<User>>;
  registerAdvertiser: (input: AdvertiserRegisterInput) => Promise<Result<User>>;
  logout: () => void;
  updateProfile: (input: ProfileInput) => Result<User>;

  createDonation: (input: DonationInput) => Result<Donation>;
  createCampaign: (input: CampaignInput) => Result<Campaign>;
  updateCampaign: (id: string, input: Partial<CampaignInput>) => Result<Campaign>;
  setCampaignStatus: (id: string, status: Campaign["status"]) => Result<Campaign>;
  addCampaignUpdate: (campaignId: string, input: { title: string; body: string }) => Result<Campaign>;

  applyAsVolunteer: (
    campaignId: string,
    input: VolunteerApplicationInput,
  ) => Result<CampaignVolunteerApplication>;
  reviewVolunteerApplication: (
    id: string,
    decision: "approved" | "declined",
    note?: string,
  ) => Result<CampaignVolunteerApplication>;

  addPoolExpense: (input: PoolExpenseInput) => Result<CampaignPoolEntry>;
  setPoolEntryPublished: (id: string, published: boolean) => Result<CampaignPoolEntry>;

  topUpWallet: (amount: number) => Result<WalletEntry>;
  createPool: (input: AdPoolInput) => Result<AdPool>;
  topUpPool: (poolId: string, amount: number) => Result<AdPool>;
  setPoolStatus: (poolId: string, status: "active" | "paused") => Result<AdPool>;
  createAd: (input: AdInput) => Result<Ad>;
  recordAdView: (input: AdViewInput) => Result<{ view: AdView; ad: Ad; pool: AdPool }>;

  reviewOrganizerApplication: (
    id: string,
    action: "start_review" | "schedule_video" | "send_email" | "approve" | "decline",
    options?: { scheduledAt?: string; note?: string },
  ) => Result<OrganizerApplication>;
  submitOrganizerApplication: (input: OrganizerApplicationInput) => Result<OrganizerApplication>;
  reviewAd: (id: string, decision: "approve" | "reject", note?: string) => Result<Ad>;
  addDirectGrant: (input: DirectGrantInput) => Result<DirectGrant>;

  markNotificationRead: (id: string, read?: boolean) => void;
  markNotificationsRead: (ids: string[], read?: boolean) => void;
  resetDemoData: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

function activityEvent(
  actor: string,
  action: string,
  detail: string,
  entity: ActivityEvent["entity"],
  published = true,
): ActivityEvent {
  return {
    id: generateId("ACT"),
    at: new Date().toISOString(),
    actor,
    action,
    detail,
    entity,
    published,
  };
}

function makeNotification(
  notification: Omit<AppNotification, "id" | "read" | "createdAt">,
): AppNotification {
  return {
    ...notification,
    id: generateId("NTF"),
    read: false,
    createdAt: new Date().toISOString(),
  };
}

function nextCover(category: Campaign["category"]): Campaign["cover"] {
  if (category === "clothing") return "coat";
  if (category === "heating") return "heating";
  if (category === "footwear") return "boots";
  if (category === "emergency_kits") return "kits";
  return "blanket";
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDbState] = useState<DatabaseState>(() => loadDatabase());

  function setDb(updater: DatabaseState | ((previous: DatabaseState) => DatabaseState)) {
    setDbState((previous) =>
      typeof updater === "function"
        ? (updater as (current: DatabaseState) => DatabaseState)(previous)
        : updater,
    );
  }

  useEffect(() => {
    saveDatabase(db);
  }, [db]);

  const currentUser = db.users.find((user) => user.id === db.sessionUserId) ?? null;
  const isOrganizer = currentUser?.role === "organizer";
  const isAdvertiser = currentUser?.role === "advertiser";
  const isAdmin = currentUser?.role === "admin";

  const requireRole = (...roles: Role[]): boolean =>
    Boolean(currentUser && roles.includes(currentUser.role));

  function ownsCampaign(campaign: Campaign | undefined): campaign is Campaign {
    return Boolean(currentUser && campaign && campaign.organizerId === currentUser.id);
  }

  function ownedAdvertiser(): Advertiser | null {
    if (!currentUser || currentUser.role !== "advertiser") return null;
    return db.advertisers.find((advertiser) => advertiser.userId === currentUser.id) ?? null;
  }

  async function login(email: string, password: string): Promise<Result<User>> {
    const normalized = normalizeEmail(email);
    const user = db.users.find((candidate) => candidate.email.toLowerCase() === normalized);
    if (!user) return { ok: false, error: "Email or password is incorrect." };
    const passwordHash = await hashPassword(password);
    if (passwordHash !== user.passwordHash) {
      return { ok: false, error: "Email or password is incorrect." };
    }
    setDb((previous) => ({ ...previous, sessionUserId: user.id }));
    return { ok: true, data: user };
  }

  async function register(input: RegisterInput): Promise<Result<User>> {
    const name = input.name.trim();
    const email = normalizeEmail(input.email);
    if (name.length < 2) return { ok: false, error: "Please enter your full name." };
    if (!isEmail(email)) return { ok: false, error: "Please enter a valid email address." };
    if (input.password.length < 8) {
      return { ok: false, error: "Your password must be at least 8 characters." };
    }
    if (db.users.some((user) => user.email.toLowerCase() === email)) {
      return { ok: false, error: "An account with this email already exists." };
    }
    const passwordHash = await hashPassword(input.password);
    const user: User = {
      id: generateId("USR"),
      name,
      email,
      passwordHash,
      role: "donor",
      createdAt: new Date().toISOString(),
    };
    setDb((previous) => ({
      ...previous,
      users: [...previous.users, user],
      sessionUserId: user.id,
    }));
    return { ok: true, data: user };
  }

  async function registerAdvertiser(input: AdvertiserRegisterInput): Promise<Result<User>> {
    const name = input.name.trim();
    const companyName = input.companyName.trim();
    const email = normalizeEmail(input.email);
    if (name.length < 2) return { ok: false, error: "Please enter your contact name." };
    if (companyName.length < 2) return { ok: false, error: "Please enter your company name." };
    if (!isEmail(email)) return { ok: false, error: "Please enter a valid email address." };
    if (input.password.length < 8) {
      return { ok: false, error: "Your password must be at least 8 characters." };
    }
    if (db.users.some((user) => user.email.toLowerCase() === email)) {
      return { ok: false, error: "An account with this email already exists." };
    }
    const now = new Date().toISOString();
    const passwordHash = await hashPassword(input.password);
    const user: User = {
      id: generateId("USR"),
      name,
      email,
      passwordHash,
      role: "advertiser",
      createdAt: now,
    };
    const advertiser: Advertiser = {
      id: generateId("ADV"),
      userId: user.id,
      companyName,
      contactName: name,
      email,
      website: input.website?.trim() || undefined,
      walletBalance: 0,
      status: "active",
      createdAt: now,
    };
    setDb((previous) => ({
      ...previous,
      users: [...previous.users, user],
      advertisers: [...previous.advertisers, advertiser],
      sessionUserId: user.id,
      notifications: [
        ...previous.notifications,
        makeNotification({
          audience: "admin",
          title: `New advertiser account · ${companyName}`,
          body: `${name} created an advertiser account. The prepaid wallet starts at $0 until funded.`,
          kind: "system",
          priority: "normal",
          action: "none",
          entityType: "ad",
          entityId: advertiser.id,
        }),
      ],
      activity: [
        activityEvent(name, "Advertiser account created", `${companyName} opened a prepaid advertiser wallet.`, "ad", false),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: user };
  }

  function logout() {
    setDb((previous) => ({ ...previous, sessionUserId: null }));
  }

  function updateProfile(input: ProfileInput): Result<User> {
    if (!currentUser) return { ok: false, error: "You must be signed in to update your profile." };
    const name = input.name.trim();
    const email = normalizeEmail(input.email);
    if (name.length < 2) return { ok: false, error: "Please enter your full name." };
    if (!isEmail(email)) return { ok: false, error: "Please enter a valid email address." };
    if (db.users.some((user) => user.id !== currentUser.id && user.email.toLowerCase() === email)) {
      return { ok: false, error: "Another account already uses this email address." };
    }
    const updated: User = {
      ...currentUser,
      name,
      email,
      phone: input.phone?.trim() || undefined,
      location: input.location?.trim() || undefined,
    };
    setDb((previous) => ({
      ...previous,
      users: previous.users.map((user) => (user.id === updated.id ? updated : user)),
      advertisers: previous.advertisers.map((advertiser) =>
        advertiser.userId === updated.id
          ? { ...advertiser, contactName: updated.name, email: updated.email }
          : advertiser,
      ),
    }));
    return { ok: true, data: updated };
  }

  function createDonation(input: DonationInput): Result<Donation> {
    const name = input.donorName.trim();
    const email = normalizeEmail(input.donorEmail);
    if (name.length < 2) return { ok: false, error: "Please enter the donor name." };
    if (!isEmail(email)) return { ok: false, error: "Please enter a valid email address." };
    if (!Number.isFinite(input.amount) || input.amount < 5) {
      return { ok: false, error: "Enter a contribution amount of at least $5." };
    }
    const amount = roundMoney(input.amount);
    let campaign: Campaign | undefined;
    if (input.destination === "campaign") {
      campaign = db.campaigns.find((item) => item.id === input.campaignId);
      if (!campaign) return { ok: false, error: "Choose a specific campaign to support." };
      if (!campaign.published) return { ok: false, error: "This campaign is not published." };
      if (campaign.status !== "active") {
        return { ok: false, error: "This campaign is not accepting contributions right now." };
      }
    }
    const { feeRate, feeAmount, netAmount } = splitDonation(input.destination, amount);
    const status = input.payment?.status ?? "completed";
    const now = new Date().toISOString();
    const donation: Donation = {
      id: generateId("DON"),
      reference: generateReference("WC-DON"),
      userId: currentUser?.id,
      donorName: name,
      donorEmail: email,
      destination: input.destination,
      campaignId: input.destination === "campaign" ? campaign?.id : undefined,
      amount,
      feeRate,
      feeAmount: status === "completed" ? feeAmount : 0,
      netAmount: status === "completed" ? netAmount : 0,
      purpose:
        input.purpose?.trim() ||
        (input.destination === "direct"
          ? "WarmConnect Direct Fund — vetted organizations"
          : campaign?.title ?? "Campaign support"),
      frequency: input.frequency,
      status,
      method: "demo",
      payment: input.payment,
      createdAt: now,
      published: true,
    };
    const completed = status === "completed";
    setDb((previous) => {
      const poolCredits: CampaignPoolEntry[] =
        completed && input.destination === "campaign" && campaign
          ? [
              {
                id: generateId("POOL"),
                reference: generateReference("WC-POOL"),
                campaignId: campaign.id,
                kind: "donation",
                direction: "credit",
                amount: netAmount,
                description: `Donation ${donation.reference} · net of ${(feeRate * 100).toFixed(0)}% platform fee`,
                createdAt: now,
                published: false,
                createdBy: "system",
              },
            ]
          : [];
      const notifications: AppNotification[] = [];
      if (completed && campaign) {
        notifications.push(
          makeNotification({
            audience: "organizer",
            recipientId: campaign.organizerId,
            title: `New contribution · ${campaign.title}`,
            body: `${name} contributed $${amount.toFixed(2)}. $${netAmount.toFixed(2)} was added to the private campaign pool (5% platform fee).`,
            kind: "fund",
            priority: "normal",
            action: "none",
            entityType: "donation",
            entityId: donation.id,
          }),
        );
      } else if (completed && input.destination === "direct") {
        notifications.push(
          makeNotification({
            audience: "admin",
            title: "Direct Fund contribution",
            body: `${name} contributed $${amount.toFixed(2)} to the WarmConnect Direct Fund. $${netAmount.toFixed(2)} is available for vetted organizations (15% platform fee).`,
            kind: "fund",
            priority: "normal",
            action: "none",
            entityType: "donation",
            entityId: donation.id,
          }),
        );
      }
      return {
        ...previous,
        donations: [donation, ...previous.donations],
        poolEntries: [...poolCredits, ...previous.poolEntries],
        notifications: [...notifications, ...previous.notifications],
        activity: [
          activityEvent(
            input.payment?.mode === "live" ? "Online checkout" : "Demo checkout",
            completed ? "Contribution recorded" : "Contribution pending",
            completed
              ? `$${amount.toFixed(2)} to ${input.destination === "direct" ? "the WarmConnect Direct Fund" : campaign?.title ?? "a campaign"} · fee $${feeAmount.toFixed(2)} · net $${netAmount.toFixed(2)} · ref ${donation.reference}.`
              : `A pending $${amount.toFixed(2)} contribution was recorded for ${input.destination === "direct" ? "the WarmConnect Direct Fund" : campaign?.title ?? "a campaign"}.`,
            "donation",
            completed,
          ),
          ...previous.activity,
        ],
      };
    });
    clearCheckoutDraft();
    return { ok: true, data: donation };
  }

  function createCampaign(input: CampaignInput): Result<Campaign> {
    if (!requireRole("organizer")) return { ok: false, error: "Organizer permission required." };
    if (!currentUser) return { ok: false, error: "You must be signed in." };
    if (input.title.trim().length < 4) return { ok: false, error: "Add a campaign title." };
    if (!Number.isFinite(input.targetAmount) || input.targetAmount < 100) {
      return { ok: false, error: "Set a funding target of at least $100." };
    }
    if (input.essentials.length === 0) {
      return { ok: false, error: "List at least one essential item." };
    }
    if (!input.location.trim()) return { ok: false, error: "Add the campaign location." };
    if (!input.closesAt || Number.isNaN(new Date(input.closesAt).getTime())) {
      return { ok: false, error: "Choose a closing date for the campaign." };
    }
    const now = new Date().toISOString();
    const campaign: Campaign = {
      id: generateId("CMP").toLowerCase(),
      title: input.title.trim(),
      tagline: input.tagline.trim() || "Practical winter relief, led by a local organizer.",
      description: input.description.trim(),
      location: input.location.trim(),
      category: input.category,
      essentials: input.essentials,
      targetAmount: Math.round(input.targetAmount),
      status: input.status,
      closesAt: input.closesAt,
      createdAt: now,
      updatedAt: now,
      cover: input.cover ?? nextCover(input.category),
      story: input.story.filter(Boolean),
      updates: [],
      published: true,
      organizerId: currentUser.id,
      organizationName: input.organizationName?.trim() || "Independent verified organizer",
    };
    setDb((previous) => ({
      ...previous,
      campaigns: [campaign, ...previous.campaigns],
      activity: [
        activityEvent(
          currentUser.name,
          "Campaign launched",
          `${campaign.title} launched with a $${campaign.targetAmount.toLocaleString("en-US")} target in ${campaign.location}.`,
          "campaign",
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: campaign };
  }

  function updateCampaign(id: string, input: Partial<CampaignInput>): Result<Campaign> {
    if (!requireRole("organizer")) return { ok: false, error: "Organizer permission required." };
    const existing = db.campaigns.find((campaign) => campaign.id === id);
    if (!existing) return { ok: false, error: "Campaign not found." };
    if (!ownsCampaign(existing)) {
      return { ok: false, error: "Only this campaign's head organizer can edit it." };
    }
    if (input.targetAmount !== undefined && input.targetAmount < 100) {
      return { ok: false, error: "The funding target must be at least $100." };
    }
    const updated: Campaign = {
      ...existing,
      ...input,
      title: input.title?.trim() || existing.title,
      tagline: input.tagline?.trim() || existing.tagline,
      description: input.description?.trim() || existing.description,
      essentials: input.essentials ?? existing.essentials,
      targetAmount: input.targetAmount ?? existing.targetAmount,
      story: input.story ?? existing.story,
      organizationName: input.organizationName?.trim() || existing.organizationName,
      updatedAt: new Date().toISOString(),
    };
    setDb((previous) => ({
      ...previous,
      campaigns: previous.campaigns.map((campaign) => (campaign.id === id ? updated : campaign)),
      activity: [
        activityEvent(currentUser?.name ?? "Organizer", "Campaign updated", `${updated.title} details were updated.`, "campaign"),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: updated };
  }

  function setCampaignStatus(id: string, status: Campaign["status"]): Result<Campaign> {
    if (!requireRole("organizer")) return { ok: false, error: "Organizer permission required." };
    const existing = db.campaigns.find((campaign) => campaign.id === id);
    if (!existing) return { ok: false, error: "Campaign not found." };
    if (!ownsCampaign(existing)) {
      return { ok: false, error: "Only this campaign's head organizer can change its status." };
    }
    const updated: Campaign = { ...existing, status, updatedAt: new Date().toISOString() };
    setDb((previous) => ({
      ...previous,
      campaigns: previous.campaigns.map((campaign) => (campaign.id === id ? updated : campaign)),
      activity: [
        activityEvent(
          currentUser?.name ?? "Organizer",
          "Campaign status updated",
          `${updated.title} is now marked ${status}.`,
          "campaign",
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: updated };
  }

  function addCampaignUpdate(campaignId: string, input: { title: string; body: string }): Result<Campaign> {
    if (!requireRole("organizer")) return { ok: false, error: "Organizer permission required." };
    const campaign = db.campaigns.find((item) => item.id === campaignId);
    if (!campaign) return { ok: false, error: "Campaign not found." };
    if (!ownsCampaign(campaign)) {
      return { ok: false, error: "Only this campaign's head organizer can post updates." };
    }
    if (input.title.trim().length < 3 || input.body.trim().length < 10) {
      return { ok: false, error: "Add a short update title and a longer body." };
    }
    const now = new Date().toISOString();
    const updated: Campaign = {
      ...campaign,
      updatedAt: now,
      updates: [
        { id: generateId("UPD"), at: now, title: input.title.trim(), body: input.body.trim() },
        ...campaign.updates,
      ],
    };
    setDb((previous) => ({
      ...previous,
      campaigns: previous.campaigns.map((item) => (item.id === campaignId ? updated : item)),
      activity: [
        activityEvent(currentUser?.name ?? "Organizer", "Campaign update published", `${updated.title}: ${updated.updates[0].title}`, "campaign"),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: updated };
  }

  function applyAsVolunteer(
    campaignId: string,
    input: VolunteerApplicationInput,
  ): Result<CampaignVolunteerApplication> {
    const campaign = db.campaigns.find((item) => item.id === campaignId);
    if (!campaign || !campaign.published) return { ok: false, error: "Campaign not found." };
    if (campaign.status !== "active") {
      return { ok: false, error: "This campaign is not accepting volunteer applications right now." };
    }
    const name = input.name.trim();
    const email = normalizeEmail(input.email);
    if (name.length < 2) return { ok: false, error: "Please enter your full name." };
    if (!isEmail(email)) return { ok: false, error: "Please enter a valid email address." };
    if (!input.phone.trim()) return { ok: false, error: "Add a contact phone number." };
    if (!input.location.trim()) return { ok: false, error: "Add your city or neighbourhood." };
    if (!input.availability.trim()) return { ok: false, error: "Choose when you are available." };
    if (input.motivation.trim().length < 10) {
      return { ok: false, error: "Tell the head organizer how you would like to help (at least 10 characters)." };
    }
    const duplicate = db.volunteerApplications.find(
      (app) =>
        app.campaignId === campaignId &&
        app.email.toLowerCase() === email &&
        (app.status === "pending" || app.status === "approved"),
    );
    if (duplicate) {
      return {
        ok: false,
        error: "You already have an open or approved volunteer application for this campaign.",
      };
    }
    const now = new Date().toISOString();
    const application: CampaignVolunteerApplication = {
      id: generateId("VA"),
      campaignId,
      userId: currentUser?.id,
      name,
      email,
      phone: input.phone.trim(),
      location: input.location.trim(),
      availability: input.availability.trim(),
      skills: input.skills.trim(),
      motivation: input.motivation.trim(),
      status: "pending",
      createdAt: now,
      updatedAt: now,
    };
    setDb((previous) => ({
      ...previous,
      volunteerApplications: [application, ...previous.volunteerApplications],
      notifications: [
        makeNotification({
          audience: "organizer",
          recipientId: campaign.organizerId,
          title: `New volunteer application · ${campaign.title}`,
          body: `${name} applied to volunteer on ${campaign.title}. Only you, as head organizer, can approve it.`,
          kind: "volunteer",
          priority: "high",
          action: "review_volunteer",
          entityType: "volunteer_application",
          entityId: application.id,
        }),
        ...previous.notifications,
      ],
      activity: [
        activityEvent(
          name,
          "Campaign volunteer application",
          `${name} applied to volunteer on ${campaign.title}. Routed to the campaign's head organizer.`,
          "application",
          false,
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: application };
  }

  function reviewVolunteerApplication(
    id: string,
    decision: "approved" | "declined",
    note?: string,
  ): Result<CampaignVolunteerApplication> {
    if (!requireRole("organizer")) return { ok: false, error: "Organizer permission required." };
    const existing = db.volunteerApplications.find((app) => app.id === id);
    if (!existing) return { ok: false, error: "Application not found." };
    const campaign = db.campaigns.find((item) => item.id === existing.campaignId);
    if (!campaign) return { ok: false, error: "Campaign not found." };
    if (!ownsCampaign(campaign)) {
      return { ok: false, error: "Only this campaign's head organizer can review its volunteer applications." };
    }
    const now = new Date().toISOString();
    const updated: CampaignVolunteerApplication = {
      ...existing,
      status: decision,
      reviewedBy: currentUser?.name,
      reviewNote: note?.trim() || undefined,
      updatedAt: now,
    };
    setDb((previous) => ({
      ...previous,
      volunteerApplications: previous.volunteerApplications.map((app) =>
        app.id === id ? updated : app,
      ),
      notifications: [
        ...previous.notifications.map((notification) =>
          notification.entityType === "volunteer_application" &&
          notification.entityId === id &&
          notification.action === "review_volunteer"
            ? { ...notification, read: true }
            : notification,
        ),
        makeNotification({
          audience: "donor",
          recipientId: updated.userId ?? updated.email,
          title: decision === "approved" ? `Volunteer application approved · ${campaign.title}` : `Volunteer application update · ${campaign.title}`,
          body:
            decision === "approved"
              ? `${currentUser?.name ?? "The head organizer"} approved your application for ${campaign.title}. They will contact you with next steps.`
              : `${currentUser?.name ?? "The head organizer"} reviewed your application for ${campaign.title} and did not select it this time.`,
          kind: "volunteer",
          priority: "normal",
          action: "none",
          entityType: "volunteer_application",
          entityId: id,
        }),
      ],
      activity: [
        activityEvent(
          currentUser?.name ?? "Organizer",
          decision === "approved" ? "Volunteer application approved" : "Volunteer application declined",
          `${updated.name}'s campaign-scoped volunteer application for ${campaign.title} was ${decision}.`,
          "application",
          false,
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: updated };
  }

  function addPoolExpense(input: PoolExpenseInput): Result<CampaignPoolEntry> {
    if (!requireRole("organizer")) return { ok: false, error: "Organizer permission required." };
    const campaign = db.campaigns.find((item) => item.id === input.campaignId);
    if (!campaign) return { ok: false, error: "Campaign not found." };
    if (!ownsCampaign(campaign)) {
      return { ok: false, error: "Only this campaign's head organizer can spend its private pool." };
    }
    if (!input.description.trim()) return { ok: false, error: "Describe what the pool paid for." };
    if (!input.vendor.trim()) return { ok: false, error: "Add the vendor or payee." };
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      return { ok: false, error: "Enter a valid expense amount." };
    }
    if (input.published && !input.receiptRef?.trim()) {
      return {
        ok: false,
        error: "A receipt reference is required before publishing an expense to the public ledger.",
      };
    }
    const amount = roundMoney(input.amount);
    const balance = campaignPoolBalance(db, campaign.id);
    if (amount > balance) {
      return {
        ok: false,
        error: `This campaign's private pool has $${balance.toFixed(2)} available. The expense is $${amount.toFixed(2)}.`,
      };
    }
    const now = new Date().toISOString();
    const entry: CampaignPoolEntry = {
      id: generateId("POOL"),
      reference: generateReference("WC-POOL"),
      campaignId: campaign.id,
      kind: "expense",
      direction: "debit",
      amount,
      description: input.description.trim(),
      category: input.category,
      vendor: input.vendor.trim(),
      receiptRef: input.receiptRef?.trim() || undefined,
      createdAt: now,
      published: input.published,
      createdBy: currentUser?.name,
    };
    setDb((previous) => ({
      ...previous,
      poolEntries: [entry, ...previous.poolEntries],
      activity: [
        activityEvent(
          currentUser?.name ?? "Organizer",
          input.published ? "Expense published" : "Expense recorded",
          input.published
            ? `${entry.description} · $${amount.toFixed(2)} from the ${campaign.title} private pool · receipt ${entry.receiptRef}.`
            : `${entry.description} · $${amount.toFixed(2)} was recorded against the ${campaign.title} private pool (internal).`,
          "pool",
          input.published,
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: entry };
  }

  function setPoolEntryPublished(id: string, published: boolean): Result<CampaignPoolEntry> {
    if (!requireRole("organizer")) return { ok: false, error: "Organizer permission required." };
    const existing = db.poolEntries.find((entry) => entry.id === id);
    if (!existing) return { ok: false, error: "Pool entry not found." };
    const campaign = db.campaigns.find((item) => item.id === existing.campaignId);
    if (!campaign || !ownsCampaign(campaign)) {
      return { ok: false, error: "Only this campaign's head organizer can update its pool records." };
    }
    if (published && !existing.receiptRef) {
      return { ok: false, error: "Add a receipt reference before publishing this expense." };
    }
    const updated: CampaignPoolEntry = { ...existing, published };
    setDb((previous) => ({
      ...previous,
      poolEntries: previous.poolEntries.map((entry) => (entry.id === id ? updated : entry)),
      activity: published
        ? [
            activityEvent(
              currentUser?.name ?? "Organizer",
              "Expense published",
              `${updated.description} ($${updated.amount.toFixed(2)}) was published to the public ledger.`,
              "pool",
              true,
            ),
            ...previous.activity,
          ]
        : previous.activity,
    }));
    return { ok: true, data: updated };
  }

  function topUpWallet(amount: number): Result<WalletEntry> {
    const advertiser = ownedAdvertiser();
    if (!advertiser) return { ok: false, error: "Advertiser permission required." };
    if (!Number.isFinite(amount) || amount < 10) {
      return { ok: false, error: "Top up at least $10 of prepaid credit." };
    }
    const value = roundMoney(amount);
    const now = new Date().toISOString();
    const entry: WalletEntry = {
      id: generateId("WAL"),
      advertiserId: advertiser.id,
      kind: "top_up",
      amount: value,
      note: "Prepaid wallet top-up (simulated)",
      createdAt: now,
    };
    setDb((previous) => ({
      ...previous,
      advertisers: previous.advertisers.map((item) =>
        item.id === advertiser.id
          ? { ...item, walletBalance: roundMoney(item.walletBalance + value) }
          : item,
      ),
      walletEntries: [entry, ...previous.walletEntries],
      activity: [
        activityEvent(advertiser.companyName, "Wallet topped up", `$${value.toFixed(2)} was added to the prepaid advertiser wallet (simulated).`, "ad", false),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: entry };
  }

  function createPool(input: AdPoolInput): Result<AdPool> {
    const advertiser = ownedAdvertiser();
    if (!advertiser) return { ok: false, error: "Advertiser permission required." };
    if (input.name.trim().length < 3) return { ok: false, error: "Give this ad pool a name." };
    if (!Number.isFinite(input.budget) || input.budget < 10) {
      return { ok: false, error: "Fund a pool with at least $10." };
    }
    const budget = roundMoney(input.budget);
    if (budget > advertiser.walletBalance + 1e-9) {
      return {
        ok: false,
        error: `Your prepaid wallet has $${advertiser.walletBalance.toFixed(2)}. Top it up before funding a $${budget.toFixed(2)} pool.`,
      };
    }
    if (!Number.isFinite(input.cpv) || input.cpv < 0.05 || input.cpv > 10) {
      return { ok: false, error: "Set a cost per qualified view between $0.05 and $10.00." };
    }
    const cpv = roundMoney(input.cpv);
    if (input.target === "campaign") {
      const campaign = db.campaigns.find((item) => item.id === input.campaignId);
      if (!campaign) return { ok: false, error: "Choose a campaign for this pool." };
      if (campaign.status !== "active" || !campaign.published) {
        return { ok: false, error: "Ads can only target active, published campaigns." };
      }
    }
    const startsAt = new Date(input.startsAt);
    const endsAt = new Date(input.endsAt);
    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
      return { ok: false, error: "Choose a valid start and end date." };
    }
    if (endsAt.getTime() <= startsAt.getTime()) {
      return { ok: false, error: "The end date must be after the start date." };
    }
    if (endsAt.getTime() <= Date.now()) {
      return { ok: false, error: "The pool must end in the future." };
    }
    const now = new Date().toISOString();
    const pool: AdPool = {
      id: generateId("POOL").toLowerCase(),
      advertiserId: advertiser.id,
      name: input.name.trim(),
      target: input.target,
      campaignId: input.target === "campaign" ? input.campaignId : undefined,
      budget,
      spent: 0,
      cpv,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      status: "active",
      createdAt: now,
      updatedAt: now,
    };
    const entry: WalletEntry = {
      id: generateId("WAL"),
      advertiserId: advertiser.id,
      kind: "pool_funding",
      amount: -budget,
      note: `Funded pool · ${pool.name}`,
      poolId: pool.id,
      createdAt: now,
    };
    setDb((previous) => ({
      ...previous,
      advertisers: previous.advertisers.map((item) =>
        item.id === advertiser.id
          ? { ...item, walletBalance: roundMoney(item.walletBalance - budget) }
          : item,
      ),
      adPools: [pool, ...previous.adPools],
      walletEntries: [entry, ...previous.walletEntries],
      notifications: [
        makeNotification({
          audience: "admin",
          title: `Ad pool funded · ${pool.name}`,
          body: `${advertiser.companyName} prepaid $${budget.toFixed(2)} for ${pool.target === "direct" ? "the WarmConnect Direct Fund" : campaignNameFor(previous, pool.campaignId)}. A creative still needs review before serving.`,
          kind: "ad",
          priority: "normal",
          action: "none",
          entityType: "pool",
          entityId: pool.id,
        }),
        ...previous.notifications,
      ],
      activity: [
        activityEvent(
          advertiser.companyName,
          "Ad pool funded",
          `$${budget.toFixed(2)} prepaid into ${pool.name} at $${cpv.toFixed(2)} per qualified view.`,
          "ad",
          false,
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: pool };
  }

  function campaignNameFor(state: DatabaseState, campaignId?: string): string {
    if (!campaignId) return "WarmConnect Direct Fund";
    return state.campaigns.find((campaign) => campaign.id === campaignId)?.title ?? "Campaign";
  }

  function topUpPool(poolId: string, amount: number): Result<AdPool> {
    const advertiser = ownedAdvertiser();
    if (!advertiser) return { ok: false, error: "Advertiser permission required." };
    const pool = db.adPools.find((item) => item.id === poolId);
    if (!pool || pool.advertiserId !== advertiser.id) {
      return { ok: false, error: "Ad pool not found." };
    }
    if (!Number.isFinite(amount) || amount < 10) {
      return { ok: false, error: "Add at least $10 to the pool." };
    }
    const value = roundMoney(amount);
    if (value > advertiser.walletBalance + 1e-9) {
      return {
        ok: false,
        error: `Your prepaid wallet has $${advertiser.walletBalance.toFixed(2)}. Top it up first.`,
      };
    }
    const now = new Date().toISOString();
    const entry: WalletEntry = {
      id: generateId("WAL"),
      advertiserId: advertiser.id,
      kind: "pool_funding",
      amount: -value,
      note: `Top-up pool · ${pool.name}`,
      poolId: pool.id,
      createdAt: now,
    };
    const updated: AdPool = {
      ...pool,
      budget: roundMoney(pool.budget + value),
      status: pool.status === "completed" ? "active" : pool.status,
      updatedAt: now,
    };
    setDb((previous) => ({
      ...previous,
      advertisers: previous.advertisers.map((item) =>
        item.id === advertiser.id
          ? { ...item, walletBalance: roundMoney(item.walletBalance - value) }
          : item,
      ),
      adPools: previous.adPools.map((item) => (item.id === poolId ? updated : item)),
      walletEntries: [entry, ...previous.walletEntries],
      activity: [
        activityEvent(advertiser.companyName, "Ad pool topped up", `$${value.toFixed(2)} was added to ${pool.name}.`, "ad", false),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: updated };
  }

  function setPoolStatus(poolId: string, status: "active" | "paused"): Result<AdPool> {
    const advertiser = ownedAdvertiser();
    if (!advertiser) return { ok: false, error: "Advertiser permission required." };
    const pool = db.adPools.find((item) => item.id === poolId);
    if (!pool || pool.advertiserId !== advertiser.id) {
      return { ok: false, error: "Ad pool not found." };
    }
    if (status === "active" && pool.budget - pool.spent < pool.cpv - 1e-9) {
      return { ok: false, error: "This pool's budget is spent. Top it up before reactivating." };
    }
    const updated: AdPool = { ...pool, status, updatedAt: new Date().toISOString() };
    setDb((previous) => ({
      ...previous,
      adPools: previous.adPools.map((item) => (item.id === poolId ? updated : item)),
    }));
    return { ok: true, data: updated };
  }

  function createAd(input: AdInput): Result<Ad> {
    const advertiser = ownedAdvertiser();
    if (!advertiser) return { ok: false, error: "Advertiser permission required." };
    const pool = db.adPools.find((item) => item.id === input.poolId);
    if (!pool || pool.advertiserId !== advertiser.id) {
      return { ok: false, error: "Ad pool not found." };
    }
    if (db.ads.some((ad) => ad.poolId === pool.id)) {
      return { ok: false, error: "This pool already has a creative. Create another pool for a new creative." };
    }
    if (input.headline.trim().length < 6) return { ok: false, error: "Add a clear headline." };
    if (input.body.trim().length < 12) return { ok: false, error: "Add a short description of the offer." };
    if (input.cta.trim().length < 2) return { ok: false, error: "Add a call-to-action label." };
    if (!/^https?:\/\/\S+$/i.test(input.destinationUrl.trim())) {
      return { ok: false, error: "Enter a destination URL starting with http:// or https://." };
    }
    const ad: Ad = {
      id: generateId("AD").toLowerCase(),
      advertiserId: advertiser.id,
      poolId: pool.id,
      headline: input.headline.trim(),
      body: input.body.trim(),
      cta: input.cta.trim(),
      destinationUrl: input.destinationUrl.trim(),
      status: "in_review",
      createdAt: new Date().toISOString(),
    };
    setDb((previous) => ({
      ...previous,
      ads: [ad, ...previous.ads],
      notifications: [
        makeNotification({
          audience: "admin",
          title: `Ad creative in review · ${advertiser.companyName}`,
          body: `A new creative for ${pool.name} is waiting for policy review.`,
          kind: "ad",
          priority: "high",
          action: "review_ad",
          entityType: "ad",
          entityId: ad.id,
        }),
        ...previous.notifications,
      ],
      activity: [
        activityEvent(advertiser.companyName, "Ad creative submitted", `Creative for ${pool.name} is awaiting WarmConnect review.`, "ad", false),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: ad };
  }

  function recordAdView(input: AdViewInput): Result<{ view: AdView; ad: Ad; pool: AdPool }> {
    const ad = db.ads.find((item) => item.id === input.adId);
    if (!ad) return { ok: false, error: "No active ad is available for this placement." };
    const pool = db.adPools.find((item) => item.id === ad.poolId);
    if (!pool) return { ok: false, error: "The ad pool could not be found." };
    if (ad.status !== "active") {
      return { ok: false, error: "This ad creative is not active yet." };
    }
    if (pool.status !== "active") {
      return { ok: false, error: "This sponsor pool is paused or finished." };
    }
    const nowMs = Date.now();
    if (nowMs < new Date(pool.startsAt).getTime()) {
      return { ok: false, error: "This sponsor pool has not started yet." };
    }
    if (nowMs > new Date(pool.endsAt).getTime()) {
      return { ok: false, error: "This sponsor pool has ended." };
    }
    if (input.placement === "homepage") {
      if (pool.target !== "direct") {
        return { ok: false, error: "Homepage ads are only served from Direct Fund pools." };
      }
    } else {
      if (pool.target !== "campaign" || !pool.campaignId) {
        return { ok: false, error: "This ad pool is not assigned to a campaign." };
      }
      if (input.campaignId !== pool.campaignId) {
        return { ok: false, error: "This ad pool is assigned to a different campaign." };
      }
    }
    if (!Number.isFinite(input.secondsWatched) || input.secondsWatched < MIN_QUALIFIED_SECONDS) {
      return { ok: false, error: `A view only qualifies after ${MIN_QUALIFIED_SECONDS} watched seconds.` };
    }
    const remaining = roundMoney(pool.budget - pool.spent);
    if (remaining + 1e-9 < pool.cpv) {
      return { ok: false, error: "This pool's prepaid budget is spent. No further views can be billed." };
    }
    const cost = pool.cpv;
    const { recipientShare, platformShare } = splitAdView(cost);
    const now = new Date();
    const nowIso = now.toISOString();
    const dayKey = utcDayKey(now);
    const view: AdView = {
      id: generateId("VIEW"),
      adId: ad.id,
      poolId: pool.id,
      advertiserId: pool.advertiserId,
      viewerId: currentUser?.id,
      placement: input.placement,
      campaignId: pool.target === "campaign" ? pool.campaignId : undefined,
      target: pool.target,
      secondsWatched: Math.round(input.secondsWatched),
      qualified: true,
      cost,
      recipientShare,
      platformShare,
      at: nowIso,
      dayKey,
    };
    const newSpent = roundMoney(pool.spent + cost);
    const updatedPool: AdPool = {
      ...pool,
      spent: newSpent,
      status: newSpent >= pool.budget - 1e-9 ? "completed" : pool.status,
      updatedAt: nowIso,
    };
    const adRevenueEntry: CampaignPoolEntry[] =
      pool.target === "campaign" && pool.campaignId
        ? [
            {
              id: generateId("POOL"),
              reference: generateReference("WC-ADS"),
              campaignId: pool.campaignId,
              kind: "ad_revenue",
              direction: "credit",
              amount: roundShare(recipientShare),
              description: `Ad revenue · ${ad.headline} · ${pool.name} (97% of $${cost.toFixed(2)} view)`,
              createdAt: nowIso,
              published: true,
              createdBy: "ad-system",
            },
          ]
        : [];
    const recipientLabel =
      pool.target === "campaign" ? campaignNameFor(db, pool.campaignId) : "the WarmConnect Direct Fund";
    setDb((previous) => ({
      ...previous,
      adPools: previous.adPools.map((item) => (item.id === pool.id ? updatedPool : item)),
      adViews: [view, ...previous.adViews],
      poolEntries: [...adRevenueEntry, ...previous.poolEntries],
      activity: [
        activityEvent(
          "Ad viewer",
          "Qualified ad view",
          `A ${view.secondsWatched}s view of “${ad.headline}” added $${recipientShare.toFixed(4)} to ${recipientLabel} and $${platformShare.toFixed(4)} to the platform (97/3 split).`,
          "ad",
          true,
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: { view, ad, pool: updatedPool } };
  }

  function submitOrganizerApplication(input: OrganizerApplicationInput): Result<OrganizerApplication> {
    const applicantName = input.applicantName.trim();
    const email = normalizeEmail(input.email);
    const organizationName = input.organizationName.trim();
    if (applicantName.length < 2) return { ok: false, error: "Please enter the lead applicant's name." };
    if (!isEmail(email)) return { ok: false, error: "Please enter a valid email address." };
    if (!input.phone.trim()) return { ok: false, error: "Add a contact phone number." };
    if (organizationName.length < 2) return { ok: false, error: "Please enter the organization or group name." };
    if (!input.location.trim()) return { ok: false, error: "Add the city or region you serve." };
    if (input.mission.trim().length < 20) {
      return { ok: false, error: "Describe your mission in at least 20 characters." };
    }
    if (input.campaignIdea.trim().length < 15) {
      return { ok: false, error: "Describe the campaign you want to run (at least 15 characters)." };
    }
    if (!Number.isFinite(input.targetAmount) || input.targetAmount < 100) {
      return { ok: false, error: "Set an expected campaign target of at least $100." };
    }
    const now = new Date().toISOString();
    const application: OrganizerApplication = {
      id: generateId("APP"),
      reference: generateReference("WC-ORG"),
      applicantName,
      email,
      phone: input.phone.trim(),
      organizationName,
      organizationType: input.organizationType,
      location: input.location.trim(),
      website: input.website?.trim() || undefined,
      mission: input.mission.trim(),
      campaignIdea: input.campaignIdea.trim(),
      targetAmount: Math.round(input.targetAmount),
      status: "submitted",
      createdAt: now,
      updatedAt: now,
    };
    setDb((previous) => ({
      ...previous,
      organizerApplications: [application, ...previous.organizerApplications],
      notifications: [
        makeNotification({
          audience: "admin",
          title: `Organizer application · ${organizationName}`,
          body: `${applicantName} applied for ${organizationName} in ${application.location}. Review and choose a video call or email follow-up.`,
          kind: "application",
          priority: "high",
          action: "review_application",
          entityType: "organizer_application",
          entityId: application.id,
        }),
        ...previous.notifications,
      ],
      activity: [
        activityEvent(
          organizationName,
          "Organizer application submitted",
          `${organizationName} applied to run campaigns on WarmConnect. The WarmConnect team will review it.`,
          "application",
          false,
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: application };
  }

  function reviewOrganizerApplication(
    id: string,
    action: "start_review" | "schedule_video" | "send_email" | "approve" | "decline",
    options?: { scheduledAt?: string; note?: string },
  ): Result<OrganizerApplication> {
    if (!requireRole("admin")) return { ok: false, error: "WarmConnect team permission required." };
    const existing = db.organizerApplications.find((app) => app.id === id);
    if (!existing) return { ok: false, error: "Application not found." };
    const now = new Date().toISOString();
    const note = options?.note?.trim();
    let updated: OrganizerApplication = { ...existing, reviewedBy: currentUser?.name, updatedAt: now };

    if (action === "start_review") {
      updated = { ...updated, status: "in_review", reviewNote: note || existing.reviewNote || "Review started." };
    } else if (action === "schedule_video") {
      if (!options?.scheduledAt) return { ok: false, error: "Choose a date and time for the video call." };
      const scheduled = new Date(options.scheduledAt);
      if (Number.isNaN(scheduled.getTime())) return { ok: false, error: "Choose a valid video call time." };
      if (scheduled.getTime() <= Date.now()) {
        return { ok: false, error: "Schedule the video call in the future." };
      }
      updated = {
        ...updated,
        status: "video_call",
        contactMethod: "video_call",
        scheduledAt: scheduled.toISOString(),
        reviewNote: note || `Video call scheduled for ${scheduled.toISOString()}.`,
      };
    } else if (action === "send_email") {
      updated = {
        ...updated,
        status: "email_sent",
        contactMethod: "email",
        reviewNote: note || "Follow-up email sent to the applicant.",
      };
    } else if (action === "approve") {
      const email = existing.email.toLowerCase();
      const existingUser = db.users.find((user) => user.email.toLowerCase() === email);
      if (existingUser && (existingUser.role === "admin" || existingUser.role === "advertiser")) {
        return { ok: false, error: "That email belongs to an admin or advertiser account and cannot be approved as an organizer." };
      }
      updated = {
        ...updated,
        status: "approved",
        reviewNote: note || "Application approved. Organizer account activated.",
      };
      setDb((previous) => {
        const users = [...previous.users];
        let organizerUser = users.find((user) => user.email.toLowerCase() === email);
        if (organizerUser) {
          organizerUser = { ...organizerUser, role: "organizer" };
          const index = users.findIndex((user) => user.id === organizerUser?.id);
          if (index >= 0 && organizerUser) users[index] = organizerUser;
        } else {
          organizerUser = {
            id: generateId("USR"),
            name: existing.applicantName,
            email: existing.email,
            passwordHash: DEMO_PASSWORD_HASH,
            phone: existing.phone,
            location: existing.location,
            role: "organizer",
            createdAt: now,
          };
          users.push(organizerUser);
        }
        const approvedApp: OrganizerApplication = { ...updated, status: "approved" };
        return {
          ...previous,
          users,
          organizerApplications: previous.organizerApplications.map((app) =>
            app.id === id ? approvedApp : app,
          ),
          notifications: [
            ...previous.notifications.map((notification) =>
              notification.entityType === "organizer_application" && notification.entityId === id
                ? { ...notification, read: true }
                : notification,
            ),
            makeNotification({
              audience: "organizer",
              recipientId: organizerUser?.id,
              title: "Your organizer account is approved",
              body: `Welcome to WarmConnect, ${existing.applicantName}. ${existing.organizationName} can now create campaigns. Demo password: demo1234.`,
              kind: "application",
              priority: "high",
              action: "none",
              entityType: "organizer_application",
              entityId: id,
            }),
          ],
          activity: [
            activityEvent(
              currentUser?.name ?? "WarmConnect team",
              "Organizer application approved",
              `${existing.organizationName} was approved. An organizer account was activated for ${existing.email}.`,
              "application",
              true,
            ),
            ...previous.activity,
          ],
        };
      });
      return { ok: true, data: updated };
    } else {
      updated = {
        ...updated,
        status: "declined",
        reviewNote: note || "Application declined after review.",
      };
    }

    setDb((previous) => ({
      ...previous,
      organizerApplications: previous.organizerApplications.map((app) =>
        app.id === id ? updated : app,
      ),
      notifications: previous.notifications.map((notification) =>
        notification.entityType === "organizer_application" &&
        notification.entityId === id &&
        action !== "start_review"
          ? { ...notification, read: true }
          : notification,
      ),
      activity: [
        activityEvent(
          currentUser?.name ?? "WarmConnect team",
          "Organizer application updated",
          `${existing.organizationName}: ${updated.status.split("_").join(" ")}.`,
          "application",
          false,
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: updated };
  }

  function reviewAd(id: string, decision: "approve" | "reject", note?: string): Result<Ad> {
    if (!requireRole("admin")) return { ok: false, error: "WarmConnect team permission required." };
    const existing = db.ads.find((ad) => ad.id === id);
    if (!existing) return { ok: false, error: "Ad creative not found." };
    if (existing.status !== "in_review" && existing.status !== "rejected" && existing.status !== "paused") {
      return { ok: false, error: "This creative has already been reviewed." };
    }
    const advertiser = db.advertisers.find((item) => item.id === existing.advertiserId);
    const pool = db.adPools.find((item) => item.id === existing.poolId);
    const updated: Ad = {
      ...existing,
      status: decision === "approve" ? "active" : "rejected",
      reviewNote: note?.trim() || (decision === "approve" ? "Approved for delivery." : "Rejected by policy review."),
      reviewedAt: new Date().toISOString(),
    };
    setDb((previous) => ({
      ...previous,
      ads: previous.ads.map((ad) => (ad.id === id ? updated : ad)),
      notifications: [
        ...previous.notifications.map((notification) =>
          notification.entityType === "ad" && notification.entityId === id && notification.action === "review_ad"
            ? { ...notification, read: true }
            : notification,
        ),
        ...(advertiser?.userId
          ? [
              makeNotification({
                audience: "advertiser",
                recipientId: advertiser.userId,
                title: decision === "approve" ? `Creative approved · ${pool?.name ?? "Ad pool"}` : `Creative needs changes · ${pool?.name ?? "Ad pool"}`,
                body:
                  decision === "approve"
                    ? `“${existing.headline}” is now serving. Each qualified view bills $${pool?.cpv.toFixed(2) ?? "0.00"} from the prepaid pool.`
                    : `“${existing.headline}” was not approved: ${updated.reviewNote}`,
                kind: "ad",
                priority: "normal",
                action: "none",
                entityType: "ad",
                entityId: id,
              }),
            ]
          : []),
      ],
      activity: [
        activityEvent(
          currentUser?.name ?? "WarmConnect team",
          decision === "approve" ? "Ad creative approved" : "Ad creative rejected",
          `“${existing.headline}” from ${advertiser?.companyName ?? "an advertiser"} was ${decision === "approve" ? "approved to serve" : "rejected"}.`,
          "ad",
          false,
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: updated };
  }

  function addDirectGrant(input: DirectGrantInput): Result<DirectGrant> {
    if (!requireRole("admin")) return { ok: false, error: "WarmConnect team permission required." };
    const organization = db.vettedOrganizations.find((item) => item.id === input.organizationId);
    if (!organization) return { ok: false, error: "Choose a vetted organization." };
    if (organization.status !== "active") return { ok: false, error: "This organization is paused." };
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      return { ok: false, error: "Enter a grant amount." };
    }
    const amount = roundMoney(input.amount);
    const summary = directFundSummary(db);
    if (amount > summary.available + 1e-9) {
      return {
        ok: false,
        error: `The Direct Fund has $${summary.available.toFixed(2)} available.`,
      };
    }
    if (input.note.trim().length < 5) return { ok: false, error: "Add a short note describing the grant." };
    const grant: DirectGrant = {
      id: generateId("GRANT"),
      reference: generateReference("WC-GRANT"),
      organizationId: organization.id,
      organizationName: organization.name,
      amount,
      note: input.note.trim(),
      createdAt: new Date().toISOString(),
      createdBy: currentUser?.name,
    };
    setDb((previous) => ({
      ...previous,
      directGrants: [grant, ...previous.directGrants],
      activity: [
        activityEvent(
          currentUser?.name ?? "WarmConnect team",
          "Direct Fund grant",
          `$${amount.toFixed(2)} was allocated to ${organization.name}: ${grant.note}`,
          "grant",
          true,
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: grant };
  }

  function markNotificationRead(id: string, read = true) {
    setDb((previous) => ({
      ...previous,
      notifications: previous.notifications.map((notification) =>
        notification.id === id ? { ...notification, read } : notification,
      ),
    }));
  }

  function markNotificationsRead(ids: string[], read = true) {
    const set = new Set(ids);
    setDb((previous) => ({
      ...previous,
      notifications: previous.notifications.map((notification) =>
        set.has(notification.id) ? { ...notification, read } : notification,
      ),
    }));
  }

  function resetDemoData() {
    clearDatabase();
    setDb(createDemoDatabase());
  }

  const value: StoreValue = {
    db,
    currentUser,
    isOrganizer,
    isAdvertiser,
    isAdmin,
    login,
    register,
    registerAdvertiser,
    logout,
    updateProfile,
    createDonation,
    createCampaign,
    updateCampaign,
    setCampaignStatus,
    addCampaignUpdate,
    applyAsVolunteer,
    reviewVolunteerApplication,
    addPoolExpense,
    setPoolEntryPublished,
    topUpWallet,
    createPool,
    topUpPool,
    setPoolStatus,
    createAd,
    recordAdView,
    reviewOrganizerApplication,
    submitOrganizerApplication,
    reviewAd,
    addDirectGrant,
    markNotificationRead,
    markNotificationsRead,
    resetDemoData,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used within a StoreProvider");
  return context;
}
