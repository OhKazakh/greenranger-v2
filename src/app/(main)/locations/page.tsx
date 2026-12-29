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
import { MobileSheet } from "@/components/ui/mobile-sheet";
import { Button } from "@/components/ui/button";
import { LocationHelp } from "@/components/map/LocationHelp";
import { locate, LocateError, type LocateReason } from "@/lib/locate";
import { useIsPhone } from "@/lib/useIsPhone";
import { cn } from "@/lib/utils";
import type { Location, MaterialType, LocationCategory, LatLng } from "@/types";

function LocationCardSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="p-4 space-y-3">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-4 w-2/3" />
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
  const isPhone = useIsPhone();

  const [locations, setLocations] = useState<Location[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedMaterials, setSelectedMaterials] = useState<MaterialType[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<LocationCategory | "all">("all");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [locationHelpOpen, setLocationHelpOpen] = useState(false);
  const [helpReason, setHelpReason] = useState<LocateReason>("denied");
  const searchRef = useRef<HTMLInputElement>(null);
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

  const openerRef = useRef<HTMLElement | null>(null);
  const closeSheet = useCallback(() => setMobileFilterOpen(false), []);
  const filterVisible = useRef(false);
  const helpAfterFilter = useRef(false);
  useEffect(() => {
    // Past phone width no sheet is mounted, so it never reports that it closed.
    if (!isPhone) filterVisible.current = false;
    else if (mobileFilterOpen) filterVisible.current = true;
  }, [mobileFilterOpen, isPhone]);

  const requestLocation = async () => {
    if (locating) return;
    setLocating(true);
    try {
      setUserPos(await locate());
      setLocationHelpOpen(false);
    } catch (error) {
      setHelpReason(error instanceof LocateError ? error.reason : "unavailable");
      if (locationHelpOpen) toast.error(t("map.geoError"));
      if (isPhone && filterVisible.current) {
        helpAfterFilter.current = true;
        closeSheet();
      } else setLocationHelpOpen(true);
    } finally {
      setLocating(false);
    }
  };

  const handleNearMe = () => {
    if (userPos) setUserPos(null);
    else void requestLocation();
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
        <h1 className="heading text-3xl sm:text-4xl text-foreground mb-2">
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
                ref={searchRef}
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
                className={cn("text-base md:text-sm h-full min-h-11 md:min-h-10 pl-9", search && "pr-11")}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => { setSearch(""); setShowSuggestions(false); }}
                  className="phone-press absolute right-0 top-1/2 -translate-y-1/2 flex items-center justify-center w-11 h-11 rounded text-muted-foreground hover:text-foreground"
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
                      className="phone-press min-h-11 md:min-h-0 w-full text-left px-3 py-2 flex items-start gap-2 hover:bg-muted transition-colors"
                    >
                      <MapPin className="w-3.5 h-3.5 text-accent mt-0.5 shrink-0" />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-foreground truncate">
                          {loc.name[lang]}
                        </span>
                        <span className="block text-[13px] md:text-xs text-muted-foreground truncate">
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
                "phone-press min-h-11 md:min-h-0 flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium shrink-0 transition-colors",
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
                "phone-press min-h-11 md:hidden flex items-center gap-2 px-3 py-2 rounded-lg border border-border text-sm font-medium shrink-0 transition-colors",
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
                className="phone-press min-h-11 md:min-h-0 text-sm text-accent hover:underline font-medium"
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
              className="phone-press min-h-11 md:min-h-0 mx-auto mt-6 block rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-muted"
            >
              {t("locations.showMore", { count: filtered.length - shown })}
            </button>
          )}
        </div>
      </div>

      {!locationHelpOpen && <MobileSheet
        open={mobileFilterOpen}
        onClose={closeSheet}
        title={t("map.filtersTitle")}
        finalFocus={openerRef}
        onOpenChangeComplete={(open) => {
          filterVisible.current = open;
          if (!open && helpAfterFilter.current) {
            helpAfterFilter.current = false;
            setLocationHelpOpen(true);
          }
        }}
        footer={<Button onClick={closeSheet} className="phone-press min-h-12 w-full text-sm">{t("map.showPoints", { count: filtered.length })}</Button>}
      >
        <FilterPanel
          selectedMaterials={selectedMaterials}
          selectedCategory={selectedCategory}
          onMaterialsChange={setSelectedMaterials}
          onCategoryChange={setSelectedCategory}
        />
      </MobileSheet>}
      <LocationHelp
        open={locationHelpOpen}
        reason={helpReason}
        onClose={() => setLocationHelpOpen(false)}
        locating={locating}
        onRetry={requestLocation}
        onEnterAddress={() => requestAnimationFrame(() => searchRef.current?.focus())}
      />
    </div>
  );
}
