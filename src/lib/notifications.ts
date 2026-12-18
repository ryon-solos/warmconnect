import type { AppNotification, DatabaseState, Role, User } from "../types";
import { notificationsFor } from "./selectors";

/** Notifications for the signed-in dashboard visitor, deduped by id. */
export function dashboardNotifications(db: DatabaseState, user: User | null): AppNotification[] {
  if (!user) return [];
  let items: AppNotification[] = [];
  if (user.role === "admin") {
    items = notificationsFor(db, { audience: "admin" });
  } else if (user.role === "organizer") {
    items = [
      ...notificationsFor(db, { audience: "organizer", recipientId: user.id }),
      ...notificationsFor(db, { audience: "donor", recipientId: user.id, email: user.email }),
    ];
  } else if (user.role === "advertiser") {
    items = notificationsFor(db, { audience: "advertiser", recipientId: user.id });
  } else {
    items = notificationsFor(db, { audience: "donor", recipientId: user.id, email: user.email });
  }
  const seen = new Set<string>();
  return items
    .filter((notification) => {
      if (seen.has(notification.id)) return false;
      seen.add(notification.id);
      return true;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function notificationTarget(
  notification: AppNotification,
  role: Role,
): string | null {
  const id = notification.entityId ? encodeURIComponent(notification.entityId) : "";
  switch (notification.entityType) {
    case "organizer_application":
      return role === "admin" ? `/admin/organizer-applications?focus=${id}` : null;
    case "ad":
      if (role === "admin") return "/admin/ad-review";
      if (role === "advertiser") return "/advertiser/ads";
      return null;
    case "pool":
      if (role === "advertiser") return "/advertiser/pools";
      if (role === "organizer") return `/organizer/campaigns/${id}`;
      return null;
    case "volunteer_application":
      if (role === "organizer") return `/organizer/volunteer-applications?focus=${id}`;
      if (role === "donor") return "/dashboard/volunteer";
      return null;
    case "donation":
      if (role === "organizer") return "/organizer/contributions";
      if (role === "donor") return "/dashboard/donations";
      if (role === "admin") return "/admin/direct-fund";
      return null;
    case "campaign":
      if (role === "organizer") return `/organizer/campaigns/${id}`;
      return `/campaigns/${id}`;
    case "grant":
      return role === "admin" ? "/admin/direct-fund" : null;
    default:
      return null;
  }
}

export const NOTIFICATION_KIND_LABELS: Record<AppNotification["kind"], string> = {
  application: "Application",
  ad: "Advertising",
  fund: "Funds",
  volunteer: "Volunteering",
  campaign: "Campaign",
  system: "System",
};

export function priorityRank(priority: AppNotification["priority"]): number {
  if (priority === "critical") return 0;
  if (priority === "high") return 1;
  return 2;
}
