import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type {
  ActivityEvent,
  AppNotification,
  AssistanceCategory,
  AssistanceRequest,
  AutomationSettings,
  Campaign,
  CampaignCategory,
  CampaignStatus,
  DatabaseState,
  Dispatch,
  Distribution,
  Donation,
  DonationItem,
  DonationPayment,
  Expenditure,
  FundPayment,
  FundPaymentInput,
  RequestInput,
  RequestStatus,
  Urgency,
  User,
  Volunteer,
  VolunteerInput,
  VolunteerStatus,
} from "../types";
import { hashPassword } from "../lib/hash";
import { createDemoDatabase } from "../lib/seed";
import { loadDatabase, saveDatabase } from "../lib/storage";
import { clearCheckoutDraft } from "../lib/checkoutDraft";
import {
  applyAutomation,
  assessFundPaymentRisk,
  type AutomationSummary,
} from "../lib/automation";
import { isValidUpiId } from "../lib/upi";
import {
  generateId,
  generateReference,
  generateRequestId,
  isEmail,
  normalizeEmail,
  slugify,
} from "../lib/utils";

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

interface ProfileInput {
  name: string;
  email: string;
  phone?: string;
  location?: string;
}

interface DonationFormInput {
  donorName: string;
  donorEmail: string;
  campaignId: string | "general";
  amount: number;
  frequency: "one-time" | "monthly";
  type: "monetary" | "items";
  purpose?: string;
  items?: DonationItem[];
  /** When omitted the record is saved as a completed demo contribution. */
  payment?: DonationPayment;
}

interface CampaignInput {
  title: string;
  tagline: string;
  description: string;
  location: string;
  category: CampaignCategory;
  essentials: string[];
  targetAmount: number;
  closesAt: string;
  status: CampaignStatus;
  story: string[];
  cover?: Campaign["cover"];
}

interface ExpenditureInput {
  campaignId: string | "general";
  category: Expenditure["category"];
  description: string;
  amount: number;
  vendor: string;
  date: string;
  itemName?: string;
  itemQuantity?: number;
  receiptRef?: string;
  published: boolean;
}

interface DistributionInput {
  requestId?: string;
  campaignId?: string;
  items: { name: string; quantity: number }[];
  location: string;
  date: string;
  volunteerId?: string;
  proofRef: string;
  notes?: string;
  published: boolean;
  status: Distribution["status"];
}

interface StoreValue {
  db: DatabaseState;
  currentUser: User | null;
  isOrganizer: boolean;
  login: (email: string, password: string) => Promise<Result<User>>;
  register: (input: RegisterInput) => Promise<Result<User>>;
  logout: () => void;
  updateProfile: (input: ProfileInput) => Result<User>;
  createRequest: (input: RequestInput) => Result<AssistanceRequest>;
  updateRequestStatus: (id: string, status: RequestStatus, note?: string) => Result<AssistanceRequest>;
  assignVolunteer: (requestId: string, volunteerId: string) => Result<AssistanceRequest>;
  addInternalNote: (requestId: string, note: string) => Result<AssistanceRequest>;
  createDonation: (input: DonationFormInput) => Result<Donation>;
  createCampaign: (input: CampaignInput) => Result<Campaign>;
  updateCampaign: (id: string, input: Partial<CampaignInput>) => Result<Campaign>;
  setCampaignStatus: (id: string, status: CampaignStatus) => Result<Campaign>;
  registerVolunteer: (input: VolunteerInput) => Result<Volunteer>;
  updateVolunteer: (id: string, input: Partial<VolunteerInput> & { notes?: string }) => Result<Volunteer>;
  setVolunteerStatus: (id: string, status: VolunteerStatus) => Result<Volunteer>;
  addExpenditure: (input: ExpenditureInput) => Result<Expenditure>;
  setExpenditurePublished: (id: string, published: boolean) => Result<Expenditure>;
  addDistribution: (input: DistributionInput) => Result<Distribution>;
  setDistributionPublished: (id: string, published: boolean) => Result<Distribution>;
  setDistributionStatus: (id: string, status: Distribution["status"]) => Result<Distribution>;
  respondToDispatch: (dispatchId: string, accept: boolean) => Result<Dispatch>;
  submitFundPayment: (input: FundPaymentInput) => Result<FundPayment>;
  reviewFundPayment: (
    id: string,
    decision: "approve" | "reject" | "flag",
    note?: string,
  ) => Result<FundPayment>;
  markFundPaymentPaid: (id: string, upiReference: string) => Result<FundPayment>;
  updateAutomationSettings: (patch: Partial<AutomationSettings>) => Result<AutomationSettings>;
  runAutomation: () => Result<AutomationSummary>;
  markNotificationRead: (id: string, read?: boolean) => void;
  markNotificationsRead: (ids: string[], read?: boolean) => void;
  resetDemoData: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

function event(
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

function nextCover(category: CampaignCategory): Campaign["cover"] {
  if (category === "clothing") return "coat";
  if (category === "heating") return "heating";
  if (category === "footwear") return "boots";
  if (category === "emergency_kits") return "kits";
  return "blanket";
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDbState] = useState<DatabaseState>(() => {
    const loaded = loadDatabase();
    return applyAutomation(loaded).db;
  });

  /**
   * Central state writer. Every mutation runs the deterministic automation
   * pass so dispatches, risk holds and notifications stay in sync with data.
   */
  function setDb(updater: DatabaseState | ((previous: DatabaseState) => DatabaseState)) {
    setDbState((previous) => {
      const next =
        typeof updater === "function"
          ? (updater as (current: DatabaseState) => DatabaseState)(previous)
          : updater;
      return applyAutomation(next).db;
    });
  }

  useEffect(() => {
    saveDatabase(db);
  }, [db]);

  const currentUser = db.users.find((user) => user.id === db.sessionUserId) ?? null;
  const isOrganizer = currentUser?.role === "organizer";

  const requireOrganizer = (): boolean =>
    Boolean(db.users.find((user) => user.id === db.sessionUserId)?.role === "organizer");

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
      role: "user",
      createdAt: new Date().toISOString(),
    };
    setDb((previous) => ({
      ...previous,
      users: [...previous.users, user],
      sessionUserId: user.id,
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
    if (
      db.users.some(
        (user) => user.id !== currentUser.id && user.email.toLowerCase() === email,
      )
    ) {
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
      volunteers: previous.volunteers.map((volunteer) =>
        volunteer.userId === updated.id
          ? {
              ...volunteer,
              name: updated.name,
              email: updated.email,
              phone: updated.phone ?? volunteer.phone,
              location: updated.location ?? volunteer.location,
              updatedAt: new Date().toISOString(),
            }
          : volunteer,
      ),
    }));
    return { ok: true, data: updated };
  }

