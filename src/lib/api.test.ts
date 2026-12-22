import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiFetch } from "@/lib/api";

const json = (status: number, body: unknown = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("apiFetch while the backend wakes up", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("retries a read after a connection failure and a 503, then succeeds", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(json(503))
      .mockResolvedValueOnce(json(200, [1]));
    vi.stubGlobal("fetch", fetchMock);

    const result = apiFetch<number[]>("/locations");
    await vi.runAllTimersAsync();

    expect(await result).toEqual([1]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("gives up after three attempts", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json(503, { message: "waking" }));
    vi.stubGlobal("fetch", fetchMock);

    const result = apiFetch("/locations").catch((e) => e);
    await vi.runAllTimersAsync();

    expect(await result).toMatchObject({ message: "waking", status: 503 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("never repeats a write, and doesn't retry a real error", async () => {
    const post = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", post);
    await expect(apiFetch("/locations/suggest", { method: "POST", body: "{}" })).rejects.toThrow("Failed to fetch");
    expect(post).toHaveBeenCalledTimes(1);

    const notFound = vi.fn().mockResolvedValue(json(404, { message: "nope" }));
    vi.stubGlobal("fetch", notFound);
    await expect(apiFetch("/locations/x")).rejects.toMatchObject({ status: 404 });
    expect(notFound).toHaveBeenCalledTimes(1);
  });
});

describe("getLocations in Seoul", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("returns the district points at once and passes user points on when the API answers", async () => {
    vi.resetModules();
    vi.doMock("@/lib/seoul", () => ({
      isSeoulSlug: () => false,
      getSeoulPoints: async () => [{ id: "seoul-1" }],
    }));
    let answer!: (r: Response) => void;
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((r) => (answer = r))));
    const { getLocations } = await import("@/lib/api");
    const onLate = vi.fn();

    expect(await getLocations("seoul", onLate)).toEqual([{ id: "seoul-1" }]);
    expect(onLate).not.toHaveBeenCalled();

    answer(json(200, [{ id: "u1", slug: "p-x", category: "kiosk", lat: 37.5, lng: 127, materials: [] }]));
    await vi.waitFor(() => expect(onLate).toHaveBeenCalled());
    expect(onLate.mock.calls[0][0].map((l: { id: string }) => l.id)).toEqual(["seoul-1", "u1"]);
  });
});

describe("a point from the database without hours", () => {
  afterEach(() => vi.unstubAllGlobals());

  const row = { id: "u1", slug: "p-x", category: "kiosk", lat: 51.1, lng: 71.4, materials: [] };

  it("has no schedule, so the page shows none", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json(200, row)));
    const { getLocationBySlug } = await import("@/lib/api");
    expect((await getLocationBySlug("p-x"))?.schedule).toBeNull();
  });

  it("keeps weekend-only hours without inventing weekday ones", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json(200, { ...row, scheduleSaturday: "10:00–12:00" })));
    const { getLocationBySlug } = await import("@/lib/api");
    const { openStatus } = await import("@/lib/hours");
    const schedule = (await getLocationBySlug("p-x"))!.schedule!;
    expect(schedule.weekdays).toBeNull();
    // 2026-12-21 is a Monday
    expect(openStatus(schedule, new Date("2026-12-21T07:00:00Z"))).toBe("closed");
  });
});
