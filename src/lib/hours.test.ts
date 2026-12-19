import { describe, expect, it } from "vitest";
import { openStatus, splitWeekdays, todaysHours, weekdaysText } from "@/lib/hours";

const hub = { weekdays: "09:30–19:00; closed Mon", saturday: "09:30–19:00", sunday: "09:30–19:00" };
// Astana is UTC+5: these are 12:00 there.
const monday = new Date("2026-12-21T07:00:00Z");
const tuesday = new Date("2026-12-22T07:00:00Z");

describe("a weekday closed on one day", () => {
  it("is closed that day and open on the others", () => {
    expect(openStatus(hub, monday)).toBe("closed");
    expect(todaysHours(hub, monday)).toBeNull();
    expect(openStatus(hub, tuesday)).toBe("open");
    expect(todaysHours(hub, tuesday)).toBe("09:30–19:00");
  });

  it("still works for plain hours", () => {
    expect(splitWeekdays("09:00–18:00")).toEqual({ hours: "09:00–18:00", closedDay: null });
    expect(openStatus({ weekdays: "09:00–18:00", saturday: null, sunday: null }, monday)).toBe("open");
  });

  it("reads naturally in the visitor's language", () => {
    const t = (_k: "location.closedOn", v: { day: string }) => `closed on ${v.day}`;
    expect(weekdaysText(hub.weekdays, "en", t)).toBe("09:30–19:00 (closed on Monday)");
    expect(weekdaysText("09:30–19:00", "en", t)).toBe("09:30–19:00");
  });
});

describe("openStatus", () => {
  const day = (weekdays: string) => ({ weekdays, saturday: null, sunday: null });
  const at = (h: number, m = 0) => new Date(Date.UTC(2026, 11, 22, h - 5, m)); // Tuesday, Astana time

  it("opens on the opening minute and closes on the closing minute", () => {
    expect(openStatus(day("09:00–18:00"), at(9, 0))).toBe("open");
    expect(openStatus(day("09:00–18:00"), at(8, 59))).toBe("closed");
    expect(openStatus(day("09:00–18:00"), at(18, 0))).toBe("closed");
  });

  it("handles hours that run past midnight", () => {
    expect(openStatus(day("22:00–02:00"), at(23))).toBe("open");
    expect(openStatus(day("22:00–02:00"), at(1))).toBe("open");
    expect(openStatus(day("22:00–02:00"), at(12))).toBe("closed");
  });

  it("is unknown without a schedule or readable hours", () => {
    expect(openStatus(null)).toBe("unknown");
    expect(openStatus(day("by appointment"), at(12))).toBe("unknown");
  });
});
