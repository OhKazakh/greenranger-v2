import type { LatLng, Location, MaterialType } from "@/types";
import { haversineKm } from "@/lib/geo";
import { openStatus } from "@/lib/hours";
import { cityOf } from "@/lib/cities";

export interface Stop {
  location: Location;
  covers: MaterialType[]; // what this stop takes off the list, not everything it accepts
  legKm: number; // from the previous stop, or from the start
}

export interface Trip {
  stops: Stop[];
  uncovered: MaterialType[]; // no point in reach takes these
  totalKm: number;
}

const MAX_STOPS = 4;
// A stop is worth a detour of about this much, so one point that takes two items beats
// two nearer points that take one each.
const STOP_COST_KM = 0.7;

// Greedy cover: from where you stand, take the point that clears the most of the list per
// kilometre, then repeat from there. Points that are closed right now are skipped.
export function planTrip(
  origin: LatLng,
  locations: Location[],
  wanted: MaterialType[],
  now = new Date()
): Trip {
  const usable = locations.filter((l) => openStatus(l.schedule, now, cityOf(l.position)) !== "closed");
  let remaining = [...new Set(wanted)];
  let here = origin;
  const stops: Stop[] = [];
  const used = new Set<string>();

  while (remaining.length > 0 && stops.length < MAX_STOPS) {
    let best: { stop: Stop; score: number } | null = null;
    for (const location of usable) {
      if (used.has(location.id)) continue;
      const covers = remaining.filter((m) => location.materials.includes(m));
      if (covers.length === 0) continue;
      const legKm = haversineKm(here, location.position);
      const score = covers.length / (legKm + STOP_COST_KM);
      if (!best || score > best.score) best = { stop: { location, covers, legKm }, score };
    }
    if (!best) break;
    stops.push(best.stop);
    used.add(best.stop.location.id);
    remaining = remaining.filter((m) => !best!.stop.covers.includes(m));
    here = best.stop.location.position;
  }

  return { stops, uncovered: remaining, totalKm: stops.reduce((sum, s) => sum + s.legKm, 0) };
}

// One Google Maps link through every stop in order.
export function tripUrl(origin: LatLng, stops: Stop[]): string {
  const last = stops[stops.length - 1].location.position;
  const params = new URLSearchParams({
    api: "1",
    origin: `${origin.lat},${origin.lng}`,
    destination: `${last.lat},${last.lng}`,
  });
  if (stops.length > 1) {
    params.set("waypoints", stops.slice(0, -1).map((s) => `${s.location.position.lat},${s.location.position.lng}`).join("|"));
  }
  return `https://www.google.com/maps/dir/?${params}`;
}
