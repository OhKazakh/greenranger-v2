import { describe, expect, it } from "vitest";
import { isFresh, STALE_AFTER_DAYS } from "./freshness";

const now = new Date("2026-12-28T12:00:00Z");
const ago = (ms: number) => ({ lastConfirmedAt: new Date(now.getTime() - ms).toISOString() });
const DAY = 86_400_000;

describe("isFresh", () => {
  it("is not fresh when never confirmed", () => {
    expect(isFresh({ lastConfirmedAt: null }, now)).toBe(false);
  });
  it("is fresh up to exactly the cut-off", () => {
    expect(isFresh(ago(STALE_AFTER_DAYS * DAY), now)).toBe(true);
  });
  it("is stale just past the cut-off, like the API", () => {
    expect(isFresh(ago(STALE_AFTER_DAYS * DAY + DAY / 2), now)).toBe(false);
  });
});
