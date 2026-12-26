import { describe, expect, it } from "vitest";
import { nearestOpenFirst, photoTarget } from "@/lib/geo";
import type { Location, Schedule } from "@/types";

const point = (id: string, lat: number, schedule: Schedule | null) =>
  ({ id, position: { lat, lng: 71.43 }, schedule }) as Location;

// Wednesday 12:00 in Astana (UTC+5).
const noon = new Date("2026-12-16T07:00:00Z");
const origin = { lat: 51.1, lng: 71.43 };

describe("nearestOpenFirst", () => {
  it("puts open points before closer closed ones", () => {
    const closedNear = point("closed", 51.101, { weekdays: "14:00–18:00", saturday: null, sunday: null });
    const unknownMid = point("unknown", 51.11, null);
    const openFar = point("open", 51.2, { weekdays: "09:00–18:00", saturday: null, sunday: null });

    const ranked = nearestOpenFirst(origin, [closedNear, unknownMid, openFar], 3, noon);
    expect(ranked.map((r) => r.location.id)).toEqual(["open", "unknown", "closed"]);
    expect(ranked[0].status).toBe("open");
  });

  it("sorts by distance within the same status", () => {
    const hours = { weekdays: "09:00–18:00", saturday: null, sunday: null };
    const ranked = nearestOpenFirst(origin, [point("far", 51.3, hours), point("near", 51.12, hours)], 2, noon);
    expect(ranked.map((r) => r.location.id)).toEqual(["near", "far"]);
  });
});

describe("photoTarget", () => {
  const point = (id: string, lat: number, materials: Location["materials"]) =>
    ({ id, position: { lat, lng: 71.43 }, materials, schedule: null }) as unknown as Location;
  const here = { lat: 51.1, lng: 71.43 };
  const points = [point("glass-near", 51.101, ["glass"]), point("paper-far", 51.2, ["paper"]), point("paper-near", 51.11, ["paper"])];

  it("picks the nearest point that takes the material, not the nearest point", () => {
    expect(photoTarget(here, points, ["paper"])?.location.id).toBe("paper-near");
  });

  it("prefers a confirmed point a short detour away over a nearer unconfirmed one", () => {
    const at = (id: string, lat: number, lastConfirmedAt: string | null) =>
      ({ id, position: { lat, lng: 71.43 }, materials: ["paper"], schedule: null, lastConfirmedAt }) as unknown as Location;
    const now = new Date("2026-12-26T00:00:00Z");
    const stale = at("stale-near", 51.101, null);
    const fresh = at("fresh", 51.11, "2026-12-01T00:00:00Z");
    const freshFar = at("fresh-far", 51.3, "2026-12-01T00:00:00Z");
    expect(photoTarget(here, [stale, fresh], ["paper"], now)?.location.id).toBe("fresh");
    expect(photoTarget(here, [stale, freshFar], ["paper"], now)?.location.id).toBe("stale-near");
  });

  it("has nothing to highlight without a position, a material or a matching point", () => {
    expect(photoTarget(null, points, ["paper"])).toBeNull();
    expect(photoTarget(here, points, [])).toBeNull();
    expect(photoTarget(here, points, ["batteries"])).toBeNull();
  });
});
