import type { LatLng } from "@/types";

export type LocateReason = "unsupported" | "denied" | "unavailable";

export class LocateError extends Error {
  constructor(public readonly reason: LocateReason) {
    super(reason);
    this.name = "LocateError";
  }
}

export function locate(): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new LocateError("unsupported"));
      return;
    }
    const request = (retry: boolean) => {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
        ({ code }) => {
          if (!retry && (code === 2 || code === 3)) request(true);
          else reject(new LocateError(code === 1 ? "denied" : "unavailable"));
        },
        retry
          ? { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
          : { enableHighAccuracy: true, timeout: 8000 }
      );
    };
    request(false);
  });
}

export function locationHelpKey(userAgent: string, maxTouchPoints: number): "iosSafari" | "iosOther" | "android" | "desktop" {
  const ios = /iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/i.test(userAgent) && maxTouchPoints > 0);
  if (ios) {
    // shortcut: identical Safari UAs hide in-app browsers, add host hints when available.
    const safari = /Version\/[\d.]+.*Safari\//i.test(userAgent)
      && !/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|GSA|Instagram|Telegram|FBAN|FBAV|Line\//i.test(userAgent);
    return safari ? "iosSafari" : "iosOther";
  }
  return /Android/i.test(userAgent) ? "android" : "desktop";
}
