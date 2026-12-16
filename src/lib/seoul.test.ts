import { describe, expect, it } from "vitest";
import rows from "../../public/data/seoul-points.json";
import { cityOf, insideCity } from "@/lib/cities";
import { openStatus } from "@/lib/hours";
import { ALL_MATERIALS } from "@/lib/constants";
import { photoTarget } from "@/lib/geo";
import { isSeoulSlug, toSeoulLocation, type SeoulRow } from "@/lib/seoul";

const points = (rows as unknown as SeoulRow[]).map(toSeoulLocation);

describe("Seoul points", () => {
  it("are all inside Seoul, with unique slugs and known materials", () => {
    expect(points.length).toBeGreaterThan(3000);
    expect(new Set(points.map((p) => p.slug)).size).toBe(points.length);
    for (const p of points) {
      expect(insideCity(p.position, "seoul"), p.slug).toBe(true);
      expect(isSeoulSlug(p.slug)).toBe(true);
      expect(p.materials.every((m) => ALL_MATERIALS.includes(m))).toBe(true);
    }
  });

  it("have a name and description in every language", () => {
    for (const p of [points[0], points[points.length - 1]]) {
      for (const lang of ["en", "ru", "kk", "ko"] as const) {
        expect(p.name[lang]).not.toMatch(/undefined|^$/);
        expect(p.description[lang]).toBeTruthy();
      }
    }
  });

  it("give someone in Gangnam a clothing box nearby, and nothing for glass", () => {
    const gangnam = { lat: 37.4979, lng: 127.0276 };
    const hit = photoTarget(gangnam, points, ["clothes"]);
    expect(hit?.location.materials).toEqual(["clothes"]);
    expect(hit!.distanceKm).toBeLessThan(2);
    expect(photoTarget(gangnam, points, ["glass"])).toBeNull();
  });
});

describe("cities", () => {
  it("tells Seoul and Astana points apart", () => {
    expect(cityOf({ lat: 37.5665, lng: 126.978 })).toBe("seoul");
    expect(cityOf({ lat: 51.1282, lng: 71.4306 })).toBe("astana");
  });

  it("works out opening hours on the city's own clock", () => {
    const hours = { weekdays: "09:00–18:00", saturday: null, sunday: null };
    const now = new Date("2026-12-16T01:00:00Z"); // 10:00 in Seoul, 06:00 in Astana
    expect(openStatus(hours, now, "seoul")).toBe("open");
    expect(openStatus(hours, now, "astana")).toBe("closed");
  });
});
