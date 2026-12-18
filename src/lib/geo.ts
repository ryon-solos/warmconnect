import type { AssistanceRequest, DatabaseState, Volunteer } from "../types";
import { VOLUNTEER_ACTIVITIES } from "./constants";

export interface Coordinates {
  lat: number;
  lng: number;
}

const KNOWN_LOCATIONS: { match: RegExp; coords: Coordinates }[] = [
  { match: /portland|riverside/i, coords: { lat: 45.5231, lng: -122.6765 } },
  { match: /minneapolis|northside/i, coords: { lat: 44.9778, lng: -93.265 } },
  { match: /cleveland|eastgate/i, coords: { lat: 41.4993, lng: -81.6944 } },
  { match: /denver|southbank/i, coords: { lat: 39.7392, lng: -104.9903 } },
  { match: /buffalo|fairview/i, coords: { lat: 42.8864, lng: -78.8784 } },
];

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

/**
 * Demo geocoder: maps known service neighbourhoods to coordinates and gives
 * unknown addresses a deterministic but clearly approximate location.
 */
export function coordinatesForLocation(location: string): Coordinates {
  const cleaned = location.trim();
  const known = KNOWN_LOCATIONS.find((entry) => entry.match.test(cleaned));
  if (known) {
    // Small deterministic offset so two different streets aren't identical.
    const hash = hashString(cleaned.toLowerCase());
    const latOffset = ((hash % 200) - 100) / 8000;
    const lngOffset = (((hash >> 8) % 200) - 100) / 8000;
    return {
      lat: known.coords.lat + latOffset,
      lng: known.coords.lng + lngOffset,
    };
  }
  const hash = hashString(cleaned.toLowerCase());
  return {
    lat: 37 + (hash % 700) / 100,
    lng: -122 + ((hash >> 5) % 1800) / 100,
  };
}

export function distanceKm(a: string, b: string): number {
  if (a.trim().toLowerCase() === b.trim().toLowerCase()) return 0;
  const first = coordinatesForLocation(a);
  const second = coordinatesForLocation(b);
  const toRad = (value: number) => (value * Math.PI) / 180;
  const earthRadius = 6371;
  const dLat = toRad(second.lat - first.lat);
  const dLng = toRad(second.lng - first.lng);
  const lat1 = toRad(first.lat);
  const lat2 = toRad(second.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(earthRadius * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)) * 10) / 10;
}

export function formatDistance(km: number): string {
  if (km <= 0) return "Same area";
  if (km < 1) return "Under 1 km away";
  return `${km.toFixed(km < 10 ? 1 : 0)} km away`;
}

export interface VolunteerMatch {
  volunteer: Volunteer;
  distanceKm: number;
  distanceLabel: string;
  matchScore: number;
  reason: string;
}

const activityWeight: Record<Volunteer["activity"], number> = {
  distribution: 25,
  supply_collection: 16,
  community_coordination: 12,
  other: 6,
  promotion: 3,
};

function activityLabel(activity: Volunteer["activity"]): string {
  return VOLUNTEER_ACTIVITIES.find((entry) => entry.value === activity)?.label.toLowerCase() ?? activity;
}

export function findVolunteerMatches(
  db: DatabaseState,
  request: AssistanceRequest,
  options: { radiusKm: number; excludeVolunteerIds?: string[] },
): VolunteerMatch[] {
  const exclude = new Set(options.excludeVolunteerIds ?? []);
  const openLoad = new Map<string, number>();
  db.requests.forEach((item) => {
    if (item.assignedVolunteerId && item.status !== "fulfilled" && item.status !== "declined") {
      openLoad.set(item.assignedVolunteerId, (openLoad.get(item.assignedVolunteerId) ?? 0) + 1);
    }
  });

  const matches: VolunteerMatch[] = db.volunteers
    .filter((volunteer) => {
      if (exclude.has(volunteer.id)) return false;
      return volunteer.status === "approved" || volunteer.status === "active";
    })
    .map((volunteer) => {
      const km = distanceKm(volunteer.location, request.location);
      const distanceScore = Math.max(0, 40 - km * 0.8);
      const availability = volunteer.availability.toLowerCase();
      const availabilityScore = availability.includes("on call")
        ? 10
        : availability.includes("weekend") || availability.includes("evening")
          ? 6
          : 4;
      const statusScore = volunteer.status === "active" ? 8 : 5;
      const loadPenalty = (openLoad.get(volunteer.id) ?? 0) * 4;
      const matchScore = Math.max(
        1,
        Math.min(100, Math.round(distanceScore + activityWeight[volunteer.activity] + availabilityScore + statusScore - loadPenalty)),
      );
      const distanceLabel = formatDistance(km);
      const reason = `${distanceLabel} · ${activityLabel(volunteer.activity)} · ${volunteer.status === "active" ? "active" : "approved"}`;
      return { volunteer, distanceKm: km, distanceLabel, matchScore, reason };
    })
    .filter((match) => match.distanceKm <= options.radiusKm)
    .sort((a, b) => b.matchScore - a.matchScore || a.distanceKm - b.distanceKm);

  return matches;
}
