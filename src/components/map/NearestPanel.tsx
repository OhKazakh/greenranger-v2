"use client";

import { useState, type CSSProperties } from "react";
import { Locate, MousePointerClick, Navigation, Search, X } from "lucide-react";
import { toast } from "sonner";
import { useLang } from "@/context/LangContext";
import { useCity } from "@/context/useCity";
import { cityOf } from "@/lib/cities";
import { geocodeAddress } from "@/lib/geocode";
import { directionsUrl, formatDistance, type NearbyLocation } from "@/lib/geo";
import { openStatus, todaysHours } from "@/lib/hours";
import { cn } from "@/lib/utils";
import type { LatLng, Location } from "@/types";

const STATUS_STYLES = {
  open: "bg-accent/10 text-accent",
  closed: "bg-red-600/10 text-red-700 dark:text-red-400",
  unknown: "bg-muted text-muted-foreground",
} as const;

interface NearestPanelProps {
  origin: LatLng | null;
  nearest: NearbyLocation[];
  locating: boolean;
  picking: boolean;
  onOrigin: (pos: LatLng) => void;
  onLocate: () => void;
  onTogglePick: () => void;
  onClear: () => void;
  onSelect: (location: Location) => void;
}

export function NearestPanel({
  origin,
  nearest,
  locating,
  picking,
  onOrigin,
  onLocate,
  onTogglePick,
  onClear,
  onSelect,
}: NearestPanelProps) {
  const { t, lang } = useLang();
  const city = useCity();
  const [address, setAddress] = useState("");
  const [searching, setSearching] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = address.trim();
    if (!query || searching) return;

    setSearching(true);
    try {
      const found = await geocodeAddress(query, lang, city);
      if (found) onOrigin(found);
      else toast.error(t("nearest.notFound", { in: t(`city.${city}In`) }));
    } catch {
      toast.error(t("nearest.searchFailed"));
    } finally {
      setSearching(false);
    }
  };

  const now = new Date();

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <p className="heading text-sm text-foreground">
          {t("nearest.title")}
        </p>
        {origin && (
          <button
            onClick={onClear}
            className="phone-press text-sm md:text-[11px] md:leading-normal text-muted-foreground hover:text-foreground flex items-center gap-0.5 min-h-11 px-2 md:-my-3.5 -mr-2"
          >
            <X className="w-3 h-3" />
            {t("actions.clear")}
          </button>
        )}
      </div>

      <form onSubmit={handleSearch} className="relative">
        <input
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder={t(`city.${city}Address`)}
          className="min-h-11 md:min-h-0 w-full text-base md:text-[12.5px] bg-background border border-border rounded-lg pl-2.5 pr-12 md:pr-8 py-1.5 focus:outline-none focus:ring-1 focus:ring-ring"
        />
        <button
          type="submit"
          disabled={searching}
          aria-label={t("nearest.search")}
          className="phone-press min-h-11 min-w-11 md:min-h-0 md:min-w-0 flex items-center justify-center md:block absolute right-1 top-1/2 -translate-y-1/2 p-1.5 rounded text-muted-foreground hover:text-foreground disabled:opacity-50"
        >
          <Search className={cn("w-3.5 h-3.5", searching && "animate-pulse")} />
        </button>
      </form>
      <p className="text-[13px] md:text-[11px] text-muted-foreground mt-1">{t("nearest.attribution")}</p>

      <div className="flex flex-row flex-wrap md:flex-nowrap md:flex-col gap-1.5 mt-2">
        <button
          onClick={onLocate}
          disabled={locating}
          className="phone-press min-h-11 md:min-h-0 min-w-[8rem] md:min-w-0 flex-1 flex items-center justify-center gap-1.5 text-sm md:text-[12px] md:leading-normal px-2 py-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-60"
        >
          <Locate className={cn("w-3.5 h-3.5", locating && "animate-pulse")} />
          {t("map.myLocation")}
        </button>
        <button
          onClick={onTogglePick}
          className={cn(
            "phone-press min-h-11 md:min-h-0 min-w-[8rem] md:min-w-0 flex-1 flex items-center justify-center gap-1.5 text-sm md:text-[12px] md:leading-normal px-2 py-1.5 rounded-lg border transition-colors",
            picking
              ? "border-accent/40 bg-accent/10 text-accent"
              : "border-border text-muted-foreground hover:text-foreground hover:bg-muted"
          )}
        >
          <MousePointerClick className="w-3.5 h-3.5" />
          {t("nearest.pickOnMap")}
        </button>
      </div>

      {picking && <p className="text-[13px] md:text-[11.5px] text-accent mt-2">{t("nearest.pickHint")}</p>}

      {!origin && !picking && (
        <p className="text-[13px] md:text-[11.5px] text-muted-foreground mt-2 leading-relaxed">{t("nearest.hint")}</p>
      )}

      {origin && nearest.length === 0 && (
        <p className="text-[13px] md:text-[11.5px] text-muted-foreground mt-2">{t("map.noResults")}</p>
      )}

      {origin && nearest.length > 0 && (
        <ol className="phone-stagger flex flex-col gap-1.5 mt-3">
          {nearest.map(({ location, distanceKm }, i) => {
            const status = openStatus(location.schedule, now, cityOf(location.position));
            const hours = todaysHours(location.schedule, now, cityOf(location.position));
            return (
              <li key={location.id} style={{ "--row": i } as CSSProperties}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelect(location)}
                  onKeyDown={(e) => {
                    // Keys pressed on the directions link inside are the link's own.
                    if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
                    e.preventDefault();
                    onSelect(location);
                  }}
                  className="phone-press rounded-lg border border-border p-2.5 hover:border-accent/40 hover:bg-muted/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm md:text-[12.5px] font-semibold text-foreground leading-snug">
                        {i + 1}. {location.name[lang]}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 mt-1.5">
                        <span className={cn("text-[13px] md:text-[11.5px] font-medium px-1.5 py-0.5 rounded", STATUS_STYLES[status])}>
                          {t(`nearest.${status}`)}
                        </span>
                        {hours && <span className="text-[13px] md:text-[11.5px] text-muted-foreground">{hours}</span>}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span className="text-[13px] md:text-[12.5px] font-semibold text-foreground">
                        {formatDistance(distanceKm, lang)}
                      </span>
                      <a
                        href={directionsUrl(origin, location.position)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="phone-press min-h-11 md:min-h-0 flex items-center gap-1 text-sm md:text-[11px] md:leading-normal text-muted-foreground hover:text-accent"
                      >
                        <Navigation className="w-3 h-3" />
                        {t("nearest.directions")}
                      </a>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
