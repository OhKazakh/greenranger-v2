import type { Location } from "@/types";

// Same cut-off as the API: a point nobody has vouched for in this long counts as unconfirmed.
export const STALE_AFTER_DAYS = 180;

export function daysSinceConfirmed(location: Pick<Location, "lastConfirmedAt">, now = new Date()): number | null {
  if (!location.lastConfirmedAt) return null;
  return Math.max(0, Math.floor((now.getTime() - Date.parse(location.lastConfirmedAt)) / 86_400_000));
}

export function isFresh(location: Pick<Location, "lastConfirmedAt">, now = new Date()): boolean {
  if (!location.lastConfirmedAt) return false;
  // Compare exact time, not whole days: the API calls 180.5 days old stale.
  return now.getTime() - Date.parse(location.lastConfirmedAt) <= STALE_AFTER_DAYS * 86_400_000;
}
