"use client";

import { useMemo, useState } from "react";
import { Route } from "lucide-react";
import { useLang } from "@/context/LangContext";
import { ALL_MATERIALS, MATERIALS } from "@/lib/constants";
import { formatDistance } from "@/lib/geo";
import { planTrip, tripUrl } from "@/lib/route";
import { cn } from "@/lib/utils";
import type { LatLng, Location, MaterialType } from "@/types";

// Pick everything you are carrying and get one trip through the fewest points.
export function TripPlanner({ origin, locations, onLocate }: { origin: LatLng | null; locations: Location[]; onLocate: () => void }) {
  const { t, lang } = useLang();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<MaterialType[]>([]);
  const trip = useMemo(
    () => (origin && picked.length > 0 ? planTrip(origin, locations, picked) : null),
    [origin, locations, picked]
  );
  const toggle = (m: MaterialType) =>
    setPicked((p) => (p.includes(m) ? p.filter((x) => x !== m) : [...p, m]));
  const chip = "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors";

  return (
    <div className="rounded-xl border border-border p-3 text-sm">
      <button
        type="button"
        className="flex w-full items-center gap-2 font-semibold"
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
                  className={cn(chip, "inline-block border-accent bg-accent/10")}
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
