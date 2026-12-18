import type {
  AppNotification,
  AssistanceRequest,
  AutomationSettings,
  DatabaseState,
  Dispatch,
  FundPayment,
} from "../types";
import {
  ASSISTANCE_CATEGORIES,
  REQUEST_STATUS_META,
  URGENCY_META,
} from "./constants";
import { findVolunteerMatches, formatDistance } from "./geo";
import { campaignFundBudget } from "./selectors";
import { generateId } from "./utils";
import { isValidUpiId } from "./upi";

export const DEFAULT_AUTOMATION_SETTINGS: Omit<AutomationSettings, "updatedAt"> = {
  enabled: true,
  autoDispatch: true,
  autoRiskScreening: true,
  matchRadiusKm: 60,
  singlePaymentLimit: 250,
  highRiskScore: 50,
};

export interface FundRiskResult {
  score: number;
  reasons: string[];
  flagged: boolean;
}

export function assessFundPaymentRisk(
  db: DatabaseState,
  payment: {
    id?: string;
    volunteerId: string;
    requestId?: string;
    campaignId: string | "general";
    amount: number;
    payeeName: string;
    upiId: string;
    purpose: string;
    category: FundPayment["category"];
    receiptRef?: string;
  },
  settings: AutomationSettings,
): FundRiskResult {
  const reasons: string[] = [];
  let score = 0;
  const add = (points: number, reason: string) => {
    score += points;
    reasons.push(reason);
  };
  const others = db.fundPayments.filter(
    (item) => item.id !== payment.id && item.status !== "rejected",
  );

  if (!isValidUpiId(payment.upiId)) {
    add(60, "UPI ID format is invalid");
  }
  if (payment.amount > settings.singlePaymentLimit) {
    add(35, `Above the $${settings.singlePaymentLimit} single-payment limit`);
  } else if (payment.amount > settings.singlePaymentLimit * 0.6) {
    add(15, "High-value payout — extra organizer review recommended");
  }
  if (payment.amount > 500) {
    add(20, "Unusually large volunteer payout");
  }

  const budget = campaignFundBudget(db, payment.campaignId);
  if (payment.amount > budget.available) {
    add(45, `Exceeds the available campaign balance ($${budget.available.toFixed(0)})`);
  }

  const request = payment.requestId
    ? db.requests.find((item) => item.id === payment.requestId)
    : undefined;
  if (payment.requestId) {
    if (!request) {
      add(30, "Linked assistance request was not found");
    } else {
      if (request.assignedVolunteerId && request.assignedVolunteerId !== payment.volunteerId) {
        add(45, "Volunteer is not assigned to the linked request");
      }
      if (request.status === "declined" || request.status === "fulfilled") {
        add(25, "Linked request is already closed");
      }
    }
  } else {
    add(8, "Not linked to a specific assistance request");
  }

  if (payment.campaignId !== "general") {
    const campaign = db.campaigns.find((item) => item.id === payment.campaignId);
    if (!campaign) {
      add(40, "Campaign could not be verified");
    } else if (campaign.status !== "active") {
      add(25, `Campaign is ${campaign.status}, not active`);
    }
  }

  const words = payment.purpose.trim().split(/\s+/).filter(Boolean);
  if (words.length < 3 || payment.purpose.trim().length < 12) {
    add(12, "Purpose is too vague for a fund record");
  }
  if (payment.category === "other") {
    add(8, "Miscellaneous spending category");
  }
  if (!payment.receiptRef?.trim()) {
    add(12, "No invoice or receipt reference attached yet");
  }
  if (payment.payeeName.trim().length < 3) {
    add(15, "Payee name is incomplete");
  }

  const cutoff = Date.now() - 72 * 60 * 60 * 1000;
  const duplicate = others.find(
    (item) =>
      item.volunteerId === payment.volunteerId &&
      item.upiId.toLowerCase() === payment.upiId.trim().toLowerCase() &&
      Math.abs(item.amount - payment.amount) < 0.01 &&
      new Date(item.createdAt).getTime() >= cutoff,
  );
  if (duplicate) {
    add(40, "Possible duplicate payout in the last 72 hours");
  }

  const sharedPayee = others.find(
    (item) =>
      item.volunteerId !== payment.volunteerId &&
      item.upiId.toLowerCase() === payment.upiId.trim().toLowerCase(),
  );
  if (sharedPayee) {
    add(45, "Payee UPI ID is already used by a different volunteer");
  }

  const dayCutoff = Date.now() - 24 * 60 * 60 * 1000;
  const recentByVolunteer = others.filter(
    (item) =>
      item.volunteerId === payment.volunteerId &&
      new Date(item.createdAt).getTime() >= dayCutoff,
  );
  if (recentByVolunteer.length >= 2) {
    add(25, "High payout velocity — 3 or more requests in 24 hours");
  }

  const seenPayee = others.some(
    (item) =>
      item.upiId.toLowerCase() === payment.upiId.trim().toLowerCase() &&
      (item.status === "paid" || item.status === "approved"),
  );
  if (!seenPayee) {
    add(4, "First payout to this payee — verify the UPI ID");
  }

  const hour = new Date().getHours();
  if (hour >= 0 && hour < 5) {
    add(8, "Requested outside normal working hours");
  }

  const clamped = Math.min(100, Math.round(score));
  return { score: clamped, reasons, flagged: clamped >= settings.highRiskScore };
}

