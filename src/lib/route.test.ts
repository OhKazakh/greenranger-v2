import { describe, expect, it } from "vitest";
import { planTrip, tripUrl } from "@/lib/route";
import type { Location, MaterialType } from "@/types";

const point = (id: string, lat: number, materials: MaterialType[], schedule: Location["schedule"] = null) =>
  ({ id, position: { lat, lng: 71.43 }, materials, schedule }) as unknown as Location;
const origin = { lat: 51.1, lng: 71.43 };
const noon = new Date("2026-12-16T07:00:00Z"); // Wednesday 12:00 in Astana

describe("planTrip", () => {
  it("takes one point that covers two items over two nearer single-item points", () => {
    const trip = planTrip(
      origin,
      [point("glass", 51.101, ["glass"]), point("paper", 51.102, ["paper"]), point("both", 51.103, ["glass", "paper"])],
      ["glass", "paper"],
      noon
    );
    expect(trip.stops.map((s) => s.location.id)).toEqual(["both"]);
    expect(trip.uncovered).toEqual([]);
  });

  it("chains stops from the last one and lists what nothing takes", () => {
    const trip = planTrip(
      origin,
      [point("a", 51.11, ["glass"]), point("b", 51.2, ["paper"])],
      ["glass", "paper", "batteries"],
      noon
    );
    expect(trip.stops.map((s) => s.location.id)).toEqual(["a", "b"]);
    expect(trip.uncovered).toEqual(["batteries"]);
    expect(trip.totalKm).toBeCloseTo(trip.stops[0].legKm + trip.stops[1].legKm);
  });

  it("skips a point that is closed right now", () => {
    const closed = point("closed", 51.101, ["glass"], { weekdays: "14:00–18:00", saturday: null, sunday: null });
    const open = point("open", 51.2, ["glass"], { weekdays: "09:00–18:00", saturday: null, sunday: null });
    expect(planTrip(origin, [closed, open], ["glass"], noon).stops.map((s) => s.location.id)).toEqual(["open"]);
  });

  it("stops at four stops", () => {
    const items: MaterialType[] = ["glass", "paper", "metal", "plastic", "batteries"];
    const points = items.map((m, i) => point(m, 51.1 + i * 0.05, [m]));
    expect(planTrip(origin, points, items, noon).stops).toHaveLength(4);
  });
});

describe("tripUrl", () => {
  it("goes through every stop, ending at the last", () => {
    const trip = planTrip(origin, [point("a", 51.11, ["glass"]), point("b", 51.2, ["paper"])], ["glass", "paper"], noon);
    const url = new URL(tripUrl(origin, trip.stops));
    expect(url.searchParams.get("destination")).toBe("51.2,71.43");
    expect(url.searchParams.get("waypoints")).toBe("51.11,71.43");
  });
});
