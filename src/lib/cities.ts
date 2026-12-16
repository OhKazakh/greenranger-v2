import type { LatLng } from "@/types";

export const CITIES = {
  astana: {
    center: { lat: 51.1282, lng: 71.4306 },
    zoom: 12,
    bounds: { north: 51.32, south: 50.95, east: 71.65, west: 71.15 },
    // Kazakhstan has been on a single UTC+5 zone since March 2024; Korea has no DST.
    // Fixed offsets keep "open now" right whatever the visitor's own timezone.
    utcOffsetHours: 5,
    countryCode: "kz",
  },
  seoul: {
    center: { lat: 37.5326, lng: 127.0246 },
    zoom: 11,
    bounds: { north: 37.72, south: 37.41, east: 127.27, west: 126.73 },
    utcOffsetHours: 9,
    countryCode: "kr",
  },
} as const;

export type City = keyof typeof CITIES;

export const DEFAULT_CITY: City = "astana";
export const CITY_IDS = Object.keys(CITIES) as City[];

export function insideCity({ lat, lng }: LatLng, city: City): boolean {
  const b = CITIES[city].bounds;
  return lat >= b.south && lat <= b.north && lng >= b.west && lng <= b.east;
}

// The city a point belongs to. Anything outside Seoul is the original Astana dataset.
export function cityOf(position: LatLng): City {
  return insideCity(position, "seoul") ? "seoul" : "astana";
}
