"use client";

import { useEffect, useMemo, useState } from "react";
import { Route, Share2 } from "lucide-react";
import { toast } from "sonner";
import { useLang } from "@/context/LangContext";
import { ALL_MATERIALS, MATERIALS } from "@/lib/constants";
import { formatDistance } from "@/lib/geo";
import { planTrip, tripUrl } from "@/lib/route";
import { cn } from "@/lib/utils";
import type { LatLng, Location, MaterialType } from "@/types";

// Pick everything you are carrying and get one trip through the fewest points.
export function TripPlanner({ origin, locations, onLocate }: { origin: LatLng | null; locations: Location[]; onLocate: () => void }) {
  const { t, lang } = useLang();
  // A link like /map?trip=glass,paper opens with that list ready.
  const fromUrl = () => {
    const raw = new URLSearchParams(window.location.search).get("trip") ?? "";
    return raw.split(",").filter((m): m is MaterialType => (ALL_MATERIALS as string[]).includes(m));
  };
  const [picked, setPicked] = useState<MaterialType[]>(fromUrl);
  const [open, setOpen] = useState(() => fromUrl().length > 0);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (picked.length > 0) url.searchParams.set("trip", picked.join(","));
    else url.searchParams.delete("trip");
    window.history.replaceState(null, "", url);
  }, [picked]);
  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(t("trip.copied"));
    } catch {
      toast.error(t("trip.copyFailed"));
    }
  };
  const trip = useMemo(
    () => (origin && picked.length > 0 ? planTrip(origin, locations, picked) : null),
    [origin, locations, picked]
  );
  const toggle = (m: MaterialType) =>
    setPicked((p) => (p.includes(m) ? p.filter((x) => x !== m) : [...p, m]));
  const chip = "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors max-md:min-h-11 max-md:px-4 max-md:text-sm";

  return (
    <div className="rounded-xl border border-border p-3 text-sm max-md:mt-4">
      <button
        type="button"
        className="flex w-full items-center gap-2 font-semibold max-md:min-h-11"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Route className="h-4 w-4" aria-hidden="true" />
        {t("trip.title")}
      </button>
      {open && (
        <div className="mt-2 space-y-2">
          <p className="text-xs text-muted-foreground">{t("trip.hint")}</p>
          <div className="flex flex-wrap gap-1.5">
            {ALL_MATERIALS.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={picked.includes(m)}
                onClick={() => toggle(m)}
                className={cn(chip, picked.includes(m) ? "border-accent bg-accent/10" : "border-border")}
              >
                {MATERIALS[m].label[lang]}
              </button>
            ))}
          </div>
          {picked.length > 0 && (
            <button type="button" onClick={share} className={cn(chip, "inline-flex items-center gap-1 border-border")}>
              <Share2 className="h-3 w-3" aria-hidden="true" />
              {t("trip.share")}
            </button>
          )}
          {picked.length > 0 && !origin && (
            <button type="button" onClick={onLocate} className={cn(chip, "border-border")}>
              {t("trip.locate")}
            </button>
          )}
          {trip && (
            <div className="space-y-1.5">
              <ol className="space-y-1">
                {trip.stops.map((s, i) => (
                  <li key={s.location.id}>
                    <span className="font-semibold">{i + 1}. {s.location.name[lang]}</span>
                    <span className="text-muted-foreground">
                      {" "}· {formatDistance(s.legKm, lang)} · {s.covers.map((m) => MATERIALS[m].label[lang]).join(", ")}
                    </span>
                  </li>
                ))}
              </ol>
              {trip.uncovered.length > 0 && (
                <p className="text-muted-foreground">
                  {t("trip.uncovered")} {trip.uncovered.map((m) => MATERIALS[m].label[lang]).join(", ")}
                </p>
              )}
              {trip.stops.length > 0 && (
                <a
                  href={tripUrl(origin!, trip.stops)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(chip, "inline-flex items-center border-accent bg-accent/10")}
                >
                  {t("trip.open")} · {formatDistance(trip.totalKm, lang)}
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