function shortCategories(request: AssistanceRequest): string {
  const labels = ASSISTANCE_CATEGORIES.filter((category) =>
    request.categories.includes(category.value),
  ).map((category) => category.short);
  return labels.slice(0, 2).join(" & ") || "Winter essentials";
}

export interface AutomationSummary {
  dispatches: number;
  riskFlagged: number;
  notifications: number;
  expired: number;
}

export interface AutomationRun {
  db: DatabaseState;
  changed: boolean;
  summary: AutomationSummary;
}

/**
 * Deterministic demo automation engine. It is idempotent: running it again
 * with no new data produces no duplicate dispatches or notifications.
 */
export function applyAutomation(state: DatabaseState): AutomationRun {
  const empty: AutomationSummary = { dispatches: 0, riskFlagged: 0, notifications: 0, expired: 0 };
  const settings = state.automation;
  if (!settings || !settings.enabled) {
    return { db: state, changed: false, summary: empty };
  }

  const now = new Date().toISOString();
  const summary: AutomationSummary = { ...empty };
  let changed = false;

  let notifications: AppNotification[] = [...(state.notifications ?? [])];
  let dispatches: Dispatch[] = (state.dispatches ?? []).map((item) => ({ ...item }));
  let fundPayments: FundPayment[] = (state.fundPayments ?? []).map((item) => ({ ...item }));
  const activity = [...state.activity];

  const hasNotification = (dedupeKey?: string) =>
    Boolean(dedupeKey) && notifications.some((notification) => notification.dedupeKey === dedupeKey);

  function pushNotification(input: Omit<AppNotification, "id" | "createdAt" | "read">): boolean {
    if (hasNotification(input.dedupeKey)) return false;
    const notification: AppNotification = {
      ...input,
      id: generateId("NTF"),
      createdAt: now,
      read: false,
    };
    notifications = [notification, ...notifications].slice(0, 180);
    summary.notifications += 1;
    changed = true;
    return true;
  }

  function pushActivity(
    actor: string,
    action: string,
    detail: string,
    entity: "request" | "payment" | "volunteer" | "automation",
    published = false,
  ) {
    activity.unshift({
      id: generateId("ACT"),
      at: now,
      actor,
      action,
      detail,
      entity,
      published,
    });
    changed = true;
  }

  // 1. Close out dispatches for requests that are already finished.
  dispatches = dispatches.map((dispatch) => {
    const request = state.requests.find((item) => item.id === dispatch.requestId);
    if (!request) return dispatch;
    if (
      dispatch.status === "notified" &&
      (request.status === "declined" || request.status === "fulfilled" || request.status === "assigned")
    ) {
      summary.expired += 1;
      changed = true;
      notifications = notifications.map((notification) =>
        notification.audience === "volunteer" &&
        notification.recipientId === dispatch.volunteerId &&
        notification.entityType === "request" &&
        notification.entityId === request.id &&
        notification.action === "accept_dispatch" &&
        !notification.read
          ? { ...notification, read: true }
          : notification,
      );
      return { ...dispatch, status: "expired", respondedAt: now };
    }
    if (
      dispatch.status === "accepted" &&
      request.status === "fulfilled" &&
      request.assignedVolunteerId === dispatch.volunteerId
    ) {
      changed = true;
      return { ...dispatch, status: "completed", respondedAt: dispatch.respondedAt ?? now };
    }
    return dispatch;
  });

  // 2. Auto-dispatch approved requests to the nearest suitable volunteer.
  if (settings.autoDispatch) {
    for (const request of state.requests) {
      if (request.status !== "approved" || request.assignedVolunteerId) continue;
      const hasOpenDispatch = dispatches.some(
        (dispatch) =>
          dispatch.requestId === request.id &&
          (dispatch.status === "notified" || dispatch.status === "accepted"),
      );
      if (hasOpenDispatch) continue;

      const excludedVolunteerIds = dispatches
        .filter(
          (dispatch) =>
            dispatch.requestId === request.id &&
            (dispatch.status === "declined" || dispatch.status === "expired"),
        )
        .map((dispatch) => dispatch.volunteerId);
      const matches = findVolunteerMatches(state, request, {
        radiusKm: settings.matchRadiusKm,
        excludeVolunteerIds: excludedVolunteerIds,
      });
      if (matches.length === 0) {
        pushNotification({
          audience: "organizer",
          title: `No nearby volunteer in range: ${request.id}`,
          body: `No approved volunteer found within ${settings.matchRadiusKm} km of ${request.location}. Expand the radius or assign someone manually.`,
          kind: "approval",
          priority: request.urgency === "critical" ? "critical" : "high",
          action: "review_request",
          entityType: "request",
          entityId: request.id,
          dedupeKey: `no_match:${request.id}`,
        });
        continue;
      }

      // Notify up to three best-matched nearby volunteers. The first to accept
      // is assigned; the remaining invites expire automatically.
      const shortlist = matches.slice(0, 3);
      const priority =
        request.urgency === "critical" ? "critical" : request.urgency === "high" ? "high" : "normal";

      for (const match of shortlist) {
        const dispatch: Dispatch = {
          id: generateId("DSP"),
          requestId: request.id,
          volunteerId: match.volunteer.id,
          campaignId: request.campaignId,
          status: "notified",
          distanceKm: match.distanceKm,
          matchScore: match.matchScore,
          reason: match.reason,
          notifiedAt: now,
          createdAt: now,
        };
        dispatches = [dispatch, ...dispatches];
        changed = true;
        summary.dispatches += 1;

        pushNotification({
          audience: "volunteer",
          recipientId: match.volunteer.id,
          title: `Nearby help needed: ${shortCategories(request)}`,
          body: `${formatDistance(match.distanceKm)} · ${request.location} · ${URGENCY_META[request.urgency].label} urgency. Tap to accept or decline.`,
          kind: "dispatch",
          priority,
          action: "accept_dispatch",
          entityType: "request",
          entityId: request.id,
          dedupeKey: `dispatch:${request.id}:${match.volunteer.id}`,
        });

        pushActivity(
          "WarmConnect automation",
          "Nearby volunteer notified",
          `${match.volunteer.name} (${formatDistance(match.distanceKm)}) was alerted for request ${request.id}. Automated match score ${match.matchScore}.`,
          "automation",
          false,
        );
      }

      const requesterKey = request.userId ?? request.email.toLowerCase();
      const alertedNames = shortlist.map((match) => match.volunteer.name.split(" ")[0]).join(", ");
      pushNotification({
        audience: "user",
        recipientId: requesterKey,
        title: "We're finding a volunteer near you",
        body: `Automation alerted ${shortlist.length} nearby volunteer${shortlist.length === 1 ? "" : "s"} (${alertedNames}) about request ${request.id}.`,
        kind: "request",
        priority: "normal",
        action: "none",
        entityType: "request",
        entityId: request.id,
        dedupeKey: `requester_dispatch:${request.id}`,
      });
    }
  }

  // 3. Risk-screen open fund payout requests.
  if (settings.autoRiskScreening) {
    fundPayments = fundPayments.map((payment) => {
      if (payment.status !== "pending_approval" && payment.status !== "flagged") return payment;
      const risk = assessFundPaymentRisk(state, payment, settings);
      const nextStatus: FundPayment["status"] = risk.flagged ? "flagged" : "pending_approval";
      const changedPayment =
        risk.score !== payment.riskScore ||
        nextStatus !== payment.status ||
        JSON.stringify(risk.reasons) !== JSON.stringify(payment.riskReasons);
      if (!changedPayment) return payment;
      if (risk.flagged && payment.status !== "flagged") summary.riskFlagged += 1;
      changed = true;
      return {
        ...payment,
        riskScore: risk.score,
        riskReasons: risk.reasons,
        status: nextStatus,
      };
    });
  }

  // 4. Route approval / risk notifications into the organizer workspace.
  for (const payment of fundPayments) {
    if (payment.status === "flagged") {
      pushNotification({
        audience: "organizer",
        title: `Payout held by risk check: ${payment.volunteerName}`,
        body: `$${payment.amount.toFixed(0)} to ${payment.payeeName} (${payment.upiId}) · risk ${payment.riskScore}/100 · ${payment.riskReasons[0] ?? "Manual review required"}.`,
        kind: "risk",
        priority: payment.riskScore >= 75 ? "critical" : "high",
        action: "review_risk",
        entityType: "payment",
        entityId: payment.id,
        dedupeKey: `risk:${payment.id}:${payment.riskScore}`,
      });
    } else if (payment.status === "pending_approval") {
      pushNotification({
        audience: "organizer",
        title: `UPI payout awaiting approval: $${payment.amount.toFixed(0)}`,
        body: `${payment.volunteerName} requested payment to ${payment.payeeName} (${payment.upiId}) for ${payment.purpose}.`,
        kind: "approval",
        priority: payment.riskScore >= 30 ? "high" : "normal",
        action: "approve_fund",
        entityType: "payment",
        entityId: payment.id,
        dedupeKey: `fund_pending:${payment.id}`,
      });
    } else if (payment.status === "approved") {
      pushNotification({
        audience: "organizer",
        title: `Approved payout ready to send: $${payment.amount.toFixed(0)}`,
        body: `Pay ${payment.payeeName} via UPI ${payment.upiId} for ${payment.volunteerName}.`,
        kind: "fund",
        priority: "normal",
        action: "pay_upi",
        entityType: "payment",
        entityId: payment.id,
        dedupeKey: `fund_ready:${payment.id}`,
      });
      pushNotification({
        audience: "volunteer",
        recipientId: payment.volunteerId,
        title: `Payout approved: $${payment.amount.toFixed(0)} to ${payment.payeeName}`,
        body: `Organizer approved the UPI payment. Reference ${payment.reference}.`,
        kind: "fund",
        priority: "normal",
        action: "pay_upi",
        entityType: "payment",
        entityId: payment.id,
        dedupeKey: `vol_payout_approved:${payment.id}`,
      });
    }
  }

  // 5. Ask the organizer to review new volunteer applications.
  for (const volunteer of state.volunteers) {
    if (volunteer.status !== "pending") continue;
    pushNotification({
      audience: "organizer",
      title: `Volunteer application: ${volunteer.name}`,
      body: `${volunteer.activity.split("_").join(" ")} · ${volunteer.location} · ${volunteer.availability}. Approve to include them in nearby dispatch.`,
      kind: "approval",
      priority: "normal",
      action: "approve_volunteer",
      entityType: "volunteer",
      entityId: volunteer.id,
      dedupeKey: `volunteer_pending:${volunteer.id}`,
    });
  }

  if (!changed) return { db: state, changed: false, summary: empty };

  return {
    db: {
      ...state,
      notifications,
      dispatches,
      fundPayments,
      activity,
    },
    changed: true,
    summary,
  };
}

export function requestStatusNote(request: AssistanceRequest): string {
  return REQUEST_STATUS_META[request.status].description;
}
