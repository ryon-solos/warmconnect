import type { AppNotification, DatabaseState, User } from "../types";
import { notificationsFor } from "./selectors";

export function linkedVolunteersFor(db: DatabaseState, user: User | null) {
  if (!user) return [];
  return db.volunteers.filter(
    (volunteer) =>
      volunteer.userId === user.id ||
      volunteer.email.toLowerCase() === user.email.toLowerCase(),
  );
}

/** All notifications relevant to a signed-in dashboard visitor. */
export function dashboardNotifications(
  db: DatabaseState,
  user: User | null,
  isOrganizer: boolean,
): AppNotification[] {
  if (!user) return [];
  const organizerItems = isOrganizer
    ? notificationsFor(db, { audience: "organizer" })
    : [];
  const userItems = notificationsFor(db, {
    audience: "user",
    recipientId: user.id,
    email: user.email,
  });
  const volunteerItems = linkedVolunteersFor(db, user).flatMap((volunteer) =>
    notificationsFor(db, { audience: "volunteer", recipientId: volunteer.id }),
  );
  const seen = new Set<string>();
  return [...organizerItems, ...volunteerItems, ...userItems]
    .filter((notification) => {
      if (seen.has(notification.id)) return false;
      seen.add(notification.id);
      return true;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function organizerNotifications(db: DatabaseState): AppNotification[] {
  return notificationsFor(db, { audience: "organizer" });
}

export function volunteerNotifications(db: DatabaseState, volunteerId: string): AppNotification[] {
  return notificationsFor(db, { audience: "volunteer", recipientId: volunteerId });
}

export function notificationTarget(
  notification: AppNotification,
  scope: "user" | "organizer",
): string | null {
  const id = notification.entityId ? encodeURIComponent(notification.entityId) : "";
  if (!notification.entityId || !notification.entityType) return null;
  if (notification.entityType === "payment") {
    return scope === "organizer" ? `/organizer/automation?focus=${id}` : "/dashboard/volunteer";
  }
  if (notification.entityType === "request") {
    return scope === "organizer"
      ? `/organizer/requests?q=${id}`
      : notification.action === "accept_dispatch"
        ? "/companion"
        : `/dashboard/requests?q=${id}`;
  }
  if (notification.entityType === "volunteer") {
    return scope === "organizer" ? "/organizer/volunteers" : "/dashboard/volunteer";
  }
  if (notification.entityType === "campaign") {
    return scope === "organizer" ? "/organizer/campaigns" : "/dashboard/campaigns";
  }
  if (notification.entityType === "distribution") {
    return "/organizer/distributions";
  }
  if (notification.entityType === "expenditure") {
    return "/organizer/donations?tab=expenditures";
  }
  return null;
}

export const NOTIFICATION_KIND_LABELS: Record<AppNotification["kind"], string> = {
  dispatch: "Nearby dispatch",
  approval: "Approval needed",
  fund: "Funds",
  risk: "Risk alert",
  request: "Request update",
  system: "System",
};

export function priorityRank(priority: AppNotification["priority"]): number {
  if (priority === "critical") return 0;
  if (priority === "high") return 1;
  return 2;
}
