import { afterEach, describe, expect, it, vi } from "vitest";
import { locate, LocateError, locationHelpKey } from "@/lib/locate";

const coords = { latitude: 51.1, longitude: 71.4 };
const success = { coords } as GeolocationPosition;
const failure = (code: number) => ({ code }) as GeolocationPositionError;

function mockLocation() {
  const getCurrentPosition = vi.fn<Geolocation["getCurrentPosition"]>();
  vi.stubGlobal("navigator", { geolocation: { getCurrentPosition } });
  return getCurrentPosition;
}

afterEach(() => vi.unstubAllGlobals());

describe("locate", () => {
  it("rejects unsupported browsers with a typed reason", async () => {
    vi.stubGlobal("navigator", {});
    await expect(locate()).rejects.toEqual(new LocateError("unsupported"));
    vi.stubGlobal("navigator", undefined);
    await expect(locate()).rejects.toMatchObject({ reason: "unsupported" });
  });

  it("requests high accuracy and returns coordinates", async () => {
    const get = mockLocation().mockImplementation((ok) => ok(success));
    await expect(locate()).resolves.toEqual({ lat: 51.1, lng: 71.4 });
    expect(get).toHaveBeenCalledExactlyOnceWith(expect.any(Function), expect.any(Function), { enableHighAccuracy: true, timeout: 8000 });
  });

  it("never retries permission denial", async () => {
    const get = mockLocation().mockImplementation((_, fail) => fail?.(failure(1)));
    await expect(locate()).rejects.toMatchObject({ reason: "denied" });
    expect(get).toHaveBeenCalledTimes(1);
  });

  it.each([2, 3])("retries code %i with a cached coarse fix", async (code) => {
    const get = mockLocation()
      .mockImplementationOnce((_, fail) => fail?.(failure(code)))
      .mockImplementationOnce((ok) => ok(success));
    await expect(locate()).resolves.toEqual({ lat: 51.1, lng: 71.4 });
    expect(get).toHaveBeenCalledTimes(2);
    expect(get.mock.calls[1][2]).toEqual({ enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  });

  it.each([2, 3])("stops after a failed coarse retry (code %i)", async (code) => {
    const get = mockLocation().mockImplementation((_, fail) => fail?.(failure(code)));
    await expect(locate()).rejects.toMatchObject({ reason: "unavailable" });
    expect(get).toHaveBeenCalledTimes(2);
  });

  it("reports denial on the retry", async () => {
    const get = mockLocation()
      .mockImplementationOnce((_, fail) => fail?.(failure(3)))
      .mockImplementationOnce((_, fail) => fail?.(failure(1)));
    await expect(locate()).rejects.toMatchObject({ reason: "denied" });
    expect(get).toHaveBeenCalledTimes(2);
  });
});

const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15";
const ipad = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1";

describe("locationHelpKey", () => {
  it.each([
    [`${iphone} Version/18.0 Mobile/15E148 Safari/604.1`, 5, "iosSafari"],
    [ipad, 5, "iosSafari"],
    [ipad, 1, "iosSafari"],
    [ipad, 0, "desktop"],
    [`${iphone} CriOS/130.0 Mobile/15E148 Safari/604.1`, 5, "iosOther"],
    [`${iphone} FxiOS/130.0 Mobile/15E148 Safari/604.1`, 5, "iosOther"],
    [`${iphone} EdgiOS/130.0 Mobile/15E148 Safari/604.1`, 5, "iosOther"],
    [`${iphone} Version/18.0 Mobile/15E148 Safari/604.1 Instagram 300`, 5, "iosOther"],
    [`${iphone} Mobile/15E148 Telegram`, 5, "iosOther"],
    [`${iphone} Mobile/15E148`, 5, "iosOther"],
    [ipad + " CriOS/130.0", 5, "iosOther"],
    ["Mozilla/5.0 (Linux; Android 15) Chrome/130.0 Mobile Safari/537.36", 5, "android"],
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0", 0, "desktop"],
    ["", 0, "desktop"],
  ] as const)("detects %s (%i touch points)", (ua, touch, expected) => {
    expect(locationHelpKey(ua, touch)).toBe(expected);
  });
});
