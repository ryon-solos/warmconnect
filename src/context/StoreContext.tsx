import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type {
  ActivityEvent,
  AssistanceCategory,
  AssistanceRequest,
  Campaign,
  CampaignCategory,
  CampaignStatus,
  DatabaseState,
  Distribution,
  Donation,
  DonationItem,
  DonationPayment,
  Expenditure,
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
  const [db, setDb] = useState<DatabaseState>(() => loadDatabase());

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
    resetDemoData,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used inside StoreProvider");
  return context;
}

export type { DonationFormInput, CampaignInput, ExpenditureInput, DistributionInput, ProfileInput };
export type { AssistanceCategory, Urgency, DonationItem };
