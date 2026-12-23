"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal, X, MapPin, Navigation } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { LocationCard } from "@/components/shared/LocationCard";
import { FilterPanel } from "@/components/map/FilterPanel";
import { useLang } from "@/context/LangContext";
import { useCity } from "@/context/useCity";
import { getLocations } from "@/lib/api";
import { haversineKm } from "@/lib/geo";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { cn } from "@/lib/utils";
import type { Location, MaterialType, LocationCategory, LatLng } from "@/types";

function LocationCardSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="h-1 bg-muted" />
      <div className="p-4 space-y-3">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-3 w-full" />
        <div className="flex gap-1">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      </div>
    </div>
  );
}

const PAGE = 120;

// Matches a query against a location's names + addresses in every language.
function matchesQuery(loc: Location, q: string): boolean {
  if (!q) return true;
  const haystack = [
    ...Object.values(loc.name),
    ...Object.values(loc.address),
  ].join(" ").toLowerCase();
  return haystack.includes(q);
}

// Keyed by city, so filters and search from one city never carry over to the other.
export default function LocationsPage() {
  return <LocationsView key={useCity()} />;
}

function LocationsView() {
  const { t, lang } = useLang();
  const router = useRouter();
  const city = useCity();

  const [locations, setLocations] = useState<Location[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedMaterials, setSelectedMaterials] = useState<MaterialType[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<LocationCategory | "all">("all");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [userPos, setUserPos] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // State starts as "loading", so the first fetch sets nothing synchronously.
  const fetchLocations = useCallback(() => {
    getLocations(city, setLocations)
      .then(setLocations)
      .catch(() => setLoadError(true))
      .finally(() => setIsLoading(false));
  }, [city]);

  const load = () => {
    setIsLoading(true);
    setLoadError(false);
    fetchLocations();
  };

  useEffect(() => { fetchLocations(); }, [fetchLocations]);

  // Mobile filter sheet: trap focus, close on Escape, give focus back to its opener.
  const sheetRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const closeSheet = useCallback(() => setMobileFilterOpen(false), []);
  useFocusTrap(mobileFilterOpen, closeSheet, sheetRef, openerRef);

  // "Near me": toggle off if already active, otherwise geolocate
  const handleNearMe = () => {
    if (userPos) { setUserPos(null); return; }
    if (!navigator.geolocation) {
      toast.error(t("map.geoUnavailable"));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setUserPos({ lat: coords.latitude, lng: coords.longitude });
        setLocating(false);
      },
      () => {
        setLocating(false);
        toast.error(t("map.geoError"));
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const result = locations.filter((loc) => {
      const materialMatch =
        selectedMaterials.length === 0 ||
        selectedMaterials.some((m) => loc.materials.includes(m));
      const categoryMatch =
        selectedCategory === "all" || loc.category === selectedCategory;
      return materialMatch && categoryMatch && matchesQuery(loc, q);
    });
    // Nearest first when the user shared their position
    if (userPos) {
      return [...result].sort(
        (a, b) => haversineKm(userPos, a.position) - haversineKm(userPos, b.position)
      );
    }
    return result;
  }, [locations, selectedMaterials, selectedCategory, search, userPos]);

  // Autocomplete suggestions — top matches by name/address, ignoring other filters.
  const suggestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q.length < 2) return [];
    return locations.filter((loc) => matchesQuery(loc, q)).slice(0, 6);
  }, [locations, search]);

  const goToLocation = (slug: string) => {
    setShowSuggestions(false);
    router.push(`/locations/${slug}`);
  };

  const activeFilterCount = selectedMaterials.length + (selectedCategory !== "all" ? 1 : 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="heading text-2xl font-bold text-foreground mb-1">
          {t("locations.title")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t("locations.subtitle", { count: String(filtered.length), in: t(`city.${city}In`) })}
        </p>
      </div>

      <div className="flex gap-6">
        {/* Sidebar filters (desktop) */}
        <aside className="hidden md:block w-56 shrink-0">
          <FilterPanel
            selectedMaterials={selectedMaterials}
            selectedCategory={selectedCategory}
            onMaterialsChange={setSelectedMaterials}
            onCategoryChange={setSelectedCategory}
          />
        </aside>

        {/* Main content */}
        <div className="flex-1 min-w-0">
          <div className="flex gap-2 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input
                placeholder={t("locations.search")}
                aria-label={t("locations.search")}
                value={search}
                onChange={(e) => { setSearch(e.target.value); setShowSuggestions(true); }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => {
                  // Delay so a click on a suggestion registers before hiding.
                  blurTimer.current = setTimeout(() => setShowSuggestions(false), 150);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && suggestions.length > 0) {
                    goToLocation(suggestions[0].slug);
                  } else if (e.key === "Escape") {
                    setShowSuggestions(false);
                  }
                }}
                className={cn("pl-9", search && "pr-11")}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => { setSearch(""); setShowSuggestions(false); }}
                  className="absolute right-0 top-1/2 -translate-y-1/2 flex items-center justify-center w-11 h-11 rounded text-muted-foreground hover:text-foreground"
                  aria-label={t("actions.clear")}
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              {/* Autocomplete dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute z-30 left-0 right-0 mt-1 bg-card border border-border rounded-xl shadow-lg overflow-hidden">
                  {suggestions.map((loc) => (
                    <button
                      key={loc.id}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        if (blurTimer.current) clearTimeout(blurTimer.current);
                        goToLocation(loc.slug);
                      }}
                      className="w-full text-left px-3 py-2 flex items-start gap-2 hover:bg-muted transition-colors"
                    >
                      <MapPin className="w-3.5 h-3.5 text-accent mt-0.5 shrink-0" />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-foreground truncate">
                          {loc.name[lang]}
                        </span>
                        <span className="block text-xs text-muted-foreground truncate">
                          {loc.address[lang]}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {/* Near me: sort by distance */}
            <button
              onClick={handleNearMe}
              disabled={locating}
              className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium shrink-0 transition-colors",
                userPos
                  ? "bg-accent/10 border-accent/30 text-accent"
                  : "bg-background border-border text-muted-foreground hover:text-foreground",
                locating && "opacity-60"
              )}
              aria-label={t("locations.nearMe")}
              aria-pressed={!!userPos}
            >
              <Navigation className={cn("w-4 h-4", locating && "animate-pulse")} />
              <span className="hidden sm:inline">{t("locations.nearMe")}</span>
            </button>
            {/* Mobile filter button */}
            <button
              onClick={(e) => {
                openerRef.current = e.currentTarget;
                setMobileFilterOpen(true);
              }}
              aria-label={t("map.filtersTitle")}
              aria-expanded={mobileFilterOpen}
              className={cn(
                "md:hidden flex items-center gap-2 px-3 py-2 rounded-lg border border-border text-sm font-medium shrink-0 transition-colors",
                activeFilterCount > 0
                  ? "bg-accent/10 border-accent/30 text-accent"
                  : "bg-background text-muted-foreground hover:text-foreground"
              )}
            >
              <SlidersHorizontal className="w-4 h-4" />
              {activeFilterCount > 0 && (
                <span className="bg-accent text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 9 }).map((_, i) => (
                <LocationCardSkeleton key={i} />
              ))}
            </div>
          ) : loadError ? (
            <div className="text-center py-16">
              <p className="text-muted-foreground mb-3">{t("locations.loadError")}</p>
              <button
                onClick={load}
                className="text-sm text-accent hover:underline font-medium"
              >
                {t("common.retry")}
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-muted-foreground">{t("locations.noResults")}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.slice(0, shown).map((loc) => (
                <LocationCard
                  key={loc.id}
                  location={loc}
                  distanceKm={userPos ? haversineKm(userPos, loc.position) : null}
                />
              ))}
            </div>
          )}
          {filtered.length > shown && (
            <button
              onClick={() => setShown(shown + PAGE)}
              className="mx-auto mt-6 block rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-muted"
            >
              {t("locations.showMore", { count: filtered.length - shown })}
            </button>
          )}
        </div>
      </div>

      {mobileFilterOpen && (
        <>
          <div
            className="md:hidden fixed inset-0 z-40 bg-black/40 backdrop-fade-in"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div
            ref={sheetRef}
            role="dialog"
            aria-label={t("map.filtersTitle")}
            className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-background rounded-t-2xl border-t border-border max-h-[80vh] overflow-y-auto overscroll-contain slide-up"
          >
            <div className="flex items-center justify-between px-4 pt-4 pb-2">
              <h2 className="heading text-sm font-bold">{t("map.filtersTitle")}</h2>
              <button
                onClick={() => setMobileFilterOpen(false)}
                aria-label={t("common.close")}
                className="flex items-center justify-center w-11 h-11 -m-2"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
            <div className="px-4 pb-10">
              <FilterPanel
                selectedMaterials={selectedMaterials}
                selectedCategory={selectedCategory}
                onMaterialsChange={setSelectedMaterials}
                onCategoryChange={setSelectedCategory}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