  function createRequest(input: RequestInput): Result<AssistanceRequest> {
    const now = new Date().toISOString();
    const request: AssistanceRequest = {
      id: generateRequestId(),
      userId: currentUser?.id,
      fullName: input.fullName.trim(),
      email: normalizeEmail(input.email),
      phone: input.phone.trim(),
      location: input.location.trim(),
      categories: input.categories,
      peopleCount: input.peopleCount,
      description: input.description.trim(),
      urgency: input.urgency,
      supportingInfo: input.supportingInfo?.trim() || undefined,
      status: "submitted",
      createdAt: now,
      updatedAt: now,
      timeline: [
        {
          status: "submitted",
          at: now,
          note: "Request received. Our review team will confirm the details and next steps.",
        },
      ],
      internalNotes: [],
      published: true,
    };
    setDb((previous) => ({
      ...previous,
      requests: [request, ...previous.requests],
      activity: [
        event(
          input.fullName.trim(),
          "Assistance request received",
          `A new winter relief request (${request.id}) was logged. Personal details are kept private.`,
          "request",
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: request };
  }

  function updateRequestStatus(
    id: string,
    status: RequestStatus,
    note?: string,
  ): Result<AssistanceRequest> {
    if (!requireOrganizer()) return { ok: false, error: "Organizer permission required." };
    const existing = db.requests.find((request) => request.id === id);
    if (!existing) return { ok: false, error: "Request not found." };
    const now = new Date().toISOString();
    const updated: AssistanceRequest = {
      ...existing,
      status,
      updatedAt: now,
      timeline: [
        ...existing.timeline,
        {
          status,
          at: now,
          note: note?.trim() || "Status updated by the relief team.",
          by: currentUser?.name,
        },
      ],
    };
    setDb((previous) => ({
      ...previous,
      requests: previous.requests.map((request) => (request.id === id ? updated : request)),
      notifications: previous.notifications.map((notification) =>
        notification.entityType === "request" && notification.entityId === id && notification.action === "review_request"
          ? { ...notification, read: true }
          : notification,
      ),
      activity: [
        event(
          currentUser?.name ?? "Organizer",
          "Request status updated",
          `Request ${id} moved to ${status.split("_").join(" ")}. Personal details remain private.`,
          "request",
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: updated };
  }

  function assignVolunteer(requestId: string, volunteerId: string): Result<AssistanceRequest> {
    if (!requireOrganizer()) return { ok: false, error: "Organizer permission required." };
    const request = db.requests.find((item) => item.id === requestId);
    const volunteer = db.volunteers.find((item) => item.id === volunteerId);
    if (!request) return { ok: false, error: "Request not found." };
    if (!volunteer) return { ok: false, error: "Volunteer not found." };
    const now = new Date().toISOString();
    const updated: AssistanceRequest = {
      ...request,
      assignedVolunteerId: volunteerId,
      updatedAt: now,
      timeline: [
        ...request.timeline,
        {
          status: "note",
          at: now,
          note: `${volunteer.name} has been assigned as the volunteer contact for this request.`,
          by: currentUser?.name,
        },
      ],
    };
    setDb((previous) => ({
      ...previous,
      requests: previous.requests.map((item) => (item.id === requestId ? updated : item)),
      activity: [
        event(
          currentUser?.name ?? "Organizer",
          "Volunteer assigned",
          `A volunteer was assigned to request ${requestId}. No contact details were published.`,
          "request",
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: updated };
  }

  function addInternalNote(requestId: string, note: string): Result<AssistanceRequest> {
    if (!requireOrganizer()) return { ok: false, error: "Organizer permission required." };
    if (!note.trim()) return { ok: false, error: "Write a note before saving." };
    const request = db.requests.find((item) => item.id === requestId);
    if (!request) return { ok: false, error: "Request not found." };
    const now = new Date().toISOString();
    const updated: AssistanceRequest = {
      ...request,
      updatedAt: now,
      internalNotes: [
        { at: now, note: note.trim(), by: currentUser?.name ?? "Organizer" },
        ...request.internalNotes,
      ],
    };
    setDb((previous) => ({
      ...previous,
      requests: previous.requests.map((item) => (item.id === requestId ? updated : item)),
    }));
    return { ok: true, data: updated };
  }

  function createDonation(input: DonationFormInput): Result<Donation> {
    const name = input.donorName.trim();
    const email = normalizeEmail(input.donorEmail);
    if (name.length < 2) return { ok: false, error: "Please enter a donor name." };
    if (!isEmail(email)) return { ok: false, error: "Please enter a valid email address." };
    if (input.type === "monetary" && (!Number.isFinite(input.amount) || input.amount < 5)) {
      return { ok: false, error: "Enter a contribution amount of at least $5." };
    }
    const items = (input.items ?? []).filter((item) => item.name.trim() && item.quantity > 0);
    if (input.type === "items" && items.length === 0) {
      return { ok: false, error: "Add at least one essential item and quantity." };
    }
    const campaignId = input.campaignId;
    if (campaignId !== "general" && !db.campaigns.some((campaign) => campaign.id === campaignId)) {
      return { ok: false, error: "Choose a valid campaign." };
    }
    const campaign = db.campaigns.find((item) => item.id === campaignId);
    const donation: Donation = {
      id: generateId("DON"),
      reference: generateReference("WC-DON"),
      userId: currentUser?.id,
      donorName: name,
      donorEmail: email,
      type: input.type,
      campaignId,
      purpose:
        input.purpose?.trim() ||
        (campaignId === "general"
          ? "General winter relief fund"
          : campaign?.title ?? "Winter relief"),
      amount: input.type === "monetary" ? Math.round(input.amount * 100) / 100 : 0,
      frequency: input.frequency,
      items: input.type === "items" ? items : undefined,
      status: input.payment?.status ?? "completed",
      method: "demo",
      payment: input.payment,
      createdAt: new Date().toISOString(),
      published: true,
    };
    setDb((previous) => ({
      ...previous,
      donations: [donation, ...previous.donations],
      activity: [
        event(
          input.payment?.mode === "live" ? "Online checkout" : "Demo checkout",
          donation.status === "pending" ? "Contribution pending" : "Contribution recorded",
          input.type === "monetary"
            ? `${donation.status === "pending" ? "Pending" : input.payment?.mode === "live" ? "Recorded" : "Demo"} contribution of $${donation.amount.toFixed(0)} to ${donation.purpose}. Reference ${donation.reference}.`
            : `In-kind pledge of ${items.reduce((sum, item) => sum + item.quantity, 0)} essential items to ${donation.purpose}. Reference ${donation.reference}.`,
          "donation",
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: donation };
  }

  function createCampaign(input: CampaignInput): Result<Campaign> {
    if (!requireOrganizer()) return { ok: false, error: "Organizer permission required." };
    if (input.title.trim().length < 4) return { ok: false, error: "Add a campaign title." };
    if (!Number.isFinite(input.targetAmount) || input.targetAmount < 100) {
      return { ok: false, error: "Set a funding target of at least $100." };
    }
    if (input.essentials.length === 0) {
      return { ok: false, error: "List at least one essential item." };
    }
    const now = new Date().toISOString();
    const campaign: Campaign = {
      id: `cmp-${slugify(input.title) || generateId("C")}`,
      title: input.title.trim(),
      tagline: input.tagline.trim() || "Practical winter relief, delivered with care.",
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
    };
    if (db.campaigns.some((existing) => existing.id === campaign.id)) {
      campaign.id = `${campaign.id}-${Math.floor(Math.random() * 900 + 100)}`;
    }
    setDb((previous) => ({
      ...previous,
      campaigns: [campaign, ...previous.campaigns],
      activity: [
        event(
          currentUser?.name ?? "Organizer",
          "Campaign published",
          `${campaign.title} launched with a ${campaign.targetAmount.toLocaleString("en-US")} USD target.`,
          "campaign",
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: campaign };
  }

  function updateCampaign(id: string, input: Partial<CampaignInput>): Result<Campaign> {
    if (!requireOrganizer()) return { ok: false, error: "Organizer permission required." };
    const existing = db.campaigns.find((campaign) => campaign.id === id);
    if (!existing) return { ok: false, error: "Campaign not found." };
    if (input.targetAmount !== undefined && input.targetAmount < 1) {
      return { ok: false, error: "The funding target must be a positive amount." };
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
      updatedAt: new Date().toISOString(),
    };
    setDb((previous) => ({
      ...previous,
      campaigns: previous.campaigns.map((campaign) => (campaign.id === id ? updated : campaign)),
      activity: [
        event(
          currentUser?.name ?? "Organizer",
          "Campaign updated",
          `${updated.title} campaign details were updated.`,
          "campaign",
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: updated };
  }

  function setCampaignStatus(id: string, status: CampaignStatus): Result<Campaign> {
    if (!requireOrganizer()) return { ok: false, error: "Organizer permission required." };
    const existing = db.campaigns.find((campaign) => campaign.id === id);
    if (!existing) return { ok: false, error: "Campaign not found." };
    const updated: Campaign = { ...existing, status, updatedAt: new Date().toISOString() };
    setDb((previous) => ({
      ...previous,
      campaigns: previous.campaigns.map((campaign) => (campaign.id === id ? updated : campaign)),
      activity: [
        event(
          currentUser?.name ?? "Organizer",
          status === "completed" ? "Campaign closed" : "Campaign status updated",
          `${updated.title} is now marked ${status}.`,
          "campaign",
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: updated };
  }

  function registerVolunteer(input: VolunteerInput): Result<Volunteer> {
    const name = input.name.trim();
    const email = normalizeEmail(input.email);
    if (name.length < 2) return { ok: false, error: "Please enter your full name." };
    if (!isEmail(email)) return { ok: false, error: "Please enter a valid email address." };
    if (!input.location.trim()) return { ok: false, error: "Add your city or neighbourhood." };
    if (!input.availability.trim()) return { ok: false, error: "Tell us when you are available." };
    if (db.volunteers.some((volunteer) => volunteer.email.toLowerCase() === email)) {
      return {
        ok: false,
        error: "A volunteer application with this email already exists. View it from your dashboard.",
      };
    }
    const now = new Date().toISOString();
    const volunteer: Volunteer = {
      id: generateId("VOL"),
      userId: currentUser?.id,
      name,
      email,
      phone: input.phone.trim(),
      location: input.location.trim(),
      availability: input.availability,
      skills: input.skills.trim(),
      activity: input.activity,
      status: "pending",
      createdAt: now,
      updatedAt: now,
    };
    setDb((previous) => ({
      ...previous,
      volunteers: [volunteer, ...previous.volunteers],
      activity: [
        event(
          volunteer.name,
          "Volunteer application received",
          `A new volunteer application was submitted for ${volunteer.activity.split("_").join(" ")}. Awaiting organizer review.`,
          "volunteer",
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: volunteer };
  }

  function updateVolunteer(
    id: string,
    input: Partial<VolunteerInput> & { notes?: string },
  ): Result<Volunteer> {
    const existing = db.volunteers.find((volunteer) => volunteer.id === id);
    if (!existing) return { ok: false, error: "Volunteer record not found." };
    const ownsRecord = existing.userId && existing.userId === currentUser?.id;
    if (!requireOrganizer() && !ownsRecord) {
      return { ok: false, error: "You do not have permission to edit this volunteer record." };
    }
    if (input.notes !== undefined && !requireOrganizer()) {
      return { ok: false, error: "Organizer permission is required to edit internal notes." };
    }
    if (input.email && !isEmail(input.email)) {
      return { ok: false, error: "Please enter a valid email address." };
    }
    const updated: Volunteer = {
      ...existing,
      ...input,
      name: input.name?.trim() || existing.name,
      email: input.email ? normalizeEmail(input.email) : existing.email,
      updatedAt: new Date().toISOString(),
    };
    setDb((previous) => ({
      ...previous,
      volunteers: previous.volunteers.map((volunteer) =>
        volunteer.id === id ? updated : volunteer,
      ),
    }));
    return { ok: true, data: updated };
  }

  function setVolunteerStatus(id: string, status: VolunteerStatus): Result<Volunteer> {
    if (!requireOrganizer()) return { ok: false, error: "Organizer permission required." };
    const existing = db.volunteers.find((volunteer) => volunteer.id === id);
    if (!existing) return { ok: false, error: "Volunteer not found." };
    const updated: Volunteer = { ...existing, status, updatedAt: new Date().toISOString() };
    setDb((previous) => ({
      ...previous,
      volunteers: previous.volunteers.map((volunteer) =>
        volunteer.id === id ? updated : volunteer,
      ),
      notifications: previous.notifications.map((notification) =>
        notification.entityType === "volunteer" &&
        notification.entityId === id &&
        notification.action === "approve_volunteer"
          ? { ...notification, read: true }
          : notification,
      ),
      activity: [
        event(
          currentUser?.name ?? "Organizer",
          "Volunteer status updated",
          `A volunteer application moved to ${status}. Organizer-only details were not published.`,
          "volunteer",
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: updated };
  }

  function addExpenditure(input: ExpenditureInput): Result<Expenditure> {
    if (!requireOrganizer()) return { ok: false, error: "Organizer permission required." };
    if (!input.description.trim()) return { ok: false, error: "Describe what was purchased." };
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      return { ok: false, error: "Enter a valid expenditure amount." };
    }
    if (!input.vendor.trim()) return { ok: false, error: "Add the vendor or payee." };
    if (input.published && !input.receiptRef?.trim()) {
      return {
        ok: false,
        error: "A receipt reference is required before publishing expenditure to the public ledger.",
      };
    }
    const record: Expenditure = {
      id: generateId("EXP"),
      reference: generateReference("WC-EXP"),
      campaignId: input.campaignId,
      category: input.category,
      description: input.description.trim(),
      amount: Math.round(input.amount * 100) / 100,
      vendor: input.vendor.trim(),
      date: input.date,
      itemName: input.itemName?.trim() || undefined,
      itemQuantity: input.itemQuantity && input.itemQuantity > 0 ? input.itemQuantity : undefined,
      receiptRef: input.receiptRef?.trim() || undefined,
      createdAt: new Date().toISOString(),
      published: input.published,
    };
    setDb((previous) => ({
      ...previous,
      expenditures: [record, ...previous.expenditures],
      activity: input.published
        ? [
            event(
              currentUser?.name ?? "Organizer",
              "Expenditure published",
              `${record.reference} · ${record.description} · ${record.amount.toLocaleString("en-US")} USD · receipt ${record.receiptRef}.`,
              "expenditure",
            ),
            ...previous.activity,
          ]
        : previous.activity,
    }));
    return { ok: true, data: record };
  }

  function setExpenditurePublished(id: string, published: boolean): Result<Expenditure> {
    if (!requireOrganizer()) return { ok: false, error: "Organizer permission required." };
    const existing = db.expenditures.find((record) => record.id === id);
    if (!existing) return { ok: false, error: "Expenditure record not found." };
    if (published && !existing.receiptRef) {
      return { ok: false, error: "Add a receipt reference before publishing this record." };
    }
    const updated = { ...existing, published };
    setDb((previous) => ({
      ...previous,
      expenditures: previous.expenditures.map((record) =>
        record.id === id ? updated : record,
      ),
      activity: published
        ? [
            event(
              currentUser?.name ?? "Organizer",
              "Expenditure published",
              `${updated.reference} was published to the public ledger.`,
              "expenditure",
            ),
            ...previous.activity,
          ]
        : previous.activity,
    }));
    return { ok: true, data: updated };
  }

  function addDistribution(input: DistributionInput): Result<Distribution> {
    if (!requireOrganizer()) return { ok: false, error: "Organizer permission required." };
    const items = input.items.filter((item) => item.name.trim() && item.quantity > 0);
    if (items.length === 0) return { ok: false, error: "Add at least one distributed item." };
    if (!input.location.trim()) return { ok: false, error: "Add the distribution location." };
    if (!input.proofRef.trim() && (input.published || input.status === "verified")) {
      return { ok: false, error: "Add a proof-of-delivery or handover reference." };
    }
    const record: Distribution = {
      id: generateId("DIST"),
      reference: generateReference("WC-DIST"),
      requestId: input.requestId,
      campaignId: input.campaignId,
      items,
      location: input.location.trim(),
      date: input.date,
      volunteerId: input.volunteerId,
      proofRef: input.proofRef.trim(),
      status: input.status,
      notes: input.notes?.trim() || undefined,
      createdAt: new Date().toISOString(),
      published: input.published,
    };
    setDb((previous) => ({
      ...previous,
      distributions: [record, ...previous.distributions],
      activity: input.published
        ? [
            event(
              currentUser?.name ?? "Organizer",
              "Distribution recorded",
              `${record.reference} · ${items.reduce((sum, item) => sum + item.quantity, 0)} items recorded in ${record.location} · proof ${record.proofRef}.`,
              "distribution",
            ),
            ...previous.activity,
          ]
        : previous.activity,
    }));
    return { ok: true, data: record };
  }

  function setDistributionPublished(id: string, published: boolean): Result<Distribution> {
    if (!requireOrganizer()) return { ok: false, error: "Organizer permission required." };
    const existing = db.distributions.find((record) => record.id === id);
    if (!existing) return { ok: false, error: "Distribution record not found." };
    if (published && !existing.proofRef) {
      return { ok: false, error: "Add proof of delivery before publishing." };
    }
    const updated = { ...existing, published };
    setDb((previous) => ({
      ...previous,
      distributions: previous.distributions.map((record) =>
        record.id === id ? updated : record,
      ),
      activity: published
        ? [
            event(
              currentUser?.name ?? "Organizer",
              "Distribution published",
              `${updated.reference} was published to the public ledger.`,
              "distribution",
            ),
            ...previous.activity,
          ]
        : previous.activity,
    }));
    return { ok: true, data: updated };
  }

  function setDistributionStatus(
    id: string,
    status: Distribution["status"],
  ): Result<Distribution> {
    if (!requireOrganizer()) return { ok: false, error: "Organizer permission required." };
    const existing = db.distributions.find((record) => record.id === id);
    if (!existing) return { ok: false, error: "Distribution record not found." };
    if (status === "verified" && !existing.proofRef) {
      return { ok: false, error: "A proof reference is required to verify a delivery." };
    }
    const updated = { ...existing, status };
    setDb((previous) => ({
      ...previous,
      distributions: previous.distributions.map((record) =>
        record.id === id ? updated : record,
      ),
      activity: status === "verified"
        ? [
            event(
              currentUser?.name ?? "Organizer",
              "Distribution verified",
              `${updated.reference} was verified against its proof-of-delivery reference.`,
              "distribution",
            ),
            ...previous.activity,
          ]
        : previous.activity,
    }));
    return { ok: true, data: updated };
  }

  function respondToDispatch(dispatchId: string, accept: boolean): Result<Dispatch> {
    const dispatch = db.dispatches.find((item) => item.id === dispatchId);
    if (!dispatch) return { ok: false, error: "Dispatch not found." };
    const volunteer = db.volunteers.find((item) => item.id === dispatch.volunteerId);
    if (!volunteer) return { ok: false, error: "Volunteer record not found." };
    const isOwner =
      Boolean(currentUser) &&
      (volunteer.userId === currentUser?.id ||
        volunteer.email.toLowerCase() === currentUser?.email.toLowerCase());
    if (!requireOrganizer() && !isOwner) {
      return { ok: false, error: "Only the notified volunteer can respond to this dispatch." };
    }
    if (dispatch.status !== "notified") {
      return { ok: false, error: "This dispatch has already been answered or expired." };
    }
    const request = db.requests.find((item) => item.id === dispatch.requestId);
    if (!request) return { ok: false, error: "Linked request was not found." };
    if (accept && request.assignedVolunteerId && request.assignedVolunteerId !== volunteer.id) {
      return { ok: false, error: "This request has already been assigned to another volunteer." };
    }
    if (accept && (request.status === "fulfilled" || request.status === "declined")) {
      return { ok: false, error: "This request is already closed." };
    }

    const now = new Date().toISOString();
    const updatedDispatch: Dispatch = {
      ...dispatch,
      status: accept ? "accepted" : "declined",
      respondedAt: now,
    };
    setDb((previous) => ({
      ...previous,
      dispatches: previous.dispatches.map((item) => {
        if (item.id === dispatch.id) return updatedDispatch;
        if (accept && item.requestId === dispatch.requestId && item.status === "notified") {
          return { ...item, status: "expired" as const, respondedAt: now };
        }
        return item;
      }),
      requests: previous.requests.map((item) =>
        item.id === request.id
          ? accept
            ? {
                ...item,
                assignedVolunteerId: volunteer.id,
                status: item.status === "approved" ? ("assigned" as const) : item.status,
                updatedAt: now,
                timeline: [
                  ...item.timeline,
                  {
                    status: "note" as const,
                    at: now,
                    note: `${volunteer.name} accepted the nearby dispatch and was assigned to this request.`,
                    by: volunteer.name,
                  },
                ],
              }
            : {
                ...item,
                updatedAt: now,
                timeline: [
                  ...item.timeline,
                  {
                    status: "note" as const,
                    at: now,
                    note: `${volunteer.name} declined the dispatch. Automation is looking for another nearby volunteer.`,
                    by: volunteer.name,
                  },
                ],
              }
          : item,
      ),
      notifications: [
        ...(accept
          ? [
              {
                id: generateId("NTF"),
                audience: "user" as const,
                recipientId: request.userId ?? request.email.toLowerCase(),
                title: `${volunteer.name.split(" ")[0]} accepted your request`,
                body: `Your request ${request.id} is now assigned. ${volunteer.name} will coordinate delivery with the relief team.`,
                kind: "request" as const,
                priority: "normal" as const,
                action: "none" as const,
                entityType: "request" as const,
                entityId: request.id,
                read: false,
                dedupeKey: `dispatch_accepted:${request.id}`,
                createdAt: now,
              },
            ]
          : []),
        ...previous.notifications.map((notification) =>
          notification.audience === "volunteer" &&
          notification.entityType === "request" &&
          notification.entityId === request.id &&
          notification.action === "accept_dispatch" &&
          (accept || notification.recipientId === volunteer.id)
            ? { ...notification, read: true }
            : notification,
        ),
      ],
      activity: [
        event(
          volunteer.name,
          accept ? "Volunteer accepted dispatch" : "Volunteer declined dispatch",
          accept
            ? `${volunteer.name} accepted request ${request.id} after an automated nearby match.`
            : `${volunteer.name} declined the dispatch for request ${request.id}; automation was asked to find the next match.`,
          "automation",
          false,
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: updatedDispatch };
  }

  function submitFundPayment(input: FundPaymentInput): Result<FundPayment> {
    const volunteer = db.volunteers.find((item) => item.id === input.volunteerId);
    if (!volunteer) return { ok: false, error: "Volunteer record not found." };
    const isOwner =
      Boolean(currentUser) &&
      (volunteer.userId === currentUser?.id ||
        volunteer.email.toLowerCase() === currentUser?.email.toLowerCase());
    if (!requireOrganizer() && !isOwner) {
      return { ok: false, error: "Only the volunteer or an organizer can request this payout." };
    }
    if (volunteer.status !== "approved" && volunteer.status !== "active") {
      return { ok: false, error: "Volunteer must be approved before spending campaign funds." };
    }
    const amount = Math.round(Number(input.amount) * 100) / 100;
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: "Enter a valid payout amount greater than zero." };
    }
    if (amount > 100000) return { ok: false, error: "Payout amount is unreasonably large." };
    if (input.payeeName.trim().length < 2) return { ok: false, error: "Add the payee or vendor name." };
    if (input.purpose.trim().length < 6) {
      return { ok: false, error: "Describe what the funded money is buying." };
    }
    if (!isValidUpiId(input.upiId)) {
      return { ok: false, error: "Enter a valid UPI ID, for example vendor@okaxis." };
    }
    if (input.campaignId !== "general" && !db.campaigns.some((campaign) => campaign.id === input.campaignId)) {
      return { ok: false, error: "Choose a valid campaign or the general fund." };
    }
    if (input.requestId && !db.requests.some((request) => request.id === input.requestId)) {
      return { ok: false, error: "The linked assistance request was not found." };
    }
    const now = new Date().toISOString();
    const draft: FundPayment = {
      id: generateId("FPY"),
      reference: generateReference("WC-UPI"),
      volunteerId: volunteer.id,
      volunteerName: volunteer.name,
      requestId: input.requestId?.trim() || undefined,
      campaignId: input.campaignId,
      amount,
      payeeName: input.payeeName.trim(),
      upiId: input.upiId.trim().toLowerCase(),
      purpose: input.purpose.trim(),
      category: input.category,
      status: "pending_approval",
      riskScore: 0,
      riskReasons: [],
      receiptRef: input.receiptRef?.trim() || undefined,
      createdAt: now,
      published: false,
    };
    const screeningOn = db.automation.enabled && db.automation.autoRiskScreening;
    const risk = screeningOn
      ? assessFundPaymentRisk(db, draft, db.automation)
      : { score: 0, reasons: [] as string[], flagged: false };
    const record: FundPayment = {
      ...draft,
      riskScore: risk.score,
      riskReasons: risk.reasons,
      status: risk.flagged ? "flagged" : "pending_approval",
    };
    setDb((previous) => ({
      ...previous,
      fundPayments: [record, ...previous.fundPayments],
      activity: [
        event(
          volunteer.name,
          risk.flagged ? "UPI payout held by risk screening" : "UPI payout requested",
          `$${amount.toFixed(2)} to ${record.payeeName} (${record.upiId}) from ${record.campaignId === "general" ? "general relief fund" : record.campaignId}. Risk score ${risk.score}/100. Reference ${record.reference}.`,
          "payment",
          false,
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: record };
  }

  function reviewFundPayment(
    id: string,
    decision: "approve" | "reject" | "flag",
    note?: string,
  ): Result<FundPayment> {
    if (!requireOrganizer()) return { ok: false, error: "Organizer permission required." };
    const existing = db.fundPayments.find((payment) => payment.id === id);
    if (!existing) return { ok: false, error: "Payout record not found." };
    if (existing.status === "paid") {
      return { ok: false, error: "This payout has already been paid and cannot be changed." };
    }
    if (existing.status === "rejected" && decision !== "flag") {
      return { ok: false, error: "Rejected payouts cannot be approved or rejected again." };
    }
    const nextStatus: FundPayment["status"] =
      decision === "approve" ? "approved" : decision === "reject" ? "rejected" : "flagged";
    const now = new Date().toISOString();
    const updated: FundPayment = {
      ...existing,
      status: nextStatus,
      approvedBy: decision === "approve" ? currentUser?.name ?? "Organizer" : existing.approvedBy,
      reviewNote: note?.trim() || existing.reviewNote,
      reviewedAt: now,
      riskReasons:
        decision === "approve" && existing.riskReasons.length
          ? [...existing.riskReasons, `Organizer override by ${currentUser?.name ?? "organizer"}`]
          : existing.riskReasons,
    };
    setDb((previous) => ({
      ...previous,
      fundPayments: previous.fundPayments.map((payment) => (payment.id === id ? updated : payment)),
      notifications: previous.notifications.map((notification) =>
        notification.entityType === "payment" && notification.entityId === id
          ? { ...notification, read: true }
          : notification,
      ),
      activity: [
        event(
          currentUser?.name ?? "Organizer",
          decision === "approve"
            ? "Volunteer payout approved"
            : decision === "reject"
              ? "Volunteer payout rejected"
              : "Volunteer payout flagged for review",
          `${updated.reference} · $${updated.amount.toFixed(2)} to ${updated.payeeName} · risk ${updated.riskScore}/100.${note?.trim() ? " Note: " + note.trim() : ""}`,
          "payment",
          false,
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: updated };
  }

  function markFundPaymentPaid(id: string, upiReference: string): Result<FundPayment> {
    const existing = db.fundPayments.find((payment) => payment.id === id);
    if (!existing) return { ok: false, error: "Payout record not found." };
    const volunteer = db.volunteers.find((item) => item.id === existing.volunteerId);
    const isOwner =
      Boolean(currentUser) &&
      Boolean(volunteer) &&
      (volunteer?.userId === currentUser?.id ||
        volunteer?.email.toLowerCase() === currentUser?.email.toLowerCase());
    if (!requireOrganizer() && !isOwner) {
      return { ok: false, error: "Only the volunteer or an organizer can record this UPI payment." };
    }
    if (existing.status !== "approved") {
      return { ok: false, error: "Only an approved payout can be paid via UPI." };
    }
    const reference = upiReference.trim();
    if (reference.length < 4) {
      return { ok: false, error: "Enter the UPI transaction reference from your payment app." };
    }
    const now = new Date().toISOString();
    const expenseCategory: Expenditure["category"] =
      existing.category === "transport" || existing.category === "logistics"
        ? "logistics"
        : existing.category === "supplies" || existing.category === "emergency"
          ? "supplies"
          : "other";
    const expense: Expenditure = {
      id: generateId("EXP"),
      reference: generateReference("WC-EXP"),
      campaignId: existing.campaignId,
      category: expenseCategory,
      description: `${existing.purpose} (volunteer UPI payout to ${existing.payeeName})`,
      amount: existing.amount,
      vendor: existing.payeeName,
      date: now.slice(0, 10),
      receiptRef: existing.receiptRef ?? reference,
      createdAt: now,
      published: Boolean(existing.receiptRef),
    };
    const updated: FundPayment = {
      ...existing,
      status: "paid",
      paidAt: now,
      upiReference: reference,
      expenditureId: expense.id,
      published: expense.published,
      reviewedAt: existing.reviewedAt ?? now,
    };
    const actorName = currentUser?.name ?? existing.volunteerName;
    const paidNotifications: AppNotification[] = [
      {
        id: generateId("NTF"),
        audience: "organizer",
        title: `UPI payout completed: $${existing.amount.toFixed(2)}`,
        body: `${existing.volunteerName} paid ${existing.payeeName} (${existing.upiId}) · UPI ref ${reference} · ${expense.reference}.`,
        kind: "fund",
        priority: "normal",
        action: "none",
        entityType: "payment",
        entityId: existing.id,
        read: false,
        dedupeKey: `paid_org:${existing.id}`,
        createdAt: now,
      },
      {
        id: generateId("NTF"),
        audience: "volunteer",
        recipientId: existing.volunteerId,
        title: `Payment recorded: $${existing.amount.toFixed(2)} to ${existing.payeeName}`,
        body: `UPI reference ${reference} was attached to payout ${existing.reference} and synced to the organizer ledger.`,
        kind: "fund",
        priority: "normal",
        action: "none",
        entityType: "payment",
        entityId: existing.id,
        read: false,
        dedupeKey: `paid_vol:${existing.id}`,
        createdAt: now,
      },
    ];
    setDb((previous) => ({
      ...previous,
      fundPayments: previous.fundPayments.map((payment) =>
        payment.id === id ? updated : payment,
      ),
      expenditures: [expense, ...previous.expenditures],
      notifications: [
        ...paidNotifications,
        ...previous.notifications
          .map((notification) =>
            notification.entityType === "payment" && notification.entityId === id
              ? { ...notification, read: true }
              : notification,
          )
          .filter(
            (notification) =>
              !paidNotifications.some((created) => created.dedupeKey === notification.dedupeKey),
          ),
      ].slice(0, 180),
      activity: [
        event(
          actorName,
          "Volunteer UPI payout recorded",
          `${existing.volunteerName} paid ${existing.payeeName} $${existing.amount.toFixed(2)} via UPI (${reference}) for ${existing.purpose}. Ledger entry ${expense.reference}.`,
          "payment",
          expense.published,
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: updated };
  }

  function updateAutomationSettings(
    patch: Partial<AutomationSettings>,
  ): Result<AutomationSettings> {
    if (!requireOrganizer()) return { ok: false, error: "Organizer permission required." };
    const matchRadiusKm = patch.matchRadiusKm ?? db.automation.matchRadiusKm;
    const singlePaymentLimit = patch.singlePaymentLimit ?? db.automation.singlePaymentLimit;
    const highRiskScore = patch.highRiskScore ?? db.automation.highRiskScore;
    if (!Number.isFinite(matchRadiusKm) || matchRadiusKm < 5 || matchRadiusKm > 1000) {
      return { ok: false, error: "Match radius must be between 5 and 1000 km." };
    }
    if (!Number.isFinite(singlePaymentLimit) || singlePaymentLimit < 1) {
      return { ok: false, error: "Single-payment limit must be at least $1." };
    }
    if (!Number.isFinite(highRiskScore) || highRiskScore < 1 || highRiskScore > 100) {
      return { ok: false, error: "Risk threshold must be between 1 and 100." };
    }
    const updated: AutomationSettings = {
      enabled: patch.enabled ?? db.automation.enabled,
      autoDispatch: patch.autoDispatch ?? db.automation.autoDispatch,
      autoRiskScreening: patch.autoRiskScreening ?? db.automation.autoRiskScreening,
      matchRadiusKm: Math.round(matchRadiusKm),
      singlePaymentLimit: Math.round(singlePaymentLimit),
      highRiskScore: Math.round(highRiskScore),
      updatedAt: new Date().toISOString(),
    };
    setDb((previous) => ({
      ...previous,
      automation: updated,
      activity: [
        event(
          currentUser?.name ?? "Organizer",
          "Automation settings updated",
          `Auto-dispatch ${updated.autoDispatch ? "on" : "off"} · risk screening ${updated.autoRiskScreening ? "on" : "off"} · radius ${updated.matchRadiusKm} km · payout limit $${updated.singlePaymentLimit} · risk threshold ${updated.highRiskScore}.`,
          "automation",
          false,
        ),
        ...previous.activity,
      ],
    }));
    return { ok: true, data: updated };
  }

  function runAutomation(): Result<AutomationSummary> {
    if (!requireOrganizer()) return { ok: false, error: "Organizer permission required." };
    const run = applyAutomation(db);
    if (run.changed) setDbState(run.db);
    return { ok: true, data: run.summary };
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
    const targets = new Set(ids);
    if (targets.size === 0) return;
    setDb((previous) => ({
      ...previous,
      notifications: previous.notifications.map((notification) =>
        targets.has(notification.id) ? { ...notification, read } : notification,
      ),
    }));
  }

  function resetDemoData() {
    clearCheckoutDraft();
    setDb(createDemoDatabase());
  }

  const value: StoreValue = {
    db,
    currentUser,
    isOrganizer,
    login,
    register,
    logout,
    updateProfile,
    createRequest,
    updateRequestStatus,
    assignVolunteer,
    addInternalNote,
    createDonation,
    createCampaign,
    updateCampaign,
    setCampaignStatus,
    registerVolunteer,
    updateVolunteer,
    setVolunteerStatus,
    addExpenditure,
    setExpenditurePublished,
    addDistribution,
    setDistributionPublished,
    setDistributionStatus,
    respondToDispatch,
    submitFundPayment,
    reviewFundPayment,
    markFundPaymentPaid,
    updateAutomationSettings,
    runAutomation,
    markNotificationRead,
    markNotificationsRead,
    resetDemoData,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used inside StoreProvider");
  return context;
}

export type { DonationFormInput, CampaignInput, ExpenditureInput, DistributionInput, ProfileInput, FundPaymentInput };
export type { AssistanceCategory, Urgency, DonationItem };
